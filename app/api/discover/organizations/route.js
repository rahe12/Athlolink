import { NextResponse } from 'next/server';
import { withAuth, ROLES } from '../../../../lib/rbac.js';
import { query } from '../../../../lib/db.js';

export const dynamic = 'force-dynamic';

export const GET = withAuth(async (request) => {
  try {
    const params = new URL(request.url).searchParams;
    const isScouts = params.get('kind') === 'scouts';
    const search = (params.get('q') || '').trim().slice(0, 100);
    const country = (params.get('country') || '').trim().toUpperCase().slice(0, 2);
    const values = [];
    const filters = [isScouts ? `o.org_type = 'scouting_agency'` : `o.org_type IN ('academy', 'school', 'club', 'federation')`];
    if (search) { values.push(`%${search.replace(/[\\%_]/g, '\\$&')}%`); filters.push(`(o.name ILIKE $${values.length} OR o.city ILIKE $${values.length})`); }
    if (country) { values.push(country); filters.push(`o.country_code = $${values.length}`); }
    const result = await query(
      `SELECT o.org_id, o.name, o.org_type, o.country_code, o.city, o.logo_url,
              o.trust_score, o.is_accredited,
              COUNT(DISTINCT CASE WHEN m.org_role = 'athlete' AND m.left_at IS NULL THEN m.user_id END)::int AS athlete_count,
              COUNT(DISTINCT CASE WHEN m.org_role = 'scout' AND m.left_at IS NULL THEN m.user_id END)::int AS scout_count
       FROM organizations o LEFT JOIN organization_members m ON m.org_id = o.org_id
       WHERE ${filters.join(' AND ')}
       GROUP BY o.org_id ORDER BY o.is_accredited DESC, o.trust_score DESC, o.name ASC LIMIT 100`, values
    );
    return NextResponse.json({ organizations: result.rows });
  } catch (error) {
    console.error('Organization discovery failed:', error);
    return NextResponse.json({ error: 'Could not load organizations.' }, { status: 500 });
  }
}, { roles: [ROLES.ATHLETE, ROLES.SCOUT, ROLES.ACADEMY_ADMIN, ROLES.COACH, ROLES.PLATFORM_ADMIN] });
