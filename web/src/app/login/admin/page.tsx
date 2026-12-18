'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';
import { useAuth } from '@/context/auth-context';

export default function AdminLoginPage() {
  const router = useRouter();
  const { signInWithRole } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Please enter authorized administrator credentials.');
      return;
    }

    setLoading(true);
    const res = await signInWithRole(email.trim(), password, 'admin');
    setLoading(false);

    if (res.error) {
      setErrorMsg(res.error ?? 'Administrator authentication failed.');
      return;
    }

    router.push('/admin/dashboard');
  };

  return (
    <AuthShell backHref="/select-role" backLabel="Back">
      <div className="w-full max-w-md mx-auto rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-1.5">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center text-[#2563EB]">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#1E293B]">Admin Login</h1>
          <p className="text-xs text-[#64748B]">Secure Access Only</p>
        </div>

        <div className="rounded-xl overflow-hidden bg-[#EFF6FF] border border-[#DBEAFE]">
          <div className="aspect-[16/9]">
            <img
              src="https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&q=80&w=1000"
              alt="ServiceSync Admin Management"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleAdminSignIn} className="space-y-4">
          <div className="relative">
            <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Admin Email"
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
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64748B]"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
            <span>Sign In</span>
          </button>
        </form>
      </div>
    </AuthShell>
  );
}
