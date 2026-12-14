import { NextResponse } from 'next/server';
import { z } from 'zod';
import { query } from '../../../lib/db.js';
import { hasRole, ROLES, withAuth } from '../../../lib/rbac.js';

export const dynamic = 'force-dynamic';

const opportunityTypes = ['club_tryout', 'college_scholarship', 'showcase_combine', 'pro_contract'];
const positions = ['PG', 'SG', 'SF', 'PF', 'C'];
const opportunityFields = {
  title: z.string().trim().min(4).max(200),
  type: z.enum(opportunityTypes),
  description: z.string().trim().min(20).max(12000),
  country: z.string().trim().regex(/^[A-Za-z]{2}$/).transform((value) => value.toUpperCase()),
  city: z.string().trim().max(100).optional().nullable(),
  minTrustTier: z.enum(['L0', 'L1', 'L2', 'L3', 'L4']).default('L0'),
  requiredPositions: z.array(z.enum(positions)).max(5).default([]),
  birthYearMin: z.number().int().min(1900).max(2100).optional().nullable(),
  birthYearMax: z.number().int().min(1900).max(2100).optional().nullable(),
  minHeightCm: z.number().min(100).max(250).optional().nullable(),
  requiresPassport: z.boolean().default(false),
  applicationDeadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
};

const CreateSchema = z.object({ ...opportunityFields, orgId: z.string().uuid().optional().nullable() }).refine(
  (value) => !value.birthYearMin || !value.birthYearMax || value.birthYearMin <= value.birthYearMax,
  { path: ['birthYearMax'], message: 'Maximum birth year must be on or after the minimum.' }
);

const UpdateSchema = z.object({
  opportunityId: z.string().uuid(),
  title: opportunityFields.title.optional(),
  type: opportunityFields.type.optional(),
  description: opportunityFields.description.optional(),
  country: opportunityFields.country.optional(),
  city: opportunityFields.city.optional(),
  minTrustTier: opportunityFields.minTrustTier.optional(),
  requiredPositions: opportunityFields.requiredPositions.optional(),
  birthYearMin: opportunityFields.birthYearMin.optional(),
  birthYearMax: opportunityFields.birthYearMax.optional(),
  minHeightCm: opportunityFields.minHeightCm.optional(),
  requiresPassport: opportunityFields.requiresPassport.optional(),
  applicationDeadline: opportunityFields.applicationDeadline.optional(),
  isActive: z.boolean().optional(),
}).refine((value) => Object.keys(value).some((key) => key !== 'opportunityId'), { message: 'Provide at least one field to update.' });

async function ownedOrganization(user, orgId) {
  if (!orgId) return { orgId: null };
  if (hasRole(user, ROLES.PLATFORM_ADMIN)) return { orgId };
  const result = await query(
    `SELECT o.org_id FROM organizations o
     JOIN organization_members m ON m.org_id = o.org_id
     WHERE o.org_id = $1 AND m.user_id = $2 AND m.left_at IS NULL
       AND (( $3::boolean AND o.org_type = 'scouting_agency' AND m.org_role = 'scout')
         OR ( $4::boolean AND o.org_type IN ('academy', 'school', 'club', 'federation') AND m.org_role = 'director'))
     LIMIT 1`,
    [orgId, user.userId, hasRole(user, ROLES.SCOUT), hasRole(user, ROLES.ACADEMY_ADMIN)]
  );
  return result.rows[0] ? { orgId: result.rows[0].org_id } : null;
}

