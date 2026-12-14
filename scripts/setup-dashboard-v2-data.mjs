import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { neon } from '@neondatabase/serverless';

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

const sql = neon(process.env.DATABASE_URL, { fullResults: true });

async function query(text, params = []) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await sql.query(text, params);
      return { rows: res.rows || [], rowCount: res.rowCount ?? (res.rows || []).length };
    } catch (e) {
      if (attempt === 4) throw e;
      console.log(`⚠️ Neon query retry (${attempt}/4)...`);
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
}

async function run() {
  console.log('🚀 Step 1: Applying 002_dashboard_extensions tables...');
  
  await query(`
    CREATE TABLE IF NOT EXISTS notifications (
      notification_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
      title VARCHAR(180) NOT NULL,
      message TEXT NOT NULL,
      type VARCHAR(50) NOT NULL DEFAULT 'system',
      link TEXT,
      is_read BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await query(`CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, created_at DESC);`);

  await query(`
    CREATE TABLE IF NOT EXISTS player_readiness_logs (
      readiness_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
      coach_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
      log_date DATE NOT NULL DEFAULT CURRENT_DATE,
      status VARCHAR(40) NOT NULL DEFAULT 'full_practice',
      minutes_played INT NOT NULL DEFAULT 0 CHECK (minutes_played >= 0),
      rpe_load_score INT CHECK (rpe_load_score BETWEEN 1 AND 10),
      sleep_hours NUMERIC(3,1),
      notes TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (athlete_id, log_date)
    );
  `);
  await query(`CREATE INDEX IF NOT EXISTS idx_readiness_athlete ON player_readiness_logs(athlete_id, log_date DESC);`);

  await query(`
    CREATE TABLE IF NOT EXISTS player_development_goals (
      goal_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      athlete_id UUID NOT NULL REFERENCES athlete_profiles(athlete_id) ON DELETE CASCADE,
      coach_user_id UUID REFERENCES users(user_id) ON DELETE SET NULL,
      metric_name VARCHAR(100) NOT NULL,
      category VARCHAR(50) NOT NULL DEFAULT 'shooting',
      current_value NUMERIC(8,2) NOT NULL,
      target_value NUMERIC(8,2) NOT NULL,
      unit VARCHAR(20) NOT NULL,
      deadline DATE,
      status VARCHAR(30) NOT NULL DEFAULT 'in_progress',
      coach_feedback TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await query(`CREATE INDEX IF NOT EXISTS idx_goals_athlete ON player_development_goals(athlete_id, status);`);
  console.log('✅ Tables created: notifications, player_readiness_logs, player_development_goals');

  console.log('🚀 Step 2: Fetching key records...');
  const adminRes = await query(`SELECT user_id FROM users WHERE role = 'platform_admin' ORDER BY created_at ASC LIMIT 1;`);
  const adminId = adminRes.rows[0]?.user_id;

  const scoutRes = await query(`SELECT user_id FROM users WHERE role = 'scout' LIMIT 1;`);
  const scoutId = scoutRes.rows[0]?.user_id;

  const coachRes = await query(`SELECT user_id FROM users WHERE role = 'coach' LIMIT 1;`);
  const coachId = coachRes.rows[0]?.user_id;

  const academyAdminRes = await query(`SELECT user_id FROM users WHERE role = 'academy_admin' LIMIT 1;`);
  const academyAdminId = academyAdminRes.rows[0]?.user_id;

  const athletesRes = await query(`SELECT athlete_id, user_id, public_slug FROM athlete_profiles ORDER BY created_at ASC;`);
  const athletes = athletesRes.rows;
  const elvis = athletes[0]; // MURENZI Elvis

  const orgsRes = await query(`SELECT org_id, name FROM organizations ORDER BY trust_score DESC;`);
  const orgs = orgsRes.rows;
  const topOrg = orgs[0]; // FERWABA or NBA Academy

  const matchesRes = await query(`SELECT match_id, competition_name FROM matches ORDER BY match_date DESC;`);
  const matches = matchesRes.rows;

  console.log('🚀 Step 3: Granting admin all roles in user_roles for seamless multi-role switching...');
  if (adminId) {
    const allRoles = ['platform_admin', 'coach', 'scout', 'academy_admin', 'athlete'];
    for (const r of allRoles) {
      await query(
        `INSERT INTO user_roles (user_id, role, assigned_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (user_id, role) DO NOTHING;`,
        [adminId, r]
      );
    }
  }

  if (coachId) {
    await query(
      `INSERT INTO user_roles (user_id, role, assigned_at)
       VALUES ($1, 'academy_admin', NOW())
       ON CONFLICT (user_id, role) DO NOTHING;`,
      [coachId]
    );
  }

  console.log('🚀 Step 4: Seeding Opportunities & Scholarships...');
  const existingOpps = await query(`SELECT COUNT(*)::int AS count FROM opportunities;`);
  if (existingOpps.rows[0].count === 0 && adminId && topOrg) {
    const oppList = [
      {
        title: 'NCAA Division I Full Athletic Scholarship (Class of 2027)',
        type: 'college_scholarship',
        desc: 'Comprehensive full-ride athletic and academic scholarship for African backcourt prospects. Program provides NCAA D1 tuition, housing, athletic training, and international athlete visa sponsorship.',
        country: 'US',
        city: 'Houston, TX',
        minTier: 'L3',
        positions: ['PG', 'SG', 'SF'],
        minHeight: 190.0,
        reqPassport: true,
        deadline: '2027-03-15',
      },
      {
        title: 'Basketball Africa League (BAL) Combine & Elite Camp',
        type: 'showcase_combine',
        desc: 'Official talent identification combine organized under the BAL / FIBA Africa development mandate. Top 20 performers receive direct invitations to BAL affiliate draft pools and travel bursaries.',
        country: 'SN',
        city: 'Dakar',
        minTier: 'L2',
        positions: ['PG', 'SG', 'SF', 'PF', 'C'],
        minHeight: 188.0,
        reqPassport: true,
        deadline: '2027-01-30',
      },
      {
        title: 'French ProB Professional Development Contract & Academy',
        type: 'pro_contract',
        desc: 'Full residential youth contract for elite prospects targeting the European professional pathway. Includes French language coaching, tactical video breakdown, CSCS conditioning, and French federation licensing.',
        country: 'FR',
        city: 'Paris',
        minTier: 'L4',
        positions: ['SG', 'SF', 'PF'],
        minHeight: 195.0,
        reqPassport: true,
        deadline: '2027-02-28',
      },
      {
        title: 'East Africa Basketball Federation (EABA) Regional Showcase',
        type: 'showcase_combine',
        desc: 'Annual scouting showcase across East Africa (Rwanda, Kenya, Uganda, South Sudan). Evaluated by top African scouts and European agency talent scouts.',
        country: 'KE',
        city: 'Nairobi',
        minTier: 'L1',
        positions: ['PG', 'SG', 'SF', 'PF', 'C'],
        minHeight: 182.0,
        reqPassport: false,
        deadline: '2026-12-20',
      },
      {
        title: 'FERWABA National Elite Youth Bursary',
        type: 'club_tryout',
        desc: 'National development program bursary covering training stipends, nutrition, and national team U18/U21 trial access for verified Rwandan athletes.',
        country: 'RW',
        city: 'Kigali',
        minTier: 'L2',
        positions: ['PG', 'SG', 'SF', 'PF', 'C'],
        minHeight: 185.0,
        reqPassport: false,
        deadline: '2026-12-10',
      },
      {
        title: 'NBA Academy Africa Talent Identification Camp',
        type: 'showcase_combine',
        desc: 'Invitation-only elite showcase camp for top-tier African high school basketball athletes. Evaluated by NBA Academy technical directors and international coaches.',
        country: 'SN',
        city: 'Saly',
        minTier: 'L3',
        positions: ['PG', 'SG', 'SF', 'PF'],
        minHeight: 192.0,
        reqPassport: true,
        deadline: '2027-04-01',
      },
    ];

    for (const opp of oppList) {
      const oppRes = await query(
        `INSERT INTO opportunities (
           posted_by, org_id, title, opp_type, description, location_country, location_city,
           min_trust_tier, required_positions, min_height_cm, requires_valid_passport, application_deadline, is_active
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, true)
         RETURNING opportunity_id, title;`,
        [adminId, topOrg.org_id, opp.title, opp.type, opp.desc, opp.country, opp.city, opp.minTier, opp.positions, opp.minHeight, opp.reqPassport, opp.deadline]
      );

      // Seed submissions for Elvis and others
      if (elvis && opp.type === 'showcase_combine') {
        await query(
          `INSERT INTO opportunity_submissions (
             opportunity_id, athlete_id, submitted_by, submission_source, eligibility_match_score, stage, scout_notes
           ) VALUES ($1, $2, $3, 'athlete_applied', 94.50, 'shortlisted', 'High-motor shooting guard with 206cm wingspan and elite combine vertical jump.')
           ON CONFLICT (opportunity_id, athlete_id) DO NOTHING;`,
          [oppRes.rows[0].opportunity_id, elvis.athlete_id, elvis.user_id]
        );
      }
    }
    console.log('✅ Seeded opportunities and athlete submissions');
  }

  console.log('🚀 Step 5: Seeding Match Shot Events (Court Heatmap)...');
  const existingShots = await query(`SELECT COUNT(*)::int AS count FROM match_shot_events;`);
  if (existingShots.rows[0].count === 0 && matches.length > 0 && elvis && topOrg) {
    const matchId = matches[0].match_id;
    // FIBA half court dimensions: 15m wide (X: 0 to 15), 14m deep (Y: 0 to 14), hoop at X=7.5, Y=1.575
    const shots = [
      // Rim finishes
      { q: 1, clock: 680, x: 7.4, y: 1.8, pts: 2, made: true, tag: 'pick_and_roll' },
      { q: 1, clock: 540, x: 7.1, y: 2.1, pts: 2, made: true, tag: 'iso_drive' },
      { q: 1, clock: 410, x: 7.8, y: 2.3, pts: 2, made: false, tag: 'iso_drive' },
      { q: 2, clock: 620, x: 7.5, y: 1.5, pts: 2, made: true, tag: 'transition' },
      { q: 2, clock: 480, x: 7.3, y: 2.0, pts: 2, made: true, tag: 'pick_and_roll' },
      { q: 3, clock: 590, x: 7.6, y: 1.9, pts: 2, made: true, tag: 'iso_drive' },
      // Mid-range jumpers
      { q: 1, clock: 320, x: 5.2, y: 4.8, pts: 2, made: true, tag: 'catch_and_shoot' },
      { q: 2, clock: 290, x: 9.8, y: 5.1, pts: 2, made: false, tag: 'pick_and_roll' },
      { q: 3, clock: 450, x: 5.5, y: 4.2, pts: 2, made: true, tag: 'iso_drive' },
      { q: 4, clock: 580, x: 7.5, y: 5.8, pts: 2, made: true, tag: 'catch_and_shoot' },
      // Three-pointers (Corner and Above the Break)
      { q: 1, clock: 180, x: 1.5, y: 3.2, pts: 3, made: true, tag: 'catch_and_shoot' }, // Left Corner 3
      { q: 2, clock: 110, x: 13.5, y: 3.1, pts: 3, made: false, tag: 'catch_and_shoot' }, // Right Corner 3
      { q: 2, clock: 30, x: 4.2, y: 7.8, pts: 3, made: true, tag: 'transition' }, // Left Wing 3
      { q: 3, clock: 240, x: 7.5, y: 8.5, pts: 3, made: true, tag: 'pick_and_roll' }, // Top of Key 3
      { q: 3, clock: 95, x: 10.8, y: 7.6, pts: 3, made: false, tag: 'catch_and_shoot' }, // Right Wing 3
      { q: 4, clock: 320, x: 7.5, y: 8.3, pts: 3, made: true, tag: 'pick_and_roll' }, // Top of Key 3
      { q: 4, clock: 120, x: 1.4, y: 3.0, pts: 3, made: true, tag: 'catch_and_shoot' }, // Left Corner 3
      { q: 4, clock: 15, x: 11.2, y: 7.9, pts: 3, made: false, tag: 'iso_drive' }, // Right Wing 3
    ];

    for (const s of shots) {
      await query(
        `INSERT INTO match_shot_events (
           match_id, athlete_id, org_id, quarter, game_clock_sec, court_x_m, court_y_m,
           shot_points, is_made, play_tag, provenance
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'cv_verified');`,
        [matchId, elvis.athlete_id, topOrg.org_id, s.q, s.clock, s.x, s.y, s.pts, s.made, s.tag]
      );
    }
    console.log('✅ Seeded match shot events for interactive court shot map');
  }

  console.log('🚀 Step 6: Seeding Opponent Scouting Packet...');
  const existingPackets = await query(`SELECT COUNT(*)::int AS count FROM opponent_scouting_packets;`);
  if (existingPackets.rows[0].count === 0 && matches.length > 0 && coachId && topOrg) {
    const packet = {
      opponentTeam: 'APR Basketball Club',
      tacticalSummary: 'Heavy drop-coverage in pick-and-roll; vulnerable to high pick-and-pop from perimeter wings. Aggressive full-court 1-2-1-1 trap after made free throws.',
      topThreats: [
        { name: 'Kagabo Thierry', number: 10, role: 'Lead Guard', ppg: 19.4, tendency: 'Prefers driving right; pulls up from elbow' },
        { name: 'Ndahiro Alain', number: 15, role: 'Stretch 4', ppg: 14.2, tendency: 'Pops to top of key on pick-and-roll; 41% from 3PT' }
      ],
      defensiveScheme: '2-3 Zone variation on baseline out-of-bounds plays; switches 1 through 4 under 6 seconds on shot clock.',
      scoutingRecommendation: 'Exploit Elvis Murenzi baseline cuts against drop coverage. High drag screen in transition.'
    };

    await query(
      `INSERT INTO opponent_scouting_packets (
         match_id, prepared_for_org_id, generated_by, tactical_summary_json
       ) VALUES ($1, $2, $3, $4);`,
      [matches[0].match_id, topOrg.org_id, coachId, JSON.stringify(packet)]
    );
    console.log('✅ Seeded opponent scouting packet');
  }

  console.log('🚀 Step 7: Seeding Scout Inquiries...');
  const existingInquiries = await query(`SELECT COUNT(*)::int AS count FROM scout_inquiries;`);
  if (existingInquiries.rows[0].count === 0 && scoutId && elvis) {
    await query(
      `INSERT INTO scout_inquiries (scout_user_id, athlete_id, subject, message, status)
       VALUES
       ($1, $2, 'NBA Africa Academy Prospect Evaluation Request', 'Hello Coach Habimana and Elvis, we have reviewed Elvis combine drill footage and physical parameters (6ft 5 with 6ft 9 wingspan). We would like to invite Elvis to our regional identification combine in Dakar this February.', 'dispatched'),
       ($1, $2, 'BAL Development Camp Travel Bursary Eligibility', 'We are preparing official invitations for the BAL Development Camp and require official verification of passport validity and club release letter.', 'trial_invited');`,
      [scoutId, elvis.athlete_id]
    );
    console.log('✅ Seeded scout inquiries');
  }

  console.log('🚀 Step 8: Seeding Entitlements and Payment Transactions...');
  const existingEntitlements = await query(`SELECT COUNT(*)::int AS count FROM user_entitlements;`);
  if (existingEntitlements.rows[0].count === 0 && adminId) {
    // Entitlements
    if (scoutId) {
      await query(
        `INSERT INTO user_entitlements (user_id, plan, is_active, is_vip_override, granted_by_admin, grant_reason, starts_at)
         VALUES ($1, 'scout_pro', true, false, $2, 'Official NBA Africa Scout Pro Plan', NOW() - INTERVAL '10 days');`,
        [scoutId, adminId]
      );
    }
    if (academyAdminId) {
      await query(
        `INSERT INTO user_entitlements (user_id, plan, is_active, is_vip_override, granted_by_admin, grant_reason, starts_at)
         VALUES ($1, 'academy_pro', true, false, $2, 'Annual Academy Institutional License', NOW() - INTERVAL '30 days');`,
        [academyAdminId, adminId]
      );
    }
    if (elvis) {
      await query(
        `INSERT INTO user_entitlements (user_id, plan, is_active, is_vip_override, granted_by_admin, grant_reason, starts_at)
         VALUES ($1, 'athlete_l3_pass', true, true, $2, 'VIP Comp Grant: Elite Youth National Team', NOW() - INTERVAL '5 days');`,
        [elvis.user_id, adminId]
      );
    }

    // Payment Transactions
    const txs = [
      { user: scoutId, prov: 'stripe_card', ref: 'athlo_tx_str_8849201', amount: 49.00, curr: 'USD', status: 'succeeded' },
      { user: academyAdminId, prov: 'flutterwave_momo', ref: 'athlo_tx_flw_mtn_098231', amount: 150000.00, curr: 'RWF', status: 'succeeded' },
      { user: coachId, prov: 'paystack', ref: 'athlo_tx_pst_ke_449102', amount: 6500.00, curr: 'KES', status: 'succeeded' },
      { user: adminId, prov: 'flutterwave_momo', ref: 'athlo_tx_flw_airtel_552109', amount: 75000.00, curr: 'RWF', status: 'succeeded' },
      { user: scoutId, prov: 'stripe_card', ref: 'athlo_tx_str_fail_29104', amount: 149.00, curr: 'USD', status: 'failed' },
    ];

    for (const tx of txs) {
      if (tx.user) {
        await query(
          `INSERT INTO payment_transactions (user_id, provider, provider_tx_ref, amount, currency, status, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, NOW() - INTERVAL '3 days');`,
          [tx.user, tx.prov, tx.ref, tx.amount, tx.curr, tx.status]
        );
      }
    }
    console.log('✅ Seeded user entitlements and multi-currency payment transactions');
  }

  console.log('🚀 Step 9: Seeding Player Readiness Logs...');
  const existingReadiness = await query(`SELECT COUNT(*)::int AS count FROM player_readiness_logs;`);
  if (existingReadiness.rows[0].count === 0 && athletes.length > 0 && coachId) {
    const dates = [
      { d: '2026-11-23', s: 'full_practice', min: 75, rpe: 8, sleep: 8.5, note: 'High intensity scrimmage; sharp shooting rhythm' },
      { d: '2026-11-22', s: 'full_practice', min: 90, rpe: 7, sleep: 7.8, note: 'Tactical walkthrough and 5-on-0 fastbreak drill' },
      { d: '2026-11-21', s: 'limited_practice', min: 45, rpe: 5, sleep: 7.0, note: 'Minor quad tightness; non-contact shooting drills only' },
      { d: '2026-11-20', s: 'full_practice', min: 80, rpe: 9, sleep: 8.0, note: 'Full court scrimmage and combine sprint testing' },
      { d: '2026-11-19', s: 'rest_minor_injury', min: 0, rpe: 2, sleep: 9.0, note: 'Scheduled active recovery and foam roll session' },
    ];

    for (const entry of dates) {
      await query(
        `INSERT INTO player_readiness_logs (athlete_id, coach_user_id, log_date, status, minutes_played, rpe_load_score, sleep_hours, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (athlete_id, log_date) DO NOTHING;`,
        [elvis.athlete_id, coachId, entry.d, entry.s, entry.min, entry.rpe, entry.sleep, entry.note]
      );
    }

    if (athletes[1]) {
      await query(
        `INSERT INTO player_readiness_logs (athlete_id, coach_user_id, log_date, status, minutes_played, rpe_load_score, sleep_hours, notes)
         VALUES ($1, $2, '2026-11-23', 'full_practice', 80, 8, 8.0, 'Ready for match action')
         ON CONFLICT (athlete_id, log_date) DO NOTHING;`,
        [athletes[1].athlete_id, coachId]
      );
    }
    console.log('✅ Seeded player readiness logs');
  }

  console.log('🚀 Step 10: Seeding Player Development Goals...');
  const existingGoals = await query(`SELECT COUNT(*)::int AS count FROM player_development_goals;`);
  if (existingGoals.rows[0].count === 0 && elvis && coachId) {
    const goals = [
      { metric: 'three_p_pct', cat: 'shooting', cur: 38.2, tar: 42.0, unit: '%', dl: '2027-02-15', stat: 'in_progress', fb: 'Focus on consistent dip and balance on left-wing catch-and-shoot' },
      { metric: 'vertical_jump_cm', cat: 'athleticism', cur: 78.4, tar: 85.0, unit: 'cm', dl: '2027-01-30', stat: 'in_progress', fb: 'Plyometric box jump progression 3x weekly with Coach Diane' },
      { metric: 'ft_pct', cat: 'shooting', cur: 78.0, tar: 85.0, unit: '%', dl: '2026-12-31', stat: 'in_progress', fb: '100 free throws logged daily at end of practice' },
      { metric: 'three_quarter_sprint_sec', cat: 'athleticism', cur: 3.18, tar: 3.05, unit: 'sec', dl: '2027-03-01', stat: 'in_progress', fb: 'Acceleration drive phase mechanics' },
    ];

    for (const g of goals) {
      await query(
        `INSERT INTO player_development_goals (athlete_id, coach_user_id, metric_name, category, current_value, target_value, unit, deadline, status, coach_feedback)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10);`,
        [elvis.athlete_id, coachId, g.metric, g.cat, g.cur, g.tar, g.unit, g.dl, g.stat, g.fb]
      );
    }
    console.log('✅ Seeded player development goals');
  }

  console.log('🚀 Step 11: Seeding System Notifications...');
  const existingNotifs = await query(`SELECT COUNT(*)::int AS count FROM notifications;`);
  if (existingNotifs.rows[0].count === 0) {
    const allUsers = await query(`SELECT user_id, role FROM users;`);
    for (const u of allUsers.rows) {
      if (u.role === 'athlete') {
        await query(
          `INSERT INTO notifications (user_id, title, message, type, link, is_read, created_at)
           VALUES
           ($1, 'Verified Scout Shortlist', 'Marcus Vance (NBA Africa) added you to their verified scouting shortlist.', 'scout', '/dashboard', false, NOW() - INTERVAL '2 hours'),
           ($1, 'New Opportunity Match: BAL Combine', 'Your profile matches 94.5% of eligibility criteria for the 2027 BAL Combine.', 'opportunity', '/dashboard?tab=opportunities', false, NOW() - INTERVAL '5 hours'),
           ($1, 'Trust Tier Promotion: L3 Verified', 'Biometric face match verified against government passport. Your passport is now global discovery ready.', 'kyc', '/dashboard?tab=kyc', true, NOW() - INTERVAL '1 day');`,
          [u.user_id]
        );
      } else if (u.role === 'scout') {
        await query(
          `INSERT INTO notifications (user_id, title, message, type, link, is_read, created_at)
           VALUES
           ($1, 'New L4 Combine Drill Uploaded', 'MURENZI Elvis recorded an anti-splice verified 78.4cm vertical jump.', 'combine', '/athletes/murenzi-elvis-rw01', false, NOW() - INTERVAL '3 hours'),
           ($1, 'Inquiry Response Received', 'FERWABA Academy Director confirmed availability for Dakar combine travel.', 'scout', '/dashboard', false, NOW() - INTERVAL '8 hours');`,
          [u.user_id]
        );
      } else if (u.role === 'coach' || u.role === 'academy_admin') {
        await query(
          `INSERT INTO notifications (user_id, title, message, type, link, is_read, created_at)
           VALUES
           ($1, 'New Official Scout Inquiry', 'Marcus Vance (NBA Africa) sent an inquiry regarding MURENZI Elvis.', 'scout', '/dashboard', false, NOW() - INTERVAL '1 hour'),
           ($1, 'Upcoming Opponent Packet Ready', 'Tactical scouting packet generated for APR BBC matchup on Dec 12.', 'system', '/dashboard?tab=scouting', false, NOW() - INTERVAL '6 hours');`,
          [u.user_id]
        );
      } else if (u.role === 'platform_admin') {
        await query(
          `INSERT INTO notifications (user_id, title, message, type, link, is_read, created_at)
           VALUES
           ($1, 'KYC Verification Pending', 'New passport identity document uploaded for compliance audit.', 'kyc', '/dashboard?tab=kyc', false, NOW() - INTERVAL '30 minutes'),
           ($1, 'Payment Processed: 150,000 RWF', 'MTN Mobile Money subscription payment succeeded for Tigers BBC Academy Pro.', 'billing', '/dashboard?tab=financials', false, NOW() - INTERVAL '4 hours');`,
          [u.user_id]
        );
      }
    }
    console.log('✅ Seeded system notifications for all active roles');
  }

  console.log('🚀 Step 12: Seeding AI Scout Email Dispatch...');
  const existingDispatches = await query(`SELECT COUNT(*)::int AS count FROM ai_scout_email_dispatches;`);
  if (existingDispatches.rows[0].count === 0 && adminId && scoutId && elvis) {
    const oppRes = await query(`SELECT opportunity_id FROM opportunities LIMIT 1;`);
    const oppId = oppRes.rows[0]?.opportunity_id;
    const tokenHash = crypto.createHash('sha256').update('magic_scout_digest_token_sample').digest('hex');

    const dispRes = await query(
      `INSERT INTO ai_scout_email_dispatches (
         sent_by_admin, recipient_scout_id, recipient_email, opportunity_id,
         email_subject, ai_scouting_summary, magic_link_token_hash, magic_link_expires_at, opened_at
       ) VALUES (
         $1, $2, 'scout@nba-africa.com', $3,
         'AthloLink Weekly Talent Digest: Top U18 Prospects in East Africa',
         'Key highlight: MURENZI Elvis (6ft 5 SG, 206cm wingspan, 78.4cm verified vertical jump). Led FERWABA U18 championship with 18.4 PPG on 38.2% 3PT shooting. All biometric KYC and combine film anti-splice certified.',
         $4, NOW() + INTERVAL '14 days', NOW() - INTERVAL '1 day'
       ) RETURNING dispatch_id;`,
      [adminId, scoutId, oppId, tokenHash]
    );

    await query(
      `INSERT INTO ai_scout_email_dispatch_athletes (dispatch_id, athlete_id)
       VALUES ($1, $2)
       ON CONFLICT (dispatch_id, athlete_id) DO NOTHING;`,
      [dispRes.rows[0].dispatch_id, elvis.athlete_id]
    );
    console.log('✅ Seeded AI scout email dispatch');
  }

  console.log('\n🎉 ALL DASHBOARD V2 DATA MIGRATED AND SEEDED SUCCESSFULLY!');
}

run().catch((e) => {
  console.error('❌ Migration failed:', e);
  process.exit(1);
});
