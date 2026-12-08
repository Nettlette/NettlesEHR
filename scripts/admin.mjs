// Account administration (accounts are invitation-only; there is no sign-up).
//
//   npm run admin -- invite <username> <email> [role]   create an account (role defaults to patient)
//   npm run admin -- set-role <username> <role>  admin | technician | patient
//   npm run admin -- reset-password <username>   issue a new temporary password
//   npm run admin -- reset-2fa <username>        turn off 2FA (lost device)
//   npm run admin -- disable <username>          block sign-in and end all sessions
//   npm run admin -- enable <username>
//   npm run admin -- list
import pg from 'pg';

import { isRole, ROLE_LABELS, ROLES } from '../src/auth/permissions.ts';
import { sendEmail } from '../src/server/mailer.ts';
import { generateTempPassword, hashPassword } from '../src/server/password.ts';

const TEMP_PASSWORD_HOURS = 72;
const APP_URL = process.env.APP_URL || 'the app';

const [command, ...args] = process.argv.slice(2);
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

function usage() {
  console.error('Usage: npm run admin -- <invite|set-role|reset-password|reset-2fa|disable|enable|list> [args]');
  process.exit(1);
}

async function findUser(username) {
  if (!username) usage();
  const { rows } = await pool.query('SELECT * FROM users WHERE lower(username) = lower($1)', [username]);
  if (!rows[0]) throw new Error(`No user named "${username}"`);
  return rows[0];
}

async function issueTempPassword(userId) {
  const tempPassword = generateTempPassword();
  await pool.query(
    `UPDATE users SET password_hash = $2, must_change_password = true,
       temp_password_expires_at = now() + make_interval(hours => $3),
       failed_login_count = 0, locked_until = NULL
     WHERE id = $1`,
    [userId, await hashPassword(tempPassword), TEMP_PASSWORD_HOURS]
  );
  await pool.query('DELETE FROM sessions WHERE user_id = $1', [userId]);
  return tempPassword;
}

function printTempPassword(username, tempPassword, emailed) {
  console.log(`\nUsername:           ${username}`);
  console.log(`Temporary password: ${tempPassword}`);
  console.log(`Expires in ${TEMP_PASSWORD_HOURS} hours; they must choose a new password at first sign-in.`);
  console.log(emailed ? 'Also sent by email.' : 'Email not sent (SMTP_URL not set): share it securely.');
}

const commands = {
  async invite(username, email, role = 'patient') {
    if (!username || !email) usage();
    if (!isRole(role)) throw new Error(`Role must be one of: ${ROLES.join(', ')}`);
    const { rows } = await pool.query(
      `INSERT INTO users (username, email, password_hash, role) VALUES ($1, $2, '!', $3) RETURNING id`,
      [username, email.trim(), role]
    );
    const tempPassword = await issueTempPassword(rows[0].id);
    const emailed = await sendEmail({
      to: email,
      subject: "You've been invited",
      text: `You've been invited to ${APP_URL}.\n\nUsername: ${username}\nTemporary password: ${tempPassword}\n\nIt expires in ${TEMP_PASSWORD_HOURS} hours. You'll be asked to choose your own password when you first sign in.`,
    });
    printTempPassword(username, tempPassword, emailed);
    console.log(`Role: ${ROLE_LABELS[role]}`);
  },

  async 'set-role'(username, role) {
    if (!isRole(role)) throw new Error(`Role must be one of: ${ROLES.join(', ')}`);
    const user = await findUser(username);
    await pool.query('UPDATE users SET role = $2 WHERE id = $1', [user.id, role]);
    if (user.role !== role) {
      await sendEmail({
        to: user.email,
        subject: 'Your account role changed',
        text: `An administrator changed the role for ${user.username} to ${ROLE_LABELS[role]}.`,
      });
    }
    console.log(`${user.username} is now ${ROLE_LABELS[role]}.`);
  },

  async 'reset-password'(username) {
    const user = await findUser(username);
    const tempPassword = await issueTempPassword(user.id);
    const emailed = await sendEmail({
      to: user.email,
      subject: 'Your password was reset',
      text: `An administrator reset the password for ${user.username}.\n\nTemporary password: ${tempPassword}\n\nIt expires in ${TEMP_PASSWORD_HOURS} hours. All devices have been signed out.`,
    });
    printTempPassword(user.username, tempPassword, emailed);
  },

  async 'reset-2fa'(username) {
    const user = await findUser(username);
    await pool.query(
      'UPDATE users SET totp_secret = NULL, totp_pending_secret = NULL, totp_last_step = NULL WHERE id = $1',
      [user.id]
    );
    await pool.query('DELETE FROM recovery_codes WHERE user_id = $1', [user.id]);
    await pool.query('DELETE FROM sessions WHERE user_id = $1', [user.id]);
    await sendEmail({
      to: user.email,
      subject: 'Two-factor authentication turned off',
      text: `An administrator turned off two-factor authentication for ${user.username}. All devices have been signed out. Turn it back on from your profile.`,
    });
    console.log(`2FA turned off for ${user.username}.`);
  },

  async disable(username) {
    const user = await findUser(username);
    await pool.query('UPDATE users SET disabled_at = now() WHERE id = $1', [user.id]);
    await pool.query('DELETE FROM sessions WHERE user_id = $1', [user.id]);
    console.log(`${user.username} disabled and signed out everywhere.`);
  },

  async enable(username) {
    const user = await findUser(username);
    await pool.query('UPDATE users SET disabled_at = NULL, failed_login_count = 0, locked_until = NULL WHERE id = $1', [user.id]);
    console.log(`${user.username} enabled.`);
  },

  async list() {
    const { rows } = await pool.query(
      `SELECT username, email, role, totp_secret IS NOT NULL AS "2fa", must_change_password AS "temp pw",
              disabled_at IS NOT NULL AS disabled, locked_until > now() AS locked, created_at::date AS created
       FROM users ORDER BY username`
    );
    console.table(rows);
  },
};

try {
  const run = commands[command];
  if (!run) usage();
  await run(...args);
} catch (error) {
  console.error(error.code === '23505' ? 'That username or email is already in use.' : `Error: ${error.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
