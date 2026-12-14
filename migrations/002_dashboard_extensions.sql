-- ==============================================================================
-- ATHLOLINK: Dashboard Extensions Migration (002_dashboard_extensions.sql)
-- Safe & Idempotent: Adds notifications, player readiness, and development goals
-- ==============================================================================

-- 1. System Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
  notification_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(50) NOT NULL DEFAULT 'system', -- 'kyc', 'endorsement', 'scout', 'opportunity', 'billing', 'combine'
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, created_at DESC);

-- 2. Daily Player Readiness & Workload Tracking
CREATE TABLE IF NOT EXISTS player_readiness_logs (
  readiness_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
  coach_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status VARCHAR(40) NOT NULL DEFAULT 'full_practice', -- 'full_practice', 'limited_practice', 'rest_minor_injury', 'unavailable'
  minutes_played INT NOT NULL DEFAULT 0 CHECK (minutes_played >= 0),
  rpe_load_score INT CHECK (rpe_load_score BETWEEN 1 AND 10), -- Rate of Perceived Exertion (1-10)
  sleep_hours NUMERIC(3,1),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (athlete_id, log_date)
);

CREATE INDEX IF NOT EXISTS idx_readiness_athlete ON player_readiness_logs(athlete_id, log_date DESC);

-- 3. Player Development Goals
CREATE TABLE IF NOT EXISTS player_development_goals (
  goal_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
  coach_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
  metric_name VARCHAR(100) NOT NULL, -- e.g., 'three_p_pct', 'vertical_jump_cm', 'ft_pct', 'three_quarter_sprint_sec'
  category VARCHAR(50) NOT NULL DEFAULT 'shooting', -- 'shooting', 'athleticism', 'defense', 'tactical'
  current_value NUMERIC(8,2) NOT NULL,
  target_value NUMERIC(8,2) NOT NULL,
  unit VARCHAR(20) NOT NULL, -- '%', 'cm', 'sec'
  deadline DATE,
  status VARCHAR(30) NOT NULL DEFAULT 'in_progress', -- 'in_progress', 'achieved', 'needs_focus'
  coach_feedback TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_goals_athlete ON player_development_goals(athlete_id, status);
