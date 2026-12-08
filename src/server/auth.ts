// Session handling and shared helpers for the /api/auth routes.
import { can, permissionsFor, type Permission, type Role } from '@/auth/permissions';
import { pool, query } from '@/server/db';
import { SECURITY_FOOTER, sendEmail } from '@/server/mailer';
import { generateToken, hashToken } from '@/server/secrets';

export const SESSION_TTL_HOURS = 24 * 7;
export const MFA_CHALLENGE_MINUTES = 5;
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCKOUT_MINUTES = 15;

export type UserRow = {
  id: string;
  username: string;
  email: string;
  role: Role;
  password_hash: string;
  must_change_password: boolean;
  temp_password_expires_at: Date | null;
  totp_secret: string | null;
  totp_pending_secret: string | null;
  totp_last_step: string | null;
  failed_login_count: number;
  locked_until: Date | null;
  disabled_at: Date | null;
};

export type PublicUser = {
  id: string;
  username: string;
  email: string;
  role: Role;
  permissions: readonly Permission[];
  mustChangePassword: boolean;
  twoFactorEnabled: boolean;
};

export function toPublicUser(user: UserRow): PublicUser {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    permissions: permissionsFor(user.role),
    mustChangePassword: user.must_change_password,
    twoFactorEnabled: user.totp_secret !== null,
  };
}

/** JSON response that is never cached (auth responses carry tokens/PII). */
export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function error(message: string, status: number): Response {
  return json({ error: message }, status);
}

/** Parses a JSON object body; returns string fields only (anything else becomes ''). */
export async function readFields<K extends string>(request: Request, ...keys: K[]): Promise<Record<K, string>> {
  let body: Record<string, unknown> = {};
  try {
    const parsed = await request.json();
    if (parsed && typeof parsed === 'object') body = parsed;
  } catch {
    // fall through with empty body
  }
  const out = {} as Record<K, string>;
  for (const key of keys) out[key] = typeof body[key] === 'string' ? (body[key] as string) : '';
  return out;
}

export async function createSession(userId: string): Promise<string> {
  const token = generateToken();
  await query(
    `INSERT INTO sessions (token_hash, user_id, expires_at)
     VALUES ($1, $2, now() + make_interval(hours => $3))`,
    [hashToken(token), userId, SESSION_TTL_HOURS]
  );
  return token;
}

function bearerToken(request: Request): string | null {
  const header = request.headers.get('authorization') ?? '';
  const match = /^Bearer\s+(\S+)$/i.exec(header);
  return match ? match[1] : null;
}

export type AuthContext = { user: UserRow; sessionHash: Buffer };

/**
 * Resolves the signed-in user, or returns a 401/403 Response to send back.
 * Users who still have a temporary password may only reach routes that pass
 * { allowPasswordChangeRequired: true } (me, logout, change-password).
 * Pass { permission } to also require a role permission (403 otherwise).
 */
export async function requireUser(
  request: Request,
  options: { allowPasswordChangeRequired?: boolean; permission?: Permission } = {}
): Promise<AuthContext | Response> {
  const token = bearerToken(request);
  if (!token) return error('Not signed in.', 401);
  const sessionHash = hashToken(token);
  const { rows } = await query<UserRow>(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now() AND u.disabled_at IS NULL`,
    [sessionHash]
  );
  const user = rows[0];
  if (!user) return error('Session expired. Please sign in again.', 401);
  if (user.must_change_password && !options.allowPasswordChangeRequired) {
    return error('You must change your password first.', 403);
  }
  if (options.permission && !can(user.role, options.permission)) {
    return error("You don't have permission to do that.", 403);
  }
  return { user, sessionHash };
}

export async function findUserByUsername(username: string): Promise<UserRow | undefined> {
  const { rows } = await query<UserRow>('SELECT * FROM users WHERE lower(username) = lower($1)', [username]);
  return rows[0];
}

export function isLocked(user: UserRow): boolean {
  return user.locked_until !== null && user.locked_until.getTime() > Date.now();
}

/**
 * Counts a failed password or 2FA attempt. After MAX_FAILED_ATTEMPTS the
 * account is locked for LOCKOUT_MINUTES and the user is notified by email.
 */
export async function recordFailedAttempt(user: UserRow): Promise<void> {
  const { rows } = await query<{ locked: boolean }>(
    `UPDATE users SET
       failed_login_count = CASE WHEN failed_login_count + 1 >= $2 THEN 0 ELSE failed_login_count + 1 END,
       locked_until = CASE WHEN failed_login_count + 1 >= $2
                           THEN now() + make_interval(mins => $3) ELSE locked_until END
     WHERE id = $1
     RETURNING locked_until > now() AS locked`,
    [user.id, MAX_FAILED_ATTEMPTS, LOCKOUT_MINUTES]
  );
  if (rows[0]?.locked && !isLocked(user)) {
    await sendEmail({
      to: user.email,
      subject: 'Your account has been temporarily locked',
      text: `There were ${MAX_FAILED_ATTEMPTS} failed sign-in attempts on your account (${user.username}). Sign-in is blocked for ${LOCKOUT_MINUTES} minutes.${SECURITY_FOOTER}`,
    });
  }
}

export async function clearFailedAttempts(userId: string): Promise<void> {
  await query('UPDATE users SET failed_login_count = 0, locked_until = NULL WHERE id = $1', [userId]);
}

/** Records a TOTP step as used; false if it was already used (replay). */
export async function consumeTotpStep(userId: string, step: number): Promise<boolean> {
  const { rowCount } = await query(
    `UPDATE users SET totp_last_step = $2
     WHERE id = $1 AND (totp_last_step IS NULL OR totp_last_step < $2)`,
    [userId, step]
  );
  return rowCount === 1;
}

export { pool };
