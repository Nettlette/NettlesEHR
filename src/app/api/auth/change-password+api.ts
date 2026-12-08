import { error, isLocked, json, readFields, recordFailedAttempt, requireUser, toPublicUser, type UserRow } from '@/server/auth';
import { query } from '@/server/db';
import { SECURITY_FOOTER, sendEmail } from '@/server/mailer';
import { hashPassword, validateNewPassword, verifyPassword } from '@/server/password';

export async function POST(request: Request) {
  const auth = await requireUser(request, { allowPasswordChangeRequired: true });
  if (auth instanceof Response) return auth;
  const { user, sessionHash } = auth;

  const { currentPassword, newPassword } = await readFields(request, 'currentPassword', 'newPassword');
  if (isLocked(user)) return error('Too many failed attempts. Try again later.', 429);
  if (!(await verifyPassword(currentPassword, user.password_hash))) {
    await recordFailedAttempt(user);
    return error('Current password is incorrect.', 400);
  }
  const problem = validateNewPassword(newPassword, user.username);
  if (problem) return error(problem, 400);
  if (newPassword === currentPassword) return error('New password must be different.', 400);

  const { rows } = await query<UserRow>(
    `UPDATE users SET password_hash = $2, must_change_password = false,
       temp_password_expires_at = NULL, password_changed_at = now(),
       failed_login_count = 0, locked_until = NULL
     WHERE id = $1 RETURNING *`,
    [user.id, await hashPassword(newPassword)]
  );
  // Sign out every other device.
  await query('DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2', [user.id, sessionHash]);

  await sendEmail({
    to: user.email,
    subject: 'Your password was changed',
    text: `The password for ${user.username} was just changed. Other devices have been signed out.${SECURITY_FOOTER}`,
  });
  return json({ user: toPublicUser(rows[0]) });
}
