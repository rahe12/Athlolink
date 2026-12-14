import { NextResponse } from 'next/server';
import { z } from 'zod';
import { withAuth, ROLES } from '../../../lib/rbac.js';
import { query } from '../../../lib/db.js';

export const dynamic = 'force-dynamic';

const GoalSchema = z.object({
  athleteId: z.string().uuid('athleteId must be a valid UUID'),
  metricName: z.string().min(1).max(100),
  category: z.enum(['shooting', 'athleticism', 'defense', 'tactical']).default('shooting'),
  currentValue: z.number(),
  targetValue: z.number(),
  unit: z.string().max(20).default('%'),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  coachFeedback: z.string().max(500).optional(),
});

/**
 * GET /api/player-goals
 */
export const GET = withAuth(async (request, { user }) => {
  try {
    const { searchParams } = new URL(request.url);
    const athleteId = searchParams.get('athleteId');

    const isAdmin = user.role === ROLES.PLATFORM_ADMIN || user.roles?.includes(ROLES.PLATFORM_ADMIN);
    let sql = `
      SELECT pdg.*, u.full_name AS coach_name, ap.public_slug, au.full_name AS athlete_name
      FROM player_development_goals pdg
      LEFT JOIN users u ON pdg.coach_user_id = u.user_id
      JOIN athlete_profiles ap ON pdg.athlete_id = ap.athlete_id
      JOIN users au ON ap.user_id = au.user_id
    `;
    sql += ` WHERE ($1::boolean OR au.user_id = $2 OR EXISTS (
        SELECT 1 FROM organization_members om WHERE om.user_id = $2 AND om.org_id = ap.primary_org_id AND om.left_at IS NULL
      )) AND ($3::uuid IS NULL OR pdg.athlete_id = $3)
      ORDER BY pdg.status ASC, pdg.created_at DESC LIMIT 100;`;
    const params = [Boolean(isAdmin), user.userId, athleteId || null];

    const res = await query(sql, params);
    return NextResponse.json({ success: true, goals: res.rows });
  } catch (err) {
    console.error('Goals fetch error:', err);
    return NextResponse.json({ error: 'Failed to fetch player goals', details: err.message }, { status: 500 });
  }
});

/**
 * POST /api/player-goals
 */
export const POST = withAuth(
  async (request, { user }) => {
    try {
      const body = await request.json();
      const parseResult = GoalSchema.safeParse(body);
      if (!parseResult.success) {
        return NextResponse.json({ error: 'Invalid goal payload', details: parseResult.error.flatten() }, { status: 400 });
      }

      const { athleteId, metricName, category, currentValue, targetValue, unit, deadline, coachFeedback } = parseResult.data;

      const isAdmin = user.role === ROLES.PLATFORM_ADMIN || user.roles?.includes(ROLES.PLATFORM_ADMIN);
      const linked = await query(
        `SELECT 1 FROM athlete_profiles ap WHERE ap.athlete_id = $1 AND ($3::boolean OR EXISTS (
           SELECT 1 FROM organization_members om WHERE om.org_id = ap.primary_org_id AND om.user_id = $2 AND om.left_at IS NULL
         )) LIMIT 1`,
        [athleteId, user.userId, Boolean(isAdmin)]
      );
      if (!linked.rows[0]) return NextResponse.json({ error: 'You can only set goals for athletes in your organization.' }, { status: 403 });

      const res = await query(
        `INSERT INTO player_development_goals (
           athlete_id, coach_user_id, metric_name, category, current_value, target_value, unit, deadline, coach_feedback
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *;`,
        [athleteId, user.userId, metricName, category, currentValue, targetValue, unit, deadline || null, coachFeedback || null]
      );

      return NextResponse.json({
        success: true,
        message: 'Development goal set successfully.',
        goal: res.rows[0],
      });
    } catch (err) {
      console.error('Create goal error:', err);
      return NextResponse.json({ error: 'Failed to create goal', details: err.message }, { status: 500 });
    }
  },
  { roles: [ROLES.COACH, ROLES.ACADEMY_ADMIN, ROLES.PLATFORM_ADMIN] }
);

/**
 * PATCH /api/player-goals
 */
export const PATCH = withAuth(
  async (request, { user }) => {
    try {
      const body = await request.json();
      const { goalId, currentValue, status, coachFeedback } = body;

      if (!goalId) {
        return NextResponse.json({ error: 'goalId is required' }, { status: 400 });
      }

      const isAdmin = user.role === ROLES.PLATFORM_ADMIN || user.roles?.includes(ROLES.PLATFORM_ADMIN);
      const access = await query(
        `SELECT 1 FROM player_development_goals g JOIN athlete_profiles ap ON ap.athlete_id = g.athlete_id
         WHERE g.goal_id = $1 AND ($3::boolean OR EXISTS (
           SELECT 1 FROM organization_members om WHERE om.org_id = ap.primary_org_id AND om.user_id = $2 AND om.left_at IS NULL
         )) LIMIT 1`,
        [goalId, user.userId, Boolean(isAdmin)]
      );
      if (!access.rows[0]) return NextResponse.json({ error: 'Goal not found or not in your organization.' }, { status: 404 });

      const updates = [];
      const values = [];

      if (currentValue !== undefined) {
        values.push(currentValue);
        updates.push(`current_value = $${values.length}`);
      }
      if (status && ['in_progress', 'achieved', 'needs_focus'].includes(status)) {
        values.push(status);
        updates.push(`status = $${values.length}`);
      }
      if (coachFeedback !== undefined) {
        values.push(coachFeedback);
        updates.push(`coach_feedback = $${values.length}`);
      }

      if (updates.length === 0) return NextResponse.json({ error: 'No valid goal changes were provided.' }, { status: 400 });
      values.push(goalId);
      const sql = `UPDATE player_development_goals SET ${updates.join(', ')}, updated_at = NOW() WHERE goal_id = $${values.length} RETURNING *;`;

      const res = await query(sql, values);
      if (res.rows.length === 0) {
        return NextResponse.json({ error: 'Goal not found' }, { status: 404 });
      }

      return NextResponse.json({ success: true, goal: res.rows[0] });
    } catch (err) {
      console.error('Update goal error:', err);
      return NextResponse.json({ error: 'Failed to update goal', details: err.message }, { status: 500 });
    }
  },
  { roles: [ROLES.COACH, ROLES.ACADEMY_ADMIN, ROLES.PLATFORM_ADMIN] }
);
