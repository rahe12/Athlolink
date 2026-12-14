import { NextResponse } from 'next/server';
import { withAuth, ROLES } from '../../../../lib/rbac.js';
import { query } from '../../../../lib/db.js';
import { hashPassword } from '../../../../lib/auth.js';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

const VALID_ROLES = ['athlete', 'coach', 'academy_admin', 'scout', 'platform_admin'];

function normalizeRoles(row) {
  const fromJunction = Array.isArray(row.roles) ? row.roles.filter(Boolean) : [];
  if (fromJunction.length === 0 && row.role) return [row.role];
  if (row.role && !fromJunction.includes(row.role)) return [row.role, ...fromJunction];
  return fromJunction;
}

async function writeAudit(actorId, action, targetId, afterState) {
  await query(
    `INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
     VALUES ($1, $2, 'users', $3, $4);`,
    [actorId, action, targetId, JSON.stringify(afterState)]
  );
}

/**
 * GET /api/admin/users
 * Lists accounts with every role stored in user_roles.
 */
export const GET = withAuth(
  async (request) => {
    try {
      const { searchParams } = new URL(request.url);
      const roleFilter = searchParams.get('role');
      const search = searchParams.get('q');
      const statusFilter = searchParams.get('status');

      const conditions = [];
      const values = [];

      if (roleFilter && roleFilter !== 'all' && VALID_ROLES.includes(roleFilter)) {
        values.push(roleFilter);
        conditions.push(`(
          u.role::text = $${values.length}
          OR EXISTS (
            SELECT 1 FROM user_roles urf
            WHERE urf.user_id = u.user_id AND urf.role::text = $${values.length}
          )
        )`);
      }

      if (statusFilter && statusFilter !== 'all') {
        values.push(statusFilter === 'active');
        conditions.push(`u.is_active = $${values.length}`);
      }

      if (search) {
        values.push(`%${search.trim().toLowerCase()}%`);
        conditions.push(`(LOWER(u.full_name) LIKE $${values.length} OR LOWER(u.email) LIKE $${values.length})`);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      const sql = `
        SELECT
          u.user_id,
          u.email,
          u.full_name,
          u.role::text AS role,
          u.country_code,
          u.is_active,
          u.email_verified_at,
          u.must_change_password,
          u.last_login_at,
          u.created_at,
          ap.athlete_id,
          ap.public_slug,
          ap.current_trust_tier::text AS current_trust_tier,
          ap.primary_position,
          o.name AS organization_name,
          COALESCE(
            (
              SELECT array_agg(ur.role::text ORDER BY ur.assigned_at)
              FROM user_roles ur
              WHERE ur.user_id = u.user_id
            ),
            ARRAY[u.role::text]
          ) AS roles
        FROM users u
        LEFT JOIN athlete_profiles ap ON u.user_id = ap.user_id
        LEFT JOIN organizations o ON ap.primary_org_id = o.org_id
        ${whereClause}
        ORDER BY u.created_at DESC
        LIMIT 200;
      `;

      const result = await query(sql, values);
      const users = result.rows.map((row) => ({ ...row, roles: normalizeRoles(row) }));

      const countsRes = await query(`
        SELECT
          (SELECT COUNT(*)::int FROM users) AS total_users,
          (SELECT COUNT(DISTINCT user_id)::int FROM (
             SELECT user_id FROM users WHERE role = 'athlete'
             UNION
             SELECT user_id FROM user_roles WHERE role = 'athlete'
          ) a) AS total_athletes,
          (SELECT COUNT(DISTINCT user_id)::int FROM (
             SELECT user_id FROM users WHERE role = 'coach'
             UNION
             SELECT user_id FROM user_roles WHERE role = 'coach'
          ) c) AS total_coaches,
          (SELECT COUNT(DISTINCT user_id)::int FROM (
             SELECT user_id FROM users WHERE role = 'academy_admin'
             UNION
             SELECT user_id FROM user_roles WHERE role = 'academy_admin'
          ) ac) AS total_academies,
          (SELECT COUNT(DISTINCT user_id)::int FROM (
             SELECT user_id FROM users WHERE role = 'scout'
             UNION
             SELECT user_id FROM user_roles WHERE role = 'scout'
          ) s) AS total_scouts,
          (SELECT COUNT(*)::int FROM users WHERE is_active = false) AS total_suspended
      `);

      return NextResponse.json({
        success: true,
        users,
        metrics: countsRes.rows[0],
      });
    } catch (error) {
      console.error('Admin users error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch users', details: error.message },
        { status: 500 }
      );
    }
  },
  [ROLES.PLATFORM_ADMIN]
);

/**
 * POST /api/admin/users
 * Creates one account. The temporary password is returned once and stored only as a bcrypt hash.
 */
