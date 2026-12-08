import { error, isLocked, json, readFields, recordFailedAttempt, requireUser } from '@/server/auth';
import { query } from '@/server/db';
import { verifyPassword } from '@/server/password';
import { base32Encode, encryptSecret, generateTotpSecret, otpauthUri } from '@/server/secrets';

/** Step 1 of enabling 2FA: re-check the password and issue a new (pending) secret. */
export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user } = auth;

  if (user.totp_secret) return error('Two-factor authentication is already on.', 409);
  const { password } = await readFields(request, 'password');
  if (isLocked(user)) return error('Too many failed attempts. Try again later.', 429);
  if (!(await verifyPassword(password, user.password_hash))) {
    await recordFailedAttempt(user);
    return error('Password is incorrect.', 400);
  }

  const secret = generateTotpSecret();
  await query('UPDATE users SET totp_pending_secret = $2 WHERE id = $1', [user.id, encryptSecret(secret)]);
  return json({ secret: base32Encode(secret), otpauthUri: otpauthUri(user.username, secret) });
}
