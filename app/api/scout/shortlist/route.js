import { NextResponse } from 'next/server';
import { z } from 'zod';
import { withAuth, ROLES } from '../../../../lib/rbac.js';
import { query } from '../../../../lib/db.js';

export const dynamic = 'force-dynamic';

const ShortlistSchema = z.object({
  athleteId: z.string().uuid('athleteId must be a valid UUID'),
  stage: z.enum(['assigned', 'discovery', 'shortlisted', 'film_reviewed', 'coach_contacted', 'trial_invited']),
  notes: z.string().optional(),
});

/**
 * POST /api/scout/shortlist
 * Upserts candidate pipeline stage in Neon database.
 */
export const POST = withAuth(
  async (request, { user }) => {
    try {
      const body = await request.json();
      const parseResult = ShortlistSchema.safeParse(body);

      if (!parseResult.success) {
        return NextResponse.json(
          { error: 'Invalid shortlist payload', details: parseResult.error.flatten() },
          { status: 400 }
        );
      }

      const { athleteId, stage, notes } = parseResult.data;

      const res = await query(
        `INSERT INTO scout_shortlists (scout_user_id, athlete_id, stage, notes, updated_at)
         VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT (scout_user_id, athlete_id) DO UPDATE SET
           stage = EXCLUDED.stage,
           notes = COALESCE(EXCLUDED.notes, scout_shortlists.notes),
           updated_at = NOW()
         RETURNING shortlist_id, athlete_id, stage, notes, updated_at;`,
        [user.userId, athleteId, stage, notes || null]
      );

      // Audit log
      await query(
        `INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
         VALUES ($1, 'SCOUT_STAGE_UPDATED', 'scout_shortlists', $2, $3);`,
        [user.userId, res.rows[0].shortlist_id, JSON.stringify(res.rows[0])]
      );

      return NextResponse.json({
        success: true,
        message: `Athlete moved to ${stage}`,
        shortlist: res.rows[0],
      });
    } catch (err) {
      console.error('Error updating shortlist:', err);
      return NextResponse.json({ error: 'Failed to update shortlist', details: err.message }, { status: 500 });
    }
  },
  { roles: [ROLES.SCOUT, ROLES.PLATFORM_ADMIN] }
);
