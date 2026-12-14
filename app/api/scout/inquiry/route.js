import { NextResponse } from 'next/server';
import { z } from 'zod';
import { hasRole, withAuth, ROLES } from '../../../../lib/rbac.js';
import { query } from '../../../../lib/db.js';

export const dynamic = 'force-dynamic';

const InquirySchema = z.object({
  athleteId: z.string().uuid('athleteId must be a valid UUID'),
  subject: z.string().min(1, 'subject is required').max(180),
  message: z.string().min(1, 'message is required'),
});

/**
 * GET /api/scout/inquiry
 * Fetches inquiries based on user role (scout, coach, academy_admin, athlete, or admin).
 */
export const GET = withAuth(async (request, { user }) => {
  try {
    const isAdmin = hasRole(user, ROLES.PLATFORM_ADMIN);
    const isScout = hasRole(user, ROLES.SCOUT);
    const isCoach = hasRole(user, ROLES.COACH);
    const isAcademyAdmin = hasRole(user, ROLES.ACADEMY_ADMIN);

    let sql = '';
    let params = [];

    if (isAdmin) {
      sql = `
        SELECT si.inquiry_id, si.scout_user_id, si.athlete_id, si.subject, si.message, si.status, si.created_at,
               su.full_name AS scout_name, su.email AS scout_email,
               au.full_name AS athlete_name, ap.public_slug AS athlete_slug, ap.primary_position
        FROM scout_inquiries si
        JOIN users su ON si.scout_user_id = su.user_id
        JOIN athlete_profiles ap ON si.athlete_id = ap.athlete_id
        JOIN users au ON ap.user_id = au.user_id
        ORDER BY si.created_at DESC
        LIMIT 50;
      `;
    } else if (isScout) {
      sql = `
        SELECT si.inquiry_id, si.scout_user_id, si.athlete_id, si.subject, si.message, si.status, si.created_at,
               au.full_name AS athlete_name, ap.public_slug AS athlete_slug, ap.primary_position,
               o.name AS organization_name
        FROM scout_inquiries si
        JOIN athlete_profiles ap ON si.athlete_id = ap.athlete_id
        JOIN users au ON ap.user_id = au.user_id
        LEFT JOIN organizations o ON ap.primary_org_id = o.org_id
        WHERE si.scout_user_id = $1
        ORDER BY si.created_at DESC;
      `;
      params = [user.userId];
    } else if (isCoach || isAcademyAdmin) {
      sql = `
        SELECT si.inquiry_id, si.scout_user_id, si.athlete_id, si.subject, si.message, si.status, si.created_at,
               su.full_name AS scout_name, su.email AS scout_email,
               au.full_name AS athlete_name, ap.public_slug AS athlete_slug, ap.primary_position
        FROM scout_inquiries si
        JOIN users su ON si.scout_user_id = su.user_id
        JOIN athlete_profiles ap ON si.athlete_id = ap.athlete_id
        JOIN users au ON ap.user_id = au.user_id
        WHERE ap.user_id = $1 OR EXISTS (
          SELECT 1 FROM organization_members m
          WHERE m.user_id = $1 AND m.org_id = ap.primary_org_id AND m.left_at IS NULL
            AND (($2::boolean AND m.org_role IN ('head_coach', 'assistant_coach', 'director'))
              OR ($3::boolean AND m.org_role = 'director'))
        )
        ORDER BY si.created_at DESC;
      `;
      params = [user.userId, isCoach, isAcademyAdmin];
    } else {
      // Athlete
      sql = `
        SELECT si.inquiry_id, si.scout_user_id, si.athlete_id, si.subject, si.message, si.status, si.created_at,
               su.full_name AS scout_name, su.email AS scout_email
        FROM scout_inquiries si
        JOIN users su ON si.scout_user_id = su.user_id
        JOIN athlete_profiles ap ON si.athlete_id = ap.athlete_id
        WHERE ap.user_id = $1
        ORDER BY si.created_at DESC;
      `;
      params = [user.userId];
    }

    const res = await query(sql, params);
    return NextResponse.json({ success: true, inquiries: res.rows });
  } catch (err) {
    console.error('Fetch inquiries error:', err);
    return NextResponse.json({ error: 'Failed to fetch scout inquiries', details: err.message }, { status: 500 });
  }
});

/**
 * POST /api/scout/inquiry
 * Records an official scouting inquiry for an athlete.
 */
