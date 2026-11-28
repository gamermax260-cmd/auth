import { UAParser } from 'ua-parser-js';
import { Session } from '../models/session.model.js';
import { hashData } from '../utils/hash.js';
import { config } from '../config/index.js';

export const sessionService = {
  /**
   * Extract client device metadata from request
   */
  getDeviceMetadata(req) {
    const parser = new UAParser(req.headers['user-agent'] || '');
    const browser = parser.getBrowser();
    const os = parser.getOS();
    const device = parser.getDevice();

    const ipAddress =
      req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
      req.socket?.remoteAddress ||
      '127.0.0.1';

    return {
      ipAddress,
      userAgent: req.headers['user-agent'] || 'Unknown',
      browser: browser.name ? `${browser.name} ${browser.version || ''}`.trim() : 'Unknown Browser',
      os: os.name ? `${os.name} ${os.version || ''}`.trim() : 'Unknown OS',
      device: device.type || 'Desktop'
    };
  },

  /**
   * Create a new session in MongoDB for a user
   */
  async createSession({ userId, rawRefreshToken, req }) {
    const meta = this.getDeviceMetadata(req);
    const refreshTokenHash = hashData(rawRefreshToken);
    const expiresAt = new Date(Date.now() + config.jwt.refreshTokenCookieMaxAgeMs);

    const session = await Session.create({
      user: userId,
      refreshTokenHash,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      browser: meta.browser,
      os: meta.os,
      device: meta.device,
      expiresAt,
      lastActive: new Date()
    });

    return session;
  },

  /**
   * Find a session by its hashed refresh token
   */
  async findSessionByToken(rawRefreshToken) {
    const refreshTokenHash = hashData(rawRefreshToken);
    return await Session.findOne({ refreshTokenHash }).populate('user');
  },

  /**
   * Rotate a session with a newly generated refresh token
   */
  async rotateSession(sessionId, newRawRefreshToken) {
    const newRefreshTokenHash = hashData(newRawRefreshToken);
    const expiresAt = new Date(Date.now() + config.jwt.refreshTokenCookieMaxAgeMs);

    return await Session.findByIdAndUpdate(
      sessionId,
      {
        refreshTokenHash: newRefreshTokenHash,
        expiresAt,
        lastActive: new Date()
      },
      { new: true }
    );
  },

  /**
   * Invalidate a single session (Logout current device)
   */
  async invalidateSessionByToken(rawRefreshToken) {
    if (!rawRefreshToken) return;
    const refreshTokenHash = hashData(rawRefreshToken);
    await Session.deleteOne({ refreshTokenHash });
  },

  /**
   * Invalidate all sessions of a user (Logout all devices)
   */
  async invalidateAllUserSessions(userId) {
    await Session.deleteMany({ user: userId });
  },

  /**
   * Get all active sessions for a user
   */
  async getUserActiveSessions(userId) {
    return await Session.find({ user: userId }).sort({ lastActive: -1 });
  }
};
