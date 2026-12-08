import { query } from '@/server/db';

export async function GET() {
  try {
    const { rows } = await query<{ database: string; now: string }>(
      'SELECT current_database() AS database, now() AS now'
    );
    return Response.json({ ok: true, ...rows[0] });
  } catch (error) {
    console.error('Health check failed:', error);
    return Response.json({ ok: false, error: 'Database unavailable' }, { status: 503 });
  }
}
