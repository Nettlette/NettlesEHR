import { json, requireUser } from '@/server/auth';
import { query } from '@/server/db';

/** Admin: list all accounts. */
export async function GET(request: Request) {
  const auth = await requireUser(request, { permission: 'users.view' });
  if (auth instanceof Response) return auth;

  const { rows } = await query(
    `SELECT id, username, email, role,
            totp_secret IS NOT NULL AS "twoFactorEnabled",
            must_change_password AS "mustChangePassword",
            disabled_at IS NOT NULL AS disabled,
            created_at AS "createdAt"
     FROM users ORDER BY lower(username)`
  );
  return json({ users: rows });
}
