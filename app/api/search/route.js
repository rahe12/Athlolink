import { NextResponse } from 'next/server';
import { withAuth, ROLES } from '../../../lib/rbac.js';
import { query } from '../../../lib/db.js';

export const dynamic = 'force-dynamic';

export const GET = withAuth(async (request, { user }) => {
  try {
    const { searchParams } = new URL(request.url);
    const term = (searchParams.get('q') || '').trim();
    if (term.length < 2) return NextResponse.json({ results: [] });
    const pattern = `%${term.replace(/[\\%_]/g, '\\$&')}%`;
    const canDiscoverAthletes = [ROLES.SCOUT, ROLES.ACADEMY_ADMIN, ROLES.COACH, ROLES.PLATFORM_ADMIN].some((role) => user.role === role || user.roles?.includes(role));

    const [opportunities, organizations, athletes] = await Promise.all([
      query(
        `SELECT o.opportunity_id AS id, o.title, o.description, o.opp_type::text AS subtitle,
                o.location_country, org.name AS organization_name
         FROM opportunities o LEFT JOIN organizations org ON org.org_id = o.org_id
         WHERE o.is_active = TRUE AND o.application_deadline >= CURRENT_DATE
           AND (o.title ILIKE $1 OR o.description ILIKE $1 OR o.location_city ILIKE $1 OR org.name ILIKE $1)
         ORDER BY o.created_at DESC LIMIT 8`, [pattern]
      ),
      query(
        `SELECT org_id AS id, name AS title, org_type AS type, city, country_code, logo_url
         FROM organizations
         WHERE name ILIKE $1 OR city ILIKE $1
         ORDER BY name LIMIT 8`, [pattern]
      ),
      canDiscoverAthletes ? query(
        `SELECT ap.athlete_id AS id, ap.public_slug, u.full_name AS title,
                ap.primary_position AS position, ap.nationality_code AS country,
                org.name AS organization_name
         FROM athlete_profiles ap JOIN users u ON u.user_id = ap.user_id
         LEFT JOIN organizations org ON org.org_id = ap.primary_org_id
         WHERE u.is_active = TRUE AND (u.full_name ILIKE $1 OR ap.public_slug ILIKE $1 OR ap.primary_position ILIKE $1 OR ap.nationality_code ILIKE $1 OR org.name ILIKE $1)
         ORDER BY u.full_name LIMIT 8`, [pattern]
      ) : Promise.resolve({ rows: [] }),
    ]);

    const results = [
      ...athletes.rows.map((row) => ({ type: 'athlete', title: row.title, subtitle: [row.position, row.organization_name, row.country].filter(Boolean).join(' · '), href: `/athletes/${encodeURIComponent(row.public_slug)}` })),
      ...organizations.rows.map((row) => ({ type: row.type === 'scouting_agency' ? 'scout organization' : 'academy', title: row.title, subtitle: [row.city, row.country_code, row.type.replaceAll('_', ' ')].filter(Boolean).join(' · '), href: row.type === 'scouting_agency' ? '/scouts' : '/academies' })),
      ...opportunities.rows.map((row) => ({ type: 'opportunity', title: row.title, subtitle: [row.subtitle?.replaceAll('_', ' '), row.organization_name, row.location_country].filter(Boolean).join(' · '), href: '/dashboard', section: 'opportunities' })),
    ].slice(0, 20);

    return NextResponse.json({ results });
  } catch (error) {
    console.error('Global search failed:', error);
    return NextResponse.json({ error: 'Search is temporarily unavailable.' }, { status: 500 });
  }
}, { roles: [ROLES.ATHLETE, ROLES.SCOUT, ROLES.ACADEMY_ADMIN, ROLES.COACH, ROLES.PLATFORM_ADMIN] });
