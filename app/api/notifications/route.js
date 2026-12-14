import { NextResponse } from 'next/server';
import { withAuth } from '../../../lib/rbac.js';
import { query } from '../../../lib/db.js';

export const dynamic = 'force-dynamic';

/**
 * GET /api/notifications
 * Returns notifications for authenticated user, with unread count.
 */
export const GET = withAuth(async (request, { user }) => {
  try {
    const res = await query(
      `SELECT notification_id, title, message, type, link, is_read, created_at
       FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 30;`,
      [user.userId]
    );

    const unreadCount = res.rows.filter((n) => !n.is_read).length;

    return NextResponse.json({
      success: true,
      notifications: res.rows,
      unreadCount,
    });
  } catch (err) {
    console.error('Notifications fetch error:', err);
    return NextResponse.json({ error: 'Failed to fetch notifications', details: err.message }, { status: 500 });
  }
});

/**
 * PATCH /api/notifications
 * Marks specific notification or all notifications as read.
 */
export const PATCH = withAuth(async (request, { user }) => {
  try {
    const body = await request.json().catch(() => ({}));
    const { notificationId, markAll } = body;

    if (markAll) {
      await query(
        `UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE;`,
        [user.userId]
      );
      return NextResponse.json({ success: true, message: 'All notifications marked as read' });
    }

    if (!notificationId) {
      return NextResponse.json({ error: 'notificationId or markAll is required' }, { status: 400 });
    }

    const res = await query(
      `UPDATE notifications SET is_read = TRUE WHERE notification_id = $1 AND user_id = $2 RETURNING notification_id, is_read;`,
      [notificationId, user.userId]
    );

    if (res.rows.length === 0) {
      return NextResponse.json({ error: 'Notification not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, notification: res.rows[0] });
  } catch (err) {
    console.error('Notification update error:', err);
    return NextResponse.json({ error: 'Failed to update notification', details: err.message }, { status: 500 });
  }
});
