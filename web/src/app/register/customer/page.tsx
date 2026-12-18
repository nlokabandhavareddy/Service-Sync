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
  MapPin,
  Phone,
  User,
} from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';
import { useAuth } from '@/context/auth-context';

export default function CustomerRegisterPage() {
  const router = useRouter();
  const { registerCustomer } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg('Please accept the Terms and Conditions to create your account.');
      return;
    }

    setLoading(true);
    const res = await registerCustomer({
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password,
      address: address.trim(),
      city: city.trim(),
      state: stateName.trim(),
      postalCode: postalCode.trim(),
    });
    setLoading(false);

    if (res.error) {
      setErrorMsg(res.error ?? 'Registration failed.');
      return;
    }

    if (res.requiresEmailConfirmation) {
      setSuccessMsg(
        'Customer account created! Please verify your email inbox before signing in.'
      );
    } else {
      setSuccessMsg('Customer account created successfully! Redirecting to your dashboard...');
      setTimeout(() => router.push('/customer/dashboard'), 900);
    }
  };

  return (
    <AuthShell backHref="/select-role" backLabel="Back">
      <div className="w-full max-w-md sm:max-w-lg mx-auto rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-1.5">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center text-[#2563EB]">
            <Car className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#1E293B]">Create Account</h1>
          <p className="text-xs text-[#64748B]">Join ServiceSync today</p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-4 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#1E293B] flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-3.5">
          <div className="relative">
            <User className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full Name"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
            />
          </div>

          <div className="relative">
            <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Address"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
            />
          </div>

          <div className="relative">
            <Phone className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone Number"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
            />
          </div>

          <div className="relative">
            <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 6 chars)"
              className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <div className="relative">
            <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm Password"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
            />
          </div>

          <div className="relative">
            <MapPin className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street Address"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City"
              className="w-full px-3 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-xs text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
            />
            <input
              type="text"
              required
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              placeholder="State"
              className="w-full px-3 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-xs text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
            />
            <input
              type="text"
              required
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              placeholder="ZIP"
              className="w-full px-3 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-xs text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#64748B] pt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 rounded border-[#E2E8F0] text-[#2563EB] focus:ring-[#2563EB]"
            />
            <span>I accept the Terms and Conditions and Privacy Policy.</span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors disabled:opacity-60"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Register</span>
          </button>

          <p className="text-center text-xs text-[#64748B] pt-1">
            Already have an account?{' '}
            <Link href="/login/customer" className="font-semibold text-[#2563EB] hover:underline">
              Login
            </Link>
          </p>
        </form>
      </div>
    </AuthShell>
  );
}
