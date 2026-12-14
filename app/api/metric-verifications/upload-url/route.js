import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { query } from '../../../../lib/db';
import { getPresignedUploadUrl } from '../../../../lib/s3';
import { withAuth, ROLES } from '../../../../lib/rbac';

const MIME_TYPES = new Set(['image/jpeg', 'image/png', 'application/pdf']);

export const POST = withAuth(async (request, { user }) => {
  const { contentType, fileName } = await request.json();
  if (!MIME_TYPES.has(contentType)) return NextResponse.json({ error: 'Evidence must be a JPG, PNG, or PDF.' }, { status: 400 });
  const profile = await query(`SELECT athlete_id FROM athlete_profiles WHERE user_id = $1 LIMIT 1`, [user.userId]);
  if (!profile.rowCount) return NextResponse.json({ error: 'Athlete profile not found.' }, { status: 404 });
  const safeName = String(fileName || 'evidence').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
  const key = `athletes/${profile.rows[0].athlete_id}/metric-proof/${randomUUID()}-${safeName}`;
  const signed = await getPresignedUploadUrl({ key, contentType, expiresInSeconds: 900 });
  return NextResponse.json({ uploadUrl: signed.uploadUrl, storageKey: key, expiresIn: signed.expiresInSeconds });
}, { roles: [ROLES.ATHLETE] });
