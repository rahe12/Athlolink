import { NextResponse } from 'next/server';
import { withAuth, ROLES } from '../../../../lib/rbac.js';
import { query } from '../../../../lib/db.js';

export const POST = withAuth(async (request, { user }) => {
  try {
    const body = await request.json();
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const memberType = body.memberType === 'coach' ? 'coach' : 'athlete';
    const coachRole = ['head_coach', 'assistant_coach'].includes(body.coachRole) ? body.coachRole : null;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Enter a valid athlete account email.' }, { status: 400 });
    }

    const organization = await query(
      `SELECT o.org_id FROM organizations o
       JOIN organization_members m ON m.org_id = o.org_id
       WHERE m.user_id = $1 AND m.left_at IS NULL AND m.org_role = 'director'
       ORDER BY m.joined_at DESC LIMIT 1`,
      [user.userId]
    );
    if (!organization.rows[0]) return NextResponse.json({ error: 'An academy director account is required to manage the roster.' }, { status: 403 });

    if (memberType === 'coach') {
      if (!coachRole) return NextResponse.json({ error: 'Select whether this coach is a head coach or assistant coach.' }, { status: 400 });
      const coach = await query(
        `SELECT u.user_id, u.full_name FROM users u
         WHERE LOWER(u.email) = $1
           AND (u.role = 'coach' OR EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id = u.user_id AND r.role = 'coach'))
         LIMIT 1`,
        [email]
      );
      if (!coach.rows[0]) return NextResponse.json({ error: 'No coach account was found for that email.' }, { status: 404 });
      await query(
        `INSERT INTO organization_members (org_id, user_id, org_role)
         VALUES ($1, $2, $3) ON CONFLICT (org_id, user_id) DO UPDATE SET org_role = $3, left_at = NULL`,
        [organization.rows[0].org_id, coach.rows[0].user_id, coachRole]
      );
      return NextResponse.json({ success: true, member: { fullName: coach.rows[0].full_name, role: coachRole } }, { status: 201 });
    }

    const athlete = await query(
      `SELECT ap.athlete_id, ap.user_id, ap.primary_org_id, u.full_name
       FROM athlete_profiles ap JOIN users u ON u.user_id = ap.user_id
       WHERE LOWER(u.email) = $1 LIMIT 1`,
      [email]
    );
    if (!athlete.rows[0]) return NextResponse.json({ error: 'No athlete account was found for that email. The athlete must register first.' }, { status: 404 });

    const orgId = organization.rows[0].org_id;
    const record = athlete.rows[0];
    if (record.primary_org_id && record.primary_org_id !== orgId) {
      return NextResponse.json({ error: 'This athlete is already linked to another organization. Ask them to resolve that link before adding them here.' }, { status: 409 });
    }

    await query('UPDATE athlete_profiles SET primary_org_id = $1, updated_at = NOW() WHERE athlete_id = $2', [orgId, record.athlete_id]);
    await query(
      `INSERT INTO organization_members (org_id, user_id, org_role)
       VALUES ($1, $2, 'athlete') ON CONFLICT (org_id, user_id) DO UPDATE SET left_at = NULL`,
      [orgId, record.user_id]
    );

    return NextResponse.json({ success: true, athlete: { athleteId: record.athlete_id, fullName: record.full_name } }, { status: 201 });
  } catch (error) {
    console.error('Academy roster link failed:', error);
    return NextResponse.json({ error: 'Could not add athlete to the roster.' }, { status: 500 });
  }
}, { roles: [ROLES.ACADEMY_ADMIN] });

export const DELETE = withAuth(async (request, { user }) => {
  try {
    const body = await request.json();
    if (typeof body.userId !== 'string') return NextResponse.json({ error: 'A team member is required.' }, { status: 400 });
    const org = await query(
      `SELECT om.org_id FROM organization_members om
       WHERE om.user_id = $1 AND om.org_role = 'director' AND om.left_at IS NULL LIMIT 1`,
      [user.userId]
    );
    if (!org.rows[0]) return NextResponse.json({ error: 'Only an academy director can manage team membership.' }, { status: 403 });
    const orgId = org.rows[0].org_id;
    const member = await query(
      `SELECT om.user_id, om.org_role, ap.athlete_id FROM organization_members om
       LEFT JOIN athlete_profiles ap ON ap.user_id = om.user_id AND ap.primary_org_id = om.org_id
       WHERE om.org_id = $1 AND om.user_id = $2 AND om.left_at IS NULL AND om.org_role <> 'director' LIMIT 1`,
      [orgId, body.userId]
    );
    if (!member.rows[0]) return NextResponse.json({ error: 'Active team member not found.' }, { status: 404 });
    await query(`UPDATE organization_members SET left_at = NOW() WHERE org_id = $1 AND user_id = $2 AND left_at IS NULL`, [orgId, body.userId]);
    if (member.rows[0].athlete_id) await query(`UPDATE athlete_profiles SET primary_org_id = NULL, updated_at = NOW() WHERE athlete_id = $1`, [member.rows[0].athlete_id]);
    await query(
      `INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
       VALUES ($1, 'ACADEMY_MEMBER_REMOVED', 'organization_members', $2, $3)`,
      [user.userId, body.userId, JSON.stringify({ orgId, memberRole: member.rows[0].org_role })]
    );
    return NextResponse.json({ success: true, message: 'Team member removed from the organization.' });
  } catch (error) {
    console.error('Academy roster removal failed:', error);
    return NextResponse.json({ error: 'Could not remove this team member.' }, { status: 500 });
  }
}, { roles: [ROLES.ACADEMY_ADMIN] });
