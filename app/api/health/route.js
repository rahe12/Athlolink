import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';

export const dynamic = 'force-dynamic';

/**
 * GET /api/health
 * Connectivity and sanity check for Neon PostgreSQL.
 */
export async function GET() {
  try {
    const start = Date.now();
    const result = await query('SELECT NOW() as current_time, version() as pg_version;');
    const latency = Date.now() - start;

    return NextResponse.json({
      status: 'healthy',
      database: 'connected',
      latencyMs: latency,
      currentTime: result.rows[0].current_time,
      postgresVersion: result.rows[0].pg_version,
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: 'unhealthy',
        database: 'disconnected',
        error: error.message,
        tip: 'Ensure DATABASE_URL is set in .env.local with your Neon connection string.',
      },
      { status: 503 }
    );
  }
}
