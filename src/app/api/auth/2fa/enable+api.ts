import { error, json, readFields, requireUser, toPublicUser } from '@/server/auth';
import { pool } from '@/server/db';
import { SECURITY_FOOTER, sendEmail } from '@/server/mailer';
import { decryptSecret, generateRecoveryCodes, hashRecoveryCode, verifyTotp } from '@/server/secrets';

/** Step 2 of enabling 2FA: confirm a code from the authenticator app. */
export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user } = auth;

  if (user.totp_secret) return error('Two-factor authentication is already on.', 409);
  if (!user.totp_pending_secret) return error('Start two-factor setup first.', 400);

  const { code } = await readFields(request, 'code');
  const step = verifyTotp(decryptSecret(user.totp_pending_secret), code.trim(), null);
  if (step === null) return error('That code is not valid. Check the time on your device and try again.', 400);

  const codes = generateRecoveryCodes();
  const client = await pool.connect();
  let updated;
  try {
    await client.query('BEGIN');
    ({ rows: [updated] } = await client.query(
      `UPDATE users SET totp_secret = totp_pending_secret, totp_pending_secret = NULL, totp_last_step = $2
       WHERE id = $1 AND totp_secret IS NULL RETURNING *`,
      [user.id, step]
    ));
    await client.query('DELETE FROM recovery_codes WHERE user_id = $1', [user.id]);
    for (const c of codes) {
      await client.query('INSERT INTO recovery_codes (user_id, code_hash) VALUES ($1, $2)', [user.id, hashRecoveryCode(c)]);
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
  if (!updated) return error('Two-factor authentication is already on.', 409);

  await sendEmail({
    to: user.email,
    subject: 'Two-factor authentication turned on',
    text: `Two-factor authentication was turned on for ${user.username}.${SECURITY_FOOTER}`,
  });
  return json({ user: toPublicUser(updated), recoveryCodes: codes });
}
