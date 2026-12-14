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

async function seedRoles() {
  console.log('🚀 Seeding authentic test accounts for all roles...');
  const pool = new Pool({ connectionString });

  try {
    const accounts = [
      {
        email: 'admin@athlolink.com',
        fullName: 'AthloLink Platform Director',
        role: 'platform_admin',
        country: 'RW',
        password: 'Admin2026!',
      },
      {
        email: 'coach.patrick@ferwaba.rw',
        fullName: 'Coach Patrick Habimana',
        role: 'coach',
        country: 'RW',
        password: 'Coach2026!',
      },
      {
        email: 'director@tigersbbc.rw',
        fullName: 'Jean-Luc Ndizeye',
        role: 'academy_admin',
        country: 'RW',
        password: 'Academy2026!',
      },
      {
        email: 'scout@nba-africa.com',
        fullName: 'Marcus Vance',
        role: 'scout',
        country: 'US',
        password: 'Scout2026!',
      },
    ];

    for (const acc of accounts) {
      const pwHash = await bcrypt.hash(acc.password, 10);

      const res = await pool.query(
        `INSERT INTO users (email, password_hash, role, full_name, country_code, is_active)
         VALUES ($1, $2, $3, $4, $5, true)
         ON CONFLICT (email) DO UPDATE SET
           role = EXCLUDED.role,
           full_name = EXCLUDED.full_name,
           password_hash = EXCLUDED.password_hash
         RETURNING user_id, email, role;`,
        [acc.email, pwHash, acc.role, acc.fullName, acc.country]
      );

      console.log(`✅ Seeded account: ${res.rows[0].email} (${res.rows[0].role})`);
    }

    console.log('\n🌟 All 5 role test accounts are now active in the database!');
  } catch (err) {
    console.error('❌ Role seeding failed:', err);
  } finally {
    await pool.end();
  }
}

seedRoles();