export const GET = withAuth(async (request, { user }) => {
  try {
    const result = await query(
      `SELECT o.opportunity_id, o.posted_by, o.org_id, o.title, o.opp_type, o.description,
              o.location_country, o.location_city, o.min_trust_tier, o.required_positions,
              o.birth_year_min, o.birth_year_max, o.min_height_cm, o.requires_valid_passport,
              o.application_deadline, o.is_active, o.created_at, o.updated_at,
              org.name AS organization_name, poster.full_name AS poster_name,
              (o.posted_by = $1 OR $2::boolean OR EXISTS (
                SELECT 1 FROM organization_members m WHERE m.org_id = o.org_id AND m.user_id = $1 AND m.left_at IS NULL
                  AND (($3::boolean AND m.org_role = 'scout') OR ($4::boolean AND m.org_role = 'director'))
              )) AS can_manage,
              (SELECT COUNT(*)::int FROM opportunity_submissions s WHERE s.opportunity_id = o.opportunity_id) AS application_count
       FROM opportunities o
       LEFT JOIN organizations org ON org.org_id = o.org_id
       JOIN users poster ON poster.user_id = o.posted_by
       WHERE o.is_active = TRUE OR o.posted_by = $1
          OR $2::boolean OR EXISTS (
            SELECT 1 FROM organization_members m WHERE m.org_id = o.org_id AND m.user_id = $1 AND m.left_at IS NULL
              AND (($3::boolean AND m.org_role = 'scout') OR ($4::boolean AND m.org_role = 'director'))
          )
       ORDER BY o.is_active DESC, o.application_deadline ASC, o.created_at DESC
       LIMIT 200`,
      [user.userId, hasRole(user, ROLES.PLATFORM_ADMIN), hasRole(user, ROLES.SCOUT), hasRole(user, ROLES.ACADEMY_ADMIN)]
    );
    return NextResponse.json({ success: true, opportunities: result.rows });
  } catch (error) {
    console.error('Opportunity list failed:', error);
    return NextResponse.json({ error: 'Could not load opportunities.' }, { status: 500 });
  }
}, { roles: [ROLES.ATHLETE, ROLES.SCOUT, ROLES.ACADEMY_ADMIN, ROLES.COACH, ROLES.PLATFORM_ADMIN] });

export const POST = withAuth(async (request, { user }) => {
  try {
    const parsed = CreateSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: 'Check the opportunity details.', details: parsed.error.flatten() }, { status: 400 });
    const data = parsed.data;
    if (data.applicationDeadline < new Date().toISOString().slice(0, 10)) {
      return NextResponse.json({ error: 'Application deadline must be today or later.' }, { status: 400 });
    }
    const organization = await ownedOrganization(user, data.orgId);
    if (data.orgId && !organization) return NextResponse.json({ error: 'You are not authorized to post for that organization.' }, { status: 403 });

    const result = await query(
      `INSERT INTO opportunities (
         posted_by, org_id, title, opp_type, description, location_country, location_city,
         min_trust_tier, required_positions, birth_year_min, birth_year_max, min_height_cm,
         requires_valid_passport, application_deadline
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       RETURNING opportunity_id, posted_by, org_id, title, opp_type, description, location_country,
                 location_city, min_trust_tier, required_positions, birth_year_min, birth_year_max,
                 min_height_cm, requires_valid_passport, application_deadline, is_active, created_at`,
      [user.userId, organization?.orgId || null, data.title, data.type, data.description, data.country,
        data.city || null, data.minTrustTier, data.requiredPositions, data.birthYearMin ?? null,
        data.birthYearMax ?? null, data.minHeightCm ?? null, data.requiresPassport, data.applicationDeadline]
    );
    const opportunity = result.rows[0];
    await query(
      `INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
       VALUES ($1, 'OPPORTUNITY_CREATED', 'opportunities', $2, $3)`,
      [user.userId, opportunity.opportunity_id, JSON.stringify({ title: opportunity.title, orgId: opportunity.org_id })]
    );
    return NextResponse.json({ success: true, opportunity }, { status: 201 });
  } catch (error) {
    console.error('Opportunity creation failed:', error);
    return NextResponse.json({ error: 'Could not create the opportunity.' }, { status: 500 });
  }
}, { roles: [ROLES.SCOUT, ROLES.ACADEMY_ADMIN, ROLES.PLATFORM_ADMIN] });

