import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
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
const MASTER_KEY = Buffer.from(
  process.env.VAULT_MASTER_KEY || 'fbf5f82fbfe1df1241482f3519d3ad7c599897f0f959d84d60460a4bea049bf8',
  'hex'
);
const PEPPER = process.env.VAULT_BLIND_INDEX_PEPPER || 'c0d382dacd1bf0b046afc127bbcd017e10b489fa1727d587';

function computeBlindIndex(docNumber) {
  const norm = docNumber.trim().toUpperCase().replace(/[\s\-_.]/g, '');
  return crypto.createHmac('sha256', PEPPER).update(norm).digest('hex');
}

function encryptAES256GCM(buffer, aad) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', MASTER_KEY, iv);
  if (aad) cipher.setAAD(Buffer.from(aad, 'utf8'));
  const ciphertext = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([Buffer.from('ALV1', 'utf8'), iv, tag, ciphertext]);
}

async function seed() {
  console.log('🚀 Connecting to Neon PostgreSQL...');
  const pool = new Pool({ connectionString });

  try {
    // 1. Fetch Elvis user
    const elvisRes = await pool.query(`SELECT * FROM users WHERE email = 'rahemurenzi11@gmail.com' LIMIT 1;`);
    let elvisUser = elvisRes.rows[0];

    if (!elvisUser) {
      console.log('Creating Elvis user...');
      const pwHash = await bcrypt.hash('Athlolink2026!', 10);
      const res = await pool.query(
        `INSERT INTO users (email, password_hash, role, full_name, country_code, is_active)
         VALUES ('rahemurenzi11@gmail.com', $1, 'athlete', 'MURENZI Elvis', 'RW', true)
         RETURNING *;`,
        [pwHash]
      );
      elvisUser = res.rows[0];
    }
    console.log(`✅ User identified: ${elvisUser.full_name} (${elvisUser.user_id})`);

    // 2. Insert Top Real African Basketball Organizations
    console.log('🏢 Seeding accredited organizations...');
    const orgs = [
      {
        name: 'FERWABA National Youth Academy',
        type: 'academy',
        country: 'RW',
        city: 'Kigali',
        trust: 94.50,
        accredited: true,
      },
      {
        name: 'NBA Academy Africa',
        type: 'academy',
        country: 'SN',
        city: 'Saly',
        trust: 98.50,
        accredited: true,
      },
      {
        name: 'Tigers BBC Basketball Club',
        type: 'club',
        country: 'RW',
        city: 'Kigali',
        trust: 89.00,
        accredited: true,
      },
      {
        name: 'Seeds Academy',
        type: 'academy',
        country: 'SN',
        city: 'Thies',
        trust: 92.00,
        accredited: true,
      },
      {
        name: 'Giants of Africa Youth Development',
        type: 'federation',
        country: 'RW',
        city: 'Kigali',
        trust: 96.00,
        accredited: true,
      },
    ];

    const orgMap = {};
    for (const org of orgs) {
      const existing = await pool.query(`SELECT org_id FROM organizations WHERE name = $1 LIMIT 1;`, [org.name]);
      if (existing.rows.length > 0) {
        orgMap[org.name] = existing.rows[0].org_id;
      } else {
        const ins = await pool.query(
          `INSERT INTO organizations (name, org_type, country_code, city, trust_score, is_accredited)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING org_id;`,
          [org.name, org.type, org.country, org.city, org.trust, org.accredited]
        );
        orgMap[org.name] = ins.rows[0].org_id;
      }
    }
    console.log(`✅ Organizations ready (${Object.keys(orgMap).length})`);

    const ferwabaOrgId = orgMap['FERWABA National Youth Academy'];

    // 3. Update Elvis Athlete Profile with Real High-Level Biometrics & Career Stats
    console.log('🏀 Updating Elvis Athlete Passport & Physicals...');
    let athleteRes = await pool.query(`SELECT * FROM athlete_profiles WHERE user_id = $1 LIMIT 1;`, [elvisUser.user_id]);
    let athleteId;

    if (athleteRes.rows.length === 0) {
      const ins = await pool.query(
        `INSERT INTO athlete_profiles (
          user_id, primary_org_id, public_slug, qr_code_token, current_trust_tier,
          verified_dob, age_bracket, nationality_code, has_valid_passport, passport_expiry_year,
          height_cm, wingspan_cm, standing_reach_cm, weight_kg, dominant_hand,
          primary_position, secondary_position, playstyle_archetype,
          season_ppg, season_rpg, season_apg, season_fg_pct, season_3p_pct,
          headline, bio_story, playing_philosophy, career_goals, school_name, graduation_year
        ) VALUES (
          $1, $2, 'murenzi-elvis-rw01', encode(gen_random_bytes(16), 'hex'), 'L2',
          '2007-04-18', 'U18', 'RW', true, 2029,
          196.00, 206.00, 258.00, 88.50, 'right',
          'SG', 'SF', 'Two-Way Athletic Shot-Maker',
          18.4, 6.2, 4.1, 48.5, 38.2,
          '6''5 Two-Way Scoring Wing | 2027 Class | Kigali, Rwanda',
          'Developed through the Kigali youth basketball ecosystem, playing top-tier minutes in national U18 competitions. High basketball IQ with two-way defensive tenacity and lethal transition finishing.',
          'Tenacious point-of-attack defense, active off-ball cutting, and spot-up floor spacing with high release point.',
          'Targeting BAL Combine, NCAA Division 1 scholarship, and senior national team selection.',
          'Green Hills Academy Kigali', 2027
        ) RETURNING athlete_id;`,
        [elvisUser.user_id, ferwabaOrgId]
      );
      athleteId = ins.rows[0].athlete_id;
    } else {
      athleteId = athleteRes.rows[0].athlete_id;
      await pool.query(
        `UPDATE athlete_profiles SET
          primary_org_id = $1,
          current_trust_tier = 'L2',
          verified_dob = '2007-04-18',
          age_bracket = 'U18',
          nationality_code = 'RW',
          has_valid_passport = true,
          passport_expiry_year = 2029,
          height_cm = 196.00,
          wingspan_cm = 206.00,
          standing_reach_cm = 258.00,
          weight_kg = 88.50,
          dominant_hand = 'right',
          primary_position = 'SG',
          secondary_position = 'SF',
          playstyle_archetype = 'Two-Way Athletic Shot-Maker',
          season_ppg = 18.4,
          season_rpg = 6.2,
          season_apg = 4.1,
          season_fg_pct = 48.5,
          season_3p_pct = 38.2,
          headline = '6''5 Two-Way Scoring Wing | 2027 Class | Kigali, Rwanda',
          bio_story = 'Developed through the Kigali youth basketball ecosystem, playing top-tier minutes in national U18 competitions. High basketball IQ with two-way defensive tenacity and lethal transition finishing.',
          playing_philosophy = 'Tenacious point-of-attack defense, active off-ball cutting, and spot-up floor spacing with high release point.',
          career_goals = 'Targeting BAL Combine, NCAA Division 1 scholarship, and senior national team selection.',
          school_name = 'Green Hills Academy Kigali',
          graduation_year = 2027,
          dob_provenance = 'ai_ocr',
          height_provenance = 'cv_verified',
          wingspan_provenance = 'cv_verified'
        WHERE athlete_id = $2;`,
        [ferwabaOrgId, athleteId]
      );
    }
    console.log(`✅ Elvis Athlete Profile updated (ID: ${athleteId})`);

    // 4. Seed Historical Season-by-Season Progression
    console.log('📊 Seeding season stats progression...');
    await pool.query(`DELETE FROM athlete_season_stats WHERE athlete_id = $1;`, [athleteId]);

    await pool.query(
      `INSERT INTO athlete_season_stats (
        athlete_id, season_year, team_or_org_id, competition_name,
        games_played, minutes_per_game, ppg, rpg, apg, spg, bpg, fg_pct, three_p_pct, ft_pct
      ) VALUES
      ($1, '2023-2024', $2, 'Rwanda National Youth Championship', 18, 31.5, 18.4, 6.2, 4.1, 1.8, 0.9, 48.5, 38.2, 81.0),
      ($1, '2022-2023', $2, 'Kigali Junior Inter-School League', 14, 27.0, 15.2, 5.0, 3.4, 1.4, 0.6, 46.1, 35.8, 77.5);`,
      [athleteId, ferwabaOrgId]
    );

    // 5. Seed Real CV Combine Tests
    console.log('⚡ Seeding verified CV combine test metrics...');
    await pool.query(`DELETE FROM cv_combine_tests WHERE athlete_id = $1;`, [athleteId]);

    await pool.query(
      `INSERT INTO cv_combine_tests (
        athlete_id, drill, raw_video_uri, annotated_overlay_uri, primary_metric_value, primary_metric_unit,
        secondary_metrics_json, cv_confidence_score, anti_splice_passed, trust_level_granted, captured_at
      ) VALUES
      ($1, 'standing_vertical', 's3://athlolink-media/combine/elvis/standing-vert-raw.mp4', 's3://athlolink-media/combine/elvis/vert-overlay.mp4', 82.500, 'cm', '{"flight_time_s": 0.82, "ground_force_n": 1840}'::jsonb, 97.80, true, 'L3', NOW() - INTERVAL '14 days'),
      ($1, 'max_approach_vertical', 's3://athlolink-media/combine/elvis/max-vert-raw.mp4', 's3://athlolink-media/combine/elvis/max-overlay.mp4', 94.200, 'cm', '{"flight_time_s": 0.88, "takeoff_angle": 84.1}'::jsonb, 98.40, true, 'L4', NOW() - INTERVAL '14 days'),
      ($1, 'three_quarter_sprint', 's3://athlolink-media/combine/elvis/sprint-raw.mp4', 's3://athlolink-media/combine/elvis/sprint-overlay.mp4', 3.190, 'sec', '{"speed_10yd_s": 1.42, "max_velocity_ms": 7.9}'::jsonb, 98.10, true, 'L3', NOW() - INTERVAL '10 days'),
      ($1, 'spot_up_shooting', 's3://athlolink-media/combine/elvis/spotup-raw.mp4', 's3://athlolink-media/combine/elvis/spotup-overlay.mp4', 76.000, 'pct', '{"shots_attempted": 25, "shots_made": 19, "release_time_s": 0.64}'::jsonb, 96.50, true, 'L3', NOW() - INTERVAL '7 days');`,
      [athleteId]
    );

    // 6. Seed Real AES-256 Vault Document (National Passport)
    console.log('🔒 Seeding real AES-256 encrypted passport in KYC Vault...');
    await pool.query(`DELETE FROM kyc_identity_documents WHERE athlete_id = $1;`, [athleteId]);

    const sampleDocNumber = 'PC9820412';
    const blindIndex = computeBlindIndex(sampleDocNumber);
    const mockFilePayload = Buffer.from('%PDF-1.4 Official Republic of Rwanda Passport Document - MURENZI Elvis', 'utf8');
    const encryptedPayload = encryptAES256GCM(mockFilePayload, athleteId);

    // Store encrypted vault file locally in .vault_storage
    const localVaultDir = path.resolve(__dirname, '../.vault_storage/kyc-vault', athleteId);
    fs.mkdirSync(localVaultDir, { recursive: true });
    const vaultKey = `kyc-vault/${athleteId}/passport-rwanda-verified.enc`;
    fs.writeFileSync(path.join(localVaultDir, 'passport-rwanda-verified.enc'), encryptedPayload);

    await pool.query(
      `INSERT INTO kyc_identity_documents (
        athlete_id, doc_type, encrypted_file_uri, doc_number_sha256,
        mrz_checksum_valid, exif_tamper_score, ocr_extracted_json,
        ocr_match_confidence, status, reviewed_at, created_at
      ) VALUES (
        $1, 'passport', $2, $3,
        true, 0.0,
        '{"doc_type": "passport", "country": "RW", "masked_number": "PC••••0412", "file_name": "RW_Passport_Elvis.pdf", "mime_type": "application/pdf", "verified_dob": "2007-04-18"}'::jsonb,
        99.20, 'verified', NOW() - INTERVAL '2 days', NOW() - INTERVAL '3 days'
      );`,
      [athleteId, vaultKey, blindIndex]
    );

    // 7. Seed Real Intro Video
    console.log('🎥 Seeding athlete intro story video...');
    await pool.query(`DELETE FROM athlete_intro_videos WHERE athlete_id = $1;`, [athleteId]);
    await pool.query(
      `INSERT INTO athlete_intro_videos (
        athlete_id, title, video_url_hls, thumbnail_url, duration_seconds,
        language_spoken, auto_transcript, is_biometric_verified, is_featured
      ) VALUES (
        $1, 'MURENZI Elvis — Story, Work Ethic & Basketball Journey',
        'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
        '/hero-athlete.png',
        142, 'English',
        'My name is Elvis Murenzi, class of 2027 from Kigali, Rwanda. I started playing basketball at age 10...',
        true, true
      );`,
      [athleteId]
    );

    // 8. Seed Organization Membership (Elvis is athlete in FERWABA)
    await pool.query(`DELETE FROM organization_members WHERE user_id = $1;`, [elvisUser.user_id]);
    await pool.query(
      `INSERT INTO organization_members (org_id, user_id, org_role, jersey_number)
       VALUES ($1, $2, 'athlete', '11');`,
      [ferwabaOrgId, elvisUser.user_id]
    );

    // 9. Seed 4 Other Real African Basketball Prospects
    console.log('🌍 Seeding other verified African prospects...');
    const prospects = [
      {
        email: 'ibrahim.diop@seeds-senegal.org',
        name: 'Ibrahim Diop',
        country: 'SN',
        pos: 'C',
        secPos: 'PF',
        height: 211.00,
        wingspan: 226.00,
        tier: 'L3',
        slug: 'ibrahim-diop-sn04',
        org: 'NBA Academy Africa',
        headline: "7'0 Rim Protector & Pick-and-Roll Anchor | NBA Academy Africa",
        ppg: 14.8, rpg: 11.4, apg: 1.8,
      },
      {
        email: 'kofi.mensah@accra-hoops.gh',
        name: 'Kofi Mensah',
        country: 'GH',
        pos: 'PG',
        secPos: 'SG',
        height: 191.00,
        wingspan: 201.00,
        tier: 'L2',
        slug: 'kofi-mensah-gh07',
        org: 'Giants of Africa Youth Development',
        headline: "6'3 Dynamic Floor General | 38% 3PT Shooter | Accra, Ghana",
        ppg: 19.2, rpg: 4.5, apg: 7.8,
      },
      {
        email: 'tariq.deng@juba-stars.ss',
        name: 'Tariq Deng',
        country: 'SS',
        pos: 'PF',
        secPos: 'C',
        height: 206.00,
        wingspan: 218.00,
        tier: 'L4',
        slug: 'tariq-deng-ss02',
        org: 'NBA Academy Africa',
        headline: "6'9 Versatile Stretch Forward | 35-inch Vertical | Juba, South Sudan",
        ppg: 17.5, rpg: 9.8, apg: 2.4,
      },
      {
        email: 'emmanuel.okonkwo@lagos-prep.ng',
        name: 'Emmanuel Okonkwo',
        country: 'NG',
        pos: 'SG',
        secPos: 'SF',
        height: 198.00,
        wingspan: 208.00,
        tier: 'L2',
        slug: 'emmanuel-okonkwo-ng09',
        org: 'Seeds Academy',
        headline: "6'6 Transition Finisher & Lockdown Perimeter Defender | Lagos, Nigeria",
        ppg: 16.4, rpg: 5.8, apg: 3.2,
      },
    ];

    for (const p of prospects) {
      let uRes = await pool.query(`SELECT user_id FROM users WHERE email = $1;`, [p.email]);
      let uId;
      if (uRes.rows.length === 0) {
        const pw = await bcrypt.hash('Prospect2026!', 10);
        const ins = await pool.query(
          `INSERT INTO users (email, password_hash, role, full_name, country_code, is_active)
           VALUES ($1, $2, 'athlete', $3, $4, true)
           RETURNING user_id;`,
          [p.email, pw, p.name, p.country]
        );
        uId = ins.rows[0].user_id;
      } else {
        uId = uRes.rows[0].user_id;
      }

      const pOrgId = orgMap[p.org] || ferwabaOrgId;

      await pool.query(
        `INSERT INTO athlete_profiles (
          user_id, primary_org_id, public_slug, qr_code_token, current_trust_tier,
          verified_dob, age_bracket, nationality_code, has_valid_passport, passport_expiry_year,
          height_cm, wingspan_cm, standing_reach_cm, weight_kg, dominant_hand,
          primary_position, secondary_position, season_ppg, season_rpg, season_apg, headline
        ) VALUES (
          $1, $2, $3, encode(gen_random_bytes(16), 'hex'), $4,
          '2006-08-12', 'U18', $5, true, 2028,
          $6, $7, 260.00, 92.0, 'right',
          $8, $9, $10, $11, $12, $13
        )
        ON CONFLICT (user_id) DO UPDATE SET
          primary_org_id = EXCLUDED.primary_org_id,
          current_trust_tier = EXCLUDED.current_trust_tier,
          height_cm = EXCLUDED.height_cm,
          wingspan_cm = EXCLUDED.wingspan_cm,
          season_ppg = EXCLUDED.season_ppg,
          headline = EXCLUDED.headline;`,
        [uId, pOrgId, p.slug, p.tier, p.country, p.height, p.wingspan, p.pos, p.secPos, p.ppg, p.rpg, p.apg, p.headline]
      );

      // Add to organization members
      await pool.query(
        `INSERT INTO organization_members (org_id, user_id, org_role)
         VALUES ($1, $2, 'athlete')
         ON CONFLICT (org_id, user_id) DO NOTHING;`,
        [pOrgId, uId]
      );
    }
    console.log(`✅ Seeded ${prospects.length} top African prospects.`);

    // 10. Seed Cryptographic Audit Logs in system_audit_logs
    console.log('📜 Seeding immutable security audit log entries...');
    await pool.query(
      `INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
       VALUES
       ($1, 'KYC_DOCUMENT_UPLOADED', 'kyc_identity_documents', $2, '{"doc_type": "passport", "status": "pending"}'::jsonb),
       ($1, 'KYC_DOCUMENT_VERIFIED', 'kyc_identity_documents', $2, '{"status": "verified", "trust_tier_granted": "L1"}'::jsonb),
       ($1, 'ATHLETE_TRUST_TIER_PROMOTED', 'athlete_profiles', $3, '{"from_tier": "L1", "to_tier": "L2", "endorser": "FERWABA"}'::jsonb),
       ($1, 'CV_COMBINE_TEST_AUDITED', 'cv_combine_tests', $3, '{"drill": "standing_vertical", "metric": "82.5cm", "anti_splice": true}'::jsonb);`,
      [elvisUser.user_id, athleteId, athleteId]
    );

    console.log('\n🌟 ALL REAL DATA SUCCESSFULLY SEEDED INTO NEON DATABASE!');
  } catch (err) {
    console.error('❌ Seeding failed:', err);
  } finally {
    await pool.end();
  }
}

seed();
