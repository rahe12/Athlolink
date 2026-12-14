import { NextResponse } from 'next/server';
import { withAuth, ROLES } from '../../../../lib/rbac.js';
import { query } from '../../../../lib/db.js';

export const dynamic = 'force-dynamic';

const DEFAULTS = {
  site_name: 'AthloLink',
  support_email: 'info@athlolink.com',
  public_passports_enabled: true,
  maintenance_mode: false,
  require_password_rotation_days: 0,
};

async function ensureTable() {
  await query(`
    CREATE TABLE IF NOT EXISTS platform_settings (
      setting_key VARCHAR(80) PRIMARY KEY,
      setting_value JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_by UUID REFERENCES users(user_id)
    );
  `);
}

export const GET = withAuth(
  async () => {
    try {
      await ensureTable();
      const res = await query(`SELECT setting_key, setting_value, updated_at FROM platform_settings;`);
      const settings = { ...DEFAULTS };
      for (const row of res.rows) {
        settings[row.setting_key] = row.setting_value;
      }
      return NextResponse.json({ success: true, settings });
    } catch (error) {
      return NextResponse.json({ error: 'Failed to load settings', details: error.message }, { status: 500 });
    }
  },
  [ROLES.PLATFORM_ADMIN]
);

export const PUT = withAuth(
  async (request, { user }) => {
    try {
      await ensureTable();
      const body = await request.json();
      const allowed = Object.keys(DEFAULTS);
      for (const key of allowed) {
        if (body[key] === undefined) continue;
        await query(
          `INSERT INTO platform_settings (setting_key, setting_value, updated_at, updated_by)
           VALUES ($1, $2::jsonb, NOW(), $3)
           ON CONFLICT (setting_key) DO UPDATE SET
             setting_value = EXCLUDED.setting_value,
             updated_at = NOW(),
             updated_by = EXCLUDED.updated_by;`,
          [key, JSON.stringify(body[key]), user.userId]
        );
      }
      await query(
        `INSERT INTO system_audit_logs (actor_user_id, action_type, target_table, target_id, after_state)
         VALUES ($1, 'PLATFORM_SETTINGS_UPDATED', 'platform_settings', $1, $2);`,
        [user.userId, JSON.stringify(body)]
      );
      return NextResponse.json({ success: true });
    } catch (error) {
      return NextResponse.json({ error: 'Failed to save settings', details: error.message }, { status: 500 });
    }
  },
  [ROLES.PLATFORM_ADMIN]
);
