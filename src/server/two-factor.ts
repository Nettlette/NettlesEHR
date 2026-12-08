import { consumeTotpStep, type UserRow } from '@/server/auth';
import { query } from '@/server/db';
import { SECURITY_FOOTER, sendEmail } from '@/server/mailer';
import { decryptSecret, hashRecoveryCode, normalizeRecoveryCode, verifyTotp } from '@/server/secrets';

/**
 * Accepts either a 6-digit authenticator code or a single-use recovery code.
 * Returns which kind matched, or null.
 */
export async function verifySecondFactor(user: UserRow, code: string): Promise<'totp' | 'recovery' | null> {
  if (!user.totp_secret) return null;
  const trimmed = code.trim();

  if (/^\d{6}$/.test(trimmed)) {
    const lastStep = user.totp_last_step === null ? null : Number(user.totp_last_step);
    const step = verifyTotp(decryptSecret(user.totp_secret), trimmed, lastStep);
    return step !== null && (await consumeTotpStep(user.id, step)) ? 'totp' : null;
  }

  if (normalizeRecoveryCode(trimmed).length !== 10) return null;
  const { rows } = await query<{ remaining: string }>(
    `WITH used AS (
       UPDATE recovery_codes SET used_at = now()
       WHERE user_id = $1 AND code_hash = $2 AND used_at IS NULL
       RETURNING id
     )
     SELECT (SELECT count(*) FROM recovery_codes WHERE user_id = $1 AND used_at IS NULL) - 1 AS remaining
     FROM used`,
    [user.id, hashRecoveryCode(trimmed)]
  );
  if (!rows[0]) return null;
  await sendEmail({
    to: user.email,
    subject: 'A recovery code was used on your account',
    text: `A two-factor recovery code was just used for ${user.username}. You have ${rows[0].remaining} recovery codes left.${SECURITY_FOOTER}`,
  });
  return 'recovery';
}
