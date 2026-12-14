import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Pool } from '@neondatabase/serverless';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const env = fs.readFileSync(path.resolve(__dirname, '../.env.local'), 'utf8');
const dbUrl = env.match(/DATABASE_URL="([^"]+)"/)[1];
const pool = new Pool({ connectionString: dbUrl });

const tables = await pool.query(
  `SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY 1`
);
console.log('TABLES', tables.rows.map((r) => r.table_name).join(', '));

const users = await pool.query(
  `SELECT email, full_name, role::text AS role, is_active,
          email_verified_at IS NOT NULL AS verified,
          (password_hash LIKE '$2%') AS hashed
   FROM users ORDER BY created_at`
);
console.log('USERS', JSON.stringify(users.rows, null, 2));

if (tables.rows.some((r) => r.table_name === 'user_roles')) {
  const roles = await pool.query(
    `SELECT u.email, ur.role::text AS role
     FROM user_roles ur JOIN users u ON u.user_id = ur.user_id
     ORDER BY u.email, ur.role`
  );
  console.log('ROLES', JSON.stringify(roles.rows));
}

const ath = await pool.query(`SELECT COUNT(*)::int AS athletes FROM athlete_profiles`);
const stats = await pool.query(`SELECT COUNT(*)::int AS season_stats FROM athlete_season_stats`);
console.log('COUNTS', { ...ath.rows[0], ...stats.rows[0] });
await pool.end();
