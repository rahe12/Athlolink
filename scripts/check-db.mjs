import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Pool } from '@neondatabase/serverless';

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

async function check() {
  console.log('Connecting to Neon...');
  const pool = new Pool({ connectionString });
  try {
    const tables = ['users', 'organizations', 'athlete_profiles', 'kyc_identity_documents', 'cv_combine_tests', 'athlete_season_stats', 'matches', 'opportunities', 'system_audit_logs'];
    for (const t of tables) {
      try {
        const res = await pool.query(`SELECT COUNT(*)::int AS count FROM ${t};`);
        console.log(`Table ${t}: ${res.rows[0].count} rows`);
      } catch (e) {
        console.log(`Table ${t}: ERROR - ${e.message}`);
      }
    }

    const users = await pool.query(`SELECT user_id, email, full_name, role FROM users LIMIT 10;`);
    console.log('\nUsers in DB:', users.rows);

  } catch (err) {
    console.error('Check failed:', err.message);
  } finally {
    await pool.end();
  }
}

check();
