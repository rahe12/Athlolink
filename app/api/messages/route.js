import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';
import { withAuth, ROLES } from '../../../lib/rbac';

const ALL_ROLES = Object.values(ROLES);

export const GET = withAuth(async (request, { user }) => {
  const conversationId = new URL(request.url).searchParams.get('conversationId');
  if (conversationId) {
    const access = await query(
      `SELECT 1 FROM conversation_participants WHERE conversation_id = $1 AND user_id = $2`,
      [conversationId, user.userId]
    );
    if (!access.rowCount) return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    const messages = await query(
      `SELECT m.message_id, m.body, m.sent_at, m.sender_user_id, (m.sender_user_id = $2) AS is_own, u.full_name AS sender_name
       FROM messages m JOIN users u ON u.user_id = m.sender_user_id
       WHERE m.conversation_id = $1 ORDER BY m.sent_at ASC LIMIT 500`,
      [conversationId, user.userId]
    );
    await query(`UPDATE conversation_participants SET last_read_at = NOW() WHERE conversation_id = $1 AND user_id = $2`, [conversationId, user.userId]);
    return NextResponse.json({ messages: messages.rows });
  }

  const conversations = await query(
    `SELECT c.conversation_id, c.subject, c.updated_at,
            other.user_id AS other_user_id, other.full_name AS other_name,
            latest.body AS last_message, latest.sent_at AS last_message_at,
            (SELECT COUNT(*)::int FROM messages unread
             WHERE unread.conversation_id = c.conversation_id
               AND unread.sender_user_id <> $1
               AND unread.sent_at > COALESCE(cp.last_read_at, 'epoch'::timestamptz)) AS unread_count
     FROM conversation_participants cp
     JOIN conversations c ON c.conversation_id = cp.conversation_id
     JOIN conversation_participants op ON op.conversation_id = c.conversation_id AND op.user_id <> $1
     JOIN users other ON other.user_id = op.user_id
     LEFT JOIN LATERAL (
       SELECT body, sent_at FROM messages WHERE conversation_id = c.conversation_id
       ORDER BY sent_at DESC LIMIT 1
     ) latest ON TRUE
     WHERE cp.user_id = $1 ORDER BY COALESCE(latest.sent_at, c.created_at) DESC LIMIT 100`,
    [user.userId]
  );
  return NextResponse.json({ conversations: conversations.rows });
}, { roles: ALL_ROLES });

export const POST = withAuth(async (request, { user }) => {
  const body = await request.json();
  const text = String(body.body || '').trim();
  if (!text || text.length > 10000) return NextResponse.json({ error: 'Message must be between 1 and 10,000 characters.' }, { status: 400 });

  let conversationId = body.conversationId;
  if (conversationId) {
    const participant = await query(
      `SELECT 1 FROM conversation_participants WHERE conversation_id = $1 AND user_id = $2`,
      [conversationId, user.userId]
    );
    if (!participant.rowCount) return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
  } else {
    const recipientId = body.recipientUserId;
    if (!recipientId || recipientId === user.userId) return NextResponse.json({ error: 'A valid recipient is required.' }, { status: 400 });
    const recipient = await query(`SELECT user_id FROM users WHERE user_id = $1 AND is_active = TRUE`, [recipientId]);
    if (!recipient.rowCount) return NextResponse.json({ error: 'Recipient not found.' }, { status: 404 });
    const created = await query(
      `INSERT INTO conversations (created_by, subject) VALUES ($1, $2) RETURNING conversation_id`,
      [user.userId, String(body.subject || '').trim().slice(0, 200) || null]
    );
    conversationId = created.rows[0].conversation_id;
    await query(
      `INSERT INTO conversation_participants (conversation_id, user_id) VALUES ($1, $2), ($1, $3)`,
      [conversationId, user.userId, recipientId]
    );
  }

  const saved = await query(
    `INSERT INTO messages (conversation_id, sender_user_id, body) VALUES ($1, $2, $3)
     RETURNING message_id, conversation_id, sender_user_id, body, sent_at`,
    [conversationId, user.userId, text]
  );
  await query(`UPDATE conversations SET updated_at = NOW() WHERE conversation_id = $1`, [conversationId]);
  return NextResponse.json({ message: saved.rows[0] }, { status: 201 });
}, { roles: ALL_ROLES });
