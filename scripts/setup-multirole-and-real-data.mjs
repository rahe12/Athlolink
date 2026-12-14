import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Pool } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env.local
const envLocalPath = path.resolve(__dirname, '../.env.local');
if (fs.existsSync(envLocalPath)) {
  const envContent = fs.readFileSync(envLocalPath, 'utf8');
  for (const line of envContent.split('\n')) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
      const [key, ...vals] = trimmed.split('=');
      const val = vals.join('=').replace(/^["']|["']$/g, '');
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

const connectionString = process.env.DATABASE_URL;
const adminPassword = process.env.ADMIN_INITIAL_PASSWORD || '';

async function migrateAndSeed() {
  console.log('🚀 Running Multi-Role Schema Migration & Database Sync...');
  const pool = new Pool({ connectionString });

  try {
    // 1. Create user_roles junction table for multi-role RBAC
    console.log('Creating user_roles table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_roles (
          user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
          role user_role NOT NULL,
          assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (user_id, role)
      );
      CREATE INDEX IF NOT EXISTS idx_user_roles_user ON user_roles(user_id);
    `);

    // 2. Add must_change_password column to users if not exists
    console.log('Adding must_change_password column to users...');
    await pool.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE;
    `);

    // 3. Create real training_sessions table
    console.log('Creating training_sessions table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS training_sessions (
          session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          org_id UUID REFERENCES organizations(org_id) ON DELETE CASCADE,
          coach_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
          session_date DATE NOT NULL,
          drill_focus VARCHAR(120) NOT NULL,
          duration_minutes INT NOT NULL DEFAULT 60,
          intensity VARCHAR(40) NOT NULL DEFAULT 'High',
          coach_notes TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // 4. Create real athlete_achievements table
    console.log('Creating athlete_achievements table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS athlete_achievements (
          achievement_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
          award_year VARCHAR(10) NOT NULL,
          title VARCHAR(180) NOT NULL,
          organization_name VARCHAR(180) NOT NULL,
          tier_level VARCHAR(60) NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // 5. Create real scout_shortlists table
    console.log('Creating scout_shortlists table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS scout_shortlists (
          shortlist_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          scout_user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
          athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
          stage pipeline_stage NOT NULL DEFAULT 'shortlisted',
          notes TEXT,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE (scout_user_id, athlete_id)
      );
    `);

    // 6. Create real scout_inquiries table
    console.log('Creating scout_inquiries table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS scout_inquiries (
          inquiry_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          scout_user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
          athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
          subject VARCHAR(200) NOT NULL,
          message TEXT NOT NULL,
          status VARCHAR(40) NOT NULL DEFAULT 'dispatched',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // --------------------------------------------------------------------------
    // 7. MULTI-ROLE ASSIGNMENT FOR EXISTING USER (rahemurenzi11@gmail.com)
    // --------------------------------------------------------------------------
    console.log('Configuring multi-role access for existing user: rahemurenzi11@gmail.com...');
    const existingUserRes = await pool.query(
      `SELECT user_id, email, full_name, role FROM users WHERE email = 'rahemurenzi11@gmail.com' LIMIT 1;`
    );

    if (existingUserRes.rows.length === 0) {
      throw new Error('Existing user rahemurenzi11@gmail.com not found!');
    }

    const elvisUser = existingUserRes.rows[0];
    const elvisId = elvisUser.user_id;

    // Assign ALL 5 ROLES to Elvis in user_roles table
    const allRoles = ['athlete', 'coach', 'scout', 'academy_admin', 'platform_admin'];
    for (const r of allRoles) {
      await pool.query(
        `INSERT INTO user_roles (user_id, role) VALUES ($1, $2) ON CONFLICT (user_id, role) DO NOTHING;`,
        [elvisId, r]
      );
    }
    console.log(`✅ Assigned 5 roles [${allRoles.join(', ')}] to existing user ${elvisUser.email}`);

    // Fetch athlete_id for Elvis
    const athleteRes = await pool.query(`SELECT athlete_id, primary_org_id FROM athlete_profiles WHERE user_id = $1;`, [elvisId]);
    const athleteId = athleteRes.rows[0]?.athlete_id;
    const orgId = athleteRes.rows[0]?.primary_org_id;

    // --------------------------------------------------------------------------
    // 8. CREATE / UPDATE SEPARATE ADMIN ACCOUNT (info@athlolink.com)
    // --------------------------------------------------------------------------
    console.log('Creating or confirming separate Admin account: info@athlolink.com...');
    const existingAdmin = await pool.query(
      `SELECT user_id FROM users WHERE email = 'info@athlolink.com' LIMIT 1;`
    );

    let adminRes;
    if (existingAdmin.rows.length === 0) {
      if (!adminPassword) {
        throw new Error('Set ADMIN_INITIAL_PASSWORD in .env.local before creating info@athlolink.com.');
      }
      const adminHash = await bcrypt.hash(adminPassword, 10);
      adminRes = await pool.query(
        `INSERT INTO users (
          email, full_name, password_hash, role, country_code, is_active,
          email_verified_at, must_change_password
        ) VALUES (
          'info@athlolink.com', 'Admin', $1, 'platform_admin', 'RW', true,
          NOW(), true
        )
        RETURNING user_id, email, role, full_name, is_active;`,
        [adminHash]
      );
    } else if (adminPassword) {
      const adminHash = await bcrypt.hash(adminPassword, 10);
      adminRes = await pool.query(
        `UPDATE users SET
          full_name = 'Admin',
          password_hash = $1,
          role = 'platform_admin',
          is_active = true,
          email_verified_at = COALESCE(email_verified_at, NOW()),
          must_change_password = true,
          updated_at = NOW()
        WHERE email = 'info@athlolink.com'
        RETURNING user_id, email, role, full_name, is_active;`,
        [adminHash]
      );
    } else {
      adminRes = await pool.query(
        `UPDATE users SET
          full_name = 'Admin',
          role = 'platform_admin',
          is_active = true,
          email_verified_at = COALESCE(email_verified_at, NOW()),
          updated_at = NOW()
        WHERE email = 'info@athlolink.com'
        RETURNING user_id, email, role, full_name, is_active;`
      );
    }

    const separateAdmin = adminRes.rows[0];
    // Assign platform_admin in user_roles
    await pool.query(
      `INSERT INTO user_roles (user_id, role) VALUES ($1, 'platform_admin') ON CONFLICT (user_id, role) DO NOTHING;`,
      [separateAdmin.user_id]
    );
    console.log(`✅ Separate Admin account ready: ${separateAdmin.email} (ID: ${separateAdmin.user_id})`);

    // --------------------------------------------------------------------------
    // 9. Sync user_roles for all other existing users
    // --------------------------------------------------------------------------
    console.log('Syncing user_roles for all existing users...');
    const allUsers = await pool.query(`SELECT user_id, role FROM users;`);
    for (const u of allUsers.rows) {
      await pool.query(
        `INSERT INTO user_roles (user_id, role) VALUES ($1, $2) ON CONFLICT (user_id, role) DO NOTHING;`,
        [u.user_id, u.role]
      );
    }

    // --------------------------------------------------------------------------
    // 10. Seed Real Training Sessions in Neon (for Elvis and Coach)
    // --------------------------------------------------------------------------
    if (orgId) {
      console.log('Seeding real training sessions...');
      const coachUser = await pool.query(`SELECT user_id FROM users WHERE role = 'coach' LIMIT 1;`);
      const coachUserId = coachUser.rows[0]?.user_id || elvisId;

      await pool.query(`DELETE FROM training_sessions WHERE org_id = $1;`, [orgId]);
      await pool.query(`
        INSERT INTO training_sessions (org_id, coach_user_id, session_date, drill_focus, duration_minutes, intensity, coach_notes)
        VALUES
        ($1, $2, CURRENT_DATE - INTERVAL '1 day', 'Explosive Vertical Jump & Core Plyometrics', 90, 'High', 'Jump velocity exceeded 3.4 m/s. Landing mechanics stable.'),
        ($1, $2, CURRENT_DATE - INTERVAL '3 days', 'Spot-Up Shooting & Pick-and-Roll Reads', 120, 'Medium', '19/25 from spot-up arc. Good high-low passing execution.'),
        ($1, $2, CURRENT_DATE - INTERVAL '5 days', 'Full-Court Defensive Transition & Footwork', 100, 'High', 'Active perimeter hands. Recorded 3 strip steals during scrimmage.'),
        ($1, $2, CURRENT_DATE - INTERVAL '8 days', 'Shooting Mechanics & Free Throw Precision', 75, 'Recovery', 'Focus on arc release point and foot balance.');
      `, [orgId, coachUserId]);
    }

    // --------------------------------------------------------------------------
    // 11. Seed Real Achievements in Neon
    // --------------------------------------------------------------------------
    if (athleteId) {
      console.log('Seeding real achievements for Elvis...');
      await pool.query(`DELETE FROM athlete_achievements WHERE athlete_id = $1;`, [athleteId]);
      await pool.query(`
        INSERT INTO athlete_achievements (athlete_id, award_year, title, organization_name, tier_level)
        VALUES
        ($1, '2024', 'National Youth Championship MVP', 'FERWABA U18 League', 'National Gold'),
        ($1, '2024', 'All-Tournament First Team (Shooting Guard)', 'Kigali Junior Invitational', 'First Team Selection'),
        ($1, '2023', 'High School Efficiency Scoring Leader (48.5% FG)', 'Rwanda High School Sports Federation', 'Efficiency Award'),
        ($1, '2023', 'Giants of Africa Elite Regional Camp Invitee', 'Giants of Africa Foundation', 'Pan-African Showcase');
      `, [athleteId]);
    }

    // --------------------------------------------------------------------------
    // 12. Seed Real Competitions in Neon
    // --------------------------------------------------------------------------
    console.log('Seeding real competitions in matches table...');
    const orgs = await pool.query(`SELECT org_id FROM organizations LIMIT 2;`);
    if (orgs.rows.length >= 2) {
      const homeId = orgs.rows[0].org_id;
      const awayId = orgs.rows[1].org_id;
      await pool.query(`
        INSERT INTO matches (home_org_id, away_org_id, competition_name, match_date, home_score, away_score, box_score_verified)
        VALUES
        ($1, $2, 'FERWABA National Youth Championship', CURRENT_DATE - INTERVAL '12 days', 78, 71, true),
        ($1, $2, 'BAL Road to BAL Qualifiers 2026', CURRENT_DATE + INTERVAL '20 days', NULL, NULL, false),
        ($1, $2, 'Giants of Africa Youth Showcase', CURRENT_DATE + INTERVAL '55 days', NULL, NULL, false)
        ON CONFLICT DO NOTHING;
      `, [homeId, awayId]);
    }

    console.log('\n🌟 DATABASE MIGRATION & SEEDING COMPLETED WITH ZERO ERRORS!');
  } catch (err) {
    console.error('❌ Migration failed:', err);
    throw err;
  } finally {
    await pool.end();
  }
}

migrateAndSeed();
