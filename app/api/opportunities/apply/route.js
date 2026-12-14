import { NextResponse } from 'next/server';
import { z } from 'zod';
import { withAuth, ROLES, hasRole } from '../../../../lib/rbac.js';
import { query } from '../../../../lib/db.js';

export const dynamic = 'force-dynamic';

const ApplySchema = z.object({
  opportunityId: z.string().uuid('opportunityId must be a valid UUID'),
  athleteId: z.string().uuid('athleteId must be a valid UUID').optional(),
});

/**
 * GET /api/opportunities/apply
 * Lists all submissions for the authenticated athlete or requested athlete.
 */
export const GET = withAuth(async (request, { user }) => {
  try {
    const { searchParams } = new URL(request.url);
    const opportunityId = searchParams.get('opportunityId');
    if (opportunityId && hasRole(user, [ROLES.SCOUT, ROLES.ACADEMY_ADMIN, ROLES.PLATFORM_ADMIN])) {
      const owner = await query(
        `SELECT o.posted_by, o.org_id FROM opportunities o
         WHERE o.opportunity_id = $1 AND (
           o.posted_by = $2 OR $3::boolean OR EXISTS (
             SELECT 1 FROM organization_members m WHERE m.org_id = o.org_id AND m.user_id = $2 AND m.left_at IS NULL
               AND (($4::boolean AND m.org_role = 'scout') OR ($5::boolean AND m.org_role = 'director'))
           )
         ) LIMIT 1`,
        [opportunityId, user.userId, hasRole(user, ROLES.PLATFORM_ADMIN), hasRole(user, ROLES.SCOUT), hasRole(user, ROLES.ACADEMY_ADMIN)]
      );
      if (!owner.rows[0]) return NextResponse.json({ error: 'Opportunity not found or you cannot review its applications.' }, { status: 404 });
      const applications = await query(
        `SELECT s.submission_id, s.opportunity_id, s.athlete_id, s.submission_source,
                s.eligibility_match_score, s.stage, s.scout_notes, s.created_at, s.updated_at,
                u.full_name, u.avatar_url, ap.public_slug, ap.nationality_code,
                ap.primary_position, ap.secondary_position, ap.height_cm, ap.weight_kg,
                ap.current_trust_tier, ap.wingspan_cm
         FROM opportunity_submissions s
         JOIN athlete_profiles ap ON ap.athlete_id = s.athlete_id
         JOIN users u ON u.user_id = ap.user_id
         WHERE s.opportunity_id = $1
         ORDER BY s.created_at DESC`,
        [opportunityId]
      );
      return NextResponse.json({ success: true, applications: applications.rows });
    }

    // Athletes may view only their own applications. Staff must be linked to the athlete's organization.
    let athleteId = null;
    const athleteRes = await query(
      `SELECT athlete_id FROM athlete_profiles WHERE user_id = $1 LIMIT 1;`,
      [user.userId]
    );

    if (athleteRes.rows.length > 0) {
      athleteId = athleteRes.rows[0].athlete_id;
    } else {
      athleteId = searchParams.get('athleteId');
    }

    if (!athleteId) {
      return NextResponse.json({ success: true, submissions: [] });
    }

    const ownerRes = await query('SELECT user_id, primary_org_id FROM athlete_profiles WHERE athlete_id = $1 LIMIT 1;', [athleteId]);
    const athleteOwner = ownerRes.rows[0];
    if (!athleteOwner) return NextResponse.json({ error: 'Athlete not found.' }, { status: 404 });
    if (athleteOwner.user_id !== user.userId) {
      if (!hasRole(user, [ROLES.COACH, ROLES.ACADEMY_ADMIN, ROLES.PLATFORM_ADMIN])) {
        return NextResponse.json({ error: 'You can only view your own applications.' }, { status: 403 });
      }
      const isAdmin = hasRole(user, ROLES.PLATFORM_ADMIN);
      if (!isAdmin && !athleteOwner.primary_org_id) {
        return NextResponse.json({ error: 'This athlete is not linked to an organization.' }, { status: 403 });
      }
      if (!isAdmin) {
        const membership = await query(
          `SELECT 1 FROM organization_members
           WHERE user_id = $1 AND org_id = $2 AND left_at IS NULL
             AND (($3::boolean AND org_role IN ('head_coach', 'assistant_coach', 'director'))
               OR ($4::boolean AND org_role = 'director'))
           LIMIT 1`,
          [user.userId, athleteOwner.primary_org_id, hasRole(user, ROLES.COACH), hasRole(user, ROLES.ACADEMY_ADMIN)]
        );
        if (!membership.rows[0]) return NextResponse.json({ error: 'You are not linked to this athlete organization.' }, { status: 403 });
      }
    }

    const res = await query(
      `SELECT os.submission_id, os.opportunity_id, os.athlete_id, os.submission_source,
              os.eligibility_match_score, os.stage, os.scout_notes, os.created_at, os.updated_at,
              o.title AS opportunity_title, o.opp_type, o.location_country, o.location_city,
              o.min_trust_tier, o.application_deadline, org.name AS organization_name
       FROM opportunity_submissions os
       JOIN opportunities o ON os.opportunity_id = o.opportunity_id
       LEFT JOIN organizations org ON o.org_id = org.org_id
       WHERE os.athlete_id = $1
       ORDER BY os.created_at DESC;`,
      [athleteId]
    );

    return NextResponse.json({ success: true, submissions: res.rows });
  } catch (err) {
    console.error('Submissions fetch error:', err);
    return NextResponse.json({ error: 'Failed to fetch opportunity submissions', details: err.message }, { status: 500 });
  }
});

