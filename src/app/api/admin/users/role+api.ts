import { isRole, ROLE_LABELS } from '@/auth/permissions';
import { error, json, readFields, requireUser } from '@/server/auth';
import { query } from '@/server/db';
import { SECURITY_FOOTER, sendEmail } from '@/server/mailer';

/** Admin: change a user's role. */
export async function POST(request: Request) {
  const auth = await requireUser(request, { permission: 'users.manage' });
  if (auth instanceof Response) return auth;

  const { userId, role } = await readFields(request, 'userId', 'role');
  if (!isRole(role)) return error('Unknown role.', 400);
  if (userId === auth.user.id) {
    return error("You can't change your own role. Ask another administrator.", 400);
  }

  const { rows } = await query<{ username: string; email: string; old_role: string }>(
    `UPDATE users u SET role = $2
     FROM (SELECT id, role AS old_role FROM users WHERE id = $1) prev
     WHERE u.id = prev.id
     RETURNING u.username, u.email, prev.old_role`,
    [userId, role]
  );
  const user = rows[0];
  if (!user) return error('User not found.', 404);

  if (user.old_role !== role) {
    await sendEmail({
      to: user.email,
      subject: 'Your account role changed',
      text: `${auth.user.username} changed the role for ${user.username} to ${ROLE_LABELS[role]}.${SECURITY_FOOTER}`,
    });
  }
  return json({ ok: true });
}
