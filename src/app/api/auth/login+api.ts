import {
  clearFailedAttempts,
  createSession,
  error,
  findUserByUsername,
  isLocked,
  json,
  MFA_CHALLENGE_MINUTES,
  readFields,
  recordFailedAttempt,
  toPublicUser,
} from '@/server/auth';
import { query } from '@/server/db';
import { verifyAgainstDummy, verifyPassword } from '@/server/password';
import { generateToken, hashToken } from '@/server/secrets';

const INVALID = 'Invalid username or password.';

export async function POST(request: Request) {
  const { username, password } = await readFields(request, 'username', 'password');
  if (!username || !password) return error(INVALID, 401);

  const user = await findUserByUsername(username);
  if (!user || user.disabled_at) {
    await verifyAgainstDummy(password);
    return error(INVALID, 401);
  }
  if (isLocked(user)) {
    return error('Too many failed attempts. Try again later.', 429);
  }
  if (!(await verifyPassword(password, user.password_hash))) {
    await recordFailedAttempt(user);
    return error(INVALID, 401);
  }
  if (
    user.must_change_password &&
    user.temp_password_expires_at &&
    user.temp_password_expires_at.getTime() < Date.now()
  ) {
    return error('Your temporary password has expired. Ask your administrator for a new one.', 401);
  }

  if (user.totp_secret) {
    // Password was right; failures are only cleared once the 2FA step succeeds.
    const mfaToken = generateToken();
    await query(
      `INSERT INTO mfa_challenges (token_hash, user_id, expires_at)
       VALUES ($1, $2, now() + make_interval(mins => $3))`,
      [hashToken(mfaToken), user.id, MFA_CHALLENGE_MINUTES]
    );
    return json({ mfaRequired: true, mfaToken });
  }

  await clearFailedAttempts(user.id);
  const token = await createSession(user.id);
  return json({ token, user: toPublicUser(user) });
}
