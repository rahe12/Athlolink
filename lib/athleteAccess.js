import { query } from './db';
import { ROLES } from './rbac';

export async function canManageAthlete(user, athleteId) {
  const roles = new Set([...(user.roles || []), user.role].filter(Boolean));
  if (roles.has(ROLES.PLATFORM_ADMIN)) return true;
  const profile = await query(`SELECT user_id, primary_org_id FROM athlete_profiles WHERE athlete_id = $1 LIMIT 1`, [athleteId]);
  const athlete = profile.rows[0];
  if (!athlete) return false;
  if (roles.has(ROLES.ATHLETE)) return athlete.user_id === user.userId;
  if (!roles.has(ROLES.COACH) && !roles.has(ROLES.ACADEMY_ADMIN)) return false;
  if (!athlete.primary_org_id) return false;
  const membership = await query(
    `SELECT 1 FROM organization_members
     WHERE user_id = $1 AND org_id = $2 AND left_at IS NULL
       AND org_role IN ('director', 'head_coach', 'assistant_coach') LIMIT 1`,
    [user.userId, athlete.primary_org_id]
  );
  return membership.rowCount > 0;
}
