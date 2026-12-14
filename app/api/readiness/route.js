import { NextResponse } from 'next/server';
import { z } from 'zod';
import { withAuth, ROLES } from '../../../lib/rbac.js';
import { query } from '../../../lib/db.js';

export const dynamic = 'force-dynamic';

const ReadinessSchema = z.object({
  athleteId: z.string().uuid('athleteId must be a valid UUID'),
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'logDate must be YYYY-MM-DD').optional(),
  status: z.enum(['full_practice', 'limited_practice', 'rest_minor_injury', 'unavailable']),
  minutesPlayed: z.number().min(0).max(400).default(0),
  rpeLoadScore: z.number().min(1).max(10).optional(),
  sleepHours: z.number().min(0).max(24).optional(),
  notes: z.string().max(500).optional(),
});

/**
 * GET /api/readiness
 * Retrieves player readiness history and workload stats.
 */
export const GET = withAuth(async (request, { user }) => {
  try {
    const { searchParams } = new URL(request.url);
    const athleteId = searchParams.get('athleteId');
    const isAdmin = user.role === ROLES.PLATFORM_ADMIN || user.roles?.includes(ROLES.PLATFORM_ADMIN);

    if (athleteId) {
      const access = await query(
        `SELECT 1 FROM athlete_profiles ap WHERE ap.athlete_id = $1 AND ($3::boolean OR ap.user_id = $2 OR EXISTS (
           SELECT 1 FROM organization_members om WHERE om.org_id = ap.primary_org_id AND om.user_id = $2 AND om.left_at IS NULL
         )) LIMIT 1`,
        [athleteId, user.userId, Boolean(isAdmin)]
      );
      if (!access.rows[0]) return NextResponse.json({ error: 'Athlete readiness is not available to this account.' }, { status: 403 });
      const logs = await query(
        `SELECT prl.*, u.full_name AS coach_name
         FROM player_readiness_logs prl
         LEFT JOIN users u ON prl.coach_user_id = u.user_id
         WHERE prl.athlete_id = $1
         ORDER BY prl.log_date DESC
         LIMIT 30;`,
        [athleteId]
      );

      // Compute 7-day workload summary
      const weeklyMinutes = logs.rows
        .slice(0, 7)
        .reduce((sum, r) => sum + (parseInt(r.minutes_played, 10) || 0), 0);
      const isHighLoad = weeklyMinutes > 240;

      return NextResponse.json({
        success: true,
        logs: logs.rows,
        summary: {
          weeklyMinutes,
          isHighLoad,
          latestStatus: logs.rows[0]?.status || 'full_practice',
        },
      });
    }

    // Team-wide recent readiness for coach/academy
    if (!isAdmin && ![ROLES.COACH, ROLES.ACADEMY_ADMIN].some((role) => user.roles?.includes(role) || user.role === role)) {
      return NextResponse.json({ error: 'Team readiness is available to coaches and academy staff.' }, { status: 403 });
    }
    const teamLogs = await query(
      `SELECT DISTINCT ON (prl.athlete_id)
              prl.*, ap.public_slug, u.full_name AS athlete_name, ap.primary_position
       FROM player_readiness_logs prl
       JOIN athlete_profiles ap ON prl.athlete_id = ap.athlete_id
       JOIN users u ON ap.user_id = u.user_id
         WHERE ($1::boolean OR EXISTS (SELECT 1 FROM organization_members om WHERE om.org_id = ap.primary_org_id AND om.user_id = $2 AND om.left_at IS NULL))
         ORDER BY prl.athlete_id, prl.log_date DESC;`, [Boolean(isAdmin), user.userId]
    );

    return NextResponse.json({ success: true, teamReadiness: teamLogs.rows });
  } catch (err) {
    console.error('Readiness fetch error:', err);
    return NextResponse.json({ error: 'Failed to fetch readiness logs', details: err.message }, { status: 500 });
  }
});

/**
 * POST /api/readiness
 * Coach records daily readiness and training workload for an athlete.
 */
export const POST = withAuth(
  async (request, { user }) => {
    try {
      const body = await request.json();
      const parseResult = ReadinessSchema.safeParse(body);
      if (!parseResult.success) {
        return NextResponse.json({ error: 'Invalid readiness payload', details: parseResult.error.flatten() }, { status: 400 });
      }

      const { athleteId, logDate, status, minutesPlayed, rpeLoadScore, sleepHours, notes } = parseResult.data;
      const targetDate = logDate || new Date().toISOString().split('T')[0];

      const isAdmin = user.role === ROLES.PLATFORM_ADMIN || user.roles?.includes(ROLES.PLATFORM_ADMIN);
      const linked = await query(
        `SELECT 1 FROM athlete_profiles ap WHERE ap.athlete_id = $1 AND ($3::boolean OR EXISTS (
           SELECT 1 FROM organization_members om WHERE om.org_id = ap.primary_org_id AND om.user_id = $2 AND om.left_at IS NULL
         )) LIMIT 1`,
        [athleteId, user.userId, Boolean(isAdmin)]
      );
      if (!linked.rows[0]) return NextResponse.json({ error: 'You can only record readiness for athletes in your organization.' }, { status: 403 });

      const res = await query(
        `INSERT INTO player_readiness_logs (
           athlete_id, coach_user_id, log_date, status, minutes_played, rpe_load_score, sleep_hours, notes
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (athlete_id, log_date)
         DO UPDATE SET
           status = EXCLUDED.status,
           minutes_played = EXCLUDED.minutes_played,
           rpe_load_score = EXCLUDED.rpe_load_score,
           sleep_hours = EXCLUDED.sleep_hours,
           notes = EXCLUDED.notes
         RETURNING *;`,
        [athleteId, user.userId, targetDate, status, minutesPlayed, rpeLoadScore || null, sleepHours || null, notes || null]
      );

      return NextResponse.json({
        success: true,
        message: 'Daily player readiness successfully logged.',
        readiness: res.rows[0],
      });
    } catch (err) {
      console.error('Record readiness error:', err);
      return NextResponse.json({ error: 'Failed to record readiness', details: err.message }, { status: 500 });
    }
  },
  { roles: [ROLES.COACH, ROLES.ACADEMY_ADMIN, ROLES.PLATFORM_ADMIN] }
);
