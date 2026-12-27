import { env } from "../config/env.js";
import { mailTransporter } from "../config/mailer.js";
import { HttpError } from "../utils/httpError.js";

function ensureMailerConfigured(): void {
  if (!env.smtp.host || !env.smtp.user || !env.smtp.pass) {
    throw new HttpError(
      503,
      "Email service is not configured. Please set SMTP_HOST, SMTP_USER, and SMTP_PASS in backend/.env"
    );
  }
}

async function sendOtpEmail(options: {
  toEmail: string;
  userName: string;
  otp: string;
  subject: string;
  heading: string;
  bodyText: string;
  accentColor: string;
  footerText: string;
}): Promise<void> {
  ensureMailerConfigured();

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; background: #0f172a; color: #f8fafc; border-radius: 16px;">
      <h2 style="margin: 0 0 8px; color: ${options.accentColor};">PulseFit</h2>
      <p style="margin: 0 0 24px; color: #94a3b8; font-size: 14px;">${options.heading}</p>
      <p style="margin: 0 0 16px; font-size: 15px;">Hi ${options.userName},</p>
      <p style="margin: 0 0 24px; font-size: 15px; line-height: 1.5; color: #cbd5e1;">
        ${options.bodyText} This code expires in <strong>15 minutes</strong>.
      </p>
      <div style="background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 18px; text-align: center; margin-bottom: 24px;">
        <span style="font-size: 32px; font-weight: 700; letter-spacing: 8px; color: ${options.accentColor};">${options.otp}</span>
      </div>
      <p style="margin: 0; font-size: 12px; color: #64748b;">
        ${options.footerText}
      </p>
    </div>
  `;

  await mailTransporter.sendMail({
    from: env.smtp.from || env.smtp.user,
    to: options.toEmail,
    subject: options.subject,
    text: `Hi ${options.userName},\n\n${options.bodyText}\n\nCode: ${options.otp}\n\nExpires in 15 minutes.`,
    html,
  });
}

export async function sendPasswordResetOtp(
  toEmail: string,
  userName: string,
  otp: string
): Promise<void> {
  await sendOtpEmail({
    toEmail,
    userName,
    otp,
    subject: "Your PulseFit Password Reset Code",
    heading: "Password Reset Request",
    bodyText: "Use the 6-digit verification code below to reset your password.",
    accentColor: "#10b981",
    footerText: "If you did not request a password reset, you can safely ignore this email.",
  });
}

export async function sendRegistrationOtp(
  toEmail: string,
  userName: string,
  otp: string
): Promise<void> {
  await sendOtpEmail({
    toEmail,
    userName,
    otp,
    subject: "Verify Your PulseFit Account",
    heading: "Email Verification",
    bodyText: "Use the 6-digit verification code below to verify your email and create your account.",
    accentColor: "#10b981",
    footerText: "If you did not start creating a PulseFit account, you can safely ignore this email.",
  });
}

export async function sendAccountDeleteOtp(
  toEmail: string,
  userName: string,
  otp: string
): Promise<void> {
  await sendOtpEmail({
    toEmail,
    userName,
    otp,
    subject: "Confirm PulseFit Account Deletion",
    heading: "Permanent Account Deletion Warning",
    bodyText:
      "Use the 6-digit code below to permanently delete your account and ALL your exercises, challenges, logs, recipes, and images. This cannot be undone.",
    accentColor: "#f43f5e",
    footerText:
      "If you did not request to delete your account, please change your password immediately.",
  });
}
