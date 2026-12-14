import { NextResponse } from 'next/server';
import { hasRole, ROLES, withAuth } from '../../../../lib/rbac.js';
import { query } from '../../../../lib/db.js';

export const dynamic = 'force-dynamic';

function readNumber(searchParams, key, { min = 0, max = 300, integer = false } = {}) {
  const raw = searchParams.get(key);
  if (raw === null || raw === '') return { value: null };
  const value = Number(raw);
  if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
    return { error: `${key} must be a number between ${min} and ${max}.` };
  }
  return { value };
}

export const GET = withAuth(async (request, { user }) => {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '24', 10) || 24, 1), 50);
    const offset = Math.max(parseInt(searchParams.get('offset') || '0', 10) || 0, 0);
    const filters = {};
    const numericRanges = {
      minAge: { min: 10, max: 80, integer: true }, maxAge: { min: 10, max: 80, integer: true },
      minHeightCm: { min: 100, max: 250 }, maxHeightCm: { min: 100, max: 250 },
      minWeightKg: { min: 20, max: 250 }, maxWeightKg: { min: 20, max: 250 },
      minWingspanCm: { min: 100, max: 300 }, maxWingspanCm: { min: 100, max: 300 },
      minStandingReachCm: { min: 100, max: 400 }, maxStandingReachCm: { min: 100, max: 400 },
      minVerticalCm: { min: 0, max: 200 }, maxSprintSeconds: { min: 0, max: 60 },
      maxLaneAgilitySeconds: { min: 0, max: 120 },
    };
    for (const [key, range] of Object.entries(numericRanges)) {
      const result = readNumber(searchParams, key, range);
      if (result.error) return NextResponse.json({ error: result.error }, { status: 400 });
      filters[key] = result.value;
    }

    const country = searchParams.get('country')?.trim().toUpperCase();
    const position = searchParams.get('position')?.trim().toUpperCase();
    const tier = searchParams.get('tier')?.trim().toUpperCase();
    const hasPassport = searchParams.get('hasPassport');
    if (country && !/^[A-Z]{2}$/.test(country)) return NextResponse.json({ error: 'Country must be a two-letter code.' }, { status: 400 });
    if (position && !['PG', 'SG', 'SF', 'PF', 'C'].includes(position)) return NextResponse.json({ error: 'Position is invalid.' }, { status: 400 });
    if (tier && !['L0', 'L1', 'L2', 'L3', 'L4'].includes(tier)) return NextResponse.json({ error: 'Trust tier is invalid.' }, { status: 400 });
    if (hasPassport && !['true', 'false'].includes(hasPassport)) return NextResponse.json({ error: 'hasPassport must be true or false.' }, { status: 400 });

    const conditions = ['u.is_active = TRUE'];
    const values = [];
    const add = (sql, value) => { values.push(value); conditions.push(sql.replace('?', `$${values.length}`)); };
    const q = searchParams.get('q')?.trim().slice(0, 100);
    const academy = searchParams.get('academy')?.trim().slice(0, 100);
    if (q) {
      values.push(`%${q}%`);
      const placeholder = `$${values.length}`;
      conditions.push(`(u.full_name ILIKE ${placeholder} OR ap.headline ILIKE ${placeholder} OR o.name ILIKE ${placeholder} OR ap.nationality_code::text ILIKE ${placeholder})`);
    }
    if (academy) add('o.name ILIKE ?', `%${academy}%`);
    if (country) add('ap.nationality_code = ?', country);
    if (position) add('ap.primary_position = ?', position);
    if (tier) add('ap.current_trust_tier = ?::trust_tier', tier);
    if (hasPassport !== null) add('ap.has_valid_passport = ?', hasPassport === 'true');

    const ageSql = `EXTRACT(YEAR FROM AGE(CURRENT_DATE, ap.verified_dob))`;
    if (filters.minAge !== null) add(`${ageSql} >= ?`, filters.minAge);
    if (filters.maxAge !== null) add(`${ageSql} <= ?`, filters.maxAge);
    if (filters.minAge !== null || filters.maxAge !== null) conditions.push('ap.verified_dob IS NOT NULL');
    const columnFilters = [
      ['minHeightCm', 'ap.height_cm >= ?'], ['maxHeightCm', 'ap.height_cm <= ?'],
      ['minWeightKg', 'ap.weight_kg >= ?'], ['maxWeightKg', 'ap.weight_kg <= ?'],
      ['minWingspanCm', 'ap.wingspan_cm >= ?'], ['maxWingspanCm', 'ap.wingspan_cm <= ?'],
      ['minStandingReachCm', 'ap.standing_reach_cm >= ?'], ['maxStandingReachCm', 'ap.standing_reach_cm <= ?'],
    ];
    for (const [key, expression] of columnFilters) if (filters[key] !== null) add(expression, filters[key]);
    if (filters.minVerticalCm !== null) add(`EXISTS (SELECT 1 FROM cv_combine_tests c WHERE c.athlete_id = ap.athlete_id AND c.drill::text IN ('standing_vertical', 'max_approach_vertical') AND c.primary_metric_value >= ?)`, filters.minVerticalCm);
    if (filters.maxSprintSeconds !== null) add(`EXISTS (SELECT 1 FROM cv_combine_tests c WHERE c.athlete_id = ap.athlete_id AND c.drill::text = 'three_quarter_sprint' AND c.primary_metric_value <= ?)`, filters.maxSprintSeconds);
    if (filters.maxLaneAgilitySeconds !== null) add(`EXISTS (SELECT 1 FROM cv_combine_tests c WHERE c.athlete_id = ap.athlete_id AND c.drill::text = 'lane_agility' AND c.primary_metric_value <= ?)`, filters.maxLaneAgilitySeconds);

    const whereSql = conditions.join(' AND ');
    const baseJoins = `FROM athlete_profiles ap
      JOIN users u ON u.user_id = ap.user_id
      LEFT JOIN organizations o ON o.org_id = ap.primary_org_id`;
    const joins = `${baseJoins}
      LEFT JOIN scout_shortlists ss ON ss.athlete_id = ap.athlete_id AND ss.scout_user_id = $${values.length + 1}
      LEFT JOIN LATERAL (
        SELECT primary_metric_value AS value, primary_metric_unit AS unit
        FROM cv_combine_tests WHERE athlete_id = ap.athlete_id
          AND drill::text IN ('standing_vertical', 'max_approach_vertical')
        ORDER BY captured_at DESC NULLS LAST, created_at DESC LIMIT 1
      ) vertical_test ON TRUE
      LEFT JOIN LATERAL (
        SELECT primary_metric_value AS value, primary_metric_unit AS unit
        FROM cv_combine_tests WHERE athlete_id = ap.athlete_id AND drill::text = 'three_quarter_sprint'
        ORDER BY captured_at DESC NULLS LAST, created_at DESC LIMIT 1
      ) sprint_test ON TRUE
      LEFT JOIN LATERAL (
        SELECT primary_metric_value AS value, primary_metric_unit AS unit
        FROM cv_combine_tests WHERE athlete_id = ap.athlete_id AND drill::text = 'lane_agility'
        ORDER BY captured_at DESC NULLS LAST, created_at DESC LIMIT 1
      ) agility_test ON TRUE`;
    const count = await query(`SELECT COUNT(*)::int AS total ${baseJoins} WHERE ${whereSql}`, values);
    const rows = await query(
      `SELECT ap.athlete_id, ap.public_slug, u.full_name, u.avatar_url,
              ap.nationality_code, ap.age_bracket, ap.primary_position, ap.secondary_position,
              ap.height_cm, ap.weight_kg, ap.wingspan_cm, ap.standing_reach_cm, ap.graduation_year,
              ap.current_trust_tier, ap.has_valid_passport, ap.headline, ap.season_ppg,
              o.org_id, o.name AS organization_name, o.city AS organization_city,
              vertical_test.value AS vertical_jump_value, vertical_test.unit AS vertical_jump_unit,
              sprint_test.value AS sprint_time_value, sprint_test.unit AS sprint_time_unit,
              agility_test.value AS lane_agility_value, agility_test.unit AS lane_agility_unit,
              ss.stage::text AS pipeline_stage, ss.notes AS pipeline_notes,
              ((u.avatar_url IS NOT NULL)::int + (ap.headline IS NOT NULL)::int +
               (ap.height_cm IS NOT NULL)::int + (ap.primary_position IS NOT NULL)::int +
               (EXISTS (SELECT 1 FROM athlete_intro_videos v WHERE v.athlete_id = ap.athlete_id))::int) * 20 AS profile_completion
       ${joins}
       WHERE ${whereSql}
       ORDER BY ap.current_trust_tier DESC, ap.created_at DESC
       LIMIT $${values.length + 2} OFFSET $${values.length + 3}`,
      [...values, user.userId, limit, offset]
    );
    return NextResponse.json({ success: true, athletes: rows.rows, total: count.rows[0]?.total || 0, limit, offset });
  } catch (error) {
    console.error('Scout discovery query failed:', error);
    return NextResponse.json({ error: 'Could not search athlete profiles.' }, { status: 500 });
  }
}, { roles: [ROLES.SCOUT, ROLES.ACADEMY_ADMIN, ROLES.PLATFORM_ADMIN] });
