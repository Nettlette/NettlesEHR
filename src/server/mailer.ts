// Email notifications. Kept free of '@/' imports so scripts/admin.mjs can use it.
// With SMTP_URL unset (e.g. local development), messages are logged instead of sent.
import nodemailer, { type Transporter } from 'nodemailer';

let transporter: Transporter | undefined;

export type Email = { to: string; subject: string; text: string };

/** Sends an email. Returns false (and logs) on failure rather than throwing. */
export async function sendEmail({ to, subject, text }: Email): Promise<boolean> {
  const smtpUrl = process.env.SMTP_URL;
  if (!smtpUrl) {
    console.info(`[mail disabled: SMTP_URL not set] To: ${to}\nSubject: ${subject}\n\n${text}\n`);
    return false;
  }
  try {
    transporter ??= nodemailer.createTransport(smtpUrl);
    await transporter.sendMail({ from: process.env.MAIL_FROM || 'no-reply@localhost', to, subject, text });
    return true;
  } catch (error) {
    console.error(`Failed to send "${subject}" email:`, error);
    return false;
  }
}

/** Security notification footer shared by all account emails. */
export const SECURITY_FOOTER =
  "\n\nIf this wasn't you, contact your administrator immediately.";
