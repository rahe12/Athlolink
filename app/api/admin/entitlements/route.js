import { NextResponse } from 'next/server';
import { withAuth, ROLES } from '../../../../lib/rbac.js';
import { query } from '../../../../lib/db.js';

export const dynamic = 'force-dynamic';

const PLANS = ['scout_free', 'scout_pro', 'scout_vip_comp', 'athlete_l3_pass', 'academy_pilot', 'academy_pro'];

export const GET = withAuth(
  async () => {
    try {
      const res = await query(
        `SELECT e.entitlement_id, e.plan::text AS plan, e.is_active, e.is_vip_override,
                e.grant_reason, e.starts_at, e.expires_at, e.created_at,
                u.user_id, u.full_name, u.email
         FROM user_entitlements e
         JOIN users u ON u.user_id = e.user_id
         ORDER BY e.created_at DESC
         LIMIT 100;`
      );
      const plans = await query(
        `SELECT plan::text AS plan, COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE is_active)::int AS active
         FROM user_entitlements
         GROUP BY plan
         ORDER BY plan;`
      );
      return NextResponse.json({ success: true, entitlements: res.rows, summary: plans.rows, plans: PLANS });
    } catch (error) {
      return NextResponse.json({ error: 'Failed to load subscriptions', details: error.message }, { status: 500 });
    }
  },
  [ROLES.PLATFORM_ADMIN]
);

export const POST = withAuth(
  async (request, { user }) => {
    try {
      const body = await request.json();
      const { targetUserId, plan, grantReason, expiresAt } = body;
      if (!targetUserId || !PLANS.includes(plan)) {
        return NextResponse.json({ error: 'A user and a valid plan are required.' }, { status: 400 });
      }
      const res = await query(
        `INSERT INTO user_entitlements (
           user_id, plan, is_active, is_vip_override, granted_by_admin, grant_reason, expires_at
         ) VALUES ($1, $2, true, true, $3, $4, $5)
         RETURNING entitlement_id, plan::text AS plan, is_active;`,
        [targetUserId, plan, user.userId, grantReason || 'Granted from admin dashboard', expiresAt || null]
      );
      await query(
        `INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
         VALUES ($1, 'ENTITLEMENT_GRANTED', 'user_entitlements', $2, $3);`,
        [user.userId, targetUserId, JSON.stringify(res.rows[0])]
      );
      return NextResponse.json({ success: true, entitlement: res.rows[0] });
    } catch (error) {
      return NextResponse.json({ error: 'Failed to grant plan', details: error.message }, { status: 500 });
    }
  },
  [ROLES.PLATFORM_ADMIN]
);

export const PATCH = withAuth(
  async (request, { user }) => {
    try {
      const body = await request.json();
      const { entitlementId, isActive } = body;
      if (!entitlementId || typeof isActive !== 'boolean') {
        return NextResponse.json({ error: 'entitlementId and isActive are required.' }, { status: 400 });
      }
      const res = await query(
        `UPDATE user_entitlements
         SET is_active = $1, updated_at = NOW()
         WHERE entitlement_id = $2
         RETURNING entitlement_id, plan::text AS plan, is_active, user_id;`,
        [isActive, entitlementId]
      );
      if (res.rows.length === 0) {
        return NextResponse.json({ error: 'Subscription not found.' }, { status: 404 });
      }
      await query(
        `INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
         VALUES ($1, 'ENTITLEMENT_UPDATED', 'user_entitlements', $2, $3);`,
        [user.userId, res.rows[0].user_id, JSON.stringify(res.rows[0])]
      );
      return NextResponse.json({ success: true, entitlement: res.rows[0] });
    } catch (error) {
      return NextResponse.json({ error: 'Failed to update subscription', details: error.message }, { status: 500 });
    }
  },
  [ROLES.PLATFORM_ADMIN]
);
