import { NextResponse } from 'next/server';
import { query } from '../../../../lib/db';
import { deleteVaultObject } from '../../../../lib/s3';
import { withAuth, ROLES } from '../../../../lib/rbac';

async function ownedVideo(videoId, userId) {
  const result = await query(
    `SELECT v.intro_video_id, v.athlete_id, v.title, v.video_url_hls,
            ap.user_id AS owner_user_id
     FROM athlete_intro_videos v JOIN athlete_profiles ap ON ap.athlete_id = v.athlete_id
     WHERE v.intro_video_id = $1 LIMIT 1`, [videoId]
  );
  const video = result.rows[0];
  return video?.owner_user_id === userId ? video : null;
}

export const PATCH = withAuth(async (request, { user, params }) => {
  const video = await ownedVideo(params.videoId, user.userId);
  if (!video) return NextResponse.json({ error: 'Video not found.' }, { status: 404 });
  const title = String((await request.json()).title || '').trim();
  if (!title || title.length > 160) return NextResponse.json({ error: 'Title must be between 1 and 160 characters.' }, { status: 400 });
  const result = await query(`UPDATE athlete_intro_videos SET title = $2 WHERE intro_video_id = $1 RETURNING intro_video_id, title`, [params.videoId, title]);
  return NextResponse.json({ video: result.rows[0] });
}, { roles: [ROLES.ATHLETE] });

export const DELETE = withAuth(async (_request, { user, params }) => {
  const video = await ownedVideo(params.videoId, user.userId);
  if (!video) return NextResponse.json({ error: 'Video not found.' }, { status: 404 });
  const deleted = await query(`DELETE FROM athlete_intro_videos WHERE intro_video_id = $1 RETURNING intro_video_id`, [params.videoId]);
  if (deleted.rowCount && video.video_url_hls) {
    try {
      const key = new URL(video.video_url_hls).pathname.replace(/^\//, '');
      if (key.startsWith(`athletes/${video.athlete_id}/intro/`)) await deleteVaultObject({ key });
    } catch (error) {
      console.error('Could not remove video object after deleting its record:', error.message);
    }
  }
  return NextResponse.json({ success: true });
}, { roles: [ROLES.ATHLETE] });
