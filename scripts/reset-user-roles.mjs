/**
 * AthloLink — Reset user_roles for rahemurenzi11@gmail.com to Athlete only.
 * Run: node scripts/reset-user-roles.mjs
 */
import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);

const TARGET_EMAIL = 'rahemurenzi11@gmail.com';
const KEEP_ROLE = 'athlete';

async function main() {
  console.log(`\n🔧 AthloLink — Role Reset Script`);
  console.log(`Target: ${TARGET_EMAIL} → role: ${KEEP_ROLE} only\n`);

  // 1. Find the user
  const rows = await sql`
    SELECT user_id, email, full_name, role FROM users WHERE email = ${TARGET_EMAIL} LIMIT 1
  `;

  if (rows.length === 0) {
    console.error(`❌ User not found: ${TARGET_EMAIL}`);
    process.exit(1);
  }

  const user = rows[0];
  console.log(`✅ Found user: ${user.full_name} (${user.user_id})`);

  // 2. Show current roles in user_roles table
  const currentRoles = await sql`
    SELECT role, assigned_at FROM user_roles WHERE user_id = ${user.user_id} ORDER BY assigned_at
  `;
  console.log(`\nCurrent roles in user_roles table:`);
  currentRoles.forEach(r => console.log(`  - ${r.role} (assigned: ${r.assigned_at})`));

  // 3. Delete ALL entries from user_roles for this user
  const deleted = await sql`
    DELETE FROM user_roles WHERE user_id = ${user.user_id}
  `;
  console.log(`\n🗑️  Cleared ${currentRoles.length} role(s) from user_roles table`);

  // 4. Insert only the single Athlete role
  await sql`
    INSERT INTO user_roles (user_id, role)
    VALUES (${user.user_id}, ${KEEP_ROLE})
    ON CONFLICT (user_id, role) DO NOTHING
  `;
  console.log(`✅ Inserted role: ${KEEP_ROLE}`);

  // 5. Also update the primary role column on users table
  await sql`
    UPDATE users SET role = ${KEEP_ROLE} WHERE user_id = ${user.user_id}
  `;
  console.log(`✅ Updated users.role = '${KEEP_ROLE}'`);

  // 6. Verify final state
  const finalRoles = await sql`
    SELECT role FROM user_roles WHERE user_id = ${user.user_id}
  `;
  const finalUser = await sql`
    SELECT role FROM users WHERE user_id = ${user.user_id}
  `;

  console.log(`\n📋 Final state for ${TARGET_EMAIL}:`);
  console.log(`  users.role       = ${finalUser[0].role}`);
  console.log(`  user_roles table = [${finalRoles.map(r => r.role).join(', ')}]`);
  console.log(`\n✅ Done. This user will now log in and see ONLY the Athlete dashboard.\n`);
}

main().catch(err => {
  console.error('❌ Script failed:', err.message);
  process.exit(1);
});
