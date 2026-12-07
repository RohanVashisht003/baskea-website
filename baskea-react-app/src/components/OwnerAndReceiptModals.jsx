import React, { useEffect, useState } from 'react';
import {
  X,
  Database,
  CheckCircle2,
  Eye,
  EyeOff,
  Mail,
  KeyRound,
  UserPlus,
  ShieldCheck,
  ArrowLeft,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { formatINR } from '../utils/formatters';

export function OwnerLoginModal({
  isOpen,
  onClose,
  apiUrl,
  onAuthSuccess
}) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [statusInfo, setStatusInfo] = useState({
    hasOwner: true,
    canRegister: false,
    smtpConfigured: true,
    requiresSetupKey: false
  });

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Login state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register state (Email-only OTP)
  const [registerStep, setRegisterStep] = useState('form'); // 'form' | 'otp'
  const [regLoginId, setRegLoginId] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regSetupKey, setRegSetupKey] = useState('');
  const [regOtp, setRegOtp] = useState('');
  const [regMaskedEmail, setRegMaskedEmail] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Forgot password state (Email-only OTP)
  const [forgotStep, setForgotStep] = useState('request'); // 'request' | 'reset'
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [forgotMaskedEmail, setForgotMaskedEmail] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  // Shared resend cooldown timer
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setSuccessMsg('');

    let cancelled = false;
    fetch(`${apiUrl}/api/owner/status`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data?.success) {
          const canReg = Boolean(data.canRegister);
          setStatusInfo({
            hasOwner: Boolean(data.hasOwner),
            canRegister: canReg,
            smtpConfigured: Boolean(data.smtpConfigured),
            requiresSetupKey: Boolean(data.requiresSetupKey)
          });
          if (!canReg) {
            setMode((prev) => (prev === 'register' ? 'login' : prev));
          }
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [isOpen, apiUrl]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const interval = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendTimer]);

  if (!isOpen) return null;

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMsg('');
    setSuccessMsg('');
    setResendTimer(0);
    if (nextMode === 'register') {
      setRegisterStep('form');
      setRegOtp('');
    }
    if (nextMode === 'forgot') {
      setForgotStep('request');
      setForgotOtp('');
      setForgotNewPassword('');
      setForgotConfirmPassword('');
    }
  };

  const handleClose = () => {
    setErrorMsg('');
    setSuccessMsg('');
    setLoginPassword('');
    onClose();
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!loginIdentifier.trim() || !loginPassword) {
      setErrorMsg('Please enter your Login ID / Email and password.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${apiUrl}/api/owner/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: loginIdentifier.trim(),
          password: loginPassword
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Invalid Login ID / Email or password.');
        return;
      }

      setLoginIdentifier('');
      setLoginPassword('');
      onAuthSuccess({ token: data.token, owner: data.owner });
    } catch {
      setErrorMsg('Could not reach the backend server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const requestRegisterOtp = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanLoginId = regLoginId.trim().toLowerCase();
    const cleanEmail = regEmail.trim().toLowerCase();

    if (!/^[a-z0-9._-]{3,32}$/.test(cleanLoginId)) {
      setErrorMsg(
        'Login ID must be 3–32 characters using only letters, numbers, dots (.), underscores (_), or hyphens (-).'
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (regPassword.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (statusInfo.requiresSetupKey && !regSetupKey.trim()) {
      setErrorMsg('Please enter the Owner Setup Key.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${apiUrl}/api/owner/register/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loginId: cleanLoginId,
          email: cleanEmail,
          setupKey: regSetupKey.trim()
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Failed to send verification OTP.');
        if (data.resendAfterSeconds) setResendTimer(data.resendAfterSeconds);
        return;
      }

      setRegMaskedEmail(data.maskedEmail || cleanEmail);
      setRegisterStep('otp');
      setRegOtp('');
      setResendTimer(data.resendAfterSeconds || 60);
      setSuccessMsg(data.message || 'Verification OTP sent to your email.');
    } catch {
      setErrorMsg('Could not reach the backend server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyRegisterOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!/^\d{6}$/.test(regOtp.trim())) {
      setErrorMsg('Please enter the 6-digit OTP sent to your email.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${apiUrl}/api/owner/register/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loginId: regLoginId.trim().toLowerCase(),
          email: regEmail.trim().toLowerCase(),
          password: regPassword,
          otp: regOtp.trim(),
          setupKey: regSetupKey.trim()
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'OTP verification failed.');
        return;
      }

      setRegLoginId('');
      setRegEmail('');
      setRegPassword('');
      setRegConfirmPassword('');
      setRegSetupKey('');
      setRegOtp('');
      setRegisterStep('form');
      setMode('login');
      onAuthSuccess({ token: data.token, owner: data.owner });
    } catch {
      setErrorMsg('Could not reach the backend server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const requestForgotOtp = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!forgotIdentifier.trim()) {
      setErrorMsg('Please enter your Owner Login ID or registered email.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${apiUrl}/api/owner/forgot-password/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: forgotIdentifier.trim() })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Could not send reset OTP.');
        if (data.resendAfterSeconds) setResendTimer(data.resendAfterSeconds);
        return;
      }

      setForgotMaskedEmail(data.maskedEmail || 'your registered email');
      setForgotStep('reset');
      setForgotOtp('');
      setResendTimer(data.resendAfterSeconds || 60);
      setSuccessMsg(data.message || 'Password reset OTP sent to your email.');
    } catch {
      setErrorMsg('Could not reach the backend server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!/^\d{6}$/.test(forgotOtp.trim())) {
      setErrorMsg('Please enter the 6-digit OTP sent to your email.');
      return;
    }
    if (forgotNewPassword.length < 8) {
      setErrorMsg('New password must be at least 8 characters long.');
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setErrorMsg('New passwords do not match.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${apiUrl}/api/owner/forgot-password/reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: forgotIdentifier.trim(),
          otp: forgotOtp.trim(),
          newPassword: forgotNewPassword
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Could not reset password.');
        return;
      }

      setLoginIdentifier(forgotIdentifier.trim());
      setLoginPassword('');
      setForgotIdentifier('');
      setForgotOtp('');
      setForgotNewPassword('');
      setForgotConfirmPassword('');
      setForgotStep('request');
      setMode('login');
      setSuccessMsg(
        data.message || 'Password updated successfully. You can now sign in.'
      );
    } catch {
      setErrorMsg('Could not reach the backend server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FAF7F2] rounded-3xl max-w-md w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-[#C5A059]/60">
        <div className="bg-[#152D21] text-[#FAF7F2] px-6 py-4 flex items-center justify-between shrink-0">
          <div>
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#C5A059] font-semibold">
              {mode === 'forgot'
                ? 'Owner Account Recovery'
                : 'Restricted Business Access'}
            </span>
            <h3 className="font-serif-editorial text-2xl font-bold">
              {mode === 'login' && 'Báskea Owner Portal Login'}
              {mode === 'register' && 'Create Owner Login ID'}
              {mode === 'forgot' && 'Reset Owner Password'}
            </h3>
          </div>
          <button
            onClick={handleClose}
            className="p-2 rounded-full hover:bg-white/15 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {mode !== 'forgot' && statusInfo.canRegister && (
          <div className="grid grid-cols-2 bg-[#EFE9DC] p-1.5 mx-6 mt-4 rounded-full border border-[#DCD2BC] shrink-0">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-2 rounded-full text-xs font-bold transition ${
                mode === 'login'
                  ? 'bg-[#1B3B2B] text-[#FAF7F2] shadow-sm'
                  : 'text-[#4F5451] hover:text-[#1B3B2B]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-2 rounded-full text-xs font-bold transition ${
                mode === 'register'
                  ? 'bg-[#1B3B2B] text-[#FAF7F2] shadow-sm'
                  : 'text-[#4F5451] hover:text-[#1B3B2B]'
              }`}
            >
              Create Login ID
            </button>
          </div>
        )}

        <div className="p-6 pt-4 space-y-4 overflow-y-auto">
          {!statusInfo.smtpConfigured && mode !== 'login' && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 text-xs px-3.5 py-2.5 rounded-xl flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <span>
                Email OTP requires SMTP settings (<code>SMTP_HOST</code>,{' '}
                <code>SMTP_USER</code>, <code>SMTP_PASS</code>) in{' '}
                <code>baskea-backend/.env</code> (Gmail App Password or Brevo).
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium px-3.5 py-2.5 rounded-xl">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium px-3.5 py-2.5 rounded-xl flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {!statusInfo.hasOwner && (
                <div className="bg-[#F4EFE4] border border-[#D8CEB8] rounded-xl p-3 text-xs text-[#3B403D]">
                  No owner account exists yet. Switch to{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="font-bold text-[#1B3B2B] underline"
                  >
                    Create Login ID
                  </button>{' '}
                  to register with email OTP verification.
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  Login ID or Email *
                </label>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="Enter your Login ID or email"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#2F3632]">
                    Password *
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-semibold text-[#8E6D2F] hover:text-[#1B3B2B] transition"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 pr-10 text-sm focus:outline-none focus:border-[#1B3B2B]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E7370] hover:text-[#1B3B2B]"
                    aria-label="Toggle password visibility"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#1B3B2B] hover:bg-[#274F3B] disabled:opacity-60 text-[#FAF7F2] font-bold py-3.5 rounded-full text-sm transition shadow-md flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#C5A059]" />
                ) : (
                  <Database className="w-4 h-4 text-[#C5A059]" />
                )}
                {isLoading ? 'Signing In...' : 'Access Order Database'}
              </button>
            </form>
          )}

          {mode === 'register' && registerStep === 'form' && (
            <form onSubmit={requestRegisterOtp} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  Create Login ID *
                </label>
                <input
                  type="text"
                  required
                  value={regLoginId}
                  onChange={(e) => setRegLoginId(e.target.value)}
                  placeholder="e.g. baskea_owner"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
                <p className="text-[11px] text-[#6E7370] mt-1">
                  3–32 characters: letters, numbers, dots (.), underscores (_), or hyphens (-).
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  Owner Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  Create Password *
                </label>
                <div className="relative">
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 pr-10 text-sm focus:outline-none focus:border-[#1B3B2B]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E7370] hover:text-[#1B3B2B]"
                    aria-label="Toggle password visibility"
                  >
                    {showRegPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  Confirm Password *
                </label>
                <input
                  type={showRegPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>

              {statusInfo.requiresSetupKey && (
                <div>
                  <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                    Owner Setup Key *
                  </label>
                  <input
                    type="password"
                    required
                    value={regSetupKey}
                    onChange={(e) => setRegSetupKey(e.target.value)}
                    placeholder="Enter secret setup key"
                    className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#1B3B2B] hover:bg-[#274F3B] disabled:opacity-60 text-[#FAF7F2] font-bold py-3.5 rounded-full text-sm transition shadow-md flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#C5A059]" />
                ) : (
                  <Mail className="w-4 h-4 text-[#C5A059]" />
                )}
                {isLoading ? 'Sending Email OTP...' : 'Send Email Verification OTP'}
              </button>
            </form>
          )}

          {mode === 'register' && registerStep === 'otp' && (
            <form onSubmit={handleVerifyRegisterOtp} className="space-y-4">
              <div className="bg-[#F4EFE4] border border-[#D8CEB8] rounded-xl p-3.5 text-xs text-[#3B403D] space-y-1">
                <div className="font-bold text-[#1B3B2B] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#8E6D2F]" />
                  Email Verification Required
                </div>
                <p>
                  Enter the 6-digit OTP sent to{' '}
                  <span className="font-semibold text-[#1B3B2B]">
                    {regMaskedEmail}
                  </span>{' '}
                  to activate Login ID{' '}
                  <span className="font-mono font-semibold text-[#1B3B2B]">
                    {regLoginId.trim().toLowerCase()}
                  </span>
                  .
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  6-Digit Email OTP *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={regOtp}
                  onChange={(e) =>
                    setRegOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="000000"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-4 py-3 text-center font-mono text-xl tracking-[0.4em] focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setRegisterStep('form');
                    setErrorMsg('');
                    setSuccessMsg('');
                  }}
                  className="text-[#5A5F5C] hover:text-[#1B3B2B] font-medium flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Edit details
                </button>

                {resendTimer > 0 ? (
                  <span className="text-[#6E7370]">
                    Resend OTP in {resendTimer}s
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={requestRegisterOtp}
                    className="font-bold text-[#8E6D2F] hover:text-[#1B3B2B]"
                  >
                    Resend OTP
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#1B3B2B] hover:bg-[#274F3B] disabled:opacity-60 text-[#FAF7F2] font-bold py-3.5 rounded-full text-sm transition shadow-md flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#C5A059]" />
                ) : (
                  <UserPlus className="w-4 h-4 text-[#C5A059]" />
                )}
                {isLoading ? 'Verifying OTP...' : 'Verify OTP & Create Account'}
              </button>
            </form>
          )}

          {mode === 'forgot' && forgotStep === 'request' && (
            <form onSubmit={requestForgotOtp} className="space-y-4">
              <p className="text-xs text-[#5A5F5C] leading-relaxed">
                Enter your Owner Login ID or registered email address. We will send
                a 6-digit verification OTP to your email so you can set a new
                password.
              </p>

              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  Login ID or Registered Email *
                </label>
                <input
                  type="text"
                  required
                  value={forgotIdentifier}
                  onChange={(e) => setForgotIdentifier(e.target.value)}
                  placeholder="Enter your Login ID or email"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#1B3B2B] hover:bg-[#274F3B] disabled:opacity-60 text-[#FAF7F2] font-bold py-3.5 rounded-full text-sm transition shadow-md flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#C5A059]" />
                ) : (
                  <Mail className="w-4 h-4 text-[#C5A059]" />
                )}
                {isLoading ? 'Sending Reset OTP...' : 'Send Reset OTP to Email'}
              </button>

              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full text-xs font-semibold text-[#5A5F5C] hover:text-[#1B3B2B] flex items-center justify-center gap-1 pt-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Owner Sign In
              </button>
            </form>
          )}

          {mode === 'forgot' && forgotStep === 'reset' && (
            <form onSubmit={handleResetPassword} className="space-y-3.5">
              <div className="bg-[#F4EFE4] border border-[#D8CEB8] rounded-xl p-3 text-xs text-[#3B403D]">
                Enter the 6-digit OTP sent to{' '}
                <span className="font-semibold text-[#1B3B2B]">
                  {forgotMaskedEmail}
                </span>{' '}
                and choose a new password.
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  6-Digit Email OTP *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={forgotOtp}
                  onChange={(e) =>
                    setForgotOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="000000"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-4 py-2.5 text-center font-mono text-lg tracking-[0.4em] focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  New Password *
                </label>
                <div className="relative">
                  <input
                    type={showForgotPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={forgotNewPassword}
                    onChange={(e) => setForgotNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 pr-10 text-sm focus:outline-none focus:border-[#1B3B2B]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E7370] hover:text-[#1B3B2B]"
                    aria-label="Toggle password visibility"
                  >
                    {showForgotPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  Confirm New Password *
                </label>
                <input
                  type={showForgotPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={forgotConfirmPassword}
                  onChange={(e) => setForgotConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setForgotStep('request');
                    setErrorMsg('');
                    setSuccessMsg('');
                  }}
                  className="text-[#5A5F5C] hover:text-[#1B3B2B] font-medium flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Change ID / Email
                </button>

                {resendTimer > 0 ? (
                  <span className="text-[#6E7370]">
                    Resend OTP in {resendTimer}s
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={requestForgotOtp}
                    className="font-bold text-[#8E6D2F] hover:text-[#1B3B2B]"
                  >
                    Resend OTP
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#1B3B2B] hover:bg-[#274F3B] disabled:opacity-60 text-[#FAF7F2] font-bold py-3.5 rounded-full text-sm transition shadow-md flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#C5A059]" />
                ) : (
                  <KeyRound className="w-4 h-4 text-[#C5A059]" />
                )}
                {isLoading ? 'Updating Password...' : 'Verify OTP & Update Password'}
              </button>

              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full text-xs font-semibold text-[#5A5F5C] hover:text-[#1B3B2B] flex items-center justify-center gap-1 pt-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Owner Sign In
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function OwnerSecurityModal({
  isOpen,
  onClose,
  apiUrl,
  ownerProfile,
  tokenStorageKey,
  onCredentialsUpdated
}) {
  const [newLoginId, setNewLoginId] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setNewLoginId(ownerProfile?.loginId || '');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setErrorMsg('');
  }, [isOpen, ownerProfile]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanLoginId = newLoginId.trim().toLowerCase();
    const isChangingLoginId = cleanLoginId && cleanLoginId !== (ownerProfile?.loginId || '');
    const isChangingPassword = Boolean(newPassword);

    if (!currentPassword) {
      setErrorMsg('Please enter your current password to save changes.');
      return;
    }
    if (!isChangingLoginId && !isChangingPassword) {
      setErrorMsg('Change your Login ID or enter a new password to update.');
      return;
    }
    if (isChangingLoginId && !/^[a-z0-9._-]{3,32}$/.test(cleanLoginId)) {
      setErrorMsg(
        'Login ID must be 3–32 characters using only letters, numbers, dots (.), underscores (_), or hyphens (-).'
      );
      return;
    }
    if (isChangingPassword) {
      if (newPassword.length < 8) {
        setErrorMsg('New password must be at least 8 characters long.');
        return;
      }
      if (newPassword !== confirmNewPassword) {
        setErrorMsg('New passwords do not match.');
        return;
      }
    }

    const token = sessionStorage.getItem(tokenStorageKey);
    if (!token) {
      setErrorMsg('Your session expired. Please sign in again.');
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch(`${apiUrl}/api/owner/change-credentials`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          currentPassword,
          newLoginId: isChangingLoginId ? cleanLoginId : undefined,
          newPassword: isChangingPassword ? newPassword : ''
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Could not update credentials.');
        return;
      }

      onCredentialsUpdated({ token: data.token, owner: data.owner });
      onClose();
    } catch {
      setErrorMsg('Could not reach the backend server. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FAF7F2] rounded-3xl max-w-md w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-[#C5A059]/60">
        <div className="bg-[#152D21] text-[#FAF7F2] px-6 py-4 flex items-center justify-between shrink-0">
          <div>
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#C5A059] font-semibold">
              Owner Security Settings
            </span>
            <h3 className="font-serif-editorial text-2xl font-bold">
              Update Login ID &amp; Password
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/15 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {ownerProfile?.email && (
            <div className="bg-[#F4EFE4] border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-xs text-[#3B403D]">
              Verified Owner Email:{' '}
              <span className="font-semibold text-[#1B3B2B]">
                {ownerProfile.email}
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium px-3.5 py-2.5 rounded-xl">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#2F3632] mb-1">
              Owner Login ID
            </label>
            <input
              type="text"
              value={newLoginId}
              onChange={(e) => setNewLoginId(e.target.value)}
              placeholder="e.g. baskea_owner"
              className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-[#2F3632]">
                Current Password *
              </label>
              <button
                type="button"
                onClick={() => setShowPasswords((prev) => !prev)}
                className="text-[11px] font-semibold text-[#8E6D2F] hover:text-[#1B3B2B] flex items-center gap-1"
              >
                {showPasswords ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" /> Hide
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" /> Show
                  </>
                )}
              </button>
            </div>
            <input
              type={showPasswords ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
            />
          </div>

          <div className="pt-1 border-t border-[#E5DEC9] space-y-3">
            <p className="text-[11px] text-[#6E7370]">
              Leave new password blank if you only want to change your Login ID.
            </p>
            <div>
              <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                New Password
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                Confirm New Password
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="w-full bg-[#1B3B2B] hover:bg-[#274F3B] disabled:opacity-60 text-[#FAF7F2] font-bold py-3.5 rounded-full text-sm transition shadow-md flex items-center justify-center gap-2"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#C5A059]" />
            ) : (
              <KeyRound className="w-4 h-4 text-[#C5A059]" />
            )}
            {isSaving ? 'Saving Changes...' : 'Save Login & Password'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function OrderConfirmationModal({
  completedOrder,
  onClose,
  isOwnerAuthenticated,
  onOpenOwnerPortal
}) {
  if (!completedOrder) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FAF7F2] rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-[#C5A059] p-6 sm:p-8 text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9" />
        </div>

        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#8E6D2F]">
            Order Confirmed & Logged to Database
          </span>
          <h3 className="font-serif-editorial text-3xl font-bold text-[#1B3B2B] mt-1">
            Thank You, {completedOrder.customerName}!
          </h3>
          <p className="text-xs sm:text-sm text-[#5A5F5C] mt-1.5">
            Your curated Báskea hamper order has been automatically prepared in our
            live order database.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E5DEC9] text-left text-xs space-y-2">
          <div className="flex justify-between">
            <span className="text-[#6E7370]">Báskea Order ID:</span>
            <span className="font-bold text-[#1B3B2B]">{completedOrder.orderId}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6E7370]">Payment Status:</span>
            <span className="font-bold text-emerald-700">
              {completedOrder.paymentStatus}
            </span>
          </div>
          {completedOrder.razorpayPaymentId !== 'N/A' && (
            <div className="flex justify-between">
              <span className="text-[#6E7370]">Razorpay Payment ID:</span>
              <span className="font-mono font-semibold text-[#1F2421]">
                {completedOrder.razorpayPaymentId}
              </span>
            </div>
          )}
          <div className="flex justify-between pt-2 border-t border-[#EFE8D8]">
            <span className="text-[#6E7370]">Total Amount:</span>
            <span className="font-bold text-sm text-[#1B3B2B]">
              {formatINR(completedOrder.totalAmount)}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          {isOwnerAuthenticated && (
            <button
              onClick={onOpenOwnerPortal}
              className="flex-1 bg-[#1B3B2B] hover:bg-[#274F3B] text-[#FAF7F2] font-semibold py-3 rounded-full text-xs sm:text-sm transition flex items-center justify-center gap-2"
            >
              <Database className="w-4 h-4 text-[#C5A059]" />
              View in Owner Portal
            </button>
          )}
          <button
            onClick={onClose}
            className="flex-1 bg-[#1B3B2B] hover:bg-[#274F3B] text-[#FAF7F2] font-semibold py-3 rounded-full text-xs sm:text-sm transition"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
}
