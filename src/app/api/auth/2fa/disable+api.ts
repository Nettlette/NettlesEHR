import { error, isLocked, json, readFields, recordFailedAttempt, requireUser, toPublicUser, type UserRow } from '@/server/auth';
import { query } from '@/server/db';
import { SECURITY_FOOTER, sendEmail } from '@/server/mailer';
import { verifyPassword } from '@/server/password';
import { verifySecondFactor } from '@/server/two-factor';

/** Turning 2FA off needs both the password and a current code (or recovery code). */
export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user } = auth;

  if (!user.totp_secret) return error('Two-factor authentication is not on.', 409);
  const { password, code } = await readFields(request, 'password', 'code');
  if (isLocked(user)) return error('Too many failed attempts. Try again later.', 429);
  if (!(await verifyPassword(password, user.password_hash)) || !(await verifySecondFactor(user, code))) {
    await recordFailedAttempt(user);
    return error('Password or code is incorrect.', 400);
  }

  const { rows } = await query<UserRow>(
    `UPDATE users SET totp_secret = NULL, totp_pending_secret = NULL, totp_last_step = NULL
     WHERE id = $1 RETURNING *`,
    [user.id]
  );
  await query('DELETE FROM recovery_codes WHERE user_id = $1', [user.id]);

  await sendEmail({
    to: user.email,
    subject: 'Two-factor authentication turned off',
    text: `Two-factor authentication was turned off for ${user.username}.${SECURITY_FOOTER}`,
  });
  return json({ user: toPublicUser(rows[0]) });
}
