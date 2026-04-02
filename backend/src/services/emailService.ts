import nodemailer from 'nodemailer';
import { logger } from '../utils/logger';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.example.com',
  port: parseInt(process.env.SMTP_PORT || '587', 10),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const FROM = process.env.FROM_EMAIL || 'noreply@escrow-platform.com';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  try {
    await transporter.sendMail({ from: FROM, to, subject, html });
    logger.info('Email sent', { to, subject });
  } catch (error) {
    logger.error('Failed to send email', { to, subject, error: (error as Error).message });
  }
}

export async function sendVerificationEmail(email: string, token: string): Promise<void> {
  const link = `${FRONTEND_URL}/verify-email?token=${token}`;
  await sendEmail(email, 'Verify your email - Escrow Platform', `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #1e40af;">Verify Your Email</h2>
      <p>Thank you for registering with Escrow Platform. Please verify your email by clicking the link below:</p>
      <a href="${link}" style="display: inline-block; padding: 12px 24px; background: #1e40af; color: white; text-decoration: none; border-radius: 6px; margin: 16px 0;">Verify Email</a>
      <p style="color: #6b7280; font-size: 14px;">This link expires in 24 hours. If you didn't create an account, ignore this email.</p>
    </div>
  `);
}

export async function sendPasswordResetEmail(email: string, token: string): Promise<void> {
  const link = `${FRONTEND_URL}/reset-password?token=${token}`;
  await sendEmail(email, 'Reset your password - Escrow Platform', `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #1e40af;">Reset Your Password</h2>
      <p>You requested a password reset. Click the link below to set a new password:</p>
      <a href="${link}" style="display: inline-block; padding: 12px 24px; background: #1e40af; color: white; text-decoration: none; border-radius: 6px; margin: 16px 0;">Reset Password</a>
      <p style="color: #6b7280; font-size: 14px;">This link expires in 1 hour. If you didn't request this, ignore this email.</p>
    </div>
  `);
}

export async function sendTransactionNotification(email: string, subject: string, data: {
  title: string; transactionNumber: string; status: string; amount: string; message?: string;
}): Promise<void> {
  await sendEmail(email, subject, `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #1e40af;">Transaction Update</h2>
      <div style="background: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
        <p><strong>Transaction:</strong> ${data.title} (${data.transactionNumber})</p>
        <p><strong>Status:</strong> ${data.status}</p>
        <p><strong>Amount:</strong> ${data.amount}</p>
        ${data.message ? `<p>${data.message}</p>` : ''}
      </div>
      <a href="${FRONTEND_URL}/dashboard" style="display: inline-block; padding: 12px 24px; background: #1e40af; color: white; text-decoration: none; border-radius: 6px;">View Transaction</a>
    </div>
  `);
}

export async function sendDisputeNotification(email: string, subject: string, data: {
  disputeNumber: string; transactionTitle: string; status: string; message?: string;
}): Promise<void> {
  await sendEmail(email, subject, `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #dc2626;">Dispute Update</h2>
      <div style="background: #fef2f2; padding: 16px; border-radius: 8px; margin: 16px 0;">
        <p><strong>Dispute:</strong> ${data.disputeNumber}</p>
        <p><strong>Transaction:</strong> ${data.transactionTitle}</p>
        <p><strong>Status:</strong> ${data.status}</p>
        ${data.message ? `<p>${data.message}</p>` : ''}
      </div>
      <a href="${FRONTEND_URL}/disputes" style="display: inline-block; padding: 12px 24px; background: #1e40af; color: white; text-decoration: none; border-radius: 6px;">View Dispute</a>
    </div>
  `);
}
