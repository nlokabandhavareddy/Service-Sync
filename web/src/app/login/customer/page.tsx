'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Car,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';
import { useAuth } from '@/context/auth-context';

export default function CustomerLoginPage() {
  const router = useRouter();
  const { signInWithRole, resetPassword, resendConfirmationEmail } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [forgotMode, setForgotMode] = useState(false);
  const [needsVerify, setNeedsVerify] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setNeedsVerify(false);

    if (!email.trim() || !password) {
      setErrorMsg('Please enter your email address and password.');
      return;
    }

    setLoading(true);
    const res = await signInWithRole(email.trim(), password, 'customer', rememberMe);
    setLoading(false);

    if (res.error) {
      setErrorMsg(res.error ?? 'Sign in failed.');
      if (res.requiresEmailConfirmation) setNeedsVerify(true);
      return;
    }

    router.push('/customer/dashboard');
  };

  const handleResendConfirm = async () => {
    if (!email.trim()) return;
    setLoading(true);
    const res = await resendConfirmationEmail(email.trim());
    setLoading(false);
    if (res.error) {
      setErrorMsg(res.error);
    } else {
      setNeedsVerify(false);
      setErrorMsg(null);
      setSuccessMsg('Verification email resent! Please check your inbox and spam folder.');
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!email.trim()) {
      setErrorMsg('Enter your registered email address first.');
      return;
    }

    setLoading(true);
    const res = await resetPassword(email.trim());
    setLoading(false);

    if (res.error) {
      setErrorMsg(res.error ?? 'Unable to send password reset email.');
    } else {
      setSuccessMsg('Password reset instructions have been sent to your email.');
      setForgotMode(false);
    }
  };

  return (
    <AuthShell backHref="/select-role" backLabel="Back">
      <div className="w-full max-w-md mx-auto rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-6 sm:p-8 space-y-5">
        {/* Centered Header */}
        <div className="text-center space-y-1.5">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center text-[#2563EB]">
            <Car className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#1E293B]">Welcome Back!</h1>
          <p className="text-xs text-[#64748B]">Login to your customer account</p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <span>{errorMsg}</span>
              {needsVerify && (
                <div>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void handleResendConfirm()}
                    className="font-semibold text-[#2563EB] hover:underline"
                  >
                    Resend Verification Email
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {successMsg && (
          <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#16A34A] flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        {forgotMode ? (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div className="relative">
              <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
              />
            </div>

            <div className="flex gap-2.5">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 rounded-full text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white disabled:opacity-60 inline-flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Send Reset Link</span>
              </button>
              <button
                type="button"
                onClick={() => setForgotMode(false)}
                className="px-4 py-3 rounded-full text-xs font-semibold bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B]"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label className="sr-only">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="sr-only">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#1E293B]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 text-[#1E293B] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-[#E2E8F0] text-[#2563EB] focus:ring-[#2563EB]"
                />
                <span>Remember Me</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setForgotMode(true);
                }}
                className="font-semibold text-[#2563EB] hover:underline"
              >
                Forgot Password?
              </button>
            </div>

            <div className="space-y-3 pt-1">
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors disabled:opacity-60"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Sign In</span>
              </button>

              <Link
                href="/register/customer"
                className="w-full inline-flex items-center justify-center py-3 rounded-full text-xs font-semibold bg-[#FFFFFF] hover:bg-[#F8FAFC] border border-[#E2E8F0] text-[#1E293B] transition-colors"
              >
                Create New Account
              </Link>
            </div>
          </form>
        )}
      </div>
    </AuthShell>
  );
}
