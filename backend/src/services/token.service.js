import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { ApiError } from '../utils/apiError.js';

export const tokenService = {
  /**
   * Generate short-lived Access Token (JWT)
   */
  generateAccessToken(payload) {
    return jwt.sign(payload, config.jwt.accessTokenSecret, {
      expiresIn: config.jwt.accessTokenExpiry
    });
  },

  /**
   * Generate long-lived Refresh Token (JWT)
   */
  generateRefreshToken(payload) {
    return jwt.sign(payload, config.jwt.refreshTokenSecret, {
      expiresIn: config.jwt.refreshTokenExpiry
    });
  },

  /**
   * Verify an Access Token
   */
  verifyAccessToken(token) {
    try {
      return jwt.verify(token, config.jwt.accessTokenSecret);
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new ApiError(401, 'Access token has expired');
      }
      throw new ApiError(401, 'Invalid access token');
    }
  },

  /**
   * Verify a Refresh Token
   */
  verifyRefreshToken(token) {
    try {
      return jwt.verify(token, config.jwt.refreshTokenSecret);
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new ApiError(401, 'Refresh token has expired. Please log in again.');
      }
      throw new ApiError(401, 'Invalid refresh token. Please log in again.');
    }
  },

  /**
   * Standard secure cookie options for Refresh Token
   */
  getRefreshTokenCookieOptions() {
    return {
      httpOnly: true,
      secure: config.env === 'production',
      sameSite: config.env === 'production' ? 'strict' : 'lax',
      path: '/api/auth', // Restrict cookie transmission to auth endpoints only
      maxAge: config.jwt.refreshTokenCookieMaxAgeMs
    };
  }
};
