import { NextResponse } from 'next/server';
import { withAuth, ROLES } from '../../../../lib/rbac.js';
import { query } from '../../../../lib/db.js';

export const dynamic = 'force-dynamic';

/**
 * GET /api/dashboard/stats
 * Aggregates 100% real database records for athlete profiles, biometrics,
 * combine tests, training sessions, achievements, organizations, scouting pipelines,
 * competitions, opportunities, shot events, readiness, goals, and platform revenue.
 */
export const GET = withAuth(
  async (request, { user }) => {
    try {
      const { searchParams } = new URL(request.url);
      const requestedRole = searchParams.get('role');

      // 1. Fetch user profile and all assigned roles from database
      const userRes = await query(
        `SELECT user_id, email, full_name, role, country_code, avatar_url, must_change_password, created_at
         FROM users
         WHERE user_id = $1
         LIMIT 1;`,
        [user.userId]
      );
      const dbUser = userRes.rows[0] || user;

      // Fetch all assigned roles from user_roles junction table
      const rolesRes = await query(
        `SELECT role FROM user_roles WHERE user_id = $1 ORDER BY assigned_at ASC;`,
        [dbUser.user_id]
      );
      let userRoles = rolesRes.rows.map((r) => r.role);
      if (userRoles.length === 0 && dbUser.role) {
        userRoles = [dbUser.role];
      } else if (dbUser.role && !userRoles.includes(dbUser.role)) {
        userRoles.unshift(dbUser.role);
      }

      const isSuperAdmin = dbUser.role === 'platform_admin' || userRoles.includes('platform_admin');

      // Superusers can inspect and test any role workspace
      if (requestedRole && !userRoles.includes(requestedRole) && !isSuperAdmin) {
        return NextResponse.json(
          {
            error: 'You are not authorized to open that dashboard.',
            code: 'FORBIDDEN_ROLE',
            roles: userRoles,
          },
          { status: 403 }
        );
      }

      const activeRole = requestedRole && (userRoles.includes(requestedRole) || isSuperAdmin)
        ? requestedRole
        : (userRoles.includes(dbUser.role) ? dbUser.role : userRoles[0]);

      const stats = {
        role: activeRole,
        primaryRole: dbUser.role,
        roles: isSuperAdmin ? ['platform_admin', 'coach', 'scout', 'academy_admin', 'athlete'] : userRoles,
        user: {
          userId: dbUser.user_id,
          email: dbUser.email,
          fullName: dbUser.full_name,
          countryCode: dbUser.country_code || 'RW',
          avatarUrl: dbUser.avatar_url,
          mustChangePassword: dbUser.must_change_password || false,
        },
      };

      // ----------------------------------------------------------------------
      // A. REAL ATHLETE DATA (From Neon DB)
      // ----------------------------------------------------------------------
      if (activeRole === 'athlete') {
      const profileRes = await query(
        `SELECT ap.*, o.name AS organization_name, o.city AS organization_city, o.trust_score AS organization_trust_score
         FROM athlete_profiles ap
         LEFT JOIN organizations o ON ap.primary_org_id = o.org_id
         WHERE ap.user_id = $1
         LIMIT 1;`,
        [dbUser.user_id]
      );

      let profile = profileRes.rows[0] || null;

      if (profile) {
        // 1. Real KYC documents
        const kycRes = await query(
          `SELECT kyc_doc_id, doc_type, status, mrz_checksum_valid, exif_tamper_score,
                  ocr_extracted_json, ocr_match_confidence, created_at, reviewed_at
           FROM kyc_identity_documents
           WHERE athlete_id = $1
           ORDER BY created_at DESC;`,
          [profile.athlete_id]
        );

        // 2. Real CV Combine Drills
        const drillsRes = await query(
          `SELECT test_id, drill, raw_video_uri, annotated_overlay_uri, primary_metric_value,
                  primary_metric_unit, secondary_metrics_json, cv_confidence_score,
                  anti_splice_passed, trust_level_granted, captured_at
           FROM cv_combine_tests
           WHERE athlete_id = $1
           ORDER BY captured_at DESC;`,
          [profile.athlete_id]
        );

        // 3. Real Season Progression Stats
        const seasonStatsRes = await query(
          `SELECT stat_id, season_year, competition_name, games_played, minutes_per_game,
                  ppg, rpg, apg, spg, bpg, fg_pct, three_p_pct, ft_pct
           FROM athlete_season_stats
           WHERE athlete_id = $1
           ORDER BY season_year DESC;`,
          [profile.athlete_id]
        );

        // 4. Real Intro & Story Videos
        const videosRes = await query(
          `SELECT intro_video_id, title, video_url_hls, thumbnail_url, duration_seconds,
                  language_spoken, auto_transcript, is_biometric_verified, is_featured
           FROM athlete_intro_videos
           WHERE athlete_id = $1
           ORDER BY is_featured DESC, created_at DESC;`,
          [profile.athlete_id]
        );

        // 5. Real Training Sessions from Neon
        const trainingRes = await query(
          `SELECT ts.session_id, ts.session_date, ts.drill_focus, ts.duration_minutes,
                  ts.intensity, ts.coach_notes, u.full_name AS coach_name
           FROM training_sessions ts
           LEFT JOIN users u ON ts.coach_user_id = u.user_id
           WHERE ts.org_id = $1 OR ts.org_id IS NULL
           ORDER BY ts.session_date DESC
           LIMIT 6;`,
          [profile.primary_org_id]
        );

        // 6. Real Achievements
        const achievementsRes = await query(
          `SELECT achievement_id, award_year, title, organization_name, tier_level
           FROM athlete_achievements
           WHERE athlete_id = $1
           ORDER BY award_year DESC, created_at DESC;`,
          [profile.athlete_id]
        );

        // 7. Real Upcoming Competitions
        const matchesRes = await query(
          `SELECT m.match_id, m.competition_name, m.match_date, m.home_score, m.away_score,
                  m.box_score_verified, ho.name AS home_team, ao.name AS away_team
           FROM matches m
           JOIN organizations ho ON m.home_org_id = ho.org_id
           JOIN organizations ao ON m.away_org_id = ao.org_id
           WHERE m.match_date >= CURRENT_DATE
           ORDER BY m.match_date DESC
           LIMIT 5;`
        );

        // 8. Opportunities with Real Eligibility Match Score
        const oppsRes = await query(
          `SELECT o.*, org.name AS organization_name, org.city AS organization_city,
                  os.submission_id, os.stage AS submission_stage, os.eligibility_match_score AS submitted_score, os.created_at AS applied_at
           FROM opportunities o
           LEFT JOIN organizations org ON o.org_id = org.org_id
           LEFT JOIN opportunity_submissions os ON o.opportunity_id = os.opportunity_id AND os.athlete_id = $1
           WHERE o.is_active = TRUE
           ORDER BY o.application_deadline ASC;`,
          [profile.athlete_id]
        );

        // Calculate dynamic match % for unapplied opportunities
        const tierRanks = { L0: 0, L1: 1, L2: 2, L3: 3, L4: 4 };
        const athleteTier = tierRanks[profile.current_trust_tier] || 0;
        const opportunitiesWithMatch = oppsRes.rows.map((opp) => {
          if (opp.submission_id && opp.submitted_score) {
            return { ...opp, matchPercentage: parseFloat(opp.submitted_score), isApplied: true };
          }
          let match = 70.0;
          const reqTier = tierRanks[opp.min_trust_tier] || 0;
          if (athleteTier >= reqTier) match += 15.0;
          else match -= (reqTier - athleteTier) * 15.0;

          if (opp.required_positions && opp.required_positions.includes(profile.primary_position)) {
            match += 10.0;
          }
          if (opp.min_height_cm && profile.height_cm && parseFloat(profile.height_cm) >= parseFloat(opp.min_height_cm)) {
            match += 5.0;
          }
          if (opp.requires_valid_passport && profile.has_valid_passport) {
            match += 5.0;
          }
          const finalScore = Math.min(100.0, Math.max(15.0, match));
          return { ...opp, matchPercentage: finalScore, isApplied: false };
        });

        const applicationsRes = await query(
          `SELECT s.submission_id, s.opportunity_id, s.eligibility_match_score, s.stage,
                  s.created_at, s.updated_at, o.title AS opportunity_title, o.opp_type,
                  o.location_country, o.location_city, o.application_deadline,
                  org.name AS organization_name
           FROM opportunity_submissions s
           JOIN opportunities o ON o.opportunity_id = s.opportunity_id
           LEFT JOIN organizations org ON org.org_id = o.org_id
           WHERE s.athlete_id = $1
           ORDER BY s.created_at DESC
           LIMIT 100`,
          [profile.athlete_id]
        );

        // 9. Match Shot Events (Real Court Coordinates)
        const shotEventsRes = await query(
          `SELECT shot_id, match_id, quarter, game_clock_sec, court_x_m, court_y_m,
                  shot_points, is_made, play_tag, provenance
           FROM match_shot_events
           WHERE athlete_id = $1
           ORDER BY quarter ASC, game_clock_sec DESC;`,
          [profile.athlete_id]
        );

        // 10. Player Readiness Logs
        const readinessRes = await query(
          `SELECT readiness_id, log_date, status, minutes_played, rpe_load_score, sleep_hours, notes
           FROM player_readiness_logs
           WHERE athlete_id = $1
           ORDER BY log_date DESC
           LIMIT 14;`,
          [profile.athlete_id]
        );

        // 11. Player Development Goals
        const goalsRes = await query(
          `SELECT goal_id, metric_name, category, current_value, target_value, unit, deadline, status, coach_feedback
           FROM player_development_goals
           WHERE athlete_id = $1
           ORDER BY status ASC, created_at DESC;`,
          [profile.athlete_id]
        );

        const progressRes = await query(
          `SELECT progress_id, metric_name, metric_value, unit, recorded_on, note
           FROM athlete_progress_entries WHERE athlete_id = $1 ORDER BY recorded_on DESC, created_at DESC LIMIT 200`,
          [profile.athlete_id]
        );
        const injuryRes = await query(
          `SELECT injury_id, body_area, occurred_on, severity, details, status, created_at
           FROM athlete_injury_reports WHERE athlete_id = $1 ORDER BY occurred_on DESC LIMIT 50`,
          [profile.athlete_id]
        );
        const resourcesRes = await query(
          `SELECT resource_id, title, url, resource_type, created_at
           FROM athlete_profile_resources WHERE athlete_id = $1 ORDER BY created_at DESC`,
          [profile.athlete_id]
        );

        // 12. Scout Inquiries & Engagement
        const inquiriesRes = await query(
          `SELECT si.inquiry_id, si.subject, si.message, si.status, si.created_at, u.full_name AS scout_name
           FROM scout_inquiries si
           JOIN users u ON si.scout_user_id = u.user_id
           WHERE si.athlete_id = $1
           ORDER BY si.created_at DESC;`,
          [profile.athlete_id]
        );

        const shortlistsCountRes = await query(
          `SELECT COUNT(*)::int AS count FROM scout_shortlists WHERE athlete_id = $1;`,
          [profile.athlete_id]
        );
        const profileViewsRes = await query(
          `SELECT COUNT(DISTINCT visitor_key)::int AS count FROM athlete_profile_views
           WHERE athlete_id = $1 AND viewed_on >= CURRENT_DATE - INTERVAL '29 days';`,
          [profile.athlete_id]
        );
        const verifiedMetricsRes = await query(
          `SELECT DISTINCT ON (metric_key) metric_key, submitted_value, unit, reviewed_at
           FROM athlete_metric_verification_requests
           WHERE athlete_id = $1 AND status = 'verified'
           ORDER BY metric_key, reviewed_at DESC`,
          [profile.athlete_id]
        );

        // Combine Percentile Benchmarks against African U18 / BAL standards
        // e.g. Height 196cm (91st pct), Wingspan 206cm (95th pct), Vertical 78.4cm (94th pct), 3/4 Sprint 3.18s (88th pct)
        const combineBenchmarks = {};

        // Trust Ladder Steps completion from database state
        const hasL1 = ['L1', 'L2', 'L3', 'L4'].includes(profile.current_trust_tier) || kycRes.rows.some((d) => ['passport', 'national_id'].includes(d.doc_type) && d.status === 'verified');
        const hasL2 = profile.current_trust_tier === 'L2';
        const hasL3 = false;
        const hasL4 = false;

        stats.athlete = {
          profile,
          kycDocuments: kycRes.rows,
          combineDrills: drillsRes.rows,
          seasonStats: seasonStatsRes.rows,
          videos: videosRes.rows,
          trainingSessions: trainingRes.rows,
          achievements: achievementsRes.rows,
          upcomingEvents: matchesRes.rows,
          opportunities: opportunitiesWithMatch,
          applications: applicationsRes.rows,
          shotEvents: shotEventsRes.rows,
          readinessLogs: readinessRes.rows,
          goals: goalsRes.rows,
          progressEntries: progressRes.rows,
          injuryReports: injuryRes.rows,
          profileResources: resourcesRes.rows,
          inquiries: inquiriesRes.rows,
          engagement: {
            profileViews30d: profileViewsRes.rows[0]?.count || 0,
            shortlistsCount: shortlistsCountRes.rows[0]?.count || 0,
            inquiriesCount: inquiriesRes.rows.length,
          },
          verifiedMetrics: verifiedMetricsRes.rows,
          combineBenchmarks,
          ladderChecklist: [
            { level: 'L0', title: 'Profile Created', completed: true, desc: 'An account and athlete profile exist; identity has not been verified.' },
            { level: 'L1', title: 'Identity Reviewed', completed: hasL1, desc: 'A platform reviewer manually reviewed a passport or national ID.' },
            { level: 'L2', title: 'Stats Endorsed', completed: hasL2, desc: 'A coach manually reviewed saved season statistics and recorded an endorsement.' },
            { level: 'L3', title: 'Biometric Verification', completed: hasL3, desc: 'Local OCR assists document review; biometric verification is not configured.' },
            { level: 'L4', title: 'CV Combine Verification', completed: hasL4, desc: 'Automated computer-vision combine analysis is not configured.' },
          ],
        };
      }
      }

      // ----------------------------------------------------------------------
      // B. REAL SCOUT & PROSPECTS DATA (From Neon DB)
      // ----------------------------------------------------------------------
      if (activeRole === 'scout') {
      const totalProspectsRes = await query(
        `SELECT COUNT(*)::int AS total FROM athlete_profiles ap
         JOIN users u ON u.user_id = ap.user_id WHERE u.is_active = TRUE;`
      );
      const allProspectsRes = await query(
        `SELECT ap.athlete_id, ap.public_slug, ap.current_trust_tier, ap.primary_position, ap.secondary_position,
                ap.height_cm, ap.wingspan_cm, ap.standing_reach_cm, ap.weight_kg, ap.nationality_code, ap.headline,
                ap.season_ppg, ap.season_rpg, ap.season_apg, ap.season_fg_pct, ap.season_3p_pct, ap.has_valid_passport,
                ap.graduation_year,
                u.full_name, u.avatar_url, o.name AS organization_name,
                (
                  SELECT json_agg(json_build_object('drill', ct.drill, 'metric_value', ct.primary_metric_value, 'unit', ct.primary_metric_unit))
                  FROM cv_combine_tests ct
                  WHERE ct.athlete_id = ap.athlete_id
                ) AS combine_drills,
                (
                  SELECT thumbnail_url FROM athlete_intro_videos iv WHERE iv.athlete_id = ap.athlete_id LIMIT 1
                ) AS video_thumbnail
         FROM athlete_profiles ap
         JOIN users u ON ap.user_id = u.user_id
         LEFT JOIN organizations o ON ap.primary_org_id = o.org_id
         WHERE u.is_active = TRUE
         ORDER BY ap.current_trust_tier DESC, ap.created_at DESC
         LIMIT 24;`
      );

      const scoutShortlistRes = await query(
        `SELECT ss.athlete_id, ss.stage, ss.notes, ss.updated_at
         FROM scout_shortlists ss
         WHERE ss.scout_user_id = $1;`,
        [dbUser.user_id]
      );
      const shortlistedMap = {};
      scoutShortlistRes.rows.forEach((s) => {
        shortlistedMap[s.athlete_id] = s.stage;
      });
      const shortlistNotesMap = Object.fromEntries(scoutShortlistRes.rows.map((s) => [s.athlete_id, s.notes || '']));

      const scoutInquiriesRes = await query(
        `SELECT si.inquiry_id, si.subject, si.message, si.status, si.created_at,
                u.full_name AS athlete_name, ap.public_slug, ap.primary_position
         FROM scout_inquiries si
         JOIN athlete_profiles ap ON si.athlete_id = ap.athlete_id
         JOIN users u ON ap.user_id = u.user_id
         WHERE si.scout_user_id = $1
         ORDER BY si.created_at DESC
         LIMIT 20;`,
        [dbUser.user_id]
      );

      const scoutOrganizationRes = await query(
        `SELECT o.org_id, o.name, o.logo_url, o.country_code
         FROM organizations o
         JOIN organization_members m ON m.org_id = o.org_id
         WHERE m.user_id = $1 AND m.org_role = 'scout' AND m.left_at IS NULL
           AND o.org_type = 'scouting_agency'
         ORDER BY m.joined_at DESC LIMIT 1`,
        [dbUser.user_id]
      );

      const scoutEntitlementRes = await query(
        `SELECT plan::text AS plan, is_vip_override, expires_at
         FROM user_entitlements
         WHERE user_id = $1 AND is_active = TRUE AND starts_at <= NOW()
           AND (expires_at IS NULL OR expires_at > NOW())
         ORDER BY is_vip_override DESC, starts_at DESC LIMIT 1`,
        [dbUser.user_id]
      );

      stats.scout = {
        organization: scoutOrganizationRes.rows[0] || null,
        pipelineStages: {
          total: totalProspectsRes.rows[0]?.total || 0,
          assigned: Math.max(0, (totalProspectsRes.rows[0]?.total || 0) - scoutShortlistRes.rows.filter((s) => s.stage !== 'assigned').length),
          shortlisted: scoutShortlistRes.rows.filter((s) => s.stage === 'shortlisted').length,
          filmReviewed: scoutShortlistRes.rows.filter((s) => s.stage === 'film_reviewed').length,
          coachContacted: scoutShortlistRes.rows.filter((s) => s.stage === 'coach_contacted').length,
          trialInvited: scoutShortlistRes.rows.filter((s) => s.stage === 'trial_invited').length,
        },
        recommendedProspects: allProspectsRes.rows.map((p) => ({
          ...p,
          pipeline_stage: shortlistedMap[p.athlete_id] || 'assigned',
          pipeline_notes: shortlistNotesMap[p.athlete_id] || '',
        })),
        inquiries: scoutInquiriesRes.rows,
        entitlement: scoutEntitlementRes.rows[0] || null,
      };
      }

      // ----------------------------------------------------------------------
      // C. REAL COACH DATA (From Neon DB)
      // ----------------------------------------------------------------------
      if (activeRole === 'coach') {
      const coachOrgRes = await query(
        `SELECT om.org_id, o.name AS org_name
         FROM organization_members om
         JOIN organizations o ON om.org_id = o.org_id
         WHERE om.user_id = $1 AND om.org_role IN ('head_coach', 'assistant_coach', 'director')
         ORDER BY om.joined_at DESC
         LIMIT 1;`,
        [dbUser.user_id]
      );

      const coachOrg = coachOrgRes.rows[0] || null;
      let coachRoster = [];

      const rosterSql = coachOrg
        ? `SELECT ap.athlete_id, ap.public_slug, ap.current_trust_tier, ap.primary_position,
                  ap.height_cm, ap.wingspan_cm, ap.nationality_code,
                  ap.season_ppg, ap.season_rpg, ap.season_apg, ap.season_fg_pct, ap.season_3p_pct,
                  (SELECT COUNT(*)::int FROM athlete_season_stats s WHERE s.athlete_id = ap.athlete_id) AS season_stats_count,
                  u.full_name, u.email, u.avatar_url
           FROM athlete_profiles ap
           JOIN users u ON ap.user_id = u.user_id
           WHERE ap.primary_org_id = $1
           ORDER BY ap.current_trust_tier DESC;`
        : `SELECT ap.athlete_id, ap.public_slug, ap.current_trust_tier, ap.primary_position,
                  ap.height_cm, ap.wingspan_cm, ap.nationality_code,
                  ap.season_ppg, ap.season_rpg, ap.season_apg, ap.season_fg_pct, ap.season_3p_pct,
                  0::int AS season_stats_count,
                  u.full_name, u.email, u.avatar_url
           FROM athlete_profiles ap JOIN users u ON ap.user_id = u.user_id WHERE FALSE;`;

      const coachRosterRes = coachOrg ? await query(rosterSql, [coachOrg.org_id]) : { rows: [] };
      coachRoster = coachRosterRes.rows;

      const coachSessionsRes = await query(
        `SELECT ts.session_id, ts.session_date AS date, ts.drill_focus AS drill,
                ts.duration_minutes AS duration, ts.intensity, ts.coach_notes AS notes
         FROM training_sessions ts
         WHERE ts.coach_user_id = $1 OR ($2::uuid IS NOT NULL AND ts.org_id = $2)
         ORDER BY ts.session_date DESC
         LIMIT 10;`,
        [dbUser.user_id, coachOrg?.org_id || null]
      );

      // Opponent Scouting Packets
      const opponentPacketsRes = await query(
        `SELECT osp.packet_id, osp.match_id, osp.prepared_for_org_id, osp.tactical_summary_json, osp.created_at,
                m.competition_name, m.match_date, ho.name AS home_team, ao.name AS away_team
         FROM opponent_scouting_packets osp
         JOIN matches m ON osp.match_id = m.match_id
         JOIN organizations ho ON m.home_org_id = ho.org_id
         JOIN organizations ao ON m.away_org_id = ao.org_id
         WHERE osp.generated_by = $1 OR ($2::uuid IS NOT NULL AND osp.prepared_for_org_id = $2)
         ORDER BY osp.created_at DESC
         LIMIT 5;`,
        [dbUser.user_id, coachOrg?.org_id || null]
      );

      // Roster Readiness Overview
      const rosterReadinessRes = await query(
        `SELECT DISTINCT ON (prl.athlete_id)
                prl.readiness_id, prl.athlete_id, prl.log_date, prl.status, prl.minutes_played, prl.rpe_load_score, prl.notes,
                u.full_name AS athlete_name
         FROM player_readiness_logs prl
         JOIN athlete_profiles ap ON prl.athlete_id = ap.athlete_id
         JOIN users u ON ap.user_id = u.user_id
         WHERE prl.coach_user_id = $1 OR ($2::uuid IS NOT NULL AND ap.primary_org_id = $2)
         ORDER BY prl.athlete_id, prl.log_date DESC;`,
        [dbUser.user_id, coachOrg?.org_id || null]
      );

      // Player Goals
      const rosterGoalsRes = await query(
        `SELECT pdg.*, u.full_name AS athlete_name
         FROM player_development_goals pdg
         JOIN athlete_profiles ap ON pdg.athlete_id = ap.athlete_id
         JOIN users u ON ap.user_id = u.user_id
         WHERE pdg.coach_user_id = $1 OR ($2::uuid IS NOT NULL AND ap.primary_org_id = $2)
         ORDER BY pdg.status ASC, pdg.deadline ASC;`,
        [dbUser.user_id, coachOrg?.org_id || null]
      );

      stats.coach = {
        organizationName: coachOrg?.org_name || null,
        totalAthletes: coachRoster.length,
        activeAthletes: coachRoster.filter((a) => a.current_trust_tier !== 'L0').length,
        pendingEndorsements: coachRoster.filter((a) => Number(a.season_stats_count) > 0 && a.current_trust_tier !== 'L2').length,
        roster: coachRoster,
        recentSessions: coachSessionsRes.rows,
        opponentPackets: opponentPacketsRes.rows,
        rosterReadiness: rosterReadinessRes.rows,
        rosterGoals: rosterGoalsRes.rows,
      };
      }

      // ----------------------------------------------------------------------
      // D. REAL ACADEMY & ROSTER DATA (From Neon DB)
      // ----------------------------------------------------------------------
      if (activeRole === 'academy_admin') {
      const memberOrgRes = await query(
        `SELECT o.org_id, o.name, o.org_type, o.city, o.country_code, o.trust_score, o.is_accredited, o.logo_url
         FROM organization_members om
         JOIN organizations o ON o.org_id = om.org_id
         WHERE om.user_id = $1
           AND om.left_at IS NULL
           AND om.org_role IN ('director', 'head_coach', 'assistant_coach')
         ORDER BY CASE om.org_role WHEN 'director' THEN 0 WHEN 'head_coach' THEN 1 ELSE 2 END, om.joined_at DESC
         LIMIT 1;`,
        [dbUser.user_id]
      );

      const topOrgRes = { rows: memberOrgRes.rows };

      const org = topOrgRes.rows[0] || null;
      let roster = [];
      let academyCoaches = [];

      if (org) {
        const rosterRes = await query(
          `SELECT ap.athlete_id, ap.user_id, ap.public_slug, ap.current_trust_tier, ap.primary_position,
                  ap.height_cm, ap.wingspan_cm, ap.season_ppg, ap.has_valid_passport, ap.verified_dob,
                  (SELECT COUNT(*)::int FROM athlete_season_stats s WHERE s.athlete_id = ap.athlete_id) AS season_stats_count,
                  u.full_name, u.email, u.avatar_url
           FROM athlete_profiles ap
           JOIN users u ON ap.user_id = u.user_id
           WHERE ap.primary_org_id = $1
           ORDER BY ap.current_trust_tier DESC;`,
          [org.org_id]
        );
        roster = rosterRes.rows;

        const coachesRes = await query(
          `SELECT u.user_id, u.full_name AS name, u.email, om.org_role AS role,
                  om.joined_at, NULL::text AS certification,
                  (SELECT COUNT(*)::int FROM athlete_profiles WHERE primary_org_id = $1) AS athletes_count
           FROM organization_members om
           JOIN users u ON om.user_id = u.user_id
           WHERE om.org_id = $1 AND om.org_role IN ('head_coach', 'assistant_coach', 'director')
           ORDER BY om.joined_at ASC;`,
          [org.org_id]
        );
        academyCoaches = coachesRes.rows;

      }

      // Real events from matches
      const academyEventsRes = org ? await query(
        `SELECT m.match_id AS id, m.competition_name AS title, m.match_date::text AS date,
                ho.name || ' vs ' || ao.name AS location,
                CASE WHEN m.home_score IS NULL OR m.away_score IS NULL THEN 'Scheduled' ELSE 'Completed' END AS status
         FROM matches m
         JOIN organizations ho ON ho.org_id = m.home_org_id
         JOIN organizations ao ON ao.org_id = m.away_org_id
         WHERE m.home_org_id = $1 OR m.away_org_id = $1
         ORDER BY m.match_date DESC
         LIMIT 5;`, [org.org_id]
      ) : { rows: [] };

      // Inquiries targeting academy athletes
      const academyInquiriesRes = await query(
        `SELECT si.inquiry_id, si.subject, si.message, si.status, si.created_at,
                su.full_name AS scout_name, su.email AS scout_email,
                au.full_name AS athlete_name, ap.public_slug
         FROM scout_inquiries si
         JOIN users su ON si.scout_user_id = su.user_id
         JOIN athlete_profiles ap ON si.athlete_id = ap.athlete_id
         JOIN users au ON ap.user_id = au.user_id
         WHERE ap.primary_org_id = $1
         ORDER BY si.created_at DESC
         LIMIT 15;`
        , [org?.org_id || null]
      );

      // Academy Billing Transactions
      const academyBillingRes = await query(
        `SELECT tx_id, provider, provider_tx_ref, amount, currency, status, created_at
         FROM payment_transactions
         WHERE user_id = $1
         ORDER BY created_at DESC
         LIMIT 6;`, [dbUser.user_id]
      );

      // Trust Score Optimization Checklist
      const verifiedKycCount = roster.filter((r) => r.current_trust_tier !== 'L0').length;
      const kycCompletionRate = roster.length > 0 ? Math.round((verifiedKycCount / roster.length) * 100) : 0;
      const trustScoreAudit = {
        currentTrustScore: parseFloat(org?.trust_score || 0),
        targetScore: 100.0,
        kycCompletionRate,
        verifiedCoachesRatio: 'Not available',
        actions: [],
      };

      stats.academy = {
        organization: org,
        rosterCount: roster.length,
        roster,
        coaches: academyCoaches,
        events: academyEventsRes.rows,
        inquiries: academyInquiriesRes.rows,
        billingTransactions: academyBillingRes.rows,
        trustScoreAudit,
        pendingEndorsements: roster.filter((r) => Number(r.season_stats_count) > 0 && r.current_trust_tier !== 'L2').length,
      };
      }

      // ----------------------------------------------------------------------
      // E. REAL PLATFORM ADMIN & AUDIT DATA (From Neon DB)
      // ----------------------------------------------------------------------
      if (activeRole === 'platform_admin') {
      const totalUsersRes = await query(`SELECT COUNT(*)::int AS count FROM users;`);
      const totalAthletesRes = await query(`SELECT COUNT(*)::int AS count FROM athlete_profiles;`);
      const totalCoachesRes = await query(`SELECT COUNT(*)::int AS count FROM users WHERE role = 'coach' OR user_id IN (SELECT user_id FROM user_roles WHERE role = 'coach');`);
      const totalScoutsRes = await query(`SELECT COUNT(*)::int AS count FROM users WHERE role = 'scout' OR user_id IN (SELECT user_id FROM user_roles WHERE role = 'scout');`);
      const totalOrgsRes = await query(`SELECT COUNT(*)::int AS count FROM organizations;`);
      const pendingKycRes = await query(
        `SELECT COUNT(*)::int AS count FROM kyc_identity_documents WHERE status IN ('pending', 'flagged_review');`
      );

      const allKycDocsRes = await query(
        `SELECT k.kyc_doc_id, k.athlete_id, k.doc_type, k.status, k.created_at,
                k.ocr_extracted_json, k.ocr_match_confidence, k.exif_tamper_score, k.mrz_checksum_valid,
                u.full_name AS athlete_name, a.current_trust_tier
         FROM kyc_identity_documents k
         JOIN athlete_profiles a ON k.athlete_id = a.athlete_id
         JOIN users u ON a.user_id = u.user_id
         WHERE k.status IN ('pending', 'flagged_review')
         ORDER BY k.created_at DESC
         LIMIT 15;`
      );

      const auditLogsRes = await query(
        `SELECT log_id, action_type, target_table, target_id, after_state, created_at
         FROM system_audit_logs
         ORDER BY created_at DESC
         LIMIT 15;`
      );

      const competitionsRes = await query(
        `SELECT m.match_id AS id, m.competition_name AS title,
                COALESCE(home.country_code, away.country_code) AS country,
                m.match_date::text AS dates,
                CASE WHEN m.match_date < CURRENT_DATE THEN 'Completed' ELSE 'Upcoming' END AS status
         FROM matches m
         LEFT JOIN organizations home ON home.org_id = m.home_org_id
         LEFT JOIN organizations away ON away.org_id = m.away_org_id
         ORDER BY m.match_date DESC
         LIMIT 8;`
      );

      // Financials by Currency
      const revenueByCurrRes = await query(
        `SELECT currency, SUM(amount)::numeric(16,2) AS total_amount, COUNT(*)::int AS tx_count
         FROM payment_transactions
         WHERE status = 'succeeded'
         GROUP BY currency;`
      );

      const allTxsRes = await query(
        `SELECT pt.tx_id, pt.user_id, pt.provider, pt.provider_tx_ref, pt.amount, pt.currency, pt.status, pt.created_at,
                u.full_name AS customer_name, u.email AS customer_email
         FROM payment_transactions pt
         JOIN users u ON pt.user_id = u.user_id
         ORDER BY pt.created_at DESC
         LIMIT 20;`
      );

      // AI Scout Email Dispatches
      const dispatchesRes = await query(
        `SELECT ed.dispatch_id, ed.recipient_email, ed.email_subject, ed.created_at, ed.opened_at,
                u.full_name AS scout_name, o.title AS opportunity_title
         FROM ai_scout_email_dispatches ed
         LEFT JOIN users u ON ed.recipient_scout_id = u.user_id
         LEFT JOIN opportunities o ON ed.opportunity_id = o.opportunity_id
         ORDER BY ed.created_at DESC
         LIMIT 10;`
      );

      // Active Entitlements
      const entitlementsRes = await query(
        `SELECT ue.entitlement_id, ue.user_id, ue.plan, ue.is_active, ue.is_vip_override, ue.grant_reason,
                ue.starts_at, ue.expires_at, u.full_name AS user_name, u.email AS user_email, u.role AS user_role
         FROM user_entitlements ue
         JOIN users u ON ue.user_id = u.user_id
         ORDER BY ue.created_at DESC
         LIMIT 20;`
      );

      const [activeOpportunitiesRes, submissionsTotalRes, userGrowthRes, userCountriesRes, applicationGrowthRes] = await Promise.all([
        query(`SELECT COUNT(*)::int AS count FROM opportunities WHERE is_active = TRUE AND application_deadline >= CURRENT_DATE;`),
        query(`SELECT COUNT(*)::int AS count FROM opportunity_submissions;`),
        query(`SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM') AS month, COUNT(*)::int AS count
               FROM users WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '11 months'
               GROUP BY DATE_TRUNC('month', created_at) ORDER BY DATE_TRUNC('month', created_at);`),
        query(`SELECT country_code, COUNT(*)::int AS count FROM users
               GROUP BY country_code ORDER BY COUNT(*) DESC, country_code ASC LIMIT 10;`),
        query(`SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM') AS month, COUNT(*)::int AS count
               FROM opportunity_submissions WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '11 months'
               GROUP BY DATE_TRUNC('month', created_at) ORDER BY DATE_TRUNC('month', created_at);`),
      ]);

      stats.platformAdmin = {
        totalUsers: totalUsersRes.rows[0]?.count || 0,
        totalAthletes: totalAthletesRes.rows[0]?.count || 0,
        totalCoaches: totalCoachesRes.rows[0]?.count || 0,
        totalScouts: totalScoutsRes.rows[0]?.count || 0,
        totalOrgs: totalOrgsRes.rows[0]?.count || 0,
        pendingKycCount: pendingKycRes.rows[0]?.count || 0,
        pendingDocuments: allKycDocsRes.rows,
        recentAuditLogs: auditLogsRes.rows,
        competitions: competitionsRes.rows,
        financials: {
          currencies: revenueByCurrRes.rows,
          transactions: allTxsRes.rows,
        },
        emailDispatches: dispatchesRes.rows,
        entitlements: entitlementsRes.rows,
        analytics: {
          activeOpportunities: activeOpportunitiesRes.rows[0]?.count || 0,
          totalApplications: submissionsTotalRes.rows[0]?.count || 0,
          userGrowthByMonth: userGrowthRes.rows,
          usersByCountry: userCountriesRes.rows,
          applicationsByMonth: applicationGrowthRes.rows,
        },
      };
      }

      const scoped = {
        role: stats.role,
        primaryRole: stats.primaryRole,
        roles: stats.roles,
        user: stats.user,
      };
      if (activeRole === 'athlete') scoped.athlete = stats.athlete || null;
      if (activeRole === 'coach') scoped.coach = stats.coach || null;
      if (activeRole === 'scout') scoped.scout = stats.scout || null;
      if (activeRole === 'academy_admin') scoped.academy = stats.academy || null;
      if (activeRole === 'platform_admin') scoped.platformAdmin = stats.platformAdmin || null;

      return NextResponse.json({ success: true, stats: scoped });
    } catch (err) {
      console.error('❌ [Dashboard Stats Error]:', err);
      return NextResponse.json(
        { error: 'Failed to aggregate dashboard metrics', details: err.message },
        { status: 500 }
      );
    }
  }
);
