-- ============================================================================
-- ATHLOLINK — PRODUCTION POSTGRESQL DATABASE SCHEMA (v2.1 Enterprise Standard)
-- Covers: Users & RBAC, 5-Domain Athlete Passport + Bio & Intro Video,
--         Historical Season Stats & Career Progression,
--         L0-L4 Trust Ladder, AI Document OCR & Biometrics Vault,
--         Computer Vision Combine & Game Shot Charts, Coach Opponent Scouting,
--         Opportunities & Curated Assignments, AI Scout Email Dispatch,
--         Decoupled Entitlements, Admin VIP Overrides & Mobile Money Billing.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 0. AUTOMATIC TIMESTAMP TRIGGER FUNCTION
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- 1. ENUMS & DOMAIN TYPES
-- ----------------------------------------------------------------------------
CREATE TYPE user_role AS ENUM ('athlete', 'coach', 'academy_admin', 'scout', 'platform_admin');
CREATE TYPE trust_tier AS ENUM ('L0', 'L1', 'L2', 'L3', 'L4');
CREATE TYPE verification_status AS ENUM ('pending', 'verified', 'rejected', 'expired', 'flagged_review');
CREATE TYPE provenance_source AS ENUM ('self_reported', 'ai_ocr', 'cv_verified', 'academy_endorsed', 'combine_audited');
CREATE TYPE document_type AS ENUM ('passport', 'national_id', 'birth_certificate', 'school_transcript', 'guardian_consent');
CREATE TYPE drill_type AS ENUM ('standing_vertical', 'max_approach_vertical', 'three_quarter_sprint', 'lane_agility', 'spot_up_shooting');
CREATE TYPE opportunity_type AS ENUM ('club_tryout', 'college_scholarship', 'showcase_combine', 'pro_contract');
CREATE TYPE pipeline_stage AS ENUM ('assigned', 'shortlisted', 'film_reviewed', 'coach_contacted', 'trial_invited', 'placed', 'declined');
CREATE TYPE entitlement_plan AS ENUM ('scout_free', 'scout_pro', 'scout_vip_comp', 'athlete_l3_pass', 'academy_pilot', 'academy_pro');
CREATE TYPE payment_provider AS ENUM ('flutterwave_momo', 'paystack', 'stripe_card', 'admin_comp_grant');

