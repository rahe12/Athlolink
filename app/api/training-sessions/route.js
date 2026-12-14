import { NextResponse } from 'next/server';
import { z } from 'zod';
import { withAuth, ROLES } from '../../../lib/rbac.js';
import { query } from '../../../lib/db.js';

export const dynamic = 'force-dynamic';

const TrainingSessionSchema = z.object({
  sessionDate: z.string().min(1, 'sessionDate is required'),
  drillFocus: z.string().min(1, 'drillFocus is required').max(120),
  durationMinutes: z.union([z.number(), z.string()]).transform((val) => parseInt(String(val), 10)).pipe(z.number().positive()),
  intensity: z.string().default('High'),
  coachNotes: z.string().optional().default(''),
});

/**
 * GET /api/training-sessions
 * Fetches real training sessions from Neon.
 */
export const GET = withAuth(async (request, { user }) => {
  try {
    const res = await query(
      `SELECT ts.session_id, ts.session_date AS date, ts.drill_focus AS drill,
              ts.duration_minutes AS duration, ts.intensity, ts.coach_notes AS notes,
              u.full_name AS coach_name
       FROM training_sessions ts
       LEFT JOIN users u ON ts.coach_user_id = u.user_id
       WHERE ($2::boolean = TRUE)
          OR ts.coach_user_id = $1
          OR ts.org_id IN (SELECT org_id FROM organization_members WHERE user_id = $1 AND left_at IS NULL)
       ORDER BY ts.session_date DESC
       LIMIT 50;`
      , [user.userId, user.role === ROLES.PLATFORM_ADMIN]
    );
    return NextResponse.json({ success: true, sessions: res.rows });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to fetch sessions', details: err.message }, { status: 500 });
  }
}, { roles: [ROLES.COACH, ROLES.ACADEMY_ADMIN, ROLES.PLATFORM_ADMIN] });

/**
 * POST /api/training-sessions
 * Logs a new training session in the database.
 */
export const POST = withAuth(
  async (request, { user }) => {
    try {
      const body = await request.json();
      const parseResult = TrainingSessionSchema.safeParse(body);

      if (!parseResult.success) {
        return NextResponse.json(
          { error: 'Invalid training session payload', details: parseResult.error.flatten() },
          { status: 400 }
        );
      }

      const { sessionDate, drillFocus, durationMinutes, intensity, coachNotes } = parseResult.data;

      // Find user org
      const orgRes = await query(
        `SELECT org_id FROM organization_members WHERE user_id = $1 AND left_at IS NULL ORDER BY joined_at DESC LIMIT 1;`,
        [user.userId]
      );
      const orgId = orgRes.rows[0]?.org_id || null;

      const insertRes = await query(
        `INSERT INTO training_sessions (org_id, coach_user_id, session_date, drill_focus, duration_minutes, intensity, coach_notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING session_id, session_date, drill_focus, duration_minutes, intensity, coach_notes, created_at;`,
        [orgId, user.userId, sessionDate, drillFocus, parseInt(durationMinutes, 10), intensity, coachNotes]
      );

      // Log in system_audit_logs
      await query(
        `INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
         VALUES ($1, 'TRAINING_SESSION_LOGGED', 'training_sessions', $2, $3);`,
        [user.userId, insertRes.rows[0].session_id, JSON.stringify(insertRes.rows[0])]
      );

      return NextResponse.json({
        success: true,
        message: 'Training session recorded successfully',
        session: insertRes.rows[0],
      });
    } catch (err) {
      console.error('Error logging training session:', err);
      return NextResponse.json({ error: 'Failed to record session', details: err.message }, { status: 500 });
    }
  },
  { roles: [ROLES.COACH, ROLES.ACADEMY_ADMIN, ROLES.PLATFORM_ADMIN] }
);
