import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Pool } from '@neondatabase/serverless';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env.local if present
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

if (!connectionString) {
  console.error('❌ Error: DATABASE_URL is not set.');
  console.error('Please create Athlolink/.env.local with:');
  console.error('DATABASE_URL="postgresql://user:pass@ep-xyz.neon.tech/neondb?sslmode=require"');
  process.exit(1);
}

async function runMigration() {
  console.log('🚀 Connecting to Neon PostgreSQL...');
  const pool = new Pool({ connectionString });

  try {
    const schemaPath = path.resolve(__dirname, '../athlolink_schema_v2.sql');
    if (!fs.existsSync(schemaPath)) {
      throw new Error(`Schema file not found at: ${schemaPath}`);
    }

    const sql = fs.readFileSync(schemaPath, 'utf8');
    console.log(`📄 Executing schema v2.1 (${sql.length} bytes)...`);

    await pool.query(sql);
    const workflowsPath = path.resolve(__dirname, '../migrations/002_athlete_dashboard_workflows.sql');
    if (!fs.existsSync(workflowsPath)) {
      throw new Error(`Dashboard workflow migration not found at: ${workflowsPath}`);
    }
    await pool.query(fs.readFileSync(workflowsPath, 'utf8'));
    const verificationPath = path.resolve(__dirname, '../migrations/003_verification_truth_and_review.sql');
    if (!fs.existsSync(verificationPath)) {
      throw new Error(`Verification workflow migration not found at: ${verificationPath}`);
    }
    await pool.query(fs.readFileSync(verificationPath, 'utf8'));
    const developmentPath = path.resolve(__dirname, '../migrations/004_athlete_growth_injuries_resources.sql');
    await pool.query(fs.readFileSync(developmentPath, 'utf8'));
    const ocrPath = path.resolve(__dirname, '../migrations/005_encrypted_kyc_ocr_results.sql');
    await pool.query(fs.readFileSync(ocrPath, 'utf8'));
    console.log('✅ Successfully applied Athlolink schema and athlete development migrations to your Neon database!');

    // Verify created tables
    const res = await pool.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);

    console.log(`\n📊 Verified Tables Created (${res.rows.length}):`);
    res.rows.forEach(r => console.log(`  - ${r.table_name}`));
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runMigration();
