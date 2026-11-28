import React, { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { AuthLayout } from '../components/layout/AuthLayout.jsx';
import { Input } from '../components/common/Input.jsx';
import { Button } from '../components/common/Button.jsx';
import { Alert } from '../components/common/Alert.jsx';
import { useCountdown } from '../hooks/useCountdown.js';
import { authApi } from '../api/auth.api.js';
import { KeyRound, Lock, Mail, RotateCw, CheckCircle2 } from 'lucide-react';

export const ResetPasswordPage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const emailFromState = location.state?.email || '';

  const [email, setEmail] = useState(emailFromState);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const { secondsLeft, isActive, startCountdown } = useCountdown(60);

  const handleReset = async (e) => {
    e.preventDefault();

    if (!email) {
      setError('Email address is required.');
      return;
    }
    if (!otp || otp.length !== 6) {
      setError('Please provide a valid 6-digit verification code.');
      return;
    }
    if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setError('Password must be at least 8 characters with 1 uppercase letter and 1 number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await authApi.resetPassword({
        email,
        otp,
        newPassword
      });

      setSuccess(response.data.message || 'Password reset successfully! Redirecting to login...');
      setTimeout(() => {
        navigate('/login', { replace: true });
      }, 2000);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.errors?.[0]?.message ||
        'Failed to reset password. Please verify your OTP.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (isActive || resending || !email) return;

    setResending(true);
    setError('');
    setSuccess('');

    try {
      await authApi.resendOtp({ email, purpose: 'password_reset' });
      setSuccess('A fresh reset code has been sent to your email.');
      startCountdown(60);
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not resend code. Please wait.';
      setError(msg);
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      title="Reset Password"
      subtitle="Enter the verification code and set your new password"
    >
      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={success} onClose={() => setSuccess('')} />

      <form onSubmit={handleReset} noValidate>
        {!emailFromState && (
          <Input
            id="email"
            type="email"
            label="Email Address"
            placeholder="your@email.com"
            icon={Mail}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        )}

        <Input
          id="otp"
          type="text"
          label="6-Digit Reset Code"
          placeholder="123456"
          icon={KeyRound}
          maxLength={6}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
          required
        />

        <Input
          id="newPassword"
          type="password"
          label="New Password"
          placeholder="••••••••"
          helperText="Min. 8 characters, 1 uppercase, 1 number"
          icon={Lock}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
        />

        <Input
          id="confirmPassword"
          type="password"
          label="Confirm New Password"
          placeholder="••••••••"
          icon={Lock}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />

        <Button
          type="submit"
          className="w-full mt-2"
          isLoading={loading}
          icon={CheckCircle2}
        >
          Update Password
        </Button>
      </form>

      <div className="mt-6 flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={handleResend}
          disabled={isActive || resending}
          className="flex items-center gap-2 text-xs font-medium text-indigo-400 hover:text-indigo-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <RotateCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
          {isActive ? `Resend code in ${secondsLeft}s` : 'Resend Reset Code'}
        </button>

        <Link
          to="/login"
          className="text-xs text-slate-400 hover:text-slate-300 mt-2 transition-colors"
        >
          Cancel and return to login
        </Link>
      </div>
    </AuthLayout>
  );
};