export const POST = withAuth(
  async (request, { user: adminUser }) => {
    try {
      const body = await request.json();
      const email = String(body.email || '').trim().toLowerCase();
      const fullName = String(body.fullName || '').trim();
      const role = VALID_ROLES.includes(body.role) ? body.role : 'athlete';
      const countryCode = String(body.countryCode || 'RW').trim().toUpperCase().slice(0, 2);

      if (!email || !email.includes('@') || fullName.length < 2) {
        return NextResponse.json({ error: 'A valid email and full name are required.' }, { status: 400 });
      }

      const existing = await query(`SELECT user_id FROM users WHERE email = $1 LIMIT 1;`, [email]);
      if (existing.rows.length > 0) {
        return NextResponse.json({ error: 'An account with that email already exists.' }, { status: 409 });
      }

      const temporaryPassword = crypto.randomBytes(9).toString('base64url');
      const passwordHash = await hashPassword(temporaryPassword);

      const created = await query(
        `INSERT INTO users (
           email, full_name, password_hash, role, country_code, is_active,
           email_verified_at, must_change_password
         ) VALUES ($1, $2, $3, $4, $5, true, NOW(), true)
         RETURNING user_id, email, full_name, role::text AS role, is_active;`,
        [email, fullName, passwordHash, role, countryCode]
      );
      const createdUser = created.rows[0];

      await query(
        `INSERT INTO user_roles (user_id, role) VALUES ($1, $2) ON CONFLICT (user_id, role) DO NOTHING;`,
        [createdUser.user_id, role]
      );

      await writeAudit(adminUser.userId, 'USER_CREATED', createdUser.user_id, {
        email: createdUser.email,
        role,
      });

      return NextResponse.json({
        success: true,
        message: 'Account created. Share the temporary password once, then discard it.',
        user: createdUser,
        temporaryPassword,
      });
    } catch (error) {
      console.error('Admin create user error:', error);
      return NextResponse.json(
        { error: 'Failed to create user', details: error.message },
        { status: 500 }
      );
    }
  },
  [ROLES.PLATFORM_ADMIN]
);

/**
 * PATCH /api/admin/users
 * Suspend, edit, assign roles, or remove roles. Role changes are written to user_roles.
 */
