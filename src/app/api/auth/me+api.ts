import { json, requireUser, toPublicUser } from '@/server/auth';

export async function GET(request: Request) {
  const auth = await requireUser(request, { allowPasswordChangeRequired: true });
  if (auth instanceof Response) return auth;
  return json({ user: toPublicUser(auth.user) });
}
