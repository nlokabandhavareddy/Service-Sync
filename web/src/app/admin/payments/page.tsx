'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock, CreditCard, DollarSign, FileText } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/auth-context';
import { getAdminNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { Job, PaymentRecord } from '@/types/database';

export default function AdminPaymentsPage() {
  const { loading: authLoading } = useAuth();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [pendingMechanics, setPendingMechanics] = useState(0);

  const loadData = useCallback(() => {
    setPayments(store.getPayments());
    setJobs(store.getJobs());
    setPendingMechanics(
      store
        .getProfiles()
        .filter((p) => p.role === 'mechanic' && p.approval_status === 'pending').length
    );
  }, []);

  useEffect(() => {
    loadData();
    const unsubs = [
      store.subscribe('payments', loadData),
      store.subscribe('jobs', loadData),
      store.subscribe('profiles', loadData),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadData]);

  const paidRevenue = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const unpaidJobs = jobs.filter(
    (j) =>
      j.payment_status !== 'paid' &&
      j.status !== 'cancelled' &&
      Number(j.total_actual || j.total_estimate || 0) > 0
  );
  const pendingBalance = unpaidJobs.reduce(
    (sum, j) => sum + Number(j.total_actual || j.total_estimate || 0),
    0
  );

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-[#64748B]">
        Loading Payments &amp; Invoices...
      </div>
    );
  }

  return (
    <DashboardShell
      title="Payments"
      subtitle="Verified service center transactions and pending customer invoices"
      navItems={getAdminNavItems({ pendingMechanics })}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
              Payments &amp; Invoices
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B]">
              Server-verified customer payments and outstanding service balances
            </p>
          </div>
          <Link
            href="/admin/reports"
            className="px-4 py-2 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE]"
          >
            Revenue Reports
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] p-4">
            <div className="text-xs font-semibold text-[#059669]">Collected Revenue</div>
            <div className="text-2xl font-extrabold text-[#1E293B] mt-1">
              ${paidRevenue.toFixed(2)}
            </div>
          </div>
          <div className="rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] p-4">
            <div className="text-xs font-semibold text-[#2563EB]">Verified Transactions</div>
            <div className="text-2xl font-extrabold text-[#1E293B] mt-1">{payments.length}</div>
          </div>
          <div className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] p-4">
            <div className="text-xs font-semibold text-[#B45309]">Pending Invoices</div>
            <div className="text-2xl font-extrabold text-[#1E293B] mt-1">
              ${pendingBalance.toFixed(2)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Verified Transactions */}
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-3">
            <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
              <span>Verified Payment History</span>
            </h2>
            {payments.length === 0 ? (
              <div className="rounded-xl bg-[#F8FAFC] border border-dashed border-[#E2E8F0] p-6 text-center text-xs text-[#64748B]">
                No verified payments recorded yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {payments.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#2563EB]">{p.transaction_ref}</div>
                      <div className="text-[11px] text-[#64748B]">
                        {p.method} • {new Date(p.created_at).toLocaleString()}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-[#16A34A] inline-flex items-center gap-0.5">
                        <DollarSign className="w-3.5 h-3.5" />
                        {Number(p.amount ?? 0).toFixed(2)}
                      </div>
                      <div className="text-[10px] uppercase font-semibold text-[#16A34A]">
                        {p.status}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pending Invoices */}
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-3">
            <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#F59E0B]" />
              <span>Awaiting Customer Payment ({unpaidJobs.length})</span>
            </h2>
            {unpaidJobs.length === 0 ? (
              <div className="rounded-xl bg-[#F8FAFC] border border-dashed border-[#E2E8F0] p-6 text-center text-xs text-[#64748B]">
                <CreditCard className="w-6 h-6 text-[#94A3B8] mx-auto mb-1" />
                No unpaid job card estimates pending.
              </div>
            ) : (
              <div className="space-y-2.5">
                {unpaidJobs.map((j) => (
                  <div
                    key={j.id}
                    className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#1E293B]">
                        {j.job_number} — {j.customer?.full_name || 'Customer'}
                      </div>
                      <div className="text-[11px] text-[#64748B]">
                        {j.vehicle
                          ? `${j.vehicle.year} ${j.vehicle.make} ${j.vehicle.model}`
                          : 'Vehicle'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#B45309]">
                        ${Number(j.total_actual || j.total_estimate || 0).toFixed(2)}
                      </span>
                      <Link
                        href={`/job-cards/${j.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#2563EB] font-semibold"
                      >
                        <FileText className="w-3 h-3" />
                        <span>View</span>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
