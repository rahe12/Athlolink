import { NextResponse } from 'next/server';
import { z } from 'zod';
import { withAuth, ROLES } from '../../../../lib/rbac.js';
import { query } from '../../../../lib/db.js';
import { canManageAthlete } from '../../../../lib/athleteAccess.js';

export const dynamic = 'force-dynamic';

const BulkEndorseSchema = z.object({
  athleteIds: z.array(z.string().uuid()).min(1).max(100),
  endorsementQuote: z.string().trim().min(5).max(400),
});

export const POST = withAuth(async (request, { user }) => {
  try {
    const parsed = BulkEndorseSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: 'Select athletes and enter an endorsement note of at least 5 characters.', details: parsed.error.flatten() }, { status: 400 });
    const athleteIds = [...new Set(parsed.data.athleteIds)];
    if (athleteIds.length !== parsed.data.athleteIds.length) return NextResponse.json({ error: 'Each athlete can only be selected once.' }, { status: 400 });
    if (user.role !== ROLES.PLATFORM_ADMIN) {
      for (const athleteId of athleteIds) {
        if (!await canManageAthlete(user, athleteId)) return NextResponse.json({ error: 'You can only endorse athletes in an organization where you are an active coach or director.' }, { status: 403 });
      }
    }
    const eligible = await query(
      `SELECT ap.athlete_id FROM athlete_profiles ap
       WHERE ap.athlete_id = ANY($1::uuid[])
         AND EXISTS (SELECT 1 FROM athlete_season_stats s WHERE s.athlete_id = ap.athlete_id)`,
      [athleteIds]
    );
    if (eligible.rowCount !== athleteIds.length) return NextResponse.json({ error: 'Every selected athlete must have at least one saved season-stat record.' }, { status: 409 });

    const quote = parsed.data.endorsementQuote;
    const result = await query(
      `WITH changed AS (
         UPDATE athlete_profiles ap
         SET current_trust_tier = CASE WHEN ap.current_trust_tier IN ('L0','L1','L3','L4') THEN 'L2'::trust_tier ELSE ap.current_trust_tier END,
             coach_endorser_id = $2, coach_endorsement_quote = $3,
             tier_updated_at = NOW(), updated_at = NOW()
         WHERE ap.athlete_id = ANY($1::uuid[])
           AND EXISTS (SELECT 1 FROM athlete_season_stats s WHERE s.athlete_id = ap.athlete_id)
         RETURNING ap.athlete_id, ap.user_id, ap.current_trust_tier, ap.public_slug
       ), audit AS (
         INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
         SELECT $2, 'BULK_ATHLETE_ENDORSED', 'athlete_profiles', athlete_id,
           jsonb_build_object('current_trust_tier', current_trust_tier, 'review_notes', $3)
         FROM changed RETURNING log_id
       ), notice AS (
         INSERT INTO notifications (user_id, title, message, type, link)
         SELECT user_id, 'Season statistics endorsed', 'A coach reviewed and endorsed your saved season statistics. Review note: ' || $3, 'endorsement', '/dashboard'
         FROM changed RETURNING notification_id
       ) SELECT athlete_id, current_trust_tier FROM changed`,
      [athleteIds, user.userId, quote]
    );
    return NextResponse.json({ success: true, message: `Successfully endorsed ${result.rowCount} athlete(s) to L2.`, endorsed: result.rows });
  } catch (error) {
    console.error('Bulk endorsement error:', error);
    return NextResponse.json({ error: 'Failed to process bulk endorsement', details: error.message }, { status: 500 });
  }
}, { roles: [ROLES.COACH, ROLES.ACADEMY_ADMIN, ROLES.PLATFORM_ADMIN] });
