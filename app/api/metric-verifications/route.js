import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';
import { withAuth, ROLES } from '../../../lib/rbac';

const REVIEWER_ROLES = [ROLES.COACH, ROLES.ACADEMY_ADMIN, ROLES.PLATFORM_ADMIN];
const METRICS = {
  height_cm: ['Height', 'cm'],
  weight_kg: ['Weight', 'kg'],
  wingspan_cm: ['Wingspan', 'cm'],
  standing_reach_cm: ['Standing reach', 'cm'],
};

export const GET = withAuth(async (_request, { user }) => {
  const isReviewer = REVIEWER_ROLES.some((role) => (user.roles || [user.role]).includes(role));
  const requests = isReviewer
    ? await query(
      `SELECT r.request_id, r.athlete_id, r.metric_key, r.submitted_value, r.unit,
              r.evidence_uri, r.status, r.reviewer_notes, r.requested_at, r.reviewed_at,
              u.full_name AS athlete_name, ap.primary_org_id, o.name AS organization_name
       FROM athlete_metric_verification_requests r
       JOIN athlete_profiles ap ON ap.athlete_id = r.athlete_id
       JOIN users u ON u.user_id = ap.user_id
       LEFT JOIN organizations o ON o.org_id = ap.primary_org_id
       WHERE r.status = 'pending' AND (
         $2::boolean OR EXISTS (
           SELECT 1 FROM organization_members om
           WHERE om.user_id = $1 AND om.org_id = ap.primary_org_id
             AND om.left_at IS NULL AND om.org_role IN ('director', 'head_coach', 'assistant_coach')
         )
       ) ORDER BY r.requested_at ASC LIMIT 200`,
      [user.userId, (user.roles || [user.role]).includes(ROLES.PLATFORM_ADMIN)]
    )
    : await query(
      `SELECT request_id, athlete_id, metric_key, submitted_value, unit, evidence_uri,
              status, reviewer_notes, requested_at, reviewed_at
       FROM athlete_metric_verification_requests
       WHERE athlete_id = (SELECT athlete_id FROM athlete_profiles WHERE user_id = $1)
       ORDER BY requested_at DESC LIMIT 100`,
      [user.userId]
    );
  return NextResponse.json({ requests: requests.rows, metrics: METRICS });
}, { roles: [...REVIEWER_ROLES, ROLES.ATHLETE] });

export const POST = withAuth(async (request, { user }) => {
  const body = await request.json();
  const metricKey = String(body.metricKey || '');
  const value = Number(body.value);
  const evidenceKey = String(body.evidenceKey || '');
  const profile = await query(`SELECT athlete_id FROM athlete_profiles WHERE user_id = $1 LIMIT 1`, [user.userId]);
  if (!profile.rowCount) return NextResponse.json({ error: 'Athlete profile not found.' }, { status: 404 });
  const athleteId = profile.rows[0].athlete_id;
  if (!METRICS[metricKey]) return NextResponse.json({ error: 'Choose a supported physical measurement.' }, { status: 400 });
  if (!Number.isFinite(value) || value <= 0 || value > 500) return NextResponse.json({ error: 'Enter a valid measurement.' }, { status: 400 });
  if (!evidenceKey.startsWith(`athletes/${athleteId}/metric-proof/`)) return NextResponse.json({ error: 'Upload evidence before submitting the request.' }, { status: 400 });

  try {
    const saved = await query(
      `INSERT INTO athlete_metric_verification_requests
         (athlete_id, metric_key, submitted_value, unit, evidence_uri)
       VALUES ($1, $2, $3, $4, $5) RETURNING request_id, metric_key, submitted_value, unit,
         evidence_uri, status, requested_at`,
      [athleteId, metricKey, value, METRICS[metricKey][1], evidenceKey]
    );
    return NextResponse.json({ request: saved.rows[0] }, { status: 201 });
  } catch (error) {
    if (error.code === '23505') return NextResponse.json({ error: 'A request for this measurement is already awaiting review.' }, { status: 409 });
    throw error;
  }
}, { roles: [ROLES.ATHLETE] });
