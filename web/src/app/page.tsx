'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Car } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#1E293B] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md sm:max-w-lg rounded-3xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-6 sm:p-8 text-center space-y-6">
        {/* Emblem + Brand */}
        <div className="space-y-1.5">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center text-[#2563EB]">
            <Car className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight text-[#1E293B]">
            Service<span className="text-[#2563EB]">Sync</span>
          </h2>
          <p className="text-xs font-medium text-[#64748B]">
            Real-Time Vehicle Service Transparency
          </p>
        </div>

        {/* Clean Vehicle Showcase */}
        <div className="rounded-2xl overflow-hidden bg-[#EFF6FF] border border-[#DBEAFE] p-2">
          <div className="aspect-[16/10] rounded-xl overflow-hidden bg-[#DBEAFE]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&q=80&w=1200"
              alt="Modern Blue Vehicle in ServiceSync Care"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Headline */}
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug text-[#1E293B]">
            Your Vehicle.
            <br />
            <span className="text-[#2563EB]">Your Service.</span>
            <br />
            Your Control.
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
            Live digital job cards, annotated visual inspection proof, owner-approved estimates, and permanent vehicle service history.
          </p>
        </div>

        {/* Page 1 Primary Action -> Always navigates to Page 2 Role Selection */}
        <div className="space-y-3 pt-1">
          <Link
            href="/select-role"
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors"
          >
            <span>Get Started</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            href="/select-role"
            className="block text-xs font-semibold text-[#2563EB] hover:underline py-1"
          >
            Explore Services
          </Link>
        </div>
      </div>
    </div>
  );
}
