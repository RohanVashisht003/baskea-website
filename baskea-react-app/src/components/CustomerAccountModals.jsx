import React, { useEffect, useState } from 'react';
import {
  X,
  CheckCircle2,
  Eye,
  EyeOff,
  Mail,
  KeyRound,
  UserPlus,
  ShieldCheck,
  ArrowLeft,
  Loader2,
  Package,
  LogIn
} from 'lucide-react';
import { formatINR } from '../utils/formatters';
import LocationPickerBar from './LocationPickerBar';

export function CustomerAuthModal({
  isOpen,
  onClose,
  apiUrl,
  initialMode = 'login',
  noticeMessage = '',
  onAuthSuccess
}) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'signup' | 'forgot'
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Sign In state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Create Account state (real Email OTP)
  const [signupStep, setSignupStep] = useState('form'); // 'form' | 'otp'
  const [fullName, setFullName] = useState('');
  const [loginId, setLoginId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [signupOtp, setSignupOtp] = useState('');
  const [signupMaskedEmail, setSignupMaskedEmail] = useState('');

  // Forgot Password state (real Email OTP)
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
    setMode(initialMode === 'signup' ? 'signup' : 'login');
    setErrorMsg('');
    setSuccessMsg('');
    setSignupStep('form');
    setForgotStep('request');
  }, [isOpen, initialMode]);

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
    if (nextMode === 'signup') {
      setSignupStep('form');
      setSignupOtp('');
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
      const res = await fetch(`${apiUrl}/api/customer/login`, {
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
      onAuthSuccess({ token: data.token, customer: data.customer, isNew: false });
    } catch {
      setErrorMsg('Could not reach the server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const requestSignupOtp = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanFullName = fullName.trim();
    const cleanLoginId = loginId.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanFullName) {
      setErrorMsg('Please enter your full name.');
      return;
    }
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
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${apiUrl}/api/customer/register/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: cleanFullName,
          loginId: cleanLoginId,
          email: cleanEmail
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Could not send verification OTP.');
        if (data.resendAfterSeconds) setResendTimer(data.resendAfterSeconds);
        return;
      }

      setSignupMaskedEmail(data.maskedEmail || cleanEmail);
      setSignupStep('otp');
      setSignupOtp('');
      setResendTimer(data.resendAfterSeconds || 60);
      setSuccessMsg(data.message || 'Verification OTP sent to your email.');
    } catch {
      setErrorMsg('Could not reach the server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifySignupOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!/^\d{6}$/.test(signupOtp.trim())) {
      setErrorMsg('Please enter the 6-digit OTP sent to your email.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${apiUrl}/api/customer/register/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          loginId: loginId.trim().toLowerCase(),
          email: email.trim().toLowerCase(),
          password,
          otp: signupOtp.trim()
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'OTP verification failed.');
        return;
      }

      setFullName('');
      setLoginId('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setSignupOtp('');
      setSignupStep('form');
      setMode('login');
      onAuthSuccess({ token: data.token, customer: data.customer, isNew: true });
    } catch {
      setErrorMsg('Could not reach the server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const requestForgotOtp = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!forgotIdentifier.trim()) {
      setErrorMsg('Please enter your Login ID or registered email.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${apiUrl}/api/customer/forgot-password/send-otp`, {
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
      setErrorMsg('Could not reach the server. Please try again.');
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
      const res = await fetch(`${apiUrl}/api/customer/forgot-password/reset`, {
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
      setErrorMsg('Could not reach the server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FAF7F2] rounded-3xl max-w-md w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-[#C5A059]/50">
        <div className="bg-[#1B3B2B] text-[#FAF7F2] px-6 py-4 flex items-center justify-between shrink-0">
          <div>
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#C5A059] font-semibold">
              {mode === 'forgot' ? 'Account Recovery' : 'Báskea Member Privilege'}
            </span>
            <h3 className="font-serif-editorial text-2xl font-bold">
              {mode === 'login' && 'Welcome Back'}
              {mode === 'signup' && 'Create Your Login ID'}
              {mode === 'forgot' && 'Reset Your Password'}
            </h3>
          </div>
          <button
            onClick={handleClose}
            className="p-2 rounded-full hover:bg-white/15 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {mode !== 'forgot' && (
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
              onClick={() => switchMode('signup')}
              className={`py-2 rounded-full text-xs font-bold transition ${
                mode === 'signup'
                  ? 'bg-[#1B3B2B] text-[#FAF7F2] shadow-sm'
                  : 'text-[#4F5451] hover:text-[#1B3B2B]'
              }`}
            >
              Create Login ID
            </button>
          </div>
        )}

        <div className="p-6 pt-4 space-y-4 overflow-y-auto">
          {noticeMessage && (
            <div className="bg-[#F4EFE4] border border-[#C5A059]/70 text-[#1B3B2B] text-xs font-medium px-3.5 py-2.5 rounded-xl">
              {noticeMessage}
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
                  <LogIn className="w-4 h-4 text-[#C5A059]" />
                )}
                {isLoading ? 'Signing In...' : 'Sign In to Báskea'}
              </button>
            </form>
          )}

          {mode === 'signup' && signupStep === 'form' && (
            <form onSubmit={requestSignupOtp} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Meera Kapoor"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  Create Login ID *
                </label>
                <input
                  type="text"
                  required
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder="e.g., meera_kapoor"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
                <p className="text-[11px] text-[#6E7370] mt-1">
                  3–32 characters: letters, numbers, dots (.), underscores (_), or hyphens (-).
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  Email Address (OTP Verified) *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="meera@example.com"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                    Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showSignupPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 8 chars"
                      className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2 pr-9 text-sm focus:outline-none focus:border-[#1B3B2B]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignupPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6E7370] hover:text-[#1B3B2B]"
                      aria-label="Toggle password visibility"
                    >
                      {showSignupPassword ? (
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
                    type={showSignupPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter"
                    className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#1B3B2B]"
                  />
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
                  <Mail className="w-4 h-4 text-[#C5A059]" />
                )}
                {isLoading ? 'Sending Email OTP...' : 'Send Email Verification OTP'}
              </button>
            </form>
          )}

          {mode === 'signup' && signupStep === 'otp' && (
            <form onSubmit={handleVerifySignupOtp} className="space-y-4">
              <div className="bg-[#F4EFE4] border border-[#D8CEB8] rounded-xl p-3.5 text-xs text-[#3B403D] space-y-1">
                <div className="font-bold text-[#1B3B2B] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#8E6D2F]" />
                  Email Verification Required
                </div>
                <p>
                  Enter the 6-digit OTP sent to{' '}
                  <span className="font-semibold text-[#1B3B2B]">
                    {signupMaskedEmail}
                  </span>{' '}
                  to activate Login ID{' '}
                  <span className="font-mono font-semibold text-[#1B3B2B]">
                    {loginId.trim().toLowerCase()}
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
                  value={signupOtp}
                  onChange={(e) =>
                    setSignupOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="000000"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-4 py-3 text-center font-mono text-xl tracking-[0.4em] focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setSignupStep('form');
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
                    onClick={requestSignupOtp}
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
                Enter your Login ID or registered email address. We will send a
                6-digit verification OTP to your email so you can set a new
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
                Back to Sign In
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
                Back to Sign In
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function CustomerProfileModal({
  isOpen,
  onClose,
  apiUrl,
  tokenStorageKey,
  customerProfile,
  customerOrdersCount,
  onOpenOrders,
  profileEditForm,
  setProfileEditForm,
  handleSaveCustomerProfile,
  isSavingProfile,
  onCredentialsUpdated,
  handleCustomerLogout
}) {
  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'security'
  const [newLoginId, setNewLoginId] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [secError, setSecError] = useState('');
  const [secSuccess, setSecSuccess] = useState('');
  const [isSavingCreds, setIsSavingCreds] = useState(false);

  useEffect(() => {
    if (!isOpen || !customerProfile) return;
    setActiveTab('profile');
    setNewLoginId(customerProfile.loginId || '');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setSecError('');
    setSecSuccess('');
  }, [isOpen, customerProfile]);

  if (!isOpen || !customerProfile) return null;

  const handleSaveCredentials = async (e) => {
    e.preventDefault();
    setSecError('');
    setSecSuccess('');

    const cleanLoginId = newLoginId.trim().toLowerCase();
    const isChangingLoginId =
      cleanLoginId && cleanLoginId !== (customerProfile.loginId || '');
    const isChangingPassword = Boolean(newPassword);

    if (!currentPassword) {
      setSecError('Please enter your current password to confirm changes.');
      return;
    }
    if (!isChangingLoginId && !isChangingPassword) {
      setSecError('Update your Login ID or enter a new password.');
      return;
    }
    if (isChangingLoginId && !/^[a-z0-9._-]{3,32}$/.test(cleanLoginId)) {
      setSecError(
        'Login ID must be 3–32 characters using only letters, numbers, dots (.), underscores (_), or hyphens (-).'
      );
      return;
    }
    if (isChangingPassword) {
      if (newPassword.length < 8) {
        setSecError('New password must be at least 8 characters long.');
        return;
      }
      if (newPassword !== confirmNewPassword) {
        setSecError('New passwords do not match.');
        return;
      }
    }

    const token = sessionStorage.getItem(tokenStorageKey);
    if (!token) {
      setSecError('Your session expired. Please sign in again.');
      return;
    }

    setIsSavingCreds(true);
    try {
      const res = await fetch(`${apiUrl}/api/customer/change-credentials`, {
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
        setSecError(data.message || 'Could not update login details.');
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setSecSuccess(data.message || 'Login ID & password updated successfully.');
      onCredentialsUpdated({ token: data.token, customer: data.customer });
    } catch {
      setSecError('Could not reach the server. Please try again.');
    } finally {
      setIsSavingCreds(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FAF7F2] rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-[#C5A059]/50">
        <div className="bg-[#1B3B2B] text-[#FAF7F2] px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-[#C5A059] text-[#1B3B2B] flex items-center justify-center font-serif-editorial font-bold text-xl">
              {(customerProfile.fullName || 'B').charAt(0).toUpperCase()}
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-[0.2em] text-[#C5A059] font-semibold">
                {customerProfile.loginId
                  ? `@${customerProfile.loginId} • Member`
                  : 'Báskea Member Profile'}
              </span>
              <h3 className="font-serif-editorial text-2xl font-bold leading-tight">
                {customerProfile.fullName}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/15"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 bg-[#F4EFE4] border-b border-[#E5DEC9] px-6 py-3 text-center text-xs shrink-0">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-[#6E7370] block">
              Total Orders
            </span>
            <span className="font-bold text-[#1B3B2B] text-sm">
              {customerOrdersCount}
            </span>
          </div>
          <div className="border-x border-[#E2DAC6]">
            <span className="text-[10px] uppercase tracking-wider text-[#6E7370] block">
              Email Status
            </span>
            <span className="font-bold text-emerald-700 text-xs inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> OTP Verified
            </span>
          </div>
          <div>
            <button
              type="button"
              onClick={onOpenOrders}
              className="text-xs font-bold text-[#8E6D2F] hover:text-[#1B3B2B] underline underline-offset-4 mt-1.5"
            >
              View Orders →
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 bg-[#EFE9DC] p-1 mx-6 mt-4 rounded-full border border-[#DCD2BC] shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`py-2 rounded-full text-xs font-bold transition ${
              activeTab === 'profile'
                ? 'bg-[#1B3B2B] text-[#FAF7F2] shadow-sm'
                : 'text-[#4F5451] hover:text-[#1B3B2B]'
            }`}
          >
            Profile &amp; Address
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('security')}
            className={`py-2 rounded-full text-xs font-bold transition ${
              activeTab === 'security'
                ? 'bg-[#1B3B2B] text-[#FAF7F2] shadow-sm'
                : 'text-[#4F5451] hover:text-[#1B3B2B]'
            }`}
          >
            Login ID &amp; Password
          </button>
        </div>

        {activeTab === 'profile' ? (
          <form
            onSubmit={handleSaveCustomerProfile}
            className="p-6 pt-4 space-y-4 overflow-y-auto"
          >
            <div>
              <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                Verified Email Address
              </label>
              <input
                type="email"
                disabled
                value={customerProfile.email}
                className="w-full bg-[#EFE8D8]/60 border border-[#D8CEB8] rounded-xl px-3.5 py-2 text-sm text-[#6E7370] cursor-not-allowed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={profileEditForm.fullName}
                  onChange={(e) =>
                    setProfileEditForm({
                      ...profileEditForm,
                      fullName: e.target.value
                    })
                  }
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  Mobile Number (10-digit)
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  value={profileEditForm.phone}
                  onChange={(e) =>
                    setProfileEditForm({
                      ...profileEditForm,
                      phone: e.target.value.replace(/\D/g, '')
                    })
                  }
                  placeholder="Optional for delivery"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-[#EAE2D0] space-y-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8E6D2F] block">
                Default Delivery Address (Auto-fills at Checkout)
              </span>

              <LocationPickerBar
                apiUrl={apiUrl}
                liveLocation={profileEditForm.liveLocation}
                onLocationResolved={(result) =>
                  setProfileEditForm((prev) => ({
                    ...prev,
                    address: result.address || prev.address,
                    landmark: result.landmark || prev.landmark,
                    city: result.city || prev.city,
                    pincode: result.pincode || prev.pincode,
                    liveLocation: result.liveLocation || prev.liveLocation
                  }))
                }
                onClearPin={() =>
                  setProfileEditForm((prev) => ({ ...prev, liveLocation: null }))
                }
              />

              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  Street / House / Building Address
                </label>
                <input
                  type="text"
                  value={profileEditForm.address}
                  onChange={(e) =>
                    setProfileEditForm({
                      ...profileEditForm,
                      address: e.target.value
                    })
                  }
                  placeholder="House/Flat No., Building, Locality"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  Landmark (Optional)
                </label>
                <input
                  type="text"
                  value={profileEditForm.landmark || ''}
                  onChange={(e) =>
                    setProfileEditForm({
                      ...profileEditForm,
                      landmark: e.target.value
                    })
                  }
                  placeholder="e.g., Near Metro Gate 2, Opposite City Mall"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={profileEditForm.city}
                    onChange={(e) =>
                      setProfileEditForm({
                        ...profileEditForm,
                        city: e.target.value
                      })
                    }
                    placeholder="New Delhi / Mumbai"
                    className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#1B3B2B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                    PIN Code
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={profileEditForm.pincode}
                    onChange={(e) =>
                      setProfileEditForm({
                        ...profileEditForm,
                        pincode: e.target.value.replace(/\D/g, '')
                      })
                    }
                    placeholder="110020"
                    className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#1B3B2B]"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={isSavingProfile}
                className="flex-1 bg-[#1B3B2B] hover:bg-[#274F3B] disabled:opacity-60 text-[#FAF7F2] font-bold py-3 rounded-full text-sm transition shadow-md"
              >
                {isSavingProfile ? 'Saving Profile...' : 'Save Profile Changes'}
              </button>
              <button
                type="button"
                onClick={handleCustomerLogout}
                className="px-4 py-3 rounded-full border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold transition"
              >
                Sign Out
              </button>
            </div>
          </form>
        ) : (
          <form
            onSubmit={handleSaveCredentials}
            className="p-6 pt-4 space-y-4 overflow-y-auto"
          >
            {secError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium px-3.5 py-2.5 rounded-xl">
                {secError}
              </div>
            )}
            {secSuccess && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium px-3.5 py-2.5 rounded-xl flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{secSuccess}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                Login ID
              </label>
              <input
                type="text"
                value={newLoginId}
                onChange={(e) => setNewLoginId(e.target.value)}
                placeholder="e.g. meera_kapoor"
                className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#1B3B2B]"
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
                className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#1B3B2B]"
              />
            </div>

            <div className="pt-2 border-t border-[#EAE2D0] space-y-3">
              <p className="text-[11px] text-[#6E7370]">
                Leave new password blank if you only want to change your Login ID.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                    New Password
                  </label>
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 chars"
                    className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#1B3B2B]"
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
                    placeholder="Re-enter"
                    className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#1B3B2B]"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSavingCreds}
              className="w-full bg-[#1B3B2B] hover:bg-[#274F3B] disabled:opacity-60 text-[#FAF7F2] font-bold py-3 rounded-full text-sm transition shadow-md flex items-center justify-center gap-2"
            >
              {isSavingCreds ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#C5A059]" />
              ) : (
                <KeyRound className="w-4 h-4 text-[#C5A059]" />
              )}
              {isSavingCreds ? 'Updating...' : 'Save Login ID & Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function MyOrdersModal({
  isOpen,
  onClose,
  customerProfile,
  customerOrders
}) {
  if (!isOpen || !customerProfile) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FAF7F2] rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-[#C5A059]/50">
        <div className="bg-[#1B3B2B] text-[#FAF7F2] px-6 py-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#C5A059] font-semibold">
              {customerProfile.loginId
                ? `@${customerProfile.loginId} • ${customerProfile.email}`
                : customerProfile.email}
            </span>
            <h3 className="font-serif-editorial text-2xl font-bold">
              Order History ({customerOrders.length})
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/15"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[70vh] overflow-y-auto space-y-3">
          {customerOrders.length === 0 ? (
            <div className="text-center py-10 space-y-2">
              <Package className="w-10 h-10 text-[#C5A059] mx-auto" />
              <p className="font-serif-editorial text-xl font-bold text-[#1B3B2B]">
                No orders placed with this account yet
              </p>
              <p className="text-xs text-[#6E7370]">
                Your checkout details are saved and ready whenever you place your
                first hamper order.
              </p>
            </div>
          ) : (
            customerOrders.map((ord) => (
              <div
                key={ord.docId || ord._id || ord.orderId}
                className="bg-white p-4 rounded-2xl border border-[#E5DEC9] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <span className="font-bold text-sm text-[#1B3B2B] block">
                    {ord.orderId}
                  </span>
                  <span className="text-[#6E7370] block">
                    {ord.createdAtMs
                      ? new Date(ord.createdAtMs).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      : ord.createdAt}
                  </span>
                  <span className="text-[#2F3632] font-medium block mt-1">
                    {ord.itemSummary ||
                      (ord.items || [])
                        .map((i) => `${i.quantity}x ${i.name}`)
                        .join(' | ')}
                  </span>
                </div>
                <div className="sm:text-right shrink-0">
                  <span className="font-bold text-sm text-[#1B3B2B] block">
                    {formatINR(ord.totalAmount)}
                  </span>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    {ord.fulfillmentStatus || 'Confirmed'}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
