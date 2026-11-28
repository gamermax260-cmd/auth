import { Router } from 'express';
import { authController } from '../controllers/auth.controller.js';
import { authValidators, validate } from '../validators/auth.validator.js';
import { verifyJWT } from '../middlewares/auth.middleware.js';
import { authLimiter, otpLimiter } from '../middlewares/rateLimiter.js';

const router = Router();

// Public Authentication Endpoints with Rate Limiting
router.post(
  '/register',
  authLimiter,
  validate(authValidators.register),
  authController.register
);

router.post(
  '/verify-email',
  otpLimiter,
  validate(authValidators.verifyEmail),
  authController.verifyEmail
);

router.post(
  '/resend-otp',
  otpLimiter,
  validate(authValidators.resendOtp),
  authController.resendOtp
);

router.post(
  '/login',
  authLimiter,
  validate(authValidators.login),
  authController.login
);

router.post(
  '/refresh-token',
  authController.refreshToken
);

router.post(
  '/logout',
  authController.logout
);

router.post(
  '/forgot-password',
  otpLimiter,
  validate(authValidators.forgotPassword),
  authController.forgotPassword
);

router.post(
  '/reset-password',
  otpLimiter,
  validate(authValidators.resetPassword),
  authController.resetPassword
);

// Protected Endpoints (Requires Access Token)
router.get(
  '/get-me',
  verifyJWT,
  authController.getMe
);

router.post(
  '/logout-all',
  verifyJWT,
  authController.logoutAll
);

router.get(
  '/sessions',
  verifyJWT,
  authController.getSessions
);

export default router;
