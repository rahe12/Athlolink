import { NextResponse } from 'next/server';
import { query } from '../../../../lib/db';
import { withAuth, ROLES } from '../../../../lib/rbac';

export const dynamic = 'force-dynamic';

export const GET = withAuth(async (request, { user }) => {
  const params = new URL(request.url).searchParams;
  const term = params.get('q')?.trim() || '';
  if (term.length < 2) return NextResponse.json({ contacts: [] });
  const requestedRole = params.get('role') || user.role;
  if (!(user.roles || [user.role]).includes(requestedRole) && requestedRole !== user.role) {
    return NextResponse.json({ error: 'That role is not available to this account.' }, { status: 403 });
  }
  const contacts = requestedRole === ROLES.ATHLETE
    ? await query(
      `SELECT u.user_id, u.full_name, u.role::text AS role, o.name AS organization_name
       FROM users u LEFT JOIN organization_members om ON om.user_id = u.user_id AND om.left_at IS NULL
       LEFT JOIN organizations o ON o.org_id = om.org_id
       WHERE u.is_active = TRUE AND u.user_id <> $1
         AND u.role IN ('scout', 'coach', 'academy_admin')
         AND u.full_name ILIKE $2 ORDER BY u.full_name LIMIT 12`,
      [user.userId, `%${term}%`]
    )
    : await query(
      `SELECT u.user_id, u.full_name, 'athlete'::text AS role, o.name AS organization_name,
              ap.public_slug
       FROM users u JOIN athlete_profiles ap ON ap.user_id = u.user_id
       LEFT JOIN organizations o ON o.org_id = ap.primary_org_id
       WHERE u.is_active = TRUE AND u.user_id <> $1 AND u.role = 'athlete'
         AND (u.full_name ILIKE $2 OR ap.public_slug ILIKE $2)
       ORDER BY u.full_name LIMIT 12`,
      [user.userId, `%${term}%`]
    );
  return NextResponse.json({ contacts: contacts.rows });
}, { roles: Object.values(ROLES) });
