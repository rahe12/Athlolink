import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { neon } from '@neondatabase/serverless';

const dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(dirname, '../.env.local');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
    const [key, ...parts] = trimmed.split('=');
    if (!process.env[key]) process.env[key] = parts.join('=').replace(/^['"]|['"]$/g, '');
  }
}

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is required. Set it in Athlolink/.env.local or the environment.');
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL, { fullResults: true });

function splitStatements(source) {
  const statements = [];
  let buffer = '';
  let state = 'normal';
  let dollarTag = '';
  let blockDepth = 0;
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    const next = source[i + 1];
    if (state === 'single') {
      buffer += char;
      if (char === "'" && next === "'") { buffer += next; i += 1; }
      else if (char === "'") state = 'normal';
      else if (char === '\\' && next) { buffer += next; i += 1; }
      continue;
    }
    if (state === 'double') {
      buffer += char;
      if (char === '"' && next === '"') { buffer += next; i += 1; }
      else if (char === '"') state = 'normal';
      continue;
    }
    if (state === 'lineComment') {
      buffer += char;
      if (char === '\n') state = 'normal';
      continue;
    }
    if (state === 'blockComment') {
      buffer += char;
      if (char === '/' && next === '*') { buffer += next; i += 1; blockDepth += 1; }
      else if (char === '*' && next === '/') { buffer += next; i += 1; blockDepth -= 1; if (!blockDepth) state = 'normal'; }
      continue;
    }
    if (state === 'dollar') {
      if (source.startsWith(dollarTag, i)) { buffer += dollarTag; i += dollarTag.length - 1; state = 'normal'; }
      else buffer += char;
      continue;
    }
    if (char === "'") { state = 'single'; buffer += char; continue; }
    if (char === '"') { state = 'double'; buffer += char; continue; }
    if (char === '-' && next === '-') { state = 'lineComment'; buffer += '--'; i += 1; continue; }
    if (char === '/' && next === '*') { state = 'blockComment'; blockDepth = 1; buffer += '/*'; i += 1; continue; }
    if (char === '$') {
      const tag = source.slice(i).match(/^\$[A-Za-z_][A-Za-z0-9_]*\$|^\$\$/)?.[0];
      if (tag) { dollarTag = tag; state = 'dollar'; buffer += tag; i += tag.length - 1; continue; }
    }
    if (char === ';') { if (buffer.trim()) statements.push(buffer.trim()); buffer = ''; continue; }
    buffer += char;
  }
  if (buffer.trim()) statements.push(buffer.trim());
  return statements;
}

function withoutLeadingComments(statement) {
  return statement.replace(/^(?:\s|--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)+/, '').trim();
}

async function applyMigration(filename) {
  const filepath = path.resolve(dirname, '../migrations', filename);
  const statements = splitStatements(fs.readFileSync(filepath, 'utf8'));
  for (const statement of statements) {
    const executable = withoutLeadingComments(statement);
    if (!executable || /^(BEGIN|COMMIT|START TRANSACTION)$/i.test(executable)) continue;
    try {
      await sql.query(executable, []);
    } catch (error) {
      throw new Error(`${filename} failed at: ${executable.slice(0, 100).replace(/\s+/g, ' ')} — ${error.message}`);
    }
  }
}

try {
  await applyMigration('002_athlete_dashboard_workflows.sql');
  await applyMigration('003_verification_truth_and_review.sql');
  await applyMigration('004_athlete_growth_injuries_resources.sql');
  await applyMigration('005_encrypted_kyc_ocr_results.sql');
  const result = await sql.query(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'public' AND table_name IN
       ('conversations', 'conversation_participants', 'messages',
        'athlete_metric_verification_requests', 'athlete_profile_views')
     ORDER BY table_name`
  );
  if (result.rows.length !== 5) throw new Error(`Migration verification found ${result.rows.length} of 5 expected tables.`);
  const columns = await sql.query(
    `SELECT table_name, column_name FROM information_schema.columns
       WHERE table_schema = 'public' AND (table_name, column_name) IN
       (('kyc_identity_documents', 'review_notes'), ('cv_combine_tests', 'analysis_status'), ('kyc_identity_documents', 'ocr_result_encrypted'))`
  );
  if (columns.rows.length !== 3) throw new Error(`Verification migration check found ${columns.rows.length} of 3 expected columns.`);
  console.log('Dashboard and verification workflow migrations applied; expected tables and verification columns are present.');
} finally {
  // Neon HTTP driver has no persistent pool to close.
}
