import { NextResponse } from 'next/server';
import { query } from '../../../../lib/db';
import { comparePassword, generateToken } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

/**
 * POST /api/auth/login
 * Authenticates users, updates last_login_at, and issues JWT tokens.
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    // 1. Fetch user from Neon database
    const userSql = `
      SELECT
        u.user_id, u.email, u.password_hash, u.role, u.full_name,
        u.country_code, u.avatar_url, u.is_active, u.created_at
      FROM users u
      WHERE u.email = $1
      LIMIT 1;
    `;
    const userRes = await query(userSql, [normalizedEmail]);

    if (userRes.rows.length === 0) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const user = userRes.rows[0];

    // 2. Check if account is active
    if (!user.is_active) {
      return NextResponse.json(
        { error: 'Your account has been deactivated. Please contact support.' },
        { status: 403 }
      );
    }

    // 3. Verify password
    const isPasswordValid = await comparePassword(password, user.password_hash);
    if (!isPasswordValid) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    // 4. Update last_login_at
    await query('UPDATE users SET last_login_at = NOW() WHERE user_id = $1;', [user.user_id]);

    // 5. Fetch all assigned roles from user_roles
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

    // 6. Fetch associated athlete profile if user has athlete role
    let athleteProfile = null;
    if (roles.includes('athlete') || user.role === 'athlete') {
      const athleteRes = await query(
        `SELECT athlete_id, public_slug, current_trust_tier, primary_position,
                height_cm, wingspan_cm, headline
         FROM athlete_profiles
         WHERE user_id = $1
         LIMIT 1;`,
        [user.user_id]
      );
      if (athleteRes.rows.length > 0) {
        athleteProfile = athleteRes.rows[0];
      }
    }

    // 7. Generate JWT Authentication Token with roles array
    const token = generateToken({
      userId: user.user_id,
      email: user.email,
      role: user.role,
      roles,
      athleteId: athleteProfile ? athleteProfile.athlete_id : null,
    });

    // Remove password hash from response
    delete user.password_hash;

    const response = NextResponse.json({
      success: true,
      message: 'Logged in successfully',
      user: {
        ...user,
        roles,
        athleteProfile,
      },
    });

    // Set secure HTTP-only cookie
    response.cookies.set({
      name: 'athlolink_token',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Login failed', details: error.message },
      { status: 500 }
    );
  }
}
