import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import { withAuth, ROLES } from '../../../../lib/rbac.js';
import { query } from '../../../../lib/db.js';

export const dynamic = 'force-dynamic';

const DispatchSchema = z.object({
  recipientScoutId: z.string().uuid().optional(),
  recipientEmail: z.string().email(),
  opportunityId: z.string().uuid().optional(),
  emailSubject: z.string().min(5).max(250),
  aiScoutingSummary: z.string().min(10),
  athleteIds: z.array(z.string().uuid()).min(1, 'Select at least one prospect to feature'),
});

/**
 * GET /api/admin/email-dispatch
 */
export const GET = withAuth(
  async () => {
    try {
      const res = await query(
        `SELECT ed.dispatch_id, ed.sent_by_admin, ed.recipient_scout_id, ed.recipient_email,
                ed.email_subject, ed.ai_scouting_summary, ed.magic_link_expires_at,
                ed.opened_at, ed.clicked_at, ed.created_at,
                o.title AS opportunity_title,
                u.full_name AS scout_name,
                (
                  SELECT json_agg(json_build_object('athlete_id', ap.athlete_id, 'name', au.full_name, 'slug', ap.public_slug))
                  FROM ai_scout_email_dispatch_athletes da
                  JOIN athlete_profiles ap ON da.athlete_id = ap.athlete_id
                  JOIN users au ON ap.user_id = au.user_id
                  WHERE da.dispatch_id = ed.dispatch_id
                ) AS featured_athletes
         FROM ai_scout_email_dispatches ed
         LEFT JOIN opportunities o ON ed.opportunity_id = o.opportunity_id
         LEFT JOIN users u ON ed.recipient_scout_id = u.user_id
         ORDER BY ed.created_at DESC
         LIMIT 40;`
      );

      return NextResponse.json({ success: true, dispatches: res.rows });
    } catch (err) {
      console.error('Fetch dispatches error:', err);
      return NextResponse.json({ error: 'Failed to fetch email dispatches', details: err.message }, { status: 500 });
    }
  },
  { roles: [ROLES.PLATFORM_ADMIN] }
);

/**
 * POST /api/admin/email-dispatch
 */
export const POST = withAuth(
  async (request, { user }) => {
    try {
      const body = await request.json();
      const parseResult = DispatchSchema.safeParse(body);
      if (!parseResult.success) {
        return NextResponse.json({ error: 'Invalid payload', details: parseResult.error.flatten() }, { status: 400 });
      }

      const { recipientScoutId, recipientEmail, opportunityId, emailSubject, aiScoutingSummary, athleteIds } = parseResult.data;

      // Generate 64-char magic link token hash
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000); // 14 days

      const dispatchRes = await query(
        `INSERT INTO ai_scout_email_dispatches (
           sent_by_admin, recipient_scout_id, recipient_email, opportunity_id,
           email_subject, ai_scouting_summary, magic_link_token_hash, magic_link_expires_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING dispatch_id, recipient_email, email_subject, magic_link_expires_at, created_at;`,
        [user.userId, recipientScoutId || null, recipientEmail, opportunityId || null, emailSubject, aiScoutingSummary, tokenHash, expiresAt]
      );

      const dispatch = dispatchRes.rows[0];

      // Link athletes
      for (const athleteId of athleteIds) {
        await query(
          `INSERT INTO ai_scout_email_dispatch_athletes (dispatch_id, athlete_id)
           VALUES ($1, $2)
           ON CONFLICT DO NOTHING;`,
          [dispatch.dispatch_id, athleteId]
        );
      }

      // If scout exists in system, send notification
      if (recipientScoutId) {
        await query(
          `INSERT INTO notifications (user_id, title, message, type, link)
           VALUES ($1, 'Curated Talent Digest Dispatched', $2, 'scout', '/dashboard');`,
          [recipientScoutId, `Platform Admin dispatched a curated scouting dossier: "${emailSubject}".`]
        );
      }

      // Audit log
      await query(
        `INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
         VALUES ($1, 'SCOUT_EMAIL_DIGEST_DISPATCHED', 'ai_scout_email_dispatches', $2, $3);`,
        [user.userId, dispatch.dispatch_id, JSON.stringify({ recipientEmail, athletesCount: athleteIds.length })]
      );

      return NextResponse.json({
        success: true,
        message: `Digest record created for ${recipientEmail} featuring ${athleteIds.length} athletes. Email delivery is not configured.`,
        dispatch,
      });
    } catch (err) {
      console.error('Email dispatch error:', err);
      return NextResponse.json({ error: 'Failed to dispatch email digest', details: err.message }, { status: 500 });
    }
  },
  { roles: [ROLES.PLATFORM_ADMIN] }
);
