'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Wrench,
} from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';
import { useAuth } from '@/context/auth-context';

export default function MechanicLoginPage() {
  const router = useRouter();
  const { signInWithRole, resetPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Please enter your mechanic email and password.');
      return;
    }

    setLoading(true);
    const res = await signInWithRole(email.trim(), password, 'mechanic');
    setLoading(false);

    if (res.error) {
      setErrorMsg(res.error ?? 'Unable to sign in.');
      return;
    }

    router.push('/mechanic/dashboard');
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!email.trim()) {
      setErrorMsg('Enter your registered mechanic email first.');
      return;
    }
    setLoading(true);
    const res = await resetPassword(email.trim());
    setLoading(false);
    if (res.error) {
      setErrorMsg(res.error ?? 'Failed to send reset link.');
    } else {
      setSuccessMsg('Password reset link sent to your email.');
      setForgotMode(false);
    }
  };

  return (
    <AuthShell backHref="/select-role" backLabel="Back">
      <div className="w-full max-w-md mx-auto rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-6 sm:p-8 space-y-5">
        <div className="rounded-xl overflow-hidden bg-[#EFF6FF] border border-[#DBEAFE]">
          <div className="aspect-[16/9]">
            <img
              src="https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&q=80&w=1000"
              alt="Mechanic Service Workshop"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="text-center space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB]">
            <Wrench className="w-3.5 h-3.5" />
            <span>Technician Access</span>
          </div>
          <h1 className="text-2xl font-bold text-[#1E293B]">Mechanic Login</h1>
          <p className="text-xs text-[#64748B]">Access your technician account</p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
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
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-sm text-[#1E293B] focus:outline-none"
              />
            </div>
            <div className="flex gap-2.5">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin inline mr-1" />}
                Send Reset Link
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

            <div className="relative">
              <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64748B]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="text-right">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setForgotMode(true);
                }}
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors disabled:opacity-60"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Sign In</span>
            </button>

            <p className="text-center text-xs text-[#64748B] pt-1">
              <Link href="/register/mechanic" className="font-semibold text-[#2563EB] hover:underline">
                Register as Mechanic
              </Link>{' '}
              (Requires Admin Approval)
            </p>
          </form>
        )}
      </div>
    </AuthShell>
  );
}
