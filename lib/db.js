import { neon } from '@neondatabase/serverless';

/**
 * Neon PostgreSQL Serverless Client (HTTP Driver)
 * Uses high-speed HTTPS queries ({ fullResults: true })
 * - Immune to WebSocket connection timeouts on Neon compute cold-starts
 * - Fully compatible with parameterized queries ($1, $2, etc.)
 * - Zero connection pool exhaustion in serverless Next.js
 */

let sqlClient = null;

export function getDb() {
  if (!sqlClient) {
    if (!process.env.DATABASE_URL) {
      console.warn('⚠️ [Athlolink DB] DATABASE_URL is not set in environment variables.');
    }
    sqlClient = neon(process.env.DATABASE_URL, { fullResults: true });
  }
  return sqlClient;
}

/**
 * Execute a parameterized SQL query
 * @param {string} text - SQL statement (e.g., 'SELECT * FROM users WHERE user_id = $1')
 * @param {Array} params - Array of parameters
 */
export async function query(text, params = []) {
  const start = Date.now();
  const sql = getDb();
  try {
    const res = await sql.query(text, params);
    const duration = Date.now() - start;
    if (process.env.NODE_ENV === 'development') {
      console.log('⚡ Executed Neon query', {
        text: text.trim().slice(0, 80),
        duration: `${duration}ms`,
        rows: res.rowCount,
      });
    }
    return {
      rows: res.rows || [],
      rowCount: res.rowCount ?? (res.rows || []).length,
      fields: res.fields || [],
    };
  } catch (error) {
    console.error('❌ Database query error:', { query: text, error: error.message });
    throw error;
  }
}
