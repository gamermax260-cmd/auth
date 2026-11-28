import bcrypt from 'bcryptjs';
import { User } from '../models/user.model.js';
import { otpService } from './otp.service.js';
import { tokenService } from './token.service.js';
import { sessionService } from './session.service.js';
import { ApiError } from '../utils/apiError.js';

export const authService = {
  /**
   * Register a new user and initiate email OTP verification
   */
  async register({ name, email, password }) {
    const normalizedEmail = email.toLowerCase().trim();

    // Check if verified user exists
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser && existingUser.isEmailVerified) {
      throw new ApiError(409, 'An account with this email address already exists.');
    }

    // Pre-hash password so plain-text is never stored in memory or OTP payload
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Save pending registration payload with OTP
    const otpResult = await otpService.generateAndSendOtp({
      email: normalizedEmail,
      purpose: 'email_verification',
      payload: {
        name,
        email: normalizedEmail,
        hashedPassword
      }
    });

    return {
      message: 'Registration initiated. Please check your email for the verification code.',
      email: normalizedEmail,
      cooldownSeconds: otpResult.cooldownSeconds
    };
  },

  /**
   * Verify email via OTP and finalize account activation
   */
  async verifyEmail({ email, otp, req }) {
    const normalizedEmail = email.toLowerCase().trim();

    // Verify OTP against SHA-256 hash and obtain payload
    const { payload } = await otpService.verifyOtp({
      email: normalizedEmail,
      otp,
      purpose: 'email_verification'
    });

    let user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      if (!payload || !payload.hashedPassword) {
        throw new ApiError(400, 'Registration session expired. Please start registration again.');
      }

      // Create new verified user directly with pre-hashed password
      user = new User({
        name: payload.name,
        email: normalizedEmail,
        password: payload.hashedPassword,
        isEmailVerified: true
      });
      // Skip pre-save hash because it is already hashed
      await user.save({ validateBeforeSave: false });
    } else {
      user.isEmailVerified = true;
      await user.save();
    }

    // Generate JWTs
    const tokenPayload = { id: user._id, email: user.email };
    const accessToken = tokenService.generateAccessToken(tokenPayload);
    const refreshToken = tokenService.generateRefreshToken(tokenPayload);

    // Create persistent session
    await sessionService.createSession({
      userId: user._id,
      rawRefreshToken: refreshToken,
      req
    });

    return {
      user: user.toJSON(),
      accessToken,
      refreshToken
    };
  },

  /**
   * Resend OTP for email verification or password reset
   */
  async resendOtp({ email, purpose = 'email_verification' }) {
    const normalizedEmail = email.toLowerCase().trim();

    if (purpose === 'email_verification') {
      const user = await User.findOne({ email: normalizedEmail });
      if (user && user.isEmailVerified) {
        throw new ApiError(400, 'This email address is already verified. Please proceed to login.');
      }
    } else if (purpose === 'password_reset') {
      const user = await User.findOne({ email: normalizedEmail });
      if (!user) {
        // Obfuscate response to prevent email discovery
        return {
          message: 'If an account exists with this email, a verification code has been sent.',
          cooldownSeconds: 60
        };
      }
    }

    const result = await otpService.generateAndSendOtp({
      email: normalizedEmail,
      purpose
    });

    return {
      message: 'A new verification code has been sent to your email.',
      cooldownSeconds: result.cooldownSeconds
    };
  },

  /**
   * Login user with email and password
   */
  async login({ email, password, req }) {
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      throw new ApiError(401, 'Invalid email or password');
    }

    const isMatch = await user.isPasswordCorrect(password);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid email or password');
    }

    if (!user.isEmailVerified) {
      // Trigger new OTP for pending verification
      await otpService.generateAndSendOtp({
        email: normalizedEmail,
        purpose: 'email_verification',
        payload: { name: user.name, email: user.email }
      });
      throw new ApiError(
        403,
        'Your email address is not verified. A new verification code has been sent to your email.'
      );
    }

    if (user.accountStatus !== 'active') {
      throw new ApiError(403, `Your account has been ${user.accountStatus}. Please contact support.`);
    }

    // Generate tokens
    const tokenPayload = { id: user._id, email: user.email };
    const accessToken = tokenService.generateAccessToken(tokenPayload);
    const refreshToken = tokenService.generateRefreshToken(tokenPayload);

    // Create session in MongoDB
    await sessionService.createSession({
      userId: user._id,
      rawRefreshToken: refreshToken,
      req
    });

    return {
      user: user.toJSON(),
      accessToken,
      refreshToken
    };
  },

  /**
   * Refresh Access Token using Refresh Token Rotation
   */
  async refreshAccessToken({ rawRefreshToken, req }) {
    if (!rawRefreshToken) {
      throw new ApiError(401, 'Refresh token cookie is required');
    }

    // Verify JWT integrity and expiry
    let decoded;
    try {
      decoded = tokenService.verifyRefreshToken(rawRefreshToken);
    } catch (err) {
      // If token expired, clear cookie
      throw err;
    }

    // Look up session in DB by hashed refresh token
    const session = await sessionService.findSessionByToken(rawRefreshToken);

    if (!session) {
      // REUSE DETECTION: Valid signature but session missing -> Potential token theft!
      console.warn(`[Security Alert] Refresh token reuse detected for user ${decoded.id}! Revoking all sessions.`);
      await sessionService.invalidateAllUserSessions(decoded.id);
      throw new ApiError(403, 'Token reuse or compromised session detected. All sessions revoked. Please log in again.');
    }

    const user = session.user;
    if (!user || user.accountStatus !== 'active') {
      await sessionService.invalidateSessionByToken(rawRefreshToken);
      throw new ApiError(403, 'User account is inactive or deleted');
    }

    // Token Rotation: Generate new token pair
    const tokenPayload = { id: user._id, email: user.email };
    const newAccessToken = tokenService.generateAccessToken(tokenPayload);
    const newRefreshToken = tokenService.generateRefreshToken(tokenPayload);

    // Update existing session with new hashed refresh token
    await sessionService.rotateSession(session._id, newRefreshToken);

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      user: user.toJSON()
    };
  },

  /**
   * Logout from current session
   */
  async logout(rawRefreshToken) {
    if (rawRefreshToken) {
      await sessionService.invalidateSessionByToken(rawRefreshToken);
    }
  },

  /**
   * Logout from all sessions across all devices
   */
  async logoutAll(userId) {
    await sessionService.invalidateAllUserSessions(userId);
  },

  /**
   * Request password reset code
   */
  async forgotPassword(email) {
    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    // For privacy, return generic response even if email is not found
    if (!user) {
      return {
        message: 'If an account with this email exists, a password reset code has been sent.'
      };
    }

    await otpService.generateAndSendOtp({
      email: normalizedEmail,
      purpose: 'password_reset'
    });

    return {
      message: 'A password reset code has been sent to your email.'
    };
  },

  /**
   * Reset password with verified OTP
   */
  async resetPassword({ email, otp, newPassword }) {
    const normalizedEmail = email.toLowerCase().trim();

    // Verify OTP
    await otpService.verifyOtp({
      email: normalizedEmail,
      otp,
      purpose: 'password_reset'
    });

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    // Update password (triggers pre-save bcrypt hash)
    user.password = newPassword;
    await user.save();

    // Invalidate all active sessions for security
    await sessionService.invalidateAllUserSessions(user._id);

    return {
      message: 'Password reset successfully. You can now log in with your new password.'
    };
  }
};
