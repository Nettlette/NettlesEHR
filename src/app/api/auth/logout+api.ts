import { json, requireUser } from '@/server/auth';
import { query } from '@/server/db';

export async function POST(request: Request) {
  const auth = await requireUser(request, { allowPasswordChangeRequired: true });
  if (auth instanceof Response) return json({ ok: true }); // already signed out
  await query('DELETE FROM sessions WHERE token_hash = $1', [auth.sessionHash]);
  return json({ ok: true });
}