/**
 * POST /api/opportunities/apply
 * Athlete submits an official recruitment application for an opportunity.
 */
export const POST = withAuth(async (request, { user }) => {
  try {
    const body = await request.json();
    const parseResult = ApplySchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json({ error: 'Invalid payload', details: parseResult.error.flatten() }, { status: 400 });
    }

    const { opportunityId } = parseResult.data;

    // Resolve the athlete from the session. Staff can act only for a linked organization athlete.
    let athleteId = parseResult.data.athleteId;
    const isAthlete = hasRole(user, ROLES.ATHLETE);
    const isAdmin = hasRole(user, ROLES.PLATFORM_ADMIN);
    if (!athleteId || isAthlete) {
      const athleteRes = await query(
        `SELECT athlete_id, user_id, current_trust_tier, primary_position, height_cm, has_valid_passport
         FROM athlete_profiles WHERE user_id = $1 LIMIT 1;`,
        [user.userId]
      );
      if (athleteRes.rows.length === 0) {
        return NextResponse.json({ error: 'Athlete profile not found for this user.' }, { status: 404 });
      }
      athleteId = athleteRes.rows[0].athlete_id;
    } else if (!isAdmin) {
      const membership = await query(
        `SELECT 1 FROM athlete_profiles ap JOIN organization_members om ON om.org_id = ap.primary_org_id
         WHERE ap.athlete_id = $1 AND om.user_id = $2 AND om.left_at IS NULL
           AND (($3::boolean AND om.org_role IN ('head_coach', 'assistant_coach', 'director'))
             OR ($4::boolean AND om.org_role = 'director'))
         LIMIT 1`,
        [athleteId, user.userId, hasRole(user, ROLES.COACH), hasRole(user, ROLES.ACADEMY_ADMIN)]
      );
      if (!membership.rows[0]) return NextResponse.json({ error: 'You are not linked to this athlete organization.' }, { status: 403 });
    }

    // 2. Fetch Athlete and Opportunity details to compute match score
    const athleteRes = await query(
      `SELECT athlete_id, user_id, current_trust_tier, primary_position, height_cm, has_valid_passport
       FROM athlete_profiles WHERE athlete_id = $1 LIMIT 1;`,
      [athleteId]
    );
    const athlete = athleteRes.rows[0];

    const oppRes = await query(
      `SELECT opportunity_id, title, opp_type, min_trust_tier, required_positions,
              min_height_cm, requires_valid_passport, application_deadline, is_active
       FROM opportunities WHERE opportunity_id = $1 LIMIT 1;`,
      [opportunityId]
    );

    if (oppRes.rows.length === 0) {
      return NextResponse.json({ error: 'Opportunity not found.' }, { status: 404 });
    }
    const opp = oppRes.rows[0];

    if (!opp.is_active) {
      return NextResponse.json({ error: 'This opportunity is no longer accepting applications.' }, { status: 400 });
    }

    // Check application deadline
    if (new Date(opp.application_deadline) < new Date()) {
      return NextResponse.json({ error: 'Application deadline has passed.' }, { status: 400 });
    }

    // 3. Prevent duplicate submissions
    const dupCheck = await query(
      `SELECT submission_id, stage FROM opportunity_submissions
       WHERE opportunity_id = $1 AND athlete_id = $2 LIMIT 1;`,
      [opportunityId, athleteId]
    );
    if (dupCheck.rows.length > 0) {
      return NextResponse.json(
        { error: 'You have already submitted an application for this opportunity.', stage: dupCheck.rows[0].stage },
        { status: 409 }
      );
    }

    // 4. Calculate real eligibility match score
    const tierRanks = { L0: 0, L1: 1, L2: 2, L3: 3, L4: 4 };
    let score = 70.0; // Base score
    const athleteTierRank = tierRanks[athlete.current_trust_tier] || 0;
    const requiredTierRank = tierRanks[opp.min_trust_tier] || 0;

    if (athleteTierRank >= requiredTierRank) {
      score += 15.0;
    } else {
      score -= (requiredTierRank - athleteTierRank) * 20.0;
    }

    if (opp.required_positions && opp.required_positions.length > 0) {
      if (opp.required_positions.includes(athlete.primary_position)) {
        score += 10.0;
      } else {
        score -= 15.0;
      }
    }

    if (opp.min_height_cm && athlete.height_cm) {
      if (parseFloat(athlete.height_cm) >= parseFloat(opp.min_height_cm)) {
        score += 5.0;
      }
    }

    if (opp.requires_valid_passport) {
      if (athlete.has_valid_passport) {
        score += 5.0;
      } else {
        score -= 20.0;
      }
    }

    const finalMatchScore = Math.min(100.0, Math.max(10.0, score));

    // 5. Insert submission
    const res = await query(
      `INSERT INTO opportunity_submissions (
         opportunity_id, athlete_id, submitted_by, submission_source, eligibility_match_score, stage
       ) VALUES ($1, $2, $3, $5, $4, 'assigned')
       RETURNING submission_id, opportunity_id, athlete_id, eligibility_match_score, stage, created_at;`,
      [opportunityId, athleteId, user.userId, isAthlete ? 'athlete_applied' : (isAdmin ? 'admin_curated' : 'coach_assigned'), finalMatchScore]
    );

    const submission = res.rows[0];

    // 6. Create in-app notification
    await query(
      `INSERT INTO notifications (user_id, title, message, type, link)
       VALUES ($1, 'Application Dispatched', $2, 'opportunity', '/dashboard?tab=opportunities');`,
      [athlete.user_id, `Your application for "${opp.title}" was submitted with a ${finalMatchScore.toFixed(0)}% match score.`]
    );

    // 7. Audit log
    await query(
      `INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
       VALUES ($1, 'OPPORTUNITY_APPLICATION_SUBMITTED', 'opportunity_submissions', $2, $3);`,
      [user.userId, submission.submission_id, JSON.stringify(submission)]
    );

    return NextResponse.json({
      success: true,
      message: 'Application successfully submitted!',
      submission,
    });
  } catch (err) {
    console.error('Application submission error:', err);
    return NextResponse.json({ error: 'Failed to submit application', details: err.message }, { status: 500 });
  }
}, { roles: [ROLES.ATHLETE, ROLES.COACH, ROLES.ACADEMY_ADMIN, ROLES.PLATFORM_ADMIN] });

