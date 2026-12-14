import { NextResponse } from 'next/server';
import { withAuth } from '../../../lib/rbac.js';
import { query } from '../../../lib/db.js';

const POSITIONS = new Set(['PG', 'SG', 'SF', 'PF', 'C']);
const AGE_BRACKETS = new Set(['U16', 'U18', 'U21', 'Senior']);
const AVAILABILITY_STATUSES = new Set([
  'open_to_offers',
  'actively_recruiting',
  'committed',
  'signed',
  'not_available',
]);
const ATHLETE_TEXT_FIELDS = {
  headline: { column: 'headline', max: 160 },
  playstyleArchetype: { column: 'playstyle_archetype', max: 80 },
  schoolName: { column: 'school_name', max: 180 },
  gpaOrStanding: { column: 'gpa_or_standing', max: 40 },
  fibaOrFifaId: { column: 'fiba_or_fifa_id', max: 64 },
  bioStory: { column: 'bio_story', max: 5000 },
  playingPhilosophy: { column: 'playing_philosophy', max: 3000 },
  careerGoals: { column: 'career_goals', max: 3000 },
};
const ATHLETE_MEASUREMENTS = {
  heightCm: { column: 'height_cm', min: 100, max: 250 },
  weightKg: { column: 'weight_kg', min: 25, max: 250 },
  wingspanCm: { column: 'wingspan_cm', min: 100, max: 300 },
  standingReachCm: { column: 'standing_reach_cm', min: 100, max: 400 },
};

function parseLanguages(raw) {
  if (raw === null) return null;
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw.split(',')
      : null;
  if (!list) return null;
  const cleaned = [];
  const seen = new Set();
  for (const item of list) {
    const val = String(item || '').trim().slice(0, 40);
    if (!val) continue;
    const key = val.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      cleaned.push(val);
    }
    if (cleaned.length >= 10) break;
  }
  return cleaned.length > 0 ? cleaned : null;
}

