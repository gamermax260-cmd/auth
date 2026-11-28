import dotenv from 'dotenv';
dotenv.config();

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/secure_auth_db',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  jwt: {
    accessTokenSecret: process.env.ACCESS_TOKEN_SECRET || 'fallback_access_secret_for_dev_mode_only_123',
    refreshTokenSecret: process.env.REFRESH_TOKEN_SECRET || 'fallback_refresh_secret_for_dev_mode_only_456',
    accessTokenExpiry: process.env.ACCESS_TOKEN_EXPIRY || '15m',
    refreshTokenExpiry: process.env.REFRESH_TOKEN_EXPIRY || '7d',
    refreshTokenCookieMaxAgeMs: 7 * 24 * 60 * 60 * 1000 // 7 days in ms
  },
  email: {
    host: process.env.EMAIL_HOST || 'smtp.ethereal.email',
    port: parseInt(process.env.EMAIL_PORT, 10) || 587,
    user: process.env.EMAIL_USER || '',
    password: process.env.EMAIL_PASSWORD || '',
    from: process.env.EMAIL_FROM || '"Secure Auth" <no-reply@secureauth.com>'
  },
  otp: {
    expiryMinutes: parseInt(process.env.OTP_EXPIRY_MINUTES, 10) || 10,
    resendCooldownSeconds: parseInt(process.env.OTP_RESEND_COOLDOWN_SECONDS, 10) || 60,
    maxAttempts: parseInt(process.env.MAX_OTP_ATTEMPTS, 10) || 5
  }
};