-- ----------------------------------------------------------------------------
-- 2. CORE IDENTITY, RBAC & ORGANIZATIONS (ACADEMIES / CLUBS / AGENCIES)
-- ----------------------------------------------------------------------------
CREATE TABLE users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone_e164 VARCHAR(32) UNIQUE,
    password_hash TEXT NOT NULL,
    role user_role NOT NULL,
    full_name VARCHAR(180) NOT NULL,
    country_code CHAR(2) NOT NULL, -- ISO 3166-1 alpha-2 (e.g., 'RW', 'KE', 'UG', 'GH')
    avatar_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    email_verified_at TIMESTAMPTZ,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE organizations (
    org_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    org_type VARCHAR(50) NOT NULL CHECK (org_type IN ('academy', 'school', 'club', 'federation', 'scouting_agency')),
    country_code CHAR(2) NOT NULL,
    city VARCHAR(100) NOT NULL,
    logo_url TEXT,
    trust_score NUMERIC(5,2) NOT NULL DEFAULT 50.00 CHECK (trust_score BETWEEN 0 AND 100),
    is_accredited BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID REFERENCES users(user_id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_organizations_updated_at
BEFORE UPDATE ON organizations
FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE organization_members (
    membership_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES organizations(org_id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    org_role VARCHAR(50) NOT NULL CHECK (org_role IN ('director', 'head_coach', 'assistant_coach', 'scout', 'athlete')),
    jersey_number VARCHAR(10),
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    left_at TIMESTAMPTZ,
    UNIQUE (org_id, user_id)
);

-- ----------------------------------------------------------------------------
-- 3. 5-DOMAIN ATHLETE PASSPORT, BIO & INTRO VIDEO + L0-L4 TRUST LADDER
-- ----------------------------------------------------------------------------
CREATE TABLE athlete_profiles (
    athlete_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    primary_org_id UUID REFERENCES organizations(org_id) ON DELETE SET NULL,
    public_slug VARCHAR(120) UNIQUE NOT NULL, -- e.g., 'kofi-mensah-al-km09'
    qr_code_token VARCHAR(64) UNIQUE NOT NULL,

    -- Trust Ladder State
    current_trust_tier trust_tier NOT NULL DEFAULT 'L0',
    tier_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Domain 1: Legal Identity & Eligibility (Public Safe Fields)
    verified_dob DATE,
    dob_provenance provenance_source NOT NULL DEFAULT 'self_reported',
    age_bracket VARCHAR(16) CHECK (age_bracket IN ('U16', 'U18', 'U21', 'Senior')),
    nationality_code CHAR(2) NOT NULL,
    dual_nationality_code CHAR(2),
    has_valid_passport BOOLEAN NOT NULL DEFAULT FALSE,
    passport_expiry_year INT,
    fiba_or_fifa_id VARCHAR(64),
    is_minor BOOLEAN NOT NULL DEFAULT FALSE,
    guardian_consent_verified BOOLEAN NOT NULL DEFAULT FALSE,

    -- Domain 2: Anthropometrics (Biometrics)
    height_cm NUMERIC(5,2),
    height_provenance provenance_source NOT NULL DEFAULT 'self_reported',
    wingspan_cm NUMERIC(5,2),
    wingspan_provenance provenance_source NOT NULL DEFAULT 'self_reported',
    standing_reach_cm NUMERIC(5,2),
    weight_kg NUMERIC(5,2),
    dominant_hand VARCHAR(10) CHECK (dominant_hand IN ('left', 'right', 'ambidextrous')),

    -- Domain 4: Sport-Specific & Tactical Profile
    sport VARCHAR(32) NOT NULL DEFAULT 'basketball',
    primary_position VARCHAR(32) NOT NULL,
    secondary_position VARCHAR(32),
    playstyle_archetype VARCHAR(80),
    -- Cached career/current season summary metrics
    season_ppg NUMERIC(4,1),
    season_rpg NUMERIC(4,1),
    season_apg NUMERIC(4,1),
    season_fg_pct NUMERIC(4,1),
    season_3p_pct NUMERIC(4,1),

    -- Domain 5: Academic & Recruitment Readiness
    school_name VARCHAR(180),
    graduation_year INT,
    gpa_or_standing VARCHAR(40),
    languages TEXT[] DEFAULT ARRAY['English'],
    availability_status VARCHAR(40) DEFAULT 'open_to_offers',

    -- Athlete Personal Bio & Story
    headline VARCHAR(160), -- e.g., "6'6 Two-Way Wing | 2027 Class | Kigali & Accra"
    bio_story TEXT, -- Personal journey, work ethic, background
    playing_philosophy TEXT, -- Tactical mindset & strengths
    career_goals TEXT, -- NCAA D1, BAL, European Pro Academy targets
    coach_endorsement_quote TEXT,
    coach_endorser_id UUID REFERENCES users(user_id),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_athlete_profiles_updated_at
BEFORE UPDATE ON athlete_profiles
FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- Historical Season-by-Season Progression (Prevents stats overwriting)
CREATE TABLE athlete_season_stats (
    stat_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
    season_year VARCHAR(20) NOT NULL, -- e.g. '2023-2024'
    team_or_org_id UUID REFERENCES organizations(org_id) ON DELETE SET NULL,
    competition_name VARCHAR(120) NOT NULL, -- e.g. 'National Youth League', 'BAL Qualifiers'
    games_played INT NOT NULL DEFAULT 0 CHECK (games_played >= 0),
    minutes_per_game NUMERIC(4,1),
    ppg NUMERIC(4,1),
    rpg NUMERIC(4,1),
    apg NUMERIC(4,1),
    spg NUMERIC(4,1),
    bpg NUMERIC(4,1),
    fg_pct NUMERIC(4,1),
    three_p_pct NUMERIC(4,1),
    ft_pct NUMERIC(4,1),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (athlete_id, season_year, competition_name)
);

-- Athlete Introduction & Story Videos (Self-Intro, Scouting Pitch, Bio Video)
CREATE TABLE athlete_intro_videos (
    intro_video_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
    title VARCHAR(160) NOT NULL DEFAULT 'My Story & Basketball Journey',
    video_url_hls TEXT NOT NULL, -- Adaptive bitrate stream (360p/480p/720p)
    thumbnail_url TEXT NOT NULL,
    duration_seconds INT NOT NULL CHECK (duration_seconds BETWEEN 10 AND 300),
    language_spoken VARCHAR(40) DEFAULT 'English',
    auto_transcript TEXT, -- AI-generated searchable transcript for scouts
    biometric_face_match_score NUMERIC(5,2), -- Matches speaker to verified ID selfie
    is_biometric_verified BOOLEAN NOT NULL DEFAULT FALSE,
    is_featured BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 4. ISOLATED AI IDENTITY, DOCUMENT OCR & BIOMETRIC KYC VAULT
-- ----------------------------------------------------------------------------
CREATE TABLE kyc_identity_documents (
    kyc_doc_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
    doc_type document_type NOT NULL,
    encrypted_file_uri TEXT NOT NULL, -- AES-256 encrypted S3 object key
    doc_number_sha256 CHAR(64) NOT NULL, -- Deduplication hash preventing duplicate fake accounts
    mrz_checksum_valid BOOLEAN,
    exif_tamper_score NUMERIC(5,2), -- 0 = clean, >50 = flagged manipulation
    ocr_extracted_json JSONB NOT NULL, -- {full_name, dob, nationality, expiry_date}
    ocr_match_confidence NUMERIC(5,2) NOT NULL,
    status verification_status NOT NULL DEFAULT 'pending',
    reviewed_by UUID REFERENCES users(user_id),
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (doc_type, doc_number_sha256)
);

CREATE TABLE biometric_liveness_checks (
    liveness_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
    kyc_doc_id UUID REFERENCES kyc_identity_documents(kyc_doc_id) ON DELETE SET NULL,
    selfie_video_uri TEXT NOT NULL,
    face_embedding_sha256 CHAR(64) NOT NULL,
    id_to_selfie_similarity NUMERIC(5,2) NOT NULL, -- Must be >= 92.00 to pass
    liveness_passed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 5. COMPUTER VISION (CV) COMBINE TESTS & TAMPER-PROOF CLIPS
-- ----------------------------------------------------------------------------
CREATE TABLE cv_combine_tests (
    test_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
    drill drill_type NOT NULL,
    raw_video_uri TEXT NOT NULL,
    annotated_overlay_uri TEXT, -- Video stamped with skeleton keypoints & cryptographic timestamp
    primary_metric_value NUMERIC(8,3) NOT NULL, -- e.g., 78.400 cm or 3.120 sec
    primary_metric_unit VARCHAR(16) NOT NULL, -- 'cm', 'sec', 'pct'
    secondary_metrics_json JSONB, -- {flight_time_s: 0.71, takeoff_angle: 84.2}
    cv_confidence_score NUMERIC(5,2) NOT NULL,
    anti_splice_passed BOOLEAN NOT NULL DEFAULT FALSE,
    cross_video_face_match NUMERIC(5,2), -- Verifies athlete in drill == verified ID selfie
    trust_level_granted trust_tier NOT NULL DEFAULT 'L3', -- 'L3' self-recorded, 'L4' live combine audited
    audited_by UUID REFERENCES users(user_id),
    captured_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. COACH TEAM & OPPONENT SCOUTING + AUTOMATED MATCH SHOT CHARTS
-- ----------------------------------------------------------------------------
CREATE TABLE matches (
    match_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    home_org_id UUID NOT NULL REFERENCES organizations(org_id),
    away_org_id UUID NOT NULL REFERENCES organizations(org_id),
    competition_name VARCHAR(160) NOT NULL,
    match_date DATE NOT NULL,
    home_score INT,
    away_score INT,
    full_game_video_hls TEXT,
    box_score_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE match_shot_events (
    shot_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id UUID NOT NULL REFERENCES matches(match_id) ON DELETE CASCADE,
    athlete_id UUID REFERENCES athlete_profiles(athlete_id) ON DELETE SET NULL,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    quarter INT NOT NULL CHECK (quarter >= 1), -- Supports 1-4 standard periods + unlimited Overtime (OT1, OT2, ...)
    game_clock_sec INT,
    court_x_m NUMERIC(5,2) NOT NULL, -- Homography-mapped court X coordinate
    court_y_m NUMERIC(5,2) NOT NULL, -- Homography-mapped court Y coordinate
    shot_points INT NOT NULL CHECK (shot_points IN (2, 3)),
    is_made BOOLEAN NOT NULL,
    play_tag VARCHAR(64), -- 'pick_and_roll', 'iso_drive', 'catch_and_shoot', 'transition'
    clip_url TEXT,
    provenance provenance_source NOT NULL DEFAULT 'cv_verified'
);

CREATE TABLE opponent_scouting_packets (
    packet_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id UUID NOT NULL REFERENCES matches(match_id) ON DELETE CASCADE,
    prepared_for_org_id UUID NOT NULL REFERENCES organizations(org_id),
    generated_by UUID NOT NULL REFERENCES users(user_id),
    tactical_summary_json JSONB NOT NULL, -- Key tendencies, defensive schemes, top threats
    pdf_export_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 7. RECRUITMENT OPPORTUNITIES, ASSIGNMENTS, SCOUT CRM & AI EMAIL DISPATCH
-- ----------------------------------------------------------------------------
CREATE TABLE opportunities (
    opportunity_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    posted_by UUID NOT NULL REFERENCES users(user_id),
    org_id UUID REFERENCES organizations(org_id),
    title VARCHAR(200) NOT NULL,
    opp_type opportunity_type NOT NULL,
    description TEXT NOT NULL,
    location_country CHAR(2) NOT NULL,
    location_city VARCHAR(100),
    -- Eligibility Gates
    min_trust_tier trust_tier NOT NULL DEFAULT 'L2',
    required_positions TEXT[],
    birth_year_min INT,
    birth_year_max INT,
    min_height_cm NUMERIC(5,2),
    requires_valid_passport BOOLEAN NOT NULL DEFAULT FALSE,
    application_deadline DATE NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_opportunities_updated_at
BEFORE UPDATE ON opportunities
FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE opportunity_submissions (
    submission_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    opportunity_id UUID NOT NULL REFERENCES opportunities(opportunity_id) ON DELETE CASCADE,
    athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
    submitted_by UUID NOT NULL REFERENCES users(user_id), -- Athlete (self-apply) OR Coach/Admin (assigned)
    submission_source VARCHAR(32) NOT NULL CHECK (submission_source IN ('athlete_applied', 'coach_assigned', 'admin_curated')),
    eligibility_match_score NUMERIC(5,2) NOT NULL,
    stage pipeline_stage NOT NULL DEFAULT 'assigned',
    scout_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (opportunity_id, athlete_id)
);

CREATE TRIGGER trg_opportunity_submissions_updated_at
BEFORE UPDATE ON opportunity_submissions
FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE ai_scout_email_dispatches (
    dispatch_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sent_by_admin UUID NOT NULL REFERENCES users(user_id),
    recipient_scout_id UUID REFERENCES users(user_id),
    recipient_email VARCHAR(255) NOT NULL,
    opportunity_id UUID REFERENCES opportunities(opportunity_id) ON DELETE SET NULL,
    email_subject VARCHAR(255) NOT NULL,
    ai_scouting_summary TEXT NOT NULL,
    magic_link_token_hash CHAR(64) UNIQUE NOT NULL,
    magic_link_expires_at TIMESTAMPTZ NOT NULL,
    provider_message_id VARCHAR(128), -- Resend / AWS SES message ID
    opened_at TIMESTAMPTZ,
    clicked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Normalized junction table for athletes featured in scouting dispatches (Guarantees FK integrity)
CREATE TABLE ai_scout_email_dispatch_athletes (
    dispatch_id UUID NOT NULL REFERENCES ai_scout_email_dispatches(dispatch_id) ON DELETE CASCADE,
    athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
    PRIMARY KEY (dispatch_id, athlete_id)
);

-- ----------------------------------------------------------------------------
-- 8. DECOUPLED ENTITLEMENT ENGINE, VIP ADMIN OVERRIDES & BILLING
-- ----------------------------------------------------------------------------
CREATE TABLE user_entitlements (
    entitlement_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    plan entitlement_plan NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_vip_override BOOLEAN NOT NULL DEFAULT FALSE, -- TRUE when granted free by Platform Admin
    granted_by_admin UUID REFERENCES users(user_id),
    grant_reason TEXT,
    starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ, -- NULL = Lifetime VIP or permanent Free Discovery tier
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_user_entitlements_updated_at
BEFORE UPDATE ON user_entitlements
FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE payment_transactions (
    tx_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id),
    entitlement_id UUID REFERENCES user_entitlements(entitlement_id) ON DELETE SET NULL,
    provider payment_provider NOT NULL,
    provider_tx_ref VARCHAR(160) UNIQUE NOT NULL,
    amount NUMERIC(16,2) NOT NULL, -- Safe for high-denomination currencies (RWF, UGX, KES, NGN, USD, EUR)
    currency CHAR(3) NOT NULL, -- 'RWF', 'USD', 'KES', 'UGX', 'NGN', 'EUR'
    status VARCHAR(32) NOT NULL CHECK (status IN ('pending', 'succeeded', 'failed', 'refunded')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Immutable Audit Log for Trust Tier Promotions, VIP Grants & U18 Guardian Approvals
CREATE TABLE system_audit_logs (
    log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_user_id UUID REFERENCES users(user_id),
    action_type VARCHAR(80) NOT NULL,
    target_table VARCHAR(80) NOT NULL,
    target_id UUID NOT NULL,
    before_state JSONB,
    after_state JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 9. PERFORMANCE & FOREIGN KEY INDEXES
-- ----------------------------------------------------------------------------

-- A. Scout Search, Filtering & Discovery Indexes
CREATE INDEX idx_athlete_search ON athlete_profiles (current_trust_tier, primary_position, nationality_code, has_valid_passport);
CREATE INDEX idx_athlete_physicals ON athlete_profiles (height_cm, wingspan_cm, verified_dob);
CREATE INDEX idx_athlete_public_slug ON athlete_profiles (public_slug);
CREATE INDEX idx_athlete_qr_code ON athlete_profiles (qr_code_token);
CREATE INDEX idx_cv_tests_athlete ON cv_combine_tests (athlete_id, drill, primary_metric_value DESC);
CREATE INDEX idx_shot_events_match ON match_shot_events (match_id, athlete_id, quarter);
CREATE INDEX idx_opp_submissions_stage ON opportunity_submissions (opportunity_id, stage);
CREATE INDEX idx_entitlements_active ON user_entitlements (user_id, is_active, expires_at);

-- B. Historical Season Stats Indexes
CREATE INDEX idx_athlete_season_stats_athlete ON athlete_season_stats (athlete_id, season_year);
CREATE INDEX idx_athlete_season_stats_org ON athlete_season_stats (team_or_org_id);

-- C. Foreign Key Reference Indexes (Eliminates Table Locks and Sequential Scans)
CREATE INDEX idx_org_created_by ON organizations (created_by);
CREATE INDEX idx_org_members_user ON organization_members (user_id);
CREATE INDEX idx_athlete_profiles_org ON athlete_profiles (primary_org_id);
CREATE INDEX idx_athlete_profiles_coach ON athlete_profiles (coach_endorser_id);
CREATE INDEX idx_athlete_intro_videos_athlete ON athlete_intro_videos (athlete_id);
CREATE INDEX idx_kyc_identity_documents_athlete ON kyc_identity_documents (athlete_id);
CREATE INDEX idx_kyc_identity_documents_reviewer ON kyc_identity_documents (reviewed_by);
CREATE INDEX idx_biometric_liveness_athlete ON biometric_liveness_checks (athlete_id);
CREATE INDEX idx_biometric_liveness_doc ON biometric_liveness_checks (kyc_doc_id);
CREATE INDEX idx_cv_combine_tests_auditor ON cv_combine_tests (audited_by);
CREATE INDEX idx_matches_home_org ON matches (home_org_id);
CREATE INDEX idx_matches_away_org ON matches (away_org_id);
CREATE INDEX idx_match_shot_events_org ON match_shot_events (org_id);
CREATE INDEX idx_opponent_scouting_match ON opponent_scouting_packets (match_id);
CREATE INDEX idx_opponent_scouting_org ON opponent_scouting_packets (prepared_for_org_id);
CREATE INDEX idx_opponent_scouting_user ON opponent_scouting_packets (generated_by);
CREATE INDEX idx_opportunities_poster ON opportunities (posted_by);
CREATE INDEX idx_opportunities_org ON opportunities (org_id);
CREATE INDEX idx_opp_submissions_athlete ON opportunity_submissions (athlete_id);
CREATE INDEX idx_opp_submissions_submitter ON opportunity_submissions (submitted_by);
CREATE INDEX idx_email_dispatch_admin ON ai_scout_email_dispatches (sent_by_admin);
CREATE INDEX idx_email_dispatch_scout ON ai_scout_email_dispatches (recipient_scout_id);
CREATE INDEX idx_email_dispatch_opp ON ai_scout_email_dispatches (opportunity_id);
CREATE INDEX idx_email_dispatch_athletes_athlete ON ai_scout_email_dispatch_athletes (athlete_id);
CREATE INDEX idx_user_entitlements_admin ON user_entitlements (granted_by_admin);
CREATE INDEX idx_payments_user ON payment_transactions (user_id);
CREATE INDEX idx_payments_entitlement ON payment_transactions (entitlement_id);
CREATE INDEX idx_audit_actor ON system_audit_logs (actor_user_id);
CREATE INDEX idx_audit_target ON system_audit_logs (target_table, target_id);
