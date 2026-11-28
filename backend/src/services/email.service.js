import nodemailer from 'nodemailer';
import { config } from '../config/index.js';

let transporter = null;

const getTransporter = async () => {
  if (transporter) return transporter;

  // In test/development with default mock host, create test account if needed
  if (config.env === 'development' && (!config.email.user || config.email.user === 'demo@ethereal.email')) {
    try {
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass
        }
      });
      console.log(`[EmailService] Initialized Ethereal test account: ${testAccount.user}`);
      return transporter;
    } catch (err) {
      console.warn(`[EmailService] Failed to create Ethereal account, falling back to mock logger: ${err.message}`);
    }
  }

  transporter = nodemailer.createTransport({
    host: config.email.host,
    port: config.email.port,
    secure: config.email.port === 465,
    auth: {
      user: config.email.user,
      pass: config.email.password
    }
  });

  return transporter;
};

export const emailService = {
  /**
   * Send an OTP email for account verification or password reset
   */
  async sendOtpEmail(to, otp, purpose = 'Verification') {
    const title = purpose === 'password_reset' ? 'Password Reset Verification' : 'Verify Your Email Address';
    const instructions =
      purpose === 'password_reset'
        ? 'You requested a password reset. Use the code below to reset your password:'
        : 'Welcome to Secure Auth! Please use the 6-digit verification code below to verify your email address:';

    const html = `
      <div style="font-family: Arial, 'Helvetica Neue', Helvetica, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #ffffff;">
        <h2 style="color: #1e293b; text-align: center; margin-bottom: 20px;">${title}</h2>
        <p style="color: #475569; font-size: 15px; line-height: 1.5;">${instructions}</p>
        <div style="background-color: #f1f5f9; padding: 18px; border-radius: 6px; text-align: center; margin: 25px 0;">
          <span style="font-size: 32px; font-weight: 700; letter-spacing: 6px; color: #0284c7;">${otp}</span>
        </div>
        <p style="color: #64748b; font-size: 13px;">This code is valid for ${config.otp.expiryMinutes} minutes. If you did not request this, please ignore this email.</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="color: #94a3b8; font-size: 12px; text-align: center;">Secure Full-Stack Authentication System</p>
      </div>
    `;

    try {
      const activeTransporter = await getTransporter();
      if (!activeTransporter) {
        console.log(`[Email Mock Log] To: ${to} | Purpose: ${purpose} | OTP: ${otp}`);
        return { success: true, previewUrl: null };
      }

      const info = await activeTransporter.sendMail({
        from: config.email.from,
        to,
        subject: `[Secure Auth] ${title} Code: ${otp}`,
        html
      });

      const previewUrl = nodemailer.getTestMessageUrl(info);
      if (previewUrl) {
        console.log(`[Email Preview Link]: ${previewUrl}`);
      }
      return { success: true, previewUrl };
    } catch (error) {
      console.error(`[EmailService] Failed to send email to ${to}:`, error.message);
      // In dev mode, log the OTP in console so testing is never blocked
      if (config.env === 'development') {
        console.log(`[EmailService DEV FALLBACK] OTP for ${to}: ${otp}`);
        return { success: true, fallback: true };
      }
      throw error;
    }
  }
};
