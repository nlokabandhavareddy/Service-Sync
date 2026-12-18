'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronLeft, ShieldCheck, Wrench } from 'lucide-react';

interface AuthShellProps {
  children: React.ReactNode;
  backHref?: string;
  backLabel?: string;
}

export function AuthShell({
  children,
  backHref = '/select-role',
  backLabel = 'Back',
}: AuthShellProps) {
  return (
    <div className="min-h-screen bg-[#FFFFFF] sm:bg-[#F8FAFC] text-[#1E293B] flex flex-col">
      {/* Top Bar */}
      <header className="bg-[#FFFFFF] border-b border-[#E2E8F0]">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          {backHref ? (
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#E2E8F0] text-[#1E293B] transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-[#64748B]" />
              <span>{backLabel}</span>
            </Link>
          ) : (
            <div />
          )}

          <Link href="/" className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#2563EB] text-white">
              <Wrench className="w-4 h-4" />
            </div>
            <span className="font-bold text-base tracking-tight text-[#1E293B]">
              Service<span className="text-[#2563EB]">Sync</span>
            </span>
          </Link>

          <div className="w-16" />
        </div>
      </header>

      <main className="flex-1 flex flex-col justify-center px-4 sm:px-6 py-6 sm:py-10">
        {children}
      </main>

      <footer className="bg-[#FFFFFF] border-t border-[#E2E8F0]">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#64748B]">
          <span>ServiceSync • Real-Time Vehicle Service Transparency</span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>Supabase Auth &amp; Row-Level Security</span>
          </span>
        </div>
      </footer>
    </div>
  );
}
