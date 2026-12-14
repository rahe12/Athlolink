import { NextResponse } from 'next/server';
import { query } from '../../../../lib/db';
import { getPrivateDownloadUrl } from '../../../../lib/s3';
import { withAuth, ROLES } from '../../../../lib/rbac';

const REVIEWER_ROLES = [ROLES.COACH, ROLES.ACADEMY_ADMIN, ROLES.PLATFORM_ADMIN];
const PROFILE_FIELDS = {
  height_cm: ['height_cm', 'height_provenance'],
  weight_kg: ['weight_kg', null],
  wingspan_cm: ['wingspan_cm', 'wingspan_provenance'],
  standing_reach_cm: ['standing_reach_cm', null],
};

async function getRequest(requestId) {
  const result = await query(
    `SELECT r.*, ap.user_id AS athlete_user_id, ap.primary_org_id
     FROM athlete_metric_verification_requests r
     JOIN athlete_profiles ap ON ap.athlete_id = r.athlete_id
     WHERE r.request_id = $1 LIMIT 1`, [requestId]
  );
  return result.rows[0] || null;
}

async function canReview(user, item) {
  if (item.athlete_user_id === user.userId) return false;
  if ((user.roles || [user.role]).includes(ROLES.PLATFORM_ADMIN)) return true;
  if (!REVIEWER_ROLES.some((role) => (user.roles || [user.role]).includes(role))) return false;
  const membership = await query(
    `SELECT 1 FROM organization_members WHERE user_id = $1 AND org_id = $2
     AND left_at IS NULL AND org_role IN ('director', 'head_coach', 'assistant_coach') LIMIT 1`,
    [user.userId, item.primary_org_id]
  );
  return membership.rowCount > 0;
}

export const GET = withAuth(async (_request, { user, params }) => {
  const item = await getRequest(params.requestId);
  if (!item) return NextResponse.json({ error: 'Verification request not found.' }, { status: 404 });
  const owner = item.athlete_user_id === user.userId;
  if (!owner && !(await canReview(user, item))) return NextResponse.json({ error: 'Access denied.' }, { status: 403 });
  const url = await getPrivateDownloadUrl({ key: item.evidence_uri, expiresInSeconds: 300 });
  return NextResponse.json({ url, expiresIn: 300 });
}, { roles: [...REVIEWER_ROLES, ROLES.ATHLETE] });

export const PATCH = withAuth(async (request, { user, params }) => {
  const item = await getRequest(params.requestId);
  if (!item) return NextResponse.json({ error: 'Verification request not found.' }, { status: 404 });
  if (!(await canReview(user, item))) return NextResponse.json({ error: 'Only an authorized coach or academy reviewer may decide this request.' }, { status: 403 });
  if (item.status !== 'pending') return NextResponse.json({ error: 'This request has already been reviewed.' }, { status: 409 });
  const body = await request.json();
  if (!['verified', 'rejected'].includes(body.status)) return NextResponse.json({ error: 'Choose verified or rejected.' }, { status: 400 });
  const notes = String(body.reviewerNotes || '').trim().slice(0, 2000) || null;
  if (!notes || notes.length < 5) return NextResponse.json({ error: 'Add at least 5 characters explaining the review decision.' }, { status: 400 });
  const fields = PROFILE_FIELDS[item.metric_key];
  const profileChange = body.status === 'verified' && fields
    ? `profile_change AS (
         UPDATE athlete_profiles ap
         SET ${fields[0]} = c.submitted_value${fields[1] ? `, ${fields[1]} = 'academy_endorsed'` : ''}
         FROM changed c WHERE ap.athlete_id = c.athlete_id
         RETURNING ap.athlete_id, ap.user_id
       ),`
    : `profile_change AS (SELECT NULL::uuid AS athlete_id, NULL::uuid AS user_id),`;
  const saved = await query(
    `WITH changed AS (
       UPDATE athlete_metric_verification_requests
       SET status = $2, reviewer_user_id = $3, reviewer_notes = $4,
           reviewed_at = NOW(), updated_at = NOW()
       WHERE request_id = $1 AND status = 'pending'
       RETURNING request_id, athlete_id, metric_key, submitted_value, unit, status
     ), ${profileChange} audit AS (
       INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
       SELECT $3, 'ATHLETE_METRIC_' || upper(c.status), 'athlete_metric_verification_requests', c.request_id,
              jsonb_build_object('athlete_id', c.athlete_id, 'metric_key', c.metric_key,
                'submitted_value', c.submitted_value, 'unit', c.unit, 'status', c.status,
                'reviewer_notes', $4)
       FROM changed c RETURNING log_id
     ), notice AS (
       INSERT INTO notifications (user_id, title, message, type, link)
       SELECT ap.user_id, 'Measurement evidence reviewed',
              'Your ' || replace(c.metric_key, '_', ' ') || ' request was marked ' || c.status || '. Reviewer note: ' || $4,
              'verification', '/dashboard'
       FROM changed c JOIN athlete_profiles ap ON ap.athlete_id = c.athlete_id
       RETURNING notification_id
     )
     SELECT request_id, status FROM changed`,
    [params.requestId, body.status, user.userId, notes]
  );
  if (!saved.rowCount) return NextResponse.json({ error: 'This request has already been reviewed.' }, { status: 409 });
  return NextResponse.json({ request: saved.rows[0] });
}, { roles: REVIEWER_ROLES });
