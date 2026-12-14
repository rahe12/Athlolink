import { NextResponse } from 'next/server';
import { query } from '../../../../lib/db';
import { verifyToken } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

/**
 * GET /api/auth/me
 * Retrieves current authenticated user session from JWT or HTTP-only Cookie.
 */
export async function GET(request) {
  try {
    // 1. Extract token from Header or Cookie
    const authHeader = request.headers.get('authorization');
    const bearerToken = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
    const cookieToken = request.cookies.get('athlolink_token')?.value;

    const token = bearerToken || cookieToken;

    if (!token) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    // 2. Verify Token
    const decoded = verifyToken(token);
    if (!decoded || !decoded.userId) {
      return NextResponse.json({ error: 'Invalid or expired session token' }, { status: 401 });
    }

    // 3. Fetch Fresh User Profile from DB
    const userRes = await query(
      `SELECT user_id, email, phone_e164, role, full_name, country_code, avatar_url, created_at
       FROM users
       WHERE user_id = $1 AND is_active = TRUE
       LIMIT 1;`,
      [decoded.userId]
    );

    if (userRes.rows.length === 0) {
      return NextResponse.json({ error: 'User account not found' }, { status: 404 });
    }

    const user = userRes.rows[0];

    // Fetch all roles from user_roles table
    const rolesRes = await query(
      `SELECT role FROM user_roles WHERE user_id = $1 ORDER BY assigned_at ASC;`,
      [user.user_id]
    );
    let roles = rolesRes.rows.map((r) => r.role);
    if (roles.length === 0 && user.role) {
      roles = [user.role];
    } else if (user.role && !roles.includes(user.role)) {
      roles.unshift(user.role);
    }

    // If athlete, fetch profile
    let athleteProfile = null;
    if (roles.includes('athlete') || user.role === 'athlete') {
      const athleteRes = await query(
        `SELECT athlete_id, public_slug, current_trust_tier,
                primary_position, height_cm, wingspan_cm, headline, season_ppg, season_rpg
         FROM athlete_profiles
         WHERE user_id = $1
         LIMIT 1;`,
        [user.user_id]
      );
      if (athleteRes.rows.length > 0) {
        athleteProfile = athleteRes.rows[0];
      }
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        ...user,
        roles,
        athleteProfile,
      },
    });
  } catch (error) {
    console.error('Session verification error:', error);
    return NextResponse.json({ error: 'Failed to verify session', details: error.message }, { status: 500 });
  }
}
