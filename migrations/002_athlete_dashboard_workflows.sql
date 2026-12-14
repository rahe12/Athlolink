-- Additive persistence for athlete messaging, metric evidence, and profile views.
BEGIN;

CREATE TABLE IF NOT EXISTS conversations (
  conversation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by UUID NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
  subject VARCHAR(200),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS conversation_participants (
  conversation_id UUID NOT NULL REFERENCES conversations(conversation_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_read_at TIMESTAMPTZ,
  PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE IF NOT EXISTS messages (
  message_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL,
  sender_user_id UUID NOT NULL,
  body TEXT NOT NULL CHECK (length(btrim(body)) BETWEEN 1 AND 10000),
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  edited_at TIMESTAMPTZ,
  FOREIGN KEY (conversation_id, sender_user_id)
    REFERENCES conversation_participants(conversation_id, user_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_conversation_participants_user
  ON conversation_participants(user_id, conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_time
  ON messages(conversation_id, sent_at DESC);

CREATE TABLE IF NOT EXISTS athlete_metric_verification_requests (
  request_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
  metric_key VARCHAR(32) NOT NULL CHECK (metric_key IN (
    'height_cm', 'weight_kg', 'wingspan_cm', 'standing_reach_cm',
    'standing_vertical', 'max_approach_vertical', 'three_quarter_sprint', 'lane_agility'
  )),
  submitted_value NUMERIC(7,2) NOT NULL CHECK (submitted_value > 0),
  unit VARCHAR(16) NOT NULL,
  evidence_uri TEXT NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
  reviewer_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
  reviewer_notes TEXT,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_metric_verification_queue
  ON athlete_metric_verification_requests(status, requested_at DESC);
CREATE INDEX IF NOT EXISTS idx_metric_verification_athlete
  ON athlete_metric_verification_requests(athlete_id, requested_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_metric_verification_one_pending
  ON athlete_metric_verification_requests(athlete_id, metric_key) WHERE status = 'pending';

CREATE TABLE IF NOT EXISTS athlete_profile_views (
  view_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
  viewer_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
  visitor_key CHAR(64) NOT NULL,
  viewed_on DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (athlete_id, visitor_key, viewed_on)
);

CREATE INDEX IF NOT EXISTS idx_athlete_profile_views_recent
  ON athlete_profile_views(athlete_id, viewed_on DESC);

COMMIT;