export const PATCH = withAuth(async (request, { user }) => {
  try {
    const body = await request.json();
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    if (fullName.length < 2 || fullName.length > 180) {
      return NextResponse.json({ error: 'Name must be between 2 and 180 characters.' }, { status: 400 });
    }

    const isAthlete = user.role === 'athlete' || user.roles?.includes('athlete');
    const isAcademy = user.role === 'academy_admin' || user.roles?.includes('academy_admin');
    const isScout = user.role === 'scout' || user.roles?.includes('scout');
    const athleteFieldKeys = [
      ...Object.keys(ATHLETE_TEXT_FIELDS), ...Object.keys(ATHLETE_MEASUREMENTS),
      'primaryPosition', 'secondaryPosition', 'graduationYear', 'dominantHand',
      'ageBracket', 'availabilityStatus', 'languages', 'nationalityCode', 'dualNationalityCode',
    ];
    const hasAthleteFields = athleteFieldKeys.some((key) => Object.hasOwn(body, key));
    if (hasAthleteFields && !isAthlete) return NextResponse.json({ error: 'Athlete profile fields are only available to athlete accounts.' }, { status: 403 });

    const fieldValues = new Map();
    for (const [key, spec] of Object.entries(ATHLETE_TEXT_FIELDS)) {
      if (!Object.hasOwn(body, key)) continue;
      const value = body[key] === null ? null : String(body[key] || '').trim();
      if (value && value.length > spec.max) return NextResponse.json({ error: `${key} must be ${spec.max} characters or fewer.` }, { status: 400 });
      fieldValues.set(spec.column, value || null);
    }

    for (const [key, spec] of Object.entries(ATHLETE_MEASUREMENTS)) {
      if (!Object.hasOwn(body, key)) continue;
      const raw = body[key];
      const value = raw === null || raw === '' ? null : Number(raw);
      if (value !== null && (!Number.isFinite(value) || value < spec.min || value > spec.max)) {
        return NextResponse.json({ error: `${key} must be between ${spec.min} and ${spec.max}.` }, { status: 400 });
      }
      fieldValues.set(spec.column, value);
    }

    const primaryPosition = body.primaryPosition === undefined ? undefined : String(body.primaryPosition || '').toUpperCase() || null;
    const secondaryPosition = body.secondaryPosition === undefined ? undefined : String(body.secondaryPosition || '').toUpperCase() || null;
    const graduationYear = body.graduationYear === undefined || body.graduationYear === '' ? null : Number(body.graduationYear);
    if (primaryPosition && !POSITIONS.has(primaryPosition)) return NextResponse.json({ error: 'Select a valid basketball position.' }, { status: 400 });
    if (secondaryPosition && !POSITIONS.has(secondaryPosition)) return NextResponse.json({ error: 'Select a valid secondary position.' }, { status: 400 });
    if (primaryPosition && secondaryPosition && primaryPosition === secondaryPosition) return NextResponse.json({ error: 'Primary and secondary positions must differ.' }, { status: 400 });
    if (graduationYear !== null && (!Number.isInteger(graduationYear) || graduationYear < 1980 || graduationYear > 2100)) {
      return NextResponse.json({ error: 'Enter a valid graduation year.' }, { status: 400 });
    }
    if (primaryPosition !== undefined) fieldValues.set('primary_position', primaryPosition);
    if (secondaryPosition !== undefined) fieldValues.set('secondary_position', secondaryPosition);
    if (Object.hasOwn(body, 'graduationYear')) fieldValues.set('graduation_year', graduationYear || null);
    if (Object.hasOwn(body, 'dominantHand')) {
      const hand = String(body.dominantHand || '').trim().toLowerCase();
      if (hand === 'both') return NextResponse.json({ error: 'Use the database-supported value "ambidextrous" for both hands.' }, { status: 400 });
      if (hand && !['left', 'right', 'ambidextrous'].includes(hand)) return NextResponse.json({ error: 'Select left, right, or ambidextrous.' }, { status: 400 });
      fieldValues.set('dominant_hand', hand || null);
    }
    if (Object.hasOwn(body, 'ageBracket')) {
      const bracket = body.ageBracket === null ? '' : String(body.ageBracket || '').trim();
      if (bracket && !AGE_BRACKETS.has(bracket)) {
        return NextResponse.json({ error: 'Select a valid age bracket (U16, U18, U21, or Senior).' }, { status: 400 });
      }
      fieldValues.set('age_bracket', bracket || null);
    }
    if (Object.hasOwn(body, 'availabilityStatus')) {
      const status = body.availabilityStatus === null ? '' : String(body.availabilityStatus || '').trim().toLowerCase();
      if (status && !AVAILABILITY_STATUSES.has(status)) {
        return NextResponse.json({ error: 'Select a valid recruitment availability status.' }, { status: 400 });
      }
      fieldValues.set('availability_status', status || 'open_to_offers');
    }
    if (Object.hasOwn(body, 'languages')) {
      fieldValues.set('languages', parseLanguages(body.languages));
    }
    if (Object.hasOwn(body, 'nationalityCode') && body.nationalityCode !== undefined && body.nationalityCode !== '') {
      const code = String(body.nationalityCode || '').trim().toUpperCase();
      if (!/^[A-Z]{2}$/.test(code)) {
        return NextResponse.json({ error: 'Nationality must be a 2-letter ISO country code (e.g. RW, KE, NG).' }, { status: 400 });
      }
      fieldValues.set('nationality_code', code);
    }
    if (Object.hasOwn(body, 'dualNationalityCode')) {
      const code = body.dualNationalityCode === null ? '' : String(body.dualNationalityCode || '').trim().toUpperCase();
      if (code && !/^[A-Z]{2}$/.test(code)) {
        return NextResponse.json({ error: 'Dual nationality must be a 2-letter ISO country code.' }, { status: 400 });
      }
      fieldValues.set('dual_nationality_code', code || null);
    }

    const organizationName = body.organizationName === undefined ? null : String(body.organizationName || '').trim();
    if (organizationName !== null) {
      if (!(isAcademy || isScout)) return NextResponse.json({ error: 'Organization names are only editable by academy and scouting organization managers.' }, { status: 403 });
      if (organizationName.length < 2 || organizationName.length > 200) return NextResponse.json({ error: 'Organization name must be between 2 and 200 characters.' }, { status: 400 });
    }

    await query('UPDATE users SET full_name = $1, updated_at = NOW() WHERE user_id = $2', [fullName, user.userId]);

    let athleteProfile = null;
    if (hasAthleteFields) {
      const values = [];
      const assignments = [];
      for (const [column, value] of fieldValues.entries()) {
        values.push(value);
        assignments.push(`${column} = $${values.length}`);
        if (column === 'height_cm' || column === 'wingspan_cm') {
          const provenanceColumn = column === 'height_cm' ? 'height_provenance' : 'wingspan_provenance';
          assignments.push(`${provenanceColumn} = 'self_reported'::provenance_source`);
        }
      }
      values.push(user.userId);
      const updated = await query(
        `UPDATE athlete_profiles SET ${assignments.join(', ')}, updated_at = NOW()
         WHERE user_id = $${values.length}
         RETURNING athlete_id, headline, primary_position, secondary_position, playstyle_archetype,
                   age_bracket, nationality_code, dual_nationality_code, fiba_or_fifa_id,
                   school_name, graduation_year, gpa_or_standing, languages, availability_status,
                   height_cm, weight_kg, wingspan_cm, standing_reach_cm, dominant_hand,
                   bio_story, playing_philosophy, career_goals, height_provenance, wingspan_provenance`,
        values
      );
      if (!updated.rows[0]) return NextResponse.json({ error: 'Athlete profile was not found.' }, { status: 404 });
      athleteProfile = updated.rows[0];
    }

    let organization = null;
    if (organizationName !== null) {
      const org = await query(
        `UPDATE organizations o SET name = $1, updated_at = NOW()
         WHERE o.org_id = (
           SELECT m.org_id FROM organization_members m JOIN organizations member_org ON member_org.org_id = m.org_id
           WHERE m.user_id = $2 AND m.left_at IS NULL
             AND ((m.org_role = 'director' AND member_org.org_type IN ('academy', 'school', 'club', 'federation'))
               OR (m.org_role = 'scout' AND member_org.org_type = 'scouting_agency'))
           ORDER BY m.joined_at DESC LIMIT 1
         ) RETURNING o.org_id, o.name, o.logo_url`,
        [organizationName, user.userId]
      );
      if (!org.rows[0]) return NextResponse.json({ error: 'No organization is linked to this account.' }, { status: 404 });
      organization = org.rows[0];
    }

    return NextResponse.json({ success: true, fullName, athleteProfile, organization });
  } catch (error) {
    console.error('Profile update failed:', error);
    return NextResponse.json({ error: 'Could not save profile changes.' }, { status: 500 });
  }
}, { roles: ['athlete', 'coach', 'academy_admin', 'scout', 'platform_admin'] });
