import React, { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { AuthLayout } from '../components/layout/AuthLayout.jsx';
import { Input } from '../components/common/Input.jsx';
import { Button } from '../components/common/Button.jsx';
import { Alert } from '../components/common/Alert.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useCountdown } from '../hooks/useCountdown.js';
import { authApi } from '../api/auth.api.js';
import { KeyRound, Mail, ArrowLeft, RotateCw } from 'lucide-react';

export const VerifyOtpPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { verifyEmail } = useAuth();

  const emailFromState = location.state?.email || '';
  const initialCooldown = location.state?.cooldownSeconds || 60;

  const [email, setEmail] = useState(emailFromState);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const { secondsLeft, isActive, startCountdown } = useCountdown(initialCooldown);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!email) {
      setError('Email address is missing.');
      return;
    }
    if (!otp || otp.length !== 6) {
      setError('Please enter a valid 6-digit verification code.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await verifyEmail(email, otp);
      // Once verified, AuthContext sets token & user -> navigate to dashboard
      navigate('/', { replace: true });
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.errors?.[0]?.message ||
        'Failed to verify code. Please check and try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (isActive || resending) return;

    setResending(true);
    setError('');
    setSuccess('');

    try {
      const response = await authApi.resendOtp({ email, purpose: 'email_verification' });
      setSuccess('A fresh 6-digit code has been sent to your email.');
      startCountdown(response.data.data?.cooldownSeconds || 60);
    } catch (err) {
      const msg =
        err.response?.data?.message || 'Could not resend code. Please try again later.';
      setError(msg);
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      title="Verify Your Email"
      subtitle={`Enter the 6-digit code sent to ${email || 'your email address'}`}
    >
      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={success} onClose={() => setSuccess('')} />

      <form onSubmit={handleVerify} noValidate>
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
          label="6-Digit Verification Code"
          placeholder="123456"
          icon={KeyRound}
          maxLength={6}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
          helperText="Check your spam/junk folder if you don't see it"
          required
        />

        <Button
          type="submit"
          className="w-full mt-2"
          isLoading={loading}
        >
          Confirm & Access Account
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
          {isActive ? `Resend code in ${secondsLeft}s` : 'Resend Verification Code'}
        </button>

        <Link
          to="/register"
          className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-300 mt-2 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to registration</span>
        </Link>
      </div>
    </AuthLayout>
  );
};
