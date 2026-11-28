import { authService } from '../services/auth.service.js';
import { tokenService } from '../services/token.service.js';
import { sessionService } from '../services/session.service.js';
import { ApiResponse } from '../utils/apiResponse.js';

export const authController = {
  /**
   * POST /api/auth/register
   */
  async register(req, res, next) {
    try {
      const { name, email, password } = req.body;
      const result = await authService.register({ name, email, password });
      return res.status(200).json(new ApiResponse(200, result, result.message));
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/auth/verify-email
   */
  async verifyEmail(req, res, next) {
    try {
      const { email, otp } = req.body;
      const { user, accessToken, refreshToken } = await authService.verifyEmail({
        email,
        otp,
        req
      });

      // Set HttpOnly refresh token cookie
      res.cookie('refreshToken', refreshToken, tokenService.getRefreshTokenCookieOptions());

      return res.status(201).json(
        new ApiResponse(
          201,
          { user, accessToken },
          'Email verified successfully. Welcome to your account!'
        )
      );
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/auth/resend-otp
   */
  async resendOtp(req, res, next) {
    try {
      const { email, purpose } = req.body;
      const result = await authService.resendOtp({ email, purpose });
      return res.status(200).json(new ApiResponse(200, result, result.message));
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/auth/login
   */
  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const { user, accessToken, refreshToken } = await authService.login({
        email,
        password,
        req
      });

      // Set HttpOnly refresh token cookie
      res.cookie('refreshToken', refreshToken, tokenService.getRefreshTokenCookieOptions());

      return res.status(200).json(
        new ApiResponse(200, { user, accessToken }, 'Login successful')
      );
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/auth/refresh-token
   */
  async refreshToken(req, res, next) {
    try {
      const rawRefreshToken = req.cookies?.refreshToken;
      const { accessToken, refreshToken, user } = await authService.refreshAccessToken({
        rawRefreshToken,
        req
      });

      // Set rotated HttpOnly refresh token cookie
      res.cookie('refreshToken', refreshToken, tokenService.getRefreshTokenCookieOptions());

      return res.status(200).json(
        new ApiResponse(200, { accessToken, user }, 'Token refreshed successfully')
      );
    } catch (error) {
      // Clear cookie on failure
      res.clearCookie('refreshToken', tokenService.getRefreshTokenCookieOptions());
      next(error);
    }
  },

  /**
   * POST /api/auth/logout
   */
  async logout(req, res, next) {
    try {
      const rawRefreshToken = req.cookies?.refreshToken;
      await authService.logout(rawRefreshToken);

      // Clear refresh token cookie
      res.clearCookie('refreshToken', tokenService.getRefreshTokenCookieOptions());

      return res.status(200).json(new ApiResponse(200, null, 'Logged out successfully'));
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/auth/logout-all
   */
  async logoutAll(req, res, next) {
    try {
      await authService.logoutAll(req.user._id);

      // Clear refresh token cookie
      res.clearCookie('refreshToken', tokenService.getRefreshTokenCookieOptions());

      return res.status(200).json(
        new ApiResponse(200, null, 'Successfully logged out from all devices')
      );
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/auth/get-me
   */
  async getMe(req, res, next) {
    try {
      return res.status(200).json(
        new ApiResponse(200, { user: req.user }, 'Current user profile fetched')
      );
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/auth/sessions
   */
  async getSessions(req, res, next) {
    try {
      const sessions = await sessionService.getUserActiveSessions(req.user._id);
      return res.status(200).json(
        new ApiResponse(200, { sessions }, 'Active sessions fetched')
      );
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/auth/forgot-password
   */
  async forgotPassword(req, res, next) {
    try {
      const { email } = req.body;
      const result = await authService.forgotPassword(email);
      return res.status(200).json(new ApiResponse(200, result, result.message));
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/auth/reset-password
   */
  async resetPassword(req, res, next) {
    try {
      const { email, otp, newPassword } = req.body;
      const result = await authService.resetPassword({ email, otp, newPassword });

      // Clear refresh token cookie in case one was active
      res.clearCookie('refreshToken', tokenService.getRefreshTokenCookieOptions());

      return res.status(200).json(new ApiResponse(200, result, result.message));
    } catch (error) {
      next(error);
    }
  }
};
