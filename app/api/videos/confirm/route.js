import { NextResponse } from 'next/server';
import { query } from '../../../../lib/db';
import { withAuth, ROLES } from '../../../../lib/rbac';
import { canManageAthlete } from '../../../../lib/athleteAccess';

/**
 * POST /api/videos/confirm
 * Confirms an upload completed and records the video into Neon PostgreSQL.
 * Guarded by RBAC: Athlete, Coach, Academy Admin, and Platform Admin.
 */
export const POST = withAuth(
  async (request, { user }) => {
    try {
      const body = await request.json();
      const {
        athleteId = user.athleteId,
        videoType = 'intro',
        title = 'My Story & Basketball Journey',
        videoUrlHls,
        thumbnailUrl = '',
        durationSeconds = 60,
        drillType,
        primaryMetricValue,
        primaryMetricUnit = 'cm',
      } = body;

      if (!athleteId || !videoUrlHls) {
        return NextResponse.json(
          { error: 'athleteId and videoUrlHls are required' },
          { status: 400 }
        );
      }

      if (!await canManageAthlete(user, athleteId)) return NextResponse.json({ error: 'You cannot record videos for this athlete.' }, { status: 403 });

      if (videoType === 'intro') {
        const sql = `
          INSERT INTO athlete_intro_videos (
            athlete_id, title, video_url_hls, thumbnail_url, duration_seconds
          ) VALUES ($1, $2, $3, $4, $5)
          RETURNING *;
        `;
        const result = await query(sql, [
          athleteId,
          title,
          videoUrlHls,
          thumbnailUrl || 'https://placehold.co/600x400/png?text=Athlolink+Video',
          durationSeconds,
        ]);

        return NextResponse.json({ success: true, video: result.rows[0] }, { status: 201 });
      }

      if (videoType === 'combine') {
        return NextResponse.json({ error: 'Computer-vision combine analysis is not configured. No certified combine result was recorded.' }, { status: 501 });
      }

      return NextResponse.json({ error: `Unknown videoType: ${videoType}` }, { status: 400 });
    } catch (error) {
      console.error('Error confirming video upload:', error);
      return NextResponse.json({ error: 'Failed to record video', details: error.message }, { status: 500 });
    }
  },
  { roles: [ROLES.ATHLETE, ROLES.COACH, ROLES.ACADEMY_ADMIN, ROLES.PLATFORM_ADMIN] }
);
