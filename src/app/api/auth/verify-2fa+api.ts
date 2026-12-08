import {
  clearFailedAttempts,
  createSession,
  error,
  isLocked,
  json,
  readFields,
  recordFailedAttempt,
  toPublicUser,
  type UserRow,
} from '@/server/auth';
import { query } from '@/server/db';
import { hashToken } from '@/server/secrets';
import { verifySecondFactor } from '@/server/two-factor';

const MAX_CHALLENGE_ATTEMPTS = 5;

export async function POST(request: Request) {
  const { mfaToken, code } = await readFields(request, 'mfaToken', 'code');
  const expired = error('Your sign-in has expired. Please start again.', 401);
  if (!mfaToken) return expired;

  // Count this attempt up front so parallel guesses can't exceed the limit.
  const { rows } = await query<UserRow & { attempts: number }>(
    `WITH c AS (
       UPDATE mfa_challenges SET attempts = attempts + 1
       WHERE token_hash = $1 AND expires_at > now()
       RETURNING user_id, attempts
     )
     SELECT u.*, c.attempts FROM c JOIN users u ON u.id = c.user_id WHERE u.disabled_at IS NULL`,
    [hashToken(mfaToken)]
  );
  const user = rows[0];
  if (!user || user.attempts > MAX_CHALLENGE_ATTEMPTS) return expired;
  if (isLocked(user)) return error('Too many failed attempts. Try again later.', 429);

  if (!(await verifySecondFactor(user, code))) {
    await recordFailedAttempt(user);
    return error('Invalid code.', 401);
  }

  await query('DELETE FROM mfa_challenges WHERE token_hash = $1 OR expires_at < now()', [hashToken(mfaToken)]);
  await clearFailedAttempts(user.id);
  const token = await createSession(user.id);
  return json({ token, user: toPublicUser(user) });
}