export const PATCH = withAuth(
  async (request, { user: adminUser }) => {
    try {
      const body = await request.json();
      const { targetUserId, action, newRole, newTier, fullName, countryCode } = body;

      if (!targetUserId) {
        return NextResponse.json({ error: 'targetUserId is required' }, { status: 400 });
      }

      const current = await query(
        `SELECT user_id, email, full_name, role::text AS role, is_active FROM users WHERE user_id = $1 LIMIT 1;`,
        [targetUserId]
      );
      if (current.rows.length === 0) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
      }

      if (action === 'toggle_active') {
        if (targetUserId === adminUser.userId) {
          return NextResponse.json({ error: 'You cannot suspend your own session.' }, { status: 400 });
        }
        const res = await query(
          `UPDATE users
           SET is_active = NOT is_active, updated_at = NOW()
           WHERE user_id = $1
           RETURNING user_id, email, is_active, full_name;`,
          [targetUserId]
        );
        await writeAudit(
          adminUser.userId,
          res.rows[0].is_active ? 'USER_ACTIVATED' : 'USER_SUSPENDED',
          targetUserId,
          res.rows[0]
        );
        return NextResponse.json({
          success: true,
          message: `User ${res.rows[0].is_active ? 'activated' : 'suspended'} successfully`,
          user: res.rows[0],
        });
      }

      if (action === 'update_profile') {
        const nextName = String(fullName || current.rows[0].full_name).trim();
        const nextCountry = String(countryCode || 'RW').trim().toUpperCase().slice(0, 2);
        if (nextName.length < 2) {
          return NextResponse.json({ error: 'Name is too short.' }, { status: 400 });
        }
        const res = await query(
          `UPDATE users
           SET full_name = $1, country_code = $2, updated_at = NOW()
           WHERE user_id = $3
           RETURNING user_id, email, full_name, country_code;`,
          [nextName, nextCountry, targetUserId]
        );
        await writeAudit(adminUser.userId, 'USER_PROFILE_UPDATED', targetUserId, res.rows[0]);
        return NextResponse.json({ success: true, user: res.rows[0] });
      }

      if ((action === 'assign_role' || action === 'change_role') && newRole) {
        if (!VALID_ROLES.includes(newRole)) {
          return NextResponse.json({ error: 'Unknown role.' }, { status: 400 });
        }
        await query(
          `INSERT INTO user_roles (user_id, role) VALUES ($1, $2) ON CONFLICT (user_id, role) DO NOTHING;`,
          [targetUserId, newRole]
        );
        const res = await query(
          `UPDATE users SET role = $1, updated_at = NOW() WHERE user_id = $2
           RETURNING user_id, email, role::text AS role, full_name;`,
          [newRole, targetUserId]
        );
        await writeAudit(adminUser.userId, 'USER_ROLE_ASSIGNED', targetUserId, {
          ...res.rows[0],
          assigned: newRole,
        });
        return NextResponse.json({
          success: true,
          message: `${newRole} assigned`,
          user: res.rows[0],
        });
      }

      if (action === 'remove_role' && newRole) {
        if (!VALID_ROLES.includes(newRole)) {
          return NextResponse.json({ error: 'Unknown role.' }, { status: 400 });
        }
        const assigned = await query(
          `SELECT role::text AS role FROM user_roles WHERE user_id = $1;`,
          [targetUserId]
        );
        const roles = assigned.rows.map((r) => r.role);
        const remaining = roles.filter((r) => r !== newRole);
        const primary = current.rows[0].role;
        const stillHasPrimary = remaining.includes(primary) || (roles.length === 0 && primary !== newRole);
        if (remaining.length === 0 && (roles.includes(newRole) || primary === newRole)) {
          return NextResponse.json({ error: 'An account must keep at least one role.' }, { status: 400 });
        }
        await query(`DELETE FROM user_roles WHERE user_id = $1 AND role = $2;`, [targetUserId, newRole]);
        if (primary === newRole) {
          const fallback = remaining[0] || primary;
          await query(`UPDATE users SET role = $1, updated_at = NOW() WHERE user_id = $2;`, [fallback, targetUserId]);
        } else if (!stillHasPrimary && remaining[0]) {
          await query(`UPDATE users SET role = $1, updated_at = NOW() WHERE user_id = $2;`, [remaining[0], targetUserId]);
        }
        await writeAudit(adminUser.userId, 'USER_ROLE_REMOVED', targetUserId, { removed: newRole });
        return NextResponse.json({ success: true, message: `${newRole} removed` });
      }

      if (action === 'override_tier' && newTier) {
        if (!['L0', 'L1', 'L2'].includes(newTier)) {
          return NextResponse.json({ error: 'L3 and L4 are unavailable until biometric and computer-vision verification are configured. L1 and L2 must be granted through their review workflows.' }, { status: 400 });
        }
        if (newTier !== 'L0') {
          return NextResponse.json({ error: 'Identity and stats tiers can only be granted through their review workflows.' }, { status: 400 });
        }
        const res = await query(
          `UPDATE athlete_profiles
           SET current_trust_tier = $1, tier_updated_at = NOW()
           WHERE user_id = $2
           RETURNING athlete_id, current_trust_tier;`,
          [newTier, targetUserId]
        );
        await query(
          `INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
           VALUES ($1, 'TRUST_TIER_OVERRIDE', 'athlete_profiles', $2, $3);`,
          [adminUser.userId, targetUserId, JSON.stringify(res.rows[0] || {})]
        );
        return NextResponse.json({
          success: true,
          message: `Trust tier updated to ${newTier}`,
          profile: res.rows[0],
        });
      }

      return NextResponse.json({ error: 'Invalid action requested' }, { status: 400 });
    } catch (error) {
      console.error('Admin update user error:', error);
      return NextResponse.json(
        { error: 'Failed to update user', details: error.message },
        { status: 500 }
      );
    }
  },
  [ROLES.PLATFORM_ADMIN]
);

/**
 * DELETE /api/admin/users
 * Permanently removes an account. Refuses self-deletion. Athlete passport rows cascade with the user.
 */
export const DELETE = withAuth(
  async (request, { user: adminUser }) => {
    try {
      const { searchParams } = new URL(request.url);
      const targetUserId = searchParams.get('userId');
      if (!targetUserId) {
        return NextResponse.json({ error: 'userId is required' }, { status: 400 });
      }
      if (targetUserId === adminUser.userId) {
        return NextResponse.json({ error: 'You cannot delete the account you are signed in with.' }, { status: 400 });
      }

      const existing = await query(
        `SELECT user_id, email, full_name FROM users WHERE user_id = $1 LIMIT 1;`,
        [targetUserId]
      );
      if (existing.rows.length === 0) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
      }

      await writeAudit(adminUser.userId, 'USER_DELETED', targetUserId, existing.rows[0]);
      await query(`UPDATE system_audit_logs SET actor_user_id = NULL WHERE actor_user_id = $1;`, [targetUserId]);
      await query(`UPDATE organizations SET created_by = NULL WHERE created_by = $1;`, [targetUserId]);
      await query(`UPDATE user_entitlements SET granted_by_admin = NULL WHERE granted_by_admin = $1;`, [targetUserId]);
      await query(`DELETE FROM payment_transactions WHERE user_id = $1;`, [targetUserId]);
      await query(
        `DELETE FROM ai_scout_email_dispatches WHERE sent_by_admin = $1 OR recipient_scout_id = $1;`,
        [targetUserId]
      );
      await query(`DELETE FROM users WHERE user_id = $1;`, [targetUserId]);

      return NextResponse.json({ success: true, message: 'Account deleted.' });
    } catch (error) {
      console.error('Admin delete user error:', error);
      return NextResponse.json(
        { error: 'Failed to delete user', details: error.message },
        { status: 500 }
      );
    }
  },
  [ROLES.PLATFORM_ADMIN]
);
