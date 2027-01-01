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
  if (email.to.endsWith('@demo.testnest.local')) {
    return;
  }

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
      <div style="font-family: 'Rubik', sans-serif; line-height: 1.6; color: #0A3322; background: #FFEDF1; padding: 24px; border-radius: 16px;">
        <h2 style="color: #125C3A;">TestNest — Where ideas get tested before they fly.</h2>
        <p>${greeting}</p>
        <p>Please verify your email address before posting ideas or submitting reviews:</p>
        <p><a href="${verifyUrl}" style="display:inline-block;padding:12px 20px;background:#125C3A;color:#FFFFFF;text-decoration:none;border-radius:14px;font-weight:700;">Verify email</a></p>
        <p style="font-size:13px;color:#2F5747;">Or copy this link: ${verifyUrl}</p>
        <p style="font-size:13px;color:#2F5747;">This link expires in 24 hours.</p>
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
      <div style="font-family: 'Rubik', sans-serif; line-height: 1.6; color: #0A3322; background: #FFEDF1; padding: 24px; border-radius: 16px;">
        <h2 style="color: #125C3A;">Reset your TestNest password</h2>
        <p>${greeting}</p>
        <p>Click the button below to choose a new password:</p>
        <p><a href="${resetUrl}" style="display:inline-block;padding:12px 20px;background:#125C3A;color:#FFFFFF;text-decoration:none;border-radius:14px;font-weight:700;">Reset password</a></p>
        <p style="font-size:13px;color:#2F5747;">Or copy this link: ${resetUrl}</p>
        <p style="font-size:13px;color:#2F5747;">This link expires in 1 hour. If you didn't request this, you can ignore this email.</p>
      </div>
    `,
  });
}

export async function sendCheckinReminderEmail(params: {
  to: string;
  name: string | null;
  ideaId: string;
  ideaTitle: string;
  checkInNumber: number;
  kind: 'DAY_BEFORE' | 'DUE_DAY';
}): Promise<void> {
  const checkinUrl = `${env.WEB_URL}/ideas/${encodeURIComponent(params.ideaId)}/checkin/${params.checkInNumber}`;
  const greeting = params.name ? `Hi ${params.name},` : 'Hi there,';
  const timingCopy =
    params.kind === 'DAY_BEFORE'
      ? `Check-in #${params.checkInNumber} for "${params.ideaTitle}" is due tomorrow.`
      : `Check-in #${params.checkInNumber} for "${params.ideaTitle}" is due today.`;

  await sendEmail({
    to: params.to,
    subject:
      params.kind === 'DAY_BEFORE'
        ? `Reminder: Check-in #${params.checkInNumber} tomorrow — ${params.ideaTitle}`
        : `Action needed: Check-in #${params.checkInNumber} due today — ${params.ideaTitle}`,
    actionUrl: checkinUrl,
    html: `
      <div style="font-family: 'Rubik', sans-serif; line-height: 1.6; color: #0A3322; background: #FFEDF1; padding: 24px; border-radius: 16px;">
        <h2 style="color: #125C3A;">Prototype Check-in Reminder</h2>
        <p>${greeting}</p>
        <p>${timingCopy}</p>
        <p>Take 1 minute to share whether you used the prototype this week and what should be fixed first.</p>
        <p><a href="${checkinUrl}" style="display:inline-block;padding:12px 20px;background:#125C3A;color:#FFFFFF;text-decoration:none;border-radius:14px;font-weight:700;">Complete Check-in #${params.checkInNumber}</a></p>
        <p style="font-size:13px;color:#2F5747;">Or open this link: ${checkinUrl}</p>
      </div>
    `,
  });
}