const ReviewSchema = z.object({
  submissionId: z.string().uuid(),
  stage: z.enum(['assigned', 'shortlisted', 'film_reviewed', 'coach_contacted', 'trial_invited', 'placed', 'declined']).optional(),
  notes: z.string().max(4000).nullable().optional(),
}).refine((value) => value.stage !== undefined || value.notes !== undefined, { message: 'Provide a stage or review note.' });

export const PATCH = withAuth(async (request, { user }) => {
  try {
    const parsed = ReviewSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: 'Invalid application review.', details: parsed.error.flatten() }, { status: 400 });
    const { submissionId, stage, notes } = parsed.data;
    const access = await query(
      `SELECT s.athlete_id, ap.user_id AS athlete_user_id, o.opportunity_id
       FROM opportunity_submissions s
       JOIN opportunities o ON o.opportunity_id = s.opportunity_id
       JOIN athlete_profiles ap ON ap.athlete_id = s.athlete_id
       WHERE s.submission_id = $1 AND (
         o.posted_by = $2 OR $3::boolean OR EXISTS (
           SELECT 1 FROM organization_members m WHERE m.org_id = o.org_id AND m.user_id = $2 AND m.left_at IS NULL
             AND (($4::boolean AND m.org_role = 'scout') OR ($5::boolean AND m.org_role = 'director'))
         )
       ) LIMIT 1`,
      [submissionId, user.userId, hasRole(user, ROLES.PLATFORM_ADMIN), hasRole(user, ROLES.SCOUT), hasRole(user, ROLES.ACADEMY_ADMIN)]
    );
    if (!access.rows[0]) return NextResponse.json({ error: 'Application not found or you cannot review it.' }, { status: 404 });

    const updated = await query(
      `UPDATE opportunity_submissions SET
         stage = COALESCE($1::pipeline_stage, stage),
         scout_notes = COALESCE($2, scout_notes), updated_at = NOW()
       WHERE submission_id = $3
       RETURNING submission_id, stage, scout_notes, updated_at`,
      [stage || null, notes === undefined ? null : notes, submissionId]
    );
    await query(
      `INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
       VALUES ($1, 'OPPORTUNITY_APPLICATION_REVIEWED', 'opportunity_submissions', $2, $3)`,
      [user.userId, submissionId, JSON.stringify(updated.rows[0])]
    );
    if (stage) {
      await query(
        `INSERT INTO notifications (user_id, title, message, type, link)
         VALUES ($1, 'Application status updated', $2, 'opportunity', '/dashboard?section=opportunities')`,
        [access.rows[0].athlete_user_id, `Your opportunity application is now ${stage.replaceAll('_', ' ')}.`]
      );
    }
    return NextResponse.json({ success: true, application: updated.rows[0] });
  } catch (error) {
    console.error('Application review failed:', error);
    return NextResponse.json({ error: 'Could not update the application.' }, { status: 500 });
  }
}, { roles: [ROLES.SCOUT, ROLES.ACADEMY_ADMIN, ROLES.PLATFORM_ADMIN] });
