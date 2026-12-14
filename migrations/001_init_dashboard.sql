-- ==============================================================================
-- ATHLOLINK: Master Relational Schema Migration (Idempotent)
-- ==============================================================================

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM ('athlete', 'coach', 'scout', 'academy_admin', 'platform_admin');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'trust_tier') THEN
    CREATE TYPE trust_tier AS ENUM ('L0', 'L1', 'L2', 'L3', 'L4');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'shortlist_stage') THEN
    CREATE TYPE shortlist_stage AS ENUM ('discovery', 'shortlisted', 'film_reviewed', 'coach_contacted', 'trial_invited');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS users (
  user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  primary_role user_role NOT NULL DEFAULT 'athlete',
  full_name VARCHAR(150) NOT NULL,
  country_code CHAR(2) NOT NULL DEFAULT 'RW',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_roles (
  user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  role user_role NOT NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, role)
);

CREATE TABLE IF NOT EXISTS academies (
  academy_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
  name VARCHAR(180) NOT NULL,
  city VARCHAR(100) NOT NULL,
  country_code CHAR(2) NOT NULL,
  accreditation_body VARCHAR(100),
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS athlete_profiles (
  athlete_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  academy_id UUID REFERENCES academies(academy_id) ON DELETE SET NULL,
  slug VARCHAR(120) UNIQUE NOT NULL,
  sport VARCHAR(60) NOT NULL DEFAULT 'Basketball',
  position VARCHAR(40),
  graduation_year INT,
  trust_level trust_tier NOT NULL DEFAULT 'L0',
  height_cm NUMERIC(5,1),
  wingspan_cm NUMERIC(5,1),
  weight_kg NUMERIC(5,1),
  dominant_hand VARCHAR(15),
  kyc_status VARCHAR(30) NOT NULL DEFAULT 'unverified',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS athlete_season_stats (
  stat_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
  season_label VARCHAR(40) NOT NULL,
  games_played INT NOT NULL DEFAULT 0,
  ppg NUMERIC(4,1) DEFAULT 0,
  rpg NUMERIC(4,1) DEFAULT 0,
  apg NUMERIC(4,1) DEFAULT 0,
  fg_pct NUMERIC(4,1) DEFAULT 0,
  three_pt_pct NUMERIC(4,1) DEFAULT 0,
  mpg NUMERIC(4,1) DEFAULT 0,
  is_coach_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verified_by UUID REFERENCES users(user_id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cv_combine_tests (
  test_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
  drill_name VARCHAR(100) NOT NULL,
  metric_value NUMERIC(6,2) NOT NULL,
  metric_unit VARCHAR(20) NOT NULL,
  confidence_score NUMERIC(4,2) NOT NULL,
  video_hash VARCHAR(128) NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS training_sessions (
  session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id UUID REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
  org_id UUID REFERENCES organizations(org_id) ON DELETE SET NULL,
  coach_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
  coach_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
  session_date DATE NOT NULL,
  drill_focus VARCHAR(120) NOT NULL,
  duration_minutes INT NOT NULL DEFAULT 60 CHECK (duration_minutes > 0),
  intensity VARCHAR(30) NOT NULL DEFAULT 'Moderate',
  coach_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS athlete_achievements (
  achievement_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
  title VARCHAR(160) NOT NULL,
  event_name VARCHAR(160),
  award_year VARCHAR(20),
  tier_level VARCHAR(60),
  organization_name VARCHAR(180),
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS scout_shortlists (
  shortlist_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scout_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
  scout_user_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
  athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
  stage VARCHAR(40) NOT NULL DEFAULT 'shortlisted',
  notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (scout_id, athlete_id)
);

CREATE TABLE IF NOT EXISTS scout_inquiries (
  inquiry_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scout_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
  scout_user_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
  athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
  subject VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'sent',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS system_audit_logs (
  log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
  actor_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
  action_type VARCHAR(80) NOT NULL,
  target_table VARCHAR(80) NOT NULL,
  target_id UUID,
  state_diff JSONB,
  after_state JSONB,
  ip_address VARCHAR(45),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Optimization Indexes
CREATE INDEX IF NOT EXISTS idx_athlete_trust_pos ON athlete_profiles(trust_level, position);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON system_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_roles_user ON user_roles(user_id);
