'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Download,
  Landmark,
  Loader2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/auth-context';
import { getCustomerNavItems } from '@/lib/nav-items';
import { downloadJobReceipt } from '@/lib/receipt';
import { store } from '@/lib/supabase/client';
import { Job, PaymentRecord } from '@/types/database';

type PaymentMethod = 'UPI' | 'Cards' | 'Net Banking';

export default function CustomerPaymentsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [methodByJob, setMethodByJob] = useState<Record<string, PaymentMethod>>({});
  const [payingJobId, setPayingJobId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadData = useCallback(() => {
    if (!user) return;
    setJobs(store.getJobs().filter((j) => j.customer_id === user.id));
    setPayments(store.getPayments(user.id));
  }, [user]);

  useEffect(() => {
    loadData();
    const unsubs = [
      store.subscribe('jobs', loadData),
      store.subscribe('payments', loadData),
      store.subscribe('estimate_items', loadData),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadData]);

  const handlePayNow = async (jobId: string) => {
    setPayingJobId(jobId);
    setStatusMsg(null);
    const chosenMethod = methodByJob[jobId] || 'UPI';

    try {
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, method: chosenMethod }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        verifiedAmount?: number;
        payment?: PaymentRecord;
      };

      if (!res.ok || !json.ok) {
        setStatusMsg({
          type: 'err',
          text: json.error || 'Server payment verification rejected the transaction.',
        });
      } else {
        await store.syncFromRemote();
        loadData();
        setStatusMsg({
          type: 'ok',
          text: `Payment of $${(json.verifiedAmount || 0).toFixed(2)} verified by backend (Ref: ${json.payment?.transaction_ref || 'Confirmed'}).`,
        });
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'Network error reaching payment verification server.' });
    } finally {
      setPayingJobId(null);
    }
  };

  return (
    <DashboardShell
      title="Payment & Invoice"
      subtitle="Backend-verified billing & digital receipts"
      navItems={getCustomerNavItems()}
    >
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">Payment &amp; Invoice</h1>
            <p className="text-xs sm:text-sm text-[#64748B]">
              Server-verified invoices calculated strictly from approved repair estimates.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DCFCE7] text-xs font-semibold text-[#16A34A]">
            <ShieldCheck className="w-4 h-4" />
            <span>Server Verified</span>
          </span>
        </div>

        {statusMsg && (
          <div
            className={`p-4 rounded-xl border text-xs flex items-center gap-2.5 ${
              statusMsg.type === 'ok'
                ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#16A34A]'
                : 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
            }`}
          >
            {statusMsg.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        {/* Screen 18 Payment Cards */}
        <div className="space-y-4">
          {jobs.length === 0 ? (
            <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] p-8 text-center text-sm text-[#64748B]">
              No job invoices found on your account yet.
            </div>
          ) : (
            jobs.map((job) => {
              const approvedItems = (job.estimate_items || []).filter(
                (i) => i.status === 'approved'
              );
              const partsCost = approvedItems.reduce((s, i) => s + i.part_cost, 0);
              const laborCost = approvedItems.reduce((s, i) => s + i.labor_cost, 0);
              const taxCost = approvedItems.reduce((s, i) => s + (i.tax_amount || 0), 0);
              const finalAmount = approvedItems.reduce((s, i) => s + i.total_cost, 0);
              const isPaid = job.payment_status === 'paid';
              const chosenMethod = methodByJob[job.id] || 'UPI';
              const displayAmount = job.paid_amount && isPaid ? job.paid_amount : finalAmount;

              return (
                <div
                  key={job.id}
                  className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-5"
                >
                  {/* Top Info + Screen 18 Centered Total Amount Hero */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EFF6FF] text-[#2563EB]">
                      {job.job_number}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold uppercase ${
                        isPaid
                          ? 'bg-[#DCFCE7] text-[#16A34A]'
                          : 'bg-[#FEF3C7] text-[#B45309]'
                      }`}
                    >
                      {isPaid ? 'Paid' : 'Payment Due'}
                    </span>
                  </div>

                  <div className="text-center py-2 space-y-1">
                    <div className="text-xs font-medium text-[#64748B]">Total Amount</div>
                    <div className="text-3xl font-extrabold text-[#1E293B]">
                      ${displayAmount.toFixed(2)}
                    </div>
                    <div className="text-xs text-[#64748B]">
                      {job.vehicle
                        ? `${job.vehicle.year} ${job.vehicle.make} ${job.vehicle.model} (${job.vehicle.license_plate})`
                        : 'Vehicle Invoice'}{' '}
                      • {job.garage?.name || 'Service Center'}
                    </div>
                  </div>

                  {/* Cost Breakdown */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 text-xs">
                    <div>
                      <div className="text-[#64748B]">Spare Parts</div>
                      <div className="font-bold text-[#1E293B] mt-0.5">${partsCost.toFixed(2)}</div>
                    </div>
                    <div>
                      <div className="text-[#64748B]">Labour Cost</div>
                      <div className="font-bold text-[#1E293B] mt-0.5">${laborCost.toFixed(2)}</div>
                    </div>
                    <div>
                      <div className="text-[#64748B]">Taxes</div>
                      <div className="font-bold text-[#1E293B] mt-0.5">${taxCost.toFixed(2)}</div>
                    </div>
                    <div>
                      <div className="text-[#64748B]">Discounts</div>
                      <div className="font-bold text-[#16A34A] mt-0.5">$0.00</div>
                    </div>
                  </div>

                  {/* Screen 18 Vertical Payment Method Selection List */}
                  {!isPaid ? (
                    <div className="space-y-2.5">
                      <div className="text-xs font-bold text-[#1E293B]">Payment Method</div>
                      <div className="rounded-xl border border-[#E2E8F0] divide-y divide-[#E2E8F0] overflow-hidden">
                        {(
                          [
                            { id: 'UPI', label: 'UPI', icon: <Smartphone className="w-4 h-4" /> },
                            {
                              id: 'Cards',
                              label: 'Card',
                              icon: <CreditCard className="w-4 h-4" />,
                            },
                            {
                              id: 'Net Banking',
                              label: 'Net Banking',
                              icon: <Landmark className="w-4 h-4" />,
                            },
                          ] as { id: PaymentMethod; label: string; icon: React.ReactNode }[]
                        ).map((pm) => {
                          const selected = chosenMethod === pm.id;
                          return (
                            <button
                              key={pm.id}
                              type="button"
                              onClick={() =>
                                setMethodByJob((prev) => ({ ...prev, [job.id]: pm.id }))
                              }
                              className={`w-full px-4 py-3 flex items-center justify-between text-xs font-semibold transition-colors ${
                                selected
                                  ? 'bg-[#EFF6FF] text-[#2563EB]'
                                  : 'bg-[#FFFFFF] text-[#1E293B] hover:bg-[#F8FAFC]'
                              }`}
                            >
                              <span className="inline-flex items-center gap-3">
                                <span
                                  className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                    selected
                                      ? 'border-[#2563EB] bg-[#2563EB]'
                                      : 'border-[#CBD5E1] bg-white'
                                  }`}
                                >
                                  {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                                </span>
                                {pm.icon}
                                <span>{pm.label}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center text-xs text-[#16A34A] font-semibold py-1">
                      Settled {job.paid_at ? `on ${new Date(job.paid_at).toLocaleString()}` : ''}
                    </div>
                  )}

                  {/* Full-width Pay Now + Invoice Download */}
                  <div className="space-y-2 pt-1">
                    {!isPaid && finalAmount > 0 && (
                      <button
                        type="button"
                        disabled={payingJobId === job.id}
                        onClick={() => void handlePayNow(job.id)}
                        className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white disabled:opacity-50 transition-colors"
                      >
                        {payingJobId === job.id && <Loader2 className="w-4 h-4 animate-spin" />}
                        <span>Pay Now</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => downloadJobReceipt(job)}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full text-xs font-semibold bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2563EB] transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Invoice</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Payment History Table */}
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-[#1E293B]">Payment Transaction History</h2>
          {payments.length === 0 ? (
            <p className="text-xs text-[#64748B]">No completed transactions recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                    <th className="py-2 pr-4">Transaction Ref</th>
                    <th className="py-2 pr-4">Method</th>
                    <th className="py-2 pr-4">Amount</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id} className="border-b border-[#E2E8F0] last:border-0">
                      <td className="py-2.5 pr-4 font-bold text-[#2563EB]">{p.transaction_ref}</td>
                      <td className="py-2.5 pr-4 text-[#1E293B]">{p.method}</td>
                      <td className="py-2.5 pr-4 font-bold text-[#16A34A]">
                        ${p.amount.toFixed(2)}
                      </td>
                      <td className="py-2.5 pr-4 uppercase text-[11px] font-semibold text-[#16A34A]">
                        {p.status}
                      </td>
                      <td className="py-2.5 text-[#64748B]">
                        {new Date(p.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
