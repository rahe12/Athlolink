import { NextResponse } from 'next/server';
import { getPresignedUploadUrl } from '../../../../lib/s3';
import { withAuth, ROLES } from '../../../../lib/rbac';
import { canManageAthlete } from '../../../../lib/athleteAccess';

const ALLOWED_MIME_TYPES = [
  'video/mp4',
  'video/quicktime', // .mov
  'video/webm',
  'video/x-msvideo',
];

/**
 * POST /api/videos/upload-url
 * Generates an Amazon S3 / Cloudflare R2 presigned upload URL.
 * Guarded by RBAC: Athlete, Coach, Academy Admin, and Platform Admin.
 */
export const POST = withAuth(
  async (request, { user }) => {
    try {
      const body = await request.json();
      const {
        athleteId = user.athleteId,
        videoType = 'intro',
        fileName = 'upload.mp4',
        contentType = 'video/mp4',
      } = body;

      if (!athleteId) {
        return NextResponse.json({ error: 'athleteId is required' }, { status: 400 });
      }

      if (!await canManageAthlete(user, athleteId)) return NextResponse.json({ error: 'You cannot upload videos for this athlete.' }, { status: 403 });
      if (!['intro', 'combine'].includes(videoType)) return NextResponse.json({ error: 'videoType must be intro or combine.' }, { status: 400 });
      if (videoType === 'combine') return NextResponse.json({ error: 'Computer-vision combine analysis is not configured. Combine videos cannot be submitted as verified results.' }, { status: 501 });

      if (!ALLOWED_MIME_TYPES.includes(contentType)) {
        return NextResponse.json(
          { error: `Invalid content type. Allowed formats: ${ALLOWED_MIME_TYPES.join(', ')}` },
          { status: 400 }
        );
      }

      const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
      const timestamp = Date.now();
      const storageKey = `athletes/${athleteId}/${videoType}/${timestamp}-${sanitizedFileName}`;

      const presignedData = await getPresignedUploadUrl({
        key: storageKey,
        contentType,
        expiresInSeconds: 900, // 15 minutes window
      });

      return NextResponse.json({
        success: true,
        uploadUrl: presignedData.uploadUrl,
        storageKey: presignedData.key,
        publicUrl: presignedData.publicUrl,
        expiresIn: presignedData.expiresInSeconds,
      });
    } catch (error) {
      console.error('Error generating upload URL:', error);
      return NextResponse.json(
        { error: 'Failed to generate upload URL', details: error.message },
        { status: 500 }
      );
    }
  },
  { roles: [ROLES.ATHLETE, ROLES.COACH, ROLES.ACADEMY_ADMIN, ROLES.PLATFORM_ADMIN] }
);
