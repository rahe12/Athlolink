import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { query } from '../../../../lib/db';
import { hashPassword, generateToken, generateSlug } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

const VALID_ROLES = ['athlete', 'coach', 'academy_admin', 'scout'];

/**
 * POST /api/auth/register
 * Universal Registration for Athletes, Coaches, Scouts, and Academies.
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const {
      email,
      password,
      fullName,
      role = 'athlete',
      countryCode = 'RW',
      phoneE164,
      organizationName,
      coachRole,
      // Optional Athlete-specific fields
      primaryPosition = 'PG',
      heightCm,
      wingspanCm,
      verifiedDob,
    } = body;

    // 1. Validation
    if (!email || !password || !fullName) {
      return NextResponse.json(
        { error: 'Email, password, and fullName are required' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long' },
        { status: 400 }
      );
    }

    if (!VALID_ROLES.includes(role)) {
      return NextResponse.json(
        { error: `Invalid role. Allowed roles: ${VALID_ROLES.join(', ')}` },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    // 2. Check if user already exists
    const existing = await query(
      'SELECT user_id FROM users WHERE email = $1 OR (phone_e164 IS NOT NULL AND phone_e164 = $2);',
      [normalizedEmail, phoneE164 || null]
    );

    if (existing.rows.length > 0) {
      return NextResponse.json(
        { error: 'A user with this email or phone number already exists' },
        { status: 409 }
      );
    }

    // 3. Hash password
    const passwordHash = await hashPassword(password);

    // 4. Create User Record
    const userSql = `
      INSERT INTO users (
        email, phone_e164, password_hash, role, full_name, country_code
      ) VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING user_id, email, full_name, role, country_code, created_at;
    `;
    const userRes = await query(userSql, [
      normalizedEmail,
      phoneE164 || null,
      passwordHash,
      role,
      fullName.trim(),
      countryCode.toUpperCase().slice(0, 2),
    ]);

    const newUser = userRes.rows[0];
    let athleteProfile = null;

    // 5. If registering as an Athlete, auto-create Athlete Passport (L0 tier)
    if (role === 'athlete') {
      const publicSlug = generateSlug(fullName);
      const qrCodeToken = crypto.randomBytes(24).toString('hex');

      const athleteSql = `
        INSERT INTO athlete_profiles (
          user_id, public_slug, qr_code_token, current_trust_tier,
          nationality_code, primary_position, height_cm, wingspan_cm, verified_dob
        ) VALUES ($1, $2, $3, 'L0', $4, $5, $6, $7, $8)
        RETURNING *;
      `;

      const athleteRes = await query(athleteSql, [
        newUser.user_id,
        publicSlug,
        qrCodeToken,
        countryCode.toUpperCase().slice(0, 2),
        primaryPosition,
        heightCm ? parseFloat(heightCm) : null,
        wingspanCm ? parseFloat(wingspanCm) : null,
        verifiedDob || null,
      ]);

      athleteProfile = athleteRes.rows[0];
    } else if (role === 'academy_admin' && organizationName) {
      // Auto-create academy organization and make user director
      const orgSql = `
        INSERT INTO organizations (name, org_type, country_code, city, created_by, trust_score, is_accredited)
        VALUES ($1, 'academy', $2, 'Kigali', $3, 75.00, true)
        RETURNING org_id;
      `;
      const orgRes = await query(orgSql, [organizationName.trim(), countryCode.toUpperCase().slice(0, 2), newUser.user_id]);
      if (orgRes.rows.length > 0) {
        await query(
          `INSERT INTO organization_members (org_id, user_id, org_role) VALUES ($1, $2, 'director') ON CONFLICT DO NOTHING;`,
          [orgRes.rows[0].org_id, newUser.user_id]
        );
      }
    } else if (role === 'scout' && organizationName) {
      const orgSql = `
        INSERT INTO organizations (name, org_type, country_code, city, created_by)
        VALUES ($1, 'scouting_agency', $2, 'Kigali', $3)
        RETURNING org_id;
      `;
      const orgRes = await query(orgSql, [organizationName.trim(), countryCode.toUpperCase().slice(0, 2), newUser.user_id]);
      if (orgRes.rows[0]) {
        await query(
          `INSERT INTO organization_members (org_id, user_id, org_role) VALUES ($1, $2, 'scout') ON CONFLICT DO NOTHING;`,
          [orgRes.rows[0].org_id, newUser.user_id]
        );
      }
    }

    // 6. Generate JWT Authentication Token
    const token = generateToken({
      userId: newUser.user_id,
      email: newUser.email,
      role: newUser.role,
      athleteId: athleteProfile ? athleteProfile.athlete_id : null,
    });

    // 7. Response with HTTP-only cookie support
    const response = NextResponse.json(
      {
        success: true,
        message: 'Registration successful',
        user: {
          ...newUser,
          athleteProfile,
        },
      },
      { status: 201 }
    );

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
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: 'Registration failed', details: error.message },
      { status: 500 }
    );
  }
}
