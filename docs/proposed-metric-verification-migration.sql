-- Superseded by migrations/002_athlete_dashboard_workflows.sql.
-- Adds an auditable queue for metric evidence; approval logic will still require
-- an authorized reviewer and must update only the corresponding athlete metric.

BEGIN;

CREATE TABLE athlete_metric_verification_requests (
    request_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
    metric_key VARCHAR(32) NOT NULL CHECK (metric_key IN (
        'height_cm', 'weight_kg', 'wingspan_cm', 'standing_reach_cm',
        'standing_vertical', 'max_approach_vertical', 'three_quarter_sprint', 'lane_agility'
    )),
    submitted_value NUMERIC(7,2) NOT NULL,
    unit VARCHAR(16) NOT NULL,
    evidence_uri TEXT NOT NULL,
    status verification_status NOT NULL DEFAULT 'pending',
    reviewer_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
    reviewer_notes TEXT,
    requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reviewed_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_metric_verification_queue ON athlete_metric_verification_requests(status, requested_at DESC);
CREATE INDEX idx_metric_verification_athlete ON athlete_metric_verification_requests(athlete_id, requested_at DESC);

COMMIT;
