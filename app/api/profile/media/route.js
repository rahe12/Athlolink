import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { withAuth } from '../../../../lib/rbac.js';
import { uploadPublicImage } from '../../../../lib/s3.js';
import { query } from '../../../../lib/db.js';

const TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export const POST = withAuth(async (request, { user }) => {
  try {
    const form = await request.formData();
    const file = form.get('file');
    const kind = form.get('kind');
    const contentType = file?.type;
    if (!file || typeof file === 'string' || !['avatar', 'organization_logo'].includes(kind) || !TYPES.has(contentType)) {
      return NextResponse.json({ error: 'Choose a PNG, JPG, or WebP image.' }, { status: 400 });
    }
    if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: 'Image must be 5 MB or smaller.' }, { status: 413 });
    const buffer = Buffer.from(await file.arrayBuffer());
    const validSignature = contentType === 'image/png'
      ? buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      : contentType === 'image/jpeg'
        ? buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
        : buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP';
    if (!validSignature) return NextResponse.json({ error: 'The selected file is not a valid image of that type.' }, { status: 400 });

    let key;
    if (kind === 'avatar') {
      key = `profiles/${user.userId}/${crypto.randomUUID()}.${EXT[contentType]}`;
    } else {
      const org = await query(
        `SELECT o.org_id FROM organizations o
         JOIN organization_members m ON m.org_id = o.org_id
         WHERE m.user_id = $1 AND m.left_at IS NULL
           AND ((m.org_role = 'director' AND o.org_type IN ('academy', 'school', 'club', 'federation'))
             OR (m.org_role = 'scout' AND o.org_type = 'scouting_agency'))
         ORDER BY m.joined_at DESC LIMIT 1`,
        [user.userId]
      );
      if (!org.rows[0]) return NextResponse.json({ error: 'You need to be an academy director or scouting agency member to update this logo.' }, { status: 403 });
      key = `organizations/${org.rows[0].org_id}/${crypto.randomUUID()}.${EXT[contentType]}`;
    }

    const imageUrl = await uploadPublicImage({ key, buffer, contentType });
    if (kind === 'avatar') {
      await query('UPDATE users SET avatar_url = $1 WHERE user_id = $2', [imageUrl, user.userId]);
    } else {
      await query('UPDATE organizations SET logo_url = $1, updated_at = NOW() WHERE org_id = $2', [imageUrl, key.split('/')[1]]);
    }
    return NextResponse.json({ imageUrl });
  } catch (error) {
    console.error('Profile image upload setup failed:', error);
    return NextResponse.json({ error: 'Image upload failed. Check object storage settings and try again.' }, { status: 503 });
  }
}, { roles: ['athlete', 'coach', 'academy_admin', 'scout', 'platform_admin'] });
