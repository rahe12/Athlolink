ALTER TABLE kyc_identity_documents
  ADD COLUMN IF NOT EXISTS ocr_result_encrypted TEXT;

ALTER TABLE kyc_identity_documents
  ALTER COLUMN ocr_match_confidence DROP NOT NULL;