export const POST = withAuth(
  async (request, { user }) => {
    try {
      const body = await request.json();
      const parseResult = InquirySchema.safeParse(body);

      if (!parseResult.success) {
        return NextResponse.json(
          { error: 'Invalid inquiry payload', details: parseResult.error.flatten() },
          { status: 400 }
        );
      }

      const { athleteId, subject, message } = parseResult.data;

      // 1. Verify target athlete exists
      const athleteCheck = await query(
        `SELECT ap.athlete_id, ap.user_id, ap.public_slug, u.full_name, u.email
         FROM athlete_profiles ap
         JOIN users u ON ap.user_id = u.user_id
         WHERE ap.athlete_id = $1
         LIMIT 1;`,
        [athleteId]
      );

      if (athleteCheck.rows.length === 0) {
        return NextResponse.json({ error: 'Target athlete not found' }, { status: 404 });
      }

      const athlete = athleteCheck.rows[0];

      // 2. Insert inquiry into database
      const res = await query(
        `INSERT INTO scout_inquiries (scout_user_id, athlete_id, subject, message, status, created_at)
         VALUES ($1, $2, $3, $4, 'dispatched', NOW())
         RETURNING inquiry_id, scout_user_id, athlete_id, subject, message, status, created_at;`,
        [user.userId, athleteId, subject.trim(), message.trim()]
      );

      const inquiry = res.rows[0];

      // 3. Notify athlete
      await query(
        `INSERT INTO notifications (user_id, title, message, type, link)
         VALUES ($1, 'Official Scout Inquiry', $2, 'scout', '/dashboard');`,
        [athlete.user_id, `A verified scout dispatched an inquiry regarding your profile: "${subject.trim()}".`]
      );

      // 4. Log audit event
      await query(
        `INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
         VALUES ($1, 'SCOUT_INQUIRY_SENT', 'scout_inquiries', $2, $3);`,
        [user.userId, inquiry.inquiry_id, JSON.stringify({ athleteId, subject, recipient: athlete.email })]
      );

      return NextResponse.json({
        success: true,
        message: `Inquiry successfully dispatched to ${athlete.full_name}'s representation.`,
        inquiry,
      });
    } catch (err) {
      console.error('Scout inquiry error:', err);
      return NextResponse.json(
        { error: 'Failed to record scout inquiry', details: err.message },
        { status: 500 }
      );
    }
  },
  { roles: [ROLES.SCOUT, ROLES.PLATFORM_ADMIN] }
);

/**
 * PATCH /api/scout/inquiry
 * Updates inquiry status (e.g. 'reviewed', 'trial_invited', 'responded').
 */
export const PATCH = withAuth(async (request, { user }) => {
  try {
    const body = await request.json();
    const { inquiryId, status } = body;

    const validStatuses = ['dispatched', 'reviewed', 'trial_invited', 'responded', 'declined'];
    if (!inquiryId || !validStatuses.includes(status)) {
      return NextResponse.json({ error: 'Valid inquiryId and status are required' }, { status: 400 });
    }

    const isAdmin = hasRole(user, ROLES.PLATFORM_ADMIN);
    const isScout = hasRole(user, ROLES.SCOUT);
    const isCoach = hasRole(user, ROLES.COACH);
    const isAcademyAdmin = hasRole(user, ROLES.ACADEMY_ADMIN);
    const res = await query(
      `UPDATE scout_inquiries si
       SET status = $1
       FROM athlete_profiles ap
       WHERE si.inquiry_id = $2 AND ap.athlete_id = si.athlete_id AND (
         $3::boolean OR ($4::boolean AND si.scout_user_id = $5) OR (
           ($6::boolean OR $7::boolean) AND EXISTS (
             SELECT 1 FROM organization_members m
             WHERE m.user_id = $5 AND m.org_id = ap.primary_org_id AND m.left_at IS NULL
               AND (($6::boolean AND m.org_role IN ('head_coach', 'assistant_coach', 'director'))
                 OR ($7::boolean AND m.org_role = 'director'))
           )
         )
       )
       RETURNING si.inquiry_id, si.status, ap.user_id AS athlete_user_id;`,
      [status, inquiryId, isAdmin, isScout, user.userId, isCoach, isAcademyAdmin]
    );

    if (res.rows.length === 0) {
      return NextResponse.json({ error: 'Inquiry not found' }, { status: 404 });
    }

    const inquiry = res.rows[0];
    await query(
      `INSERT INTO notifications (user_id, title, message, type, link)
       VALUES ($1, 'Scout inquiry updated', $2, 'scout', '/dashboard')`,
      [inquiry.athlete_user_id, `A scout inquiry status changed to ${status.replaceAll('_', ' ')}.`]
    );
    await query(
      `INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
       VALUES ($1, 'SCOUT_INQUIRY_STATUS_UPDATED', 'scout_inquiries', $2, $3)`,
      [user.userId, inquiry.inquiry_id, JSON.stringify({ status })]
    );
    return NextResponse.json({ success: true, inquiry: { inquiry_id: inquiry.inquiry_id, status: inquiry.status } });
  } catch (err) {
    console.error('Update inquiry status error:', err);
    return NextResponse.json({ error: 'Failed to update inquiry status', details: err.message }, { status: 500 });
  }
}, { roles: [ROLES.SCOUT, ROLES.PLATFORM_ADMIN, ROLES.COACH, ROLES.ACADEMY_ADMIN] });
