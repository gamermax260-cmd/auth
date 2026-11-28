import crypto from 'crypto';

/**
 * Hash a plain string (such as an OTP or Refresh Token) using SHA-256
 * @param {string} data 
 * @returns {string} Hex encoded SHA-256 hash
 */
export const hashData = (data) => {
  if (!data) return '';
  return crypto.createHash('sha256').update(String(data)).digest('hex');
};

/**
 * Generate a cryptographically secure 6-digit numeric OTP
 * @returns {string} 6-digit string
 */
export const generateSecureOTP = () => {
  return crypto.randomInt(100000, 999999).toString();
};