export const PATCH = withAuth(async (request, { user }) => {
  try {
    const parsed = UpdateSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: 'Check the opportunity changes.', details: parsed.error.flatten() }, { status: 400 });
    const { opportunityId, ...changes } = parsed.data;
    if (changes.applicationDeadline && changes.applicationDeadline < new Date().toISOString().slice(0, 10)) {
      return NextResponse.json({ error: 'Application deadline must be today or later.' }, { status: 400 });
    }

    const ownership = await query(
      `SELECT o.opportunity_id, o.posted_by, o.org_id, o.title, o.opp_type, o.description,
              o.location_country, o.location_city, o.min_trust_tier, o.required_positions,
              o.birth_year_min, o.birth_year_max, o.min_height_cm, o.requires_valid_passport,
              o.application_deadline, o.is_active
       FROM opportunities o
       WHERE o.opportunity_id = $1 AND (
         o.posted_by = $2 OR $3::boolean OR EXISTS (
           SELECT 1 FROM organization_members m WHERE m.org_id = o.org_id AND m.user_id = $2 AND m.left_at IS NULL
             AND (($4::boolean AND m.org_role = 'scout') OR ($5::boolean AND m.org_role = 'director'))
         )
       ) LIMIT 1`,
      [opportunityId, user.userId, hasRole(user, ROLES.PLATFORM_ADMIN), hasRole(user, ROLES.SCOUT), hasRole(user, ROLES.ACADEMY_ADMIN)]
    );
    const current = ownership.rows[0];
    if (!current) return NextResponse.json({ error: 'Opportunity not found or you cannot manage it.' }, { status: 404 });
    const nextBirthYearMin = changes.birthYearMin === undefined ? current.birth_year_min : changes.birthYearMin;
    const nextBirthYearMax = changes.birthYearMax === undefined ? current.birth_year_max : changes.birthYearMax;
    if (nextBirthYearMin && nextBirthYearMax && nextBirthYearMin > nextBirthYearMax) {
      return NextResponse.json({ error: 'Maximum birth year must be on or after the minimum.' }, { status: 400 });
    }

    const mapping = {
      title: ['title', 'title'], type: ['opp_type', 'type'], description: ['description', 'description'],
      country: ['location_country', 'country'], city: ['location_city', 'city'], minTrustTier: ['min_trust_tier', 'minTrustTier'],
      requiredPositions: ['required_positions', 'requiredPositions'], birthYearMin: ['birth_year_min', 'birthYearMin'],
      birthYearMax: ['birth_year_max', 'birthYearMax'], minHeightCm: ['min_height_cm', 'minHeightCm'],
      requiresPassport: ['requires_valid_passport', 'requiresPassport'], applicationDeadline: ['application_deadline', 'applicationDeadline'],
      isActive: ['is_active', 'isActive'],
    };
    const setParts = [];
    const values = [];
    for (const [inputKey, [column]] of Object.entries(mapping)) {
      if (Object.hasOwn(changes, inputKey)) {
        values.push(inputKey === 'country' ? changes[inputKey].toUpperCase() : changes[inputKey]);
        setParts.push(`${column} = $${values.length}`);
      }
    }
    const beforeState = Object.fromEntries(Object.keys(changes).map((key) => [key, current[mapping[key][0]]]));
    values.push(opportunityId);
    const result = await query(
      `UPDATE opportunities SET ${setParts.join(', ')}, updated_at = NOW()
       WHERE opportunity_id = $${values.length}
       RETURNING opportunity_id, posted_by, org_id, title, opp_type, description, location_country,
                 location_city, min_trust_tier, required_positions, birth_year_min, birth_year_max,
                 min_height_cm, requires_valid_passport, application_deadline, is_active, updated_at`,
      values
    );
    await query(
      `INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, before_state, after_state)
       VALUES ($1, 'OPPORTUNITY_UPDATED', 'opportunities', $2, $3, $4)`,
      [user.userId, opportunityId, JSON.stringify(beforeState), JSON.stringify(changes)]
    );
    return NextResponse.json({ success: true, opportunity: result.rows[0] });
  } catch (error) {
    console.error('Opportunity update failed:', error);
    return NextResponse.json({ error: 'Could not update the opportunity.' }, { status: 500 });
  }
}, { roles: [ROLES.SCOUT, ROLES.ACADEMY_ADMIN, ROLES.PLATFORM_ADMIN] });
