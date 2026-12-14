import { NextResponse } from 'next/server';
import { query } from '../../../lib/db.js';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const tier = searchParams.get('tier')?.toUpperCase();
    const position = searchParams.get('position')?.toUpperCase();
    const country = searchParams.get('country')?.toUpperCase();
    const search = searchParams.get('q')?.trim().slice(0, 100);
    const hasPassport = searchParams.get('hasPassport');
    const minHeight = searchParams.get('minHeight');
    const maxHeight = searchParams.get('maxHeight');
    const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '24', 10) || 24, 1), 100);
    const offset = Math.max(parseInt(searchParams.get('offset') || '0', 10) || 0, 0);
    if (tier && !['L0', 'L1', 'L2', 'L3', 'L4'].includes(tier)) return NextResponse.json({ error: 'Trust tier is invalid.' }, { status: 400 });
    if (position && !['PG', 'SG', 'SF', 'PF', 'C'].includes(position)) return NextResponse.json({ error: 'Position is invalid.' }, { status: 400 });
    if (country && !/^[A-Z]{2}$/.test(country)) return NextResponse.json({ error: 'Country must be a two-letter code.' }, { status: 400 });
    if (hasPassport && !['true', 'false'].includes(hasPassport)) return NextResponse.json({ error: 'hasPassport must be true or false.' }, { status: 400 });
    const parsedMinHeight = minHeight === null || minHeight === '' ? null : Number(minHeight);
    const parsedMaxHeight = maxHeight === null || maxHeight === '' ? null : Number(maxHeight);
    if (parsedMinHeight !== null && (!Number.isFinite(parsedMinHeight) || parsedMinHeight < 100 || parsedMinHeight > 250)) return NextResponse.json({ error: 'Minimum height must be between 100 and 250 cm.' }, { status: 400 });
    if (parsedMaxHeight !== null && (!Number.isFinite(parsedMaxHeight) || parsedMaxHeight < 100 || parsedMaxHeight > 250)) return NextResponse.json({ error: 'Maximum height must be between 100 and 250 cm.' }, { status: 400 });
    if (parsedMinHeight !== null && parsedMaxHeight !== null && parsedMinHeight > parsedMaxHeight) return NextResponse.json({ error: 'Minimum height must not exceed maximum height.' }, { status: 400 });

    const conditions = ['u.is_active = TRUE'];
    const values = [];
    const add = (sql, value) => { values.push(value); conditions.push(sql.replace('?', `$${values.length}`)); };
    if (tier) add('ap.current_trust_tier = ?::trust_tier', tier);
    if (position) add('ap.primary_position = ?', position);
    if (country) add('ap.nationality_code = ?', country);
    if (hasPassport) add('ap.has_valid_passport = ?', hasPassport === 'true');
    if (parsedMinHeight !== null) add('ap.height_cm >= ?', parsedMinHeight);
    if (parsedMaxHeight !== null) add('ap.height_cm <= ?', parsedMaxHeight);
    if (search) {
      values.push(`%${search.replace(/[\\%_]/g, '\\$&')}%`);
      const p = `$${values.length}`;
      conditions.push(`(u.full_name ILIKE ${p} OR ap.headline ILIKE ${p} OR ap.playstyle_archetype ILIKE ${p} OR o.name ILIKE ${p} OR o.city ILIKE ${p})`);
    }
    const where = `WHERE ${conditions.join(' AND ')}`;
    const base = `FROM athlete_profiles ap JOIN users u ON u.user_id = ap.user_id LEFT JOIN organizations o ON o.org_id = ap.primary_org_id ${where}`;
    const [countRes, statsRes, countriesRes, result] = await Promise.all([
      query(`SELECT COUNT(*)::int AS total ${base}`, values),
      query(`SELECT COUNT(*)::int AS total,
                    (COUNT(*) FILTER (WHERE ap.current_trust_tier IN ('L2', 'L3', 'L4')))::int AS verified,
                    (COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM cv_combine_tests cv WHERE cv.athlete_id = ap.athlete_id)))::int AS combine_tested,
                    COUNT(DISTINCT ap.nationality_code)::int AS countries
             FROM athlete_profiles ap JOIN users u ON ap.user_id = u.user_id WHERE u.is_active = TRUE`),
      query(`SELECT DISTINCT ap.nationality_code AS code FROM athlete_profiles ap JOIN users u ON u.user_id = ap.user_id WHERE u.is_active = TRUE ORDER BY ap.nationality_code`),
      query(
        `SELECT ap.athlete_id, u.full_name, u.avatar_url, ap.public_slug,
                ap.current_trust_tier, ap.nationality_code, ap.dual_nationality_code,
                ap.age_bracket, ap.has_valid_passport, ap.height_cm, ap.weight_kg,
                ap.wingspan_cm, ap.standing_reach_cm, ap.primary_position,
                ap.secondary_position, ap.playstyle_archetype, ap.season_ppg,
                ap.season_rpg, ap.season_apg, ap.headline, o.name AS organization_name,
                o.city AS organization_city,
                (SELECT json_build_object('intro_video_id', iv.intro_video_id,
                    'video_url_hls', iv.video_url_hls, 'thumbnail_url', iv.thumbnail_url,
                    'duration_seconds', iv.duration_seconds)
                 FROM athlete_intro_videos iv WHERE iv.athlete_id = ap.athlete_id AND iv.is_featured = TRUE
                 ORDER BY iv.created_at DESC LIMIT 1) AS featured_video
         ${base}
         ORDER BY ap.current_trust_tier DESC, ap.created_at DESC
         LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
        [...values, limit, offset]
      ),
    ]);

    return NextResponse.json({
      success: true, count: countRes.rows[0]?.total || 0,
      stats: statsRes.rows[0] || { total: 0, verified: 0, combine_tested: 0, countries: 0 },
      countries: countriesRes.rows.map((row) => row.code),
      limit, offset, athletes: result.rows,
    });
  } catch (error) {
    console.error('Error fetching athletes:', error);
    return NextResponse.json({ error: 'Failed to query athletes.' }, { status: 500 });
  }
}
