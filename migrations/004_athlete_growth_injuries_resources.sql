CREATE TABLE IF NOT EXISTS athlete_progress_entries (
  progress_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
  metric_name VARCHAR(80) NOT NULL,
  metric_value NUMERIC(10,2) NOT NULL,
  unit VARCHAR(24) NOT NULL DEFAULT '',
  recorded_on DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_athlete_progress_history ON athlete_progress_entries(athlete_id, metric_name, recorded_on);

CREATE TABLE IF NOT EXISTS athlete_injury_reports (
  injury_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
  body_area VARCHAR(80) NOT NULL,
  occurred_on DATE NOT NULL DEFAULT CURRENT_DATE,
  severity VARCHAR(20) NOT NULL CHECK (severity IN ('mild', 'moderate', 'serious')),
  details TEXT,
  status VARCHAR(24) NOT NULL DEFAULT 'reported' CHECK (status IN ('reported', 'recovering', 'cleared')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_athlete_injuries ON athlete_injury_reports(athlete_id, occurred_on DESC);

CREATE TABLE IF NOT EXISTS athlete_profile_resources (
  resource_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
  title VARCHAR(120) NOT NULL,
  url TEXT NOT NULL,
  resource_type VARCHAR(40) NOT NULL DEFAULT 'stats',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_athlete_resources ON athlete_profile_resources(athlete_id, created_at DESC);
