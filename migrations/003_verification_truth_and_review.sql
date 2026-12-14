-- Correct unsupported verification claims and allow safe resubmission after rejection.
ALTER TYPE provenance_source ADD VALUE IF NOT EXISTS 'manual_review';
ALTER TABLE kyc_identity_documents ADD COLUMN IF NOT EXISTS review_notes TEXT;

ALTER TABLE kyc_identity_documents
  DROP CONSTRAINT IF EXISTS kyc_identity_documents_doc_type_doc_number_sha256_key;
CREATE UNIQUE INDEX IF NOT EXISTS idx_kyc_active_document_fingerprint
  ON kyc_identity_documents(doc_type, doc_number_sha256)
  WHERE status IN ('pending', 'verified', 'flagged_review');

ALTER TABLE cv_combine_tests
  ADD COLUMN IF NOT EXISTS analysis_status VARCHAR(24) NOT NULL DEFAULT 'not_configured';
ALTER TABLE cv_combine_tests
  DROP CONSTRAINT IF EXISTS cv_combine_analysis_status_check;
ALTER TABLE cv_combine_tests
  ADD CONSTRAINT cv_combine_analysis_status_check
  CHECK (analysis_status IN ('not_configured', 'pending', 'verified', 'rejected'));

-- Historical records were created without an active CV analysis/review service.
-- Keep their submitted metrics and videos but make their lack of verification explicit.
UPDATE cv_combine_tests
SET analysis_status = 'not_configured'
WHERE analysis_status <> 'not_configured';

-- Reconcile legacy L3/L4 labels against the evidence workflows that actually exist.
WITH normalized AS (
  UPDATE athlete_profiles ap
  SET current_trust_tier = CASE
        WHEN ap.coach_endorser_id IS NOT NULL THEN 'L2'::trust_tier
        WHEN EXISTS (
          SELECT 1 FROM kyc_identity_documents k
          WHERE k.athlete_id = ap.athlete_id
            AND k.doc_type IN ('passport', 'national_id') AND k.status = 'verified'
        ) THEN 'L1'::trust_tier
        ELSE 'L0'::trust_tier
      END,
      tier_updated_at = NOW(), updated_at = NOW()
  WHERE ap.current_trust_tier IN ('L3', 'L4')
  RETURNING ap.athlete_id, ap.user_id, ap.current_trust_tier
)
INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
SELECT NULL, 'UNSUPPORTED_TIER_NORMALIZED', 'athlete_profiles', n.athlete_id,
       jsonb_build_object('previous_tier', 'legacy L3/L4', 'current_trust_tier', n.current_trust_tier, 'reason', 'No automated biometric or CV verification provider is configured.')
FROM normalized n;
