import { NextResponse } from 'next/server';
import { z } from 'zod';
import { withAuth, ROLES } from '../../../../lib/rbac.js';
import { query } from '../../../../lib/db.js';
import { canManageAthlete } from '../../../../lib/athleteAccess.js';

export const dynamic = 'force-dynamic';

const EndorseSchema = z.object({
  athleteId: z.string().uuid('athleteId must be a valid UUID'),
  notes: z.string().optional(),
});

/**
 * POST /api/coach/endorse
 * Coach certifies athlete season stats and upgrades tier to L2 (Endorsed).
 */
export const POST = withAuth(
  async (request, { user }) => {
    try {
      const body = await request.json();
      const parseResult = EndorseSchema.safeParse(body);

      if (!parseResult.success) {
        return NextResponse.json(
          { error: 'Invalid endorsement payload', details: parseResult.error.flatten() },
          { status: 400 }
        );
      }

      const { athleteId, notes } = parseResult.data;
      const reviewNotes = String(notes || '').trim();
      if (reviewNotes.length < 5 || reviewNotes.length > 1000) {
        return NextResponse.json({ error: 'Add a review note of at least 5 characters before endorsing stats.' }, { status: 400 });
      }

      // Check athlete existence
      const athleteRes = await query(
        `SELECT ap.athlete_id, ap.current_trust_tier, u.full_name
         FROM athlete_profiles ap
         JOIN users u ON ap.user_id = u.user_id
         WHERE ap.athlete_id = $1
         LIMIT 1;`,
        [athleteId]
      );

      if (athleteRes.rows.length === 0) {
        return NextResponse.json({ error: 'Athlete profile not found' }, { status: 404 });
      }

      if (user.role !== ROLES.PLATFORM_ADMIN && !(await canManageAthlete(user, athleteId))) return NextResponse.json({ error: 'You can only endorse athletes in an organization where you are an active coach or director.' }, { status: 403 });

      const statsRes = await query(`SELECT 1 FROM athlete_season_stats WHERE athlete_id = $1 LIMIT 1`, [athleteId]);
      if (!statsRes.rowCount) return NextResponse.json({ error: 'Add at least one season-stat record before endorsing this athlete.' }, { status: 409 });

      const athlete = athleteRes.rows[0];

      // Update trust tier to L2 if currently below L2
      const updatedRes = await query(
        `WITH changed AS (
           UPDATE athlete_profiles
           SET current_trust_tier = CASE WHEN current_trust_tier IN ('L0', 'L1', 'L3', 'L4') THEN 'L2'::trust_tier ELSE current_trust_tier END,
               coach_endorser_id = $2, coach_endorsement_quote = $3,
               tier_updated_at = NOW(), updated_at = NOW()
           WHERE athlete_id = $1 AND EXISTS (SELECT 1 FROM athlete_season_stats WHERE athlete_id = $1)
           RETURNING athlete_id, user_id, current_trust_tier
         ), audit AS (
           INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
           SELECT $2, 'COACH_STATS_ENDORSED', 'athlete_profiles', athlete_id,
             jsonb_build_object('current_trust_tier', current_trust_tier, 'review_notes', $3)
           FROM changed RETURNING log_id
         ), notice AS (
           INSERT INTO notifications (user_id, title, message, type, link)
           SELECT user_id, 'Season statistics endorsed', 'A coach reviewed and endorsed your saved season statistics. Review note: ' || $3, 'endorsement', '/dashboard'
           FROM changed RETURNING notification_id
         ) SELECT athlete_id, current_trust_tier FROM changed`,
        [athleteId, user.userId, reviewNotes]
      );
      if (!updatedRes.rowCount) return NextResponse.json({ error: 'Stats are missing or the endorsement could not be saved.' }, { status: 409 });

      const updatedAthlete = updatedRes.rows[0];

      return NextResponse.json({
        success: true,
        message: `Athlete ${athlete.full_name} endorsed. Trust level upgraded to ${updatedAthlete.current_trust_tier}.`,
        athlete: updatedAthlete,
      });
    } catch (err) {
      console.error('Coach endorsement error:', err);
      return NextResponse.json(
        { error: 'Failed to endorse athlete', details: err.message },
        { status: 500 }
      );
    }
  },
  { roles: [ROLES.COACH, ROLES.ACADEMY_ADMIN, ROLES.PLATFORM_ADMIN] }
);
