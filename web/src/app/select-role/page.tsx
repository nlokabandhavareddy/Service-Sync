'use client';

import React from 'react';
import Link from 'next/link';
import { Car, Lock, Shield, Wrench } from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';

export default function SelectRolePage() {
  return (
    <AuthShell backHref="/" backLabel="Welcome">
      <div className="w-full max-w-2xl mx-auto space-y-5">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">Select Your Portal</h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Choose your ServiceSync role to continue to login or registration.
          </p>
        </div>

        <div className="space-y-4">
          {/* CARD 1: CUSTOMER */}
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] flex items-center justify-center text-[#2563EB] shrink-0">
                <Car className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#1E293B]">Customer</h2>
                <p className="text-xs sm:text-sm text-[#64748B]">
                  Manage vehicles, track live bay progress, approve estimates &amp; pay securely.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link
                href="/login/customer"
                className="py-2.5 px-4 rounded-xl text-center text-xs sm:text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors"
              >
                Customer Login
              </Link>
              <Link
                href="/register/customer"
                className="py-2.5 px-4 rounded-xl text-center text-xs sm:text-sm font-semibold bg-[#FFFFFF] border border-[#E2E8F0] hover:border-[#2563EB] text-[#2563EB] transition-colors"
              >
                Register
              </Link>
            </div>
          </div>

          {/* CARD 2: MECHANIC */}
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] flex items-center justify-center text-[#2563EB] shrink-0">
                <Wrench className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#1E293B]">Mechanic</h2>
                <p className="text-xs sm:text-sm text-[#64748B]">
                  Manage assigned job cards, upload inspection photos &amp; create cost estimates.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link
                href="/login/mechanic"
                className="py-2.5 px-4 rounded-xl text-center text-xs sm:text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors"
              >
                Mechanic Login
              </Link>
              <Link
                href="/register/mechanic"
                className="py-2.5 px-4 rounded-xl text-center text-xs sm:text-sm font-semibold bg-[#FFFFFF] border border-[#E2E8F0] hover:border-[#2563EB] text-[#2563EB] transition-colors"
              >
                Register
              </Link>
            </div>
          </div>

          {/* CARD 3: ADMIN */}
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] flex items-center justify-center text-[#2563EB] shrink-0">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-[#1E293B]">Admin</h2>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF3C7] text-[#B45309]">
                    <Lock className="w-3 h-3" /> Authorized Only
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
                  Approve mechanic applications, assign bays, and view revenue reports.
                </p>
              </div>
            </div>
            <Link
              href="/login/admin"
              className="block w-full py-2.5 px-4 rounded-xl text-center text-xs sm:text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors"
            >
              Admin Login
            </Link>
          </div>
        </div>
      </div>
    </AuthShell>
  );
}
