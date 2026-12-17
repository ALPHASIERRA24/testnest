import { Resend } from 'resend';
import { env } from '../config/env.js';
import { logger } from './logger.js';

export interface OutgoingEmail {
  to: string;
  subject: string;
  html: string;
  actionUrl: string;
}

// Captured only when NODE_ENV === 'test' so tests can assert verification & reset links.
export const testOutbox: OutgoingEmail[] = [];

const resendClient = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

async function sendEmail(email: OutgoingEmail): Promise<void> {
  if (env.NODE_ENV === 'test') {
    testOutbox.push(email);
    return;
  }

  if (!resendClient) {
    logger.info({ to: email.to, actionUrl: email.actionUrl }, 'Mailer not configured; dev link');
    return;
  }

  const from = env.EMAIL_FROM ?? 'TestNest <onboarding@resend.dev>';
  const { error } = await resendClient.emails.send({
    from,
    to: email.to,
    subject: email.subject,
    html: email.html,
  });

  if (error) {
    logger.warn(
      { to: email.to, resendError: error, actionUrl: email.actionUrl },
      'Resend delivery failed (in sandbox mode Resend only sends to your account email)',
    );
  }
}

export async function sendVerificationEmail(
  to: string,
  name: string | null,
  token: string,
): Promise<void> {
  const verifyUrl = `${env.WEB_URL}/verify-email?token=${encodeURIComponent(token)}`;
  const greeting = name ? `Hi ${name},` : 'Hi there,';

  await sendEmail({
    to,
    subject: 'Verify your TestNest email',
    actionUrl: verifyUrl,
    html: `
      <div style="font-family: sans-serif; line-height: 1.6; color: #121417;">
        <h2>TestNest — Where ideas get tested before they fly.</h2>
        <p>${greeting}</p>
        <p>Please verify your email address before posting ideas or submitting reviews:</p>
        <p><a href="${verifyUrl}" style="display:inline-block;padding:10px 18px;background:#2448C8;color:#fff;text-decoration:none;border-radius:8px;">Verify email</a></p>
        <p style="font-size:13px;color:#5C626E;">Or copy this link: ${verifyUrl}</p>
        <p style="font-size:13px;color:#5C626E;">This link expires in 24 hours.</p>
      </div>
    `,
  });
}

export async function sendPasswordResetEmail(
  to: string,
  name: string | null,
  token: string,
): Promise<void> {
  const resetUrl = `${env.WEB_URL}/reset-password?token=${encodeURIComponent(token)}`;
  const greeting = name ? `Hi ${name},` : 'Hi there,';

  await sendEmail({
    to,
    subject: 'Reset your TestNest password',
    actionUrl: resetUrl,
    html: `
      <div style="font-family: sans-serif; line-height: 1.6; color: #121417;">
        <h2>Reset your TestNest password</h2>
        <p>${greeting}</p>
        <p>Click the button below to choose a new password:</p>
        <p><a href="${resetUrl}" style="display:inline-block;padding:10px 18px;background:#2448C8;color:#fff;text-decoration:none;border-radius:8px;">Reset password</a></p>
        <p style="font-size:13px;color:#5C626E;">Or copy this link: ${resetUrl}</p>
        <p style="font-size:13px;color:#5C626E;">This link expires in 1 hour. If you didn't request this, you can ignore this email.</p>
      </div>
    `,
  });
}
