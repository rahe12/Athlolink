import { NextResponse } from 'next/server';
import { z } from 'zod';
import { withAuth, ROLES } from '../../../../lib/rbac.js';
import { query } from '../../../../lib/db.js';

export const dynamic = 'force-dynamic';

const schemas = {
  progress: z.object({ metricName: z.string().trim().min(1).max(80), metricValue: z.number().finite(), unit: z.string().max(24).default(''), recordedOn: z.string().date().optional(), note: z.string().max(500).optional() }),
  injury: z.object({ bodyArea: z.string().trim().min(1).max(80), occurredOn: z.string().date().optional(), severity: z.enum(['mild', 'moderate', 'serious']), details: z.string().max(2000).optional() }),
  resource: z.object({ title: z.string().trim().min(1).max(120), url: z.string().url().max(2000), resourceType: z.enum(['stats', 'video', 'article', 'other']).default('stats') }),
};

export const POST = withAuth(async (request, { user }) => {
  try {
    const body = await request.json();
    const parsed = schemas[body.type]?.safeParse(body);
    if (!parsed?.success) return NextResponse.json({ error: 'Please check the submitted details.', details: parsed?.error?.flatten() }, { status: 400 });
    const owner = await query('SELECT athlete_id FROM athlete_profiles WHERE user_id = $1 LIMIT 1', [user.userId]);
    if (!owner.rows[0]) return NextResponse.json({ error: 'Athlete profile not found.' }, { status: 404 });
    const athleteId = owner.rows[0].athlete_id;
    let result;
    if (body.type === 'progress') {
      const d = parsed.data;
      result = await query(`INSERT INTO athlete_progress_entries (athlete_id, metric_name, metric_value, unit, recorded_on, note)
        VALUES ($1,$2,$3,$4,COALESCE($5::date,CURRENT_DATE),$6) RETURNING *`, [athleteId,d.metricName,d.metricValue,d.unit,d.recordedOn || null,d.note || null]);
    } else if (body.type === 'injury') {
      const d = parsed.data;
      result = await query(`INSERT INTO athlete_injury_reports (athlete_id, body_area, occurred_on, severity, details)
        VALUES ($1,$2,COALESCE($3::date,CURRENT_DATE),$4,$5) RETURNING injury_id, body_area, occurred_on, severity, details, status, created_at`, [athleteId,d.bodyArea,d.occurredOn || null,d.severity,d.details || null]);
    } else {
      const d = parsed.data;
      result = await query(`INSERT INTO athlete_profile_resources (athlete_id, title, url, resource_type) VALUES ($1,$2,$3,$4) RETURNING *`, [athleteId,d.title,d.url,d.resourceType]);
    }
    return NextResponse.json({ success: true, item: result.rows[0] }, { status: 201 });
  } catch (error) {
    console.error('Athlete development save error:', error);
    return NextResponse.json({ error: 'Could not save this entry.' }, { status: 500 });
  }
}, { roles: [ROLES.ATHLETE] });
