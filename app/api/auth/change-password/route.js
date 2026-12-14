import { NextResponse } from 'next/server';
import { z } from 'zod';
import { withAuth } from '../../../../lib/rbac.js';
import { query } from '../../../../lib/db.js';
import { hashPassword, comparePassword } from '../../../../lib/auth.js';

export const dynamic = 'force-dynamic';

const ChangePasswordSchema = z.object({
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8, 'New password must be at least 8 characters long.'),
});

/**
 * POST /api/auth/change-password
 * Allows an authenticated user to update their password.
 * Clears the must_change_password requirement upon successful change.
 */
export const POST = withAuth(async (request, { user }) => {
  try {
    const body = await request.json();
    const parseResult = ChangePasswordSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Invalid password change payload', details: parseResult.error.flatten() },
        { status: 400 }
      );
    }

    const { currentPassword, newPassword } = parseResult.data;

    // Fetch user from DB
    const userRes = await query(
      `SELECT user_id, password_hash, must_change_password FROM users WHERE user_id = $1 LIMIT 1;`,
      [user.userId]
    );

    if (userRes.rows.length === 0) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const dbUser = userRes.rows[0];

    // If current password provided, verify it
    if (currentPassword) {
      const match = await comparePassword(currentPassword, dbUser.password_hash);
      if (!match) {
        return NextResponse.json({ error: 'Current password is incorrect' }, { status: 400 });
      }
    }

    // Hash new password
    const hashedPassword = await hashPassword(newPassword);

    await query(
      `UPDATE users
       SET password_hash = $1, must_change_password = FALSE, updated_at = NOW()
       WHERE user_id = $2;`,
      [hashedPassword, user.userId]
    );

    // Audit log
    await query(
      `INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
       VALUES ($1, 'PASSWORD_CHANGED', 'users', $2, $3);`,
      [user.userId, user.userId, JSON.stringify({ action: 'password_update', must_change_cleared: true })]
    );

    return NextResponse.json({
      success: true,
      message: 'Password successfully updated.',
    });
  } catch (err) {
    console.error('Password change error:', err);
    return NextResponse.json(
      { error: 'Failed to update password', details: err.message },
      { status: 500 }
    );
  }
});
