import { OTP } from '../models/otp.model.js';
import { hashData, generateSecureOTP } from '../utils/hash.js';
import { ApiError } from '../utils/apiError.js';
import { config } from '../config/index.js';
import { emailService } from './email.service.js';

export const otpService = {
  /**
   * Create, hash, store and email an OTP
   */
  async generateAndSendOtp({ email, purpose, payload = null }) {
    const normalizedEmail = email.toLowerCase().trim();

    // Check rate limit / cooldown from last resend
    const existingOtp = await OTP.findOne({ email: normalizedEmail, purpose });
    if (existingOtp) {
      const secondsSinceLastResend = Math.floor((Date.now() - new Date(existingOtp.lastResentAt).getTime()) / 1000);
      if (secondsSinceLastResend < config.otp.resendCooldownSeconds) {
        const waitSeconds = config.otp.resendCooldownSeconds - secondsSinceLastResend;
        throw new ApiError(
          429,
          `Please wait ${waitSeconds} seconds before requesting a new verification code.`
        );
      }
    }

    // Generate random 6-digit code
    const rawOtp = generateSecureOTP();
    const otpHash = hashData(rawOtp);
    const expiresAt = new Date(Date.now() + config.otp.expiryMinutes * 60 * 1000);

    // Upsert OTP record
    await OTP.findOneAndUpdate(
      { email: normalizedEmail, purpose },
      {
        otpHash,
        attempts: 0,
        expiresAt,
        lastResentAt: new Date(),
        payload: payload || (existingOtp ? existingOtp.payload : null)
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Send via email service
    await emailService.sendOtpEmail(normalizedEmail, rawOtp, purpose);

    return {
      email: normalizedEmail,
      expiresAt,
      cooldownSeconds: config.otp.resendCooldownSeconds
    };
  },

  /**
   * Verify an incoming OTP against the stored SHA-256 hash
   */
  async verifyOtp({ email, otp, purpose }) {
    const normalizedEmail = email.toLowerCase().trim();
    const otpRecord = await OTP.findOne({ email: normalizedEmail, purpose });

    if (!otpRecord) {
      throw new ApiError(400, 'Verification code has expired or does not exist. Please request a new one.');
    }

    // Check if max attempts exceeded
    if (otpRecord.attempts >= config.otp.maxAttempts) {
      await OTP.deleteOne({ _id: otpRecord._id });
      throw new ApiError(
        429,
        'Maximum verification attempts exceeded. For your security, this code has been invalidated. Please request a new code.'
      );
    }

    // Check if expired
    if (new Date() > new Date(otpRecord.expiresAt)) {
      await OTP.deleteOne({ _id: otpRecord._id });
      throw new ApiError(400, 'Verification code has expired. Please request a new one.');
    }

    // Compare hash
    const inputHash = hashData(otp);
    if (inputHash !== otpRecord.otpHash) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      const remainingAttempts = config.otp.maxAttempts - otpRecord.attempts;
      throw new ApiError(
        400,
        `Invalid verification code. ${remainingAttempts} attempt(s) remaining.`
      );
    }

    // Valid OTP: Retrieve saved payload, then delete record
    const payload = otpRecord.payload;
    await OTP.deleteOne({ _id: otpRecord._id });

    return { verified: true, payload };
  }
};
