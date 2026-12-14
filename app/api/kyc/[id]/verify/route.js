import { NextResponse } from 'next/server';
import { withAuth, ROLES } from '../../../../../lib/rbac.js';
import { query } from '../../../../../lib/db.js';

export const dynamic = 'force-dynamic';

const VALID_DECISIONS = ['verified', 'rejected', 'flagged_review'];

export const PATCH = withAuth(async (request, { params, user }) => {
  try {
    const body = await request.json();
    const decision = body.decision;
    const notes = body.notes;
    const verifiedDob = body.verifiedDob || null;
    if (!VALID_DECISIONS.includes(decision)) return NextResponse.json({ error: 'Choose verified, rejected, or flagged for follow-up.' }, { status: 400 });
    if (typeof notes !== 'string' || notes.trim().length < 5 || notes.length > 1000) {
      return NextResponse.json({ error: 'Add a review note of at least 5 characters for every decision.' }, { status: 400 });
    }

    const docRes = await query(
      `SELECT kyc_doc_id, athlete_id, doc_type, status
       FROM kyc_identity_documents WHERE kyc_doc_id = $1 LIMIT 1`, [params.id]
    );
    const doc = docRes.rows[0];
    if (!doc) return NextResponse.json({ error: 'KYC document not found.' }, { status: 404 });
    if (!['pending', 'flagged_review'].includes(doc.status)) return NextResponse.json({ error: 'Only pending or flagged documents can be reviewed.' }, { status: 409 });

    const currentYear = new Date().getFullYear();
    const expiryYear = body.passportExpiryYear == null || body.passportExpiryYear === '' ? null : Number(body.passportExpiryYear);
    if (doc.doc_type === 'passport' && decision === 'verified' && (!Number.isInteger(expiryYear) || expiryYear < currentYear)) {
      return NextResponse.json({ error: 'Enter a current or future passport expiry year before verifying this passport.' }, { status: 400 });
    }
    if (expiryYear !== null && (!Number.isInteger(expiryYear) || expiryYear < 2000 || expiryYear > currentYear + 20)) {
      return NextResponse.json({ error: 'Enter a valid passport expiry year.' }, { status: 400 });
    }
    if (verifiedDob) {
      const date = new Date(`${verifiedDob}T00:00:00Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(verifiedDob) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== verifiedDob || date > new Date()) {
        return NextResponse.json({ error: 'Enter a valid past date of birth.' }, { status: 400 });
      }
      if (!['passport', 'national_id'].includes(doc.doc_type) || decision !== 'verified') {
        return NextResponse.json({ error: 'A verified birth date can only be recorded while verifying a passport or national ID.' }, { status: 400 });
      }
    }

    // One statement keeps the document, athlete profile, audit event, and notice in sync.
    const result = await query(
      `WITH changed AS (
         UPDATE kyc_identity_documents
         SET status = $1, reviewed_by = $2, review_notes = $7, reviewed_at = NOW()
         WHERE kyc_doc_id = $3 AND status IN ('pending', 'flagged_review')
         RETURNING kyc_doc_id, athlete_id, doc_type, status, reviewed_at
       ), profile_changed AS (
         UPDATE athlete_profiles ap
         SET current_trust_tier = CASE
               WHEN c.status = 'verified' AND c.doc_type IN ('passport', 'national_id') AND ap.current_trust_tier = 'L0'
                 THEN 'L1'::trust_tier ELSE ap.current_trust_tier END,
             has_valid_passport = CASE WHEN c.status = 'verified' AND c.doc_type = 'passport' THEN $4 >= EXTRACT(YEAR FROM CURRENT_DATE) ELSE ap.has_valid_passport END,
             passport_expiry_year = CASE WHEN c.status = 'verified' AND c.doc_type = 'passport' THEN $4 ELSE ap.passport_expiry_year END,
             verified_dob = CASE WHEN c.status = 'verified' AND c.doc_type IN ('passport', 'national_id') THEN COALESCE($5::date, ap.verified_dob) ELSE ap.verified_dob END,
             dob_provenance = CASE WHEN c.status = 'verified' AND $5::date IS NOT NULL THEN 'manual_review'::provenance_source ELSE ap.dob_provenance END,
             guardian_consent_verified = CASE WHEN c.status = 'verified' AND c.doc_type = 'guardian_consent' THEN TRUE ELSE ap.guardian_consent_verified END,
             tier_updated_at = CASE WHEN c.status = 'verified' AND c.doc_type IN ('passport', 'national_id') THEN NOW() ELSE ap.tier_updated_at END
         FROM changed c WHERE ap.athlete_id = c.athlete_id
           AND c.status = 'verified'
           AND (c.doc_type IN ('passport', 'national_id', 'guardian_consent'))
         RETURNING ap.athlete_id, ap.user_id, ap.current_trust_tier
       ), audit AS (
         INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
         SELECT $2, 'KYC_DOCUMENT_REVIEWED', 'kyc_identity_documents', c.kyc_doc_id,
                jsonb_build_object('previous_status', $6, 'status', c.status, 'notes', $7, 'doc_type', c.doc_type,
                  'athlete_trust_tier', p.current_trust_tier, 'reviewed_by', $2)
         FROM changed c LEFT JOIN profile_changed p ON p.athlete_id = c.athlete_id
         RETURNING log_id
       ), notice AS (
         INSERT INTO notifications (user_id, title, message, type, link)
         SELECT ap.user_id, 'Identity document reviewed',
                'Your ' || replace(c.doc_type::text, '_', ' ') || ' was marked ' || replace(c.status::text, '_', ' ') || '. Reviewer note: ' || $7,
                'kyc', '/kyc'
         FROM changed c JOIN athlete_profiles ap ON ap.athlete_id = c.athlete_id
         RETURNING notification_id
       )
       SELECT c.kyc_doc_id, c.status, c.reviewed_at, p.current_trust_tier
       FROM changed c LEFT JOIN profile_changed p ON p.athlete_id = c.athlete_id`,
      [decision, user.userId, doc.kyc_doc_id, expiryYear, verifiedDob, doc.status, notes.trim()]
    );
    if (!result.rowCount) return NextResponse.json({ error: 'This document was reviewed by someone else. Refresh the queue.' }, { status: 409 });
    const reviewed = result.rows[0];
    return NextResponse.json({
      success: true,
      message: `Document marked ${reviewed.status}. The review note and decision were recorded.`,
      kycDocId: reviewed.kyc_doc_id,
      newStatus: reviewed.status,
      currentTrustTier: reviewed.current_trust_tier || undefined,
    });
  } catch (error) {
    console.error('KYC review failed:', error);
    return NextResponse.json({ error: 'Could not save the KYC review.' }, { status: 500 });
  }
}, { roles: [ROLES.PLATFORM_ADMIN] });
