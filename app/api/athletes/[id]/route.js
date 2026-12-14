import { NextResponse } from 'next/server';
import { createHmac } from 'crypto';
import { query } from '../../../../lib/db';
import { getAuthSession } from '../../../../lib/rbac';

export const dynamic = 'force-dynamic';

/**
 * GET /api/athletes/[id]
 * Complete verified scouting dossier for an athlete (Bio, Anthropometrics,
 * Historical Season Stats, CV Combine Tests, and Videos).
 */
export async function GET(request, { params }) {
  try {
    const { id } = params;

    // Check whether id is UUID or public slug
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    const identifierCondition = isUuid ? 'ap.athlete_id = $1' : 'ap.public_slug = $1';

    // 1. Fetch Profile + User + Organization
    const profileSql = `
      SELECT
        ap.athlete_id, ap.user_id AS owner_user_id, ap.public_slug, ap.current_trust_tier, ap.tier_updated_at,
        ap.verified_dob, ap.nationality_code, ap.dob_provenance, ap.dual_nationality_code,
        ap.age_bracket, ap.has_valid_passport,
        ap.height_cm, ap.height_provenance, ap.wingspan_cm, ap.wingspan_provenance,
        ap.weight_kg, ap.standing_reach_cm, ap.dominant_hand,
        ap.primary_position, ap.secondary_position, ap.playstyle_archetype,
        ap.season_ppg, ap.season_rpg, ap.season_apg, ap.season_fg_pct, ap.season_3p_pct,
        ap.school_name, ap.graduation_year, ap.gpa_or_standing, ap.languages,
        ap.availability_status, ap.headline, ap.bio_story, ap.playing_philosophy,
        ap.career_goals, ap.coach_endorsement_quote, ap.coach_endorser_id,
        u.full_name, u.avatar_url,
        u.country_code AS user_country,
        endorser.full_name AS coach_endorser_name,
        o.name AS organization_name,
        o.logo_url AS organization_logo_url,
        o.org_type AS organization_type,
        o.city AS organization_city,
        o.trust_score AS organization_trust_score
      FROM athlete_profiles ap
      JOIN users u ON ap.user_id = u.user_id
      LEFT JOIN users endorser ON endorser.user_id = ap.coach_endorser_id
      LEFT JOIN organizations o ON ap.primary_org_id = o.org_id
      WHERE ${identifierCondition}
      LIMIT 1;
    `;
    const profileRes = await query(profileSql, [id]);

    if (profileRes.rows.length === 0) {
      return NextResponse.json({ error: 'Athlete profile not found' }, { status: 404 });
    }

    const athlete = profileRes.rows[0];
    const athleteId = athlete.athlete_id;

    // Count at most one view per visitor per athlete per day; never count the athlete's own views.
    const session = getAuthSession(request);
    if (session?.userId !== athlete.owner_user_id) {
      const visitor = `${request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'}|${request.headers.get('user-agent') || 'unknown'}`;
      const secret = process.env.JWT_SECRET || process.env.DATABASE_URL;
      if (secret) {
        const visitorKey = createHmac('sha256', secret).update(visitor).digest('hex');
        await query(
          `INSERT INTO athlete_profile_views (athlete_id, viewer_user_id, visitor_key)
           VALUES ($1, $2, $3) ON CONFLICT (athlete_id, visitor_key, viewed_on) DO NOTHING`,
          [athleteId, session?.userId || null, visitorKey]
        );
      }
    }

    // 2. Fetch Historical Season Progression
    const statsSql = `
      SELECT
        stat_id, season_year, competition_name, team_or_org_id, games_played,
        minutes_per_game, ppg, rpg, apg, spg, bpg, fg_pct, three_p_pct, ft_pct
      FROM athlete_season_stats
      WHERE athlete_id = $1
      ORDER BY season_year DESC;
    `;
    const statsRes = await query(statsSql, [athleteId]);

    // 3. Fetch Verified CV Combine Tests
    const cvSql = `
      SELECT
        test_id, drill, primary_metric_value, primary_metric_unit,
        secondary_metrics_json, analysis_status,
        trust_level_granted, captured_at,
        (raw_video_uri IS NOT NULL) AS has_video_evidence,
        (annotated_overlay_uri IS NOT NULL) AS has_analysis_evidence,
        (cross_video_face_match IS NOT NULL) AS face_match_checked,
        (audited_by IS NOT NULL) AS has_auditor_record
      FROM cv_combine_tests
      WHERE athlete_id = $1
      ORDER BY captured_at DESC;
    `;
    const cvRes = await query(cvSql, [athleteId]);

    // 4. Fetch Intro & Scouting Videos
    const videosSql = `
      SELECT
        intro_video_id, title, video_url_hls, thumbnail_url,
        duration_seconds, language_spoken, auto_transcript,
        is_biometric_verified, is_featured, created_at
      FROM athlete_intro_videos
      WHERE athlete_id = $1
      ORDER BY is_featured DESC, created_at DESC;
    `;
    const videosRes = await query(videosSql, [athleteId]);

    // Return review metadata only; encrypted identity files and biometric media stay private.
    const kycRes = await query(
      `SELECT doc_type, status::text AS status, created_at, reviewed_at
       FROM kyc_identity_documents WHERE athlete_id = $1
       ORDER BY created_at DESC`, [athleteId]
    );
    const livenessRes = await query(
      `SELECT liveness_passed, (kyc_doc_id IS NOT NULL) AS linked_identity_document, created_at
       FROM biometric_liveness_checks WHERE athlete_id = $1
       ORDER BY created_at DESC`, [athleteId]
    );
    const progressRes = await query(
      `SELECT progress_id, metric_name, metric_value, unit, recorded_on
       FROM athlete_progress_entries WHERE athlete_id = $1 ORDER BY recorded_on DESC LIMIT 200`, [athleteId]
    );
    const resourcesRes = await query(
      `SELECT resource_id, title, url, resource_type FROM athlete_profile_resources
       WHERE athlete_id = $1 ORDER BY created_at DESC`, [athleteId]
    );

    delete athlete.owner_user_id;
    return NextResponse.json({
      success: true,
      athlete: {
        ...athlete,
        season_history: statsRes.rows,
        combine_tests: cvRes.rows,
        videos: videosRes.rows,
        identity_reviews: kycRes.rows,
        liveness_checks: livenessRes.rows,
        progress_history: progressRes.rows,
        profile_resources: resourcesRes.rows,
      },
    });
  } catch (error) {
    console.error('Error fetching athlete dossier:', error);
    return NextResponse.json({ error: 'Failed to load athlete dossier', details: error.message }, { status: 500 });
  }
}
