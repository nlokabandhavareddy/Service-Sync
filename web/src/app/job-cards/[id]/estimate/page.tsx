'use client';

import React, { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  DollarSign,
  Loader2,
  Plus,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/auth-context';
import { getAdminNavItems, getCustomerNavItems, getMechanicNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { Job } from '@/types/database';

export default function JobEstimatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user, role } = useAuth();
  const [job, setJob] = useState<Job | undefined>(undefined);

  const [repairItem, setRepairItem] = useState('');
  const [description, setDescription] = useState('');
  const [partsCost, setPartsCost] = useState(0);
  const [laborCost, setLaborCost] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [taxRate, setTaxRate] = useState(8);
  const [adding, setAdding] = useState(false);

  const [comments, setComments] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadJob = useCallback(() => {
    setJob(store.getJobById(id));
  }, [id]);

  useEffect(() => {
    loadJob();
    const unsubs = [store.subscribe('jobs', loadJob), store.subscribe('estimate_items', loadJob)];
    return () => unsubs.forEach((u) => u());
  }, [loadJob]);

  const navItems =
    role === 'admin'
      ? getAdminNavItems()
      : role === 'mechanic'
      ? getMechanicNavItems({ primaryJobId: id })
      : getCustomerNavItems({ primaryJobId: id });

  if (!job) {
    return (
      <DashboardShell title="Repair Estimate" subtitle="Loading estimate" navItems={navItems}>
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] p-10 text-center text-sm text-[#64748B]">
          Loading repair estimate...
        </div>
      </DashboardShell>
    );
  }

  const items = job.estimate_items || [];
  const pendingItems = items.filter((i) => i.status === 'pending');
  const approvedTotal = items
    .filter((i) => i.status === 'approved')
    .reduce((s, i) => s + i.total_cost, 0);
  const grandTotal = items.reduce((s, i) => s + i.total_cost, 0);
  const canEditEstimate = role === 'mechanic' || role === 'admin';
  const isCustomer = role === 'customer' && user?.id === job.customer_id;

  const subtotalPreview = (Number(partsCost) + Number(laborCost)) * Math.max(1, Number(quantity));
  const taxPreview = Number(((subtotalPreview * Number(taxRate)) / 100).toFixed(2));
  const totalPreview = Number((subtotalPreview + taxPreview).toFixed(2));

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    if (!repairItem.trim()) return;

    setAdding(true);
    const nextRevision =
      items.length > 0 ? Math.max(...items.map((i) => i.revision_number || 1)) + 1 : 1;

    store.addEstimateItem(
      {
        job_id: job.id,
        name: repairItem.trim(),
        reason: description.trim() || 'Inspection finding requiring repair authorization.',
        part_cost: Number(partsCost) * Math.max(1, Number(quantity)),
        labor_cost: Number(laborCost) * Math.max(1, Number(quantity)),
        quantity: Math.max(1, Number(quantity)),
        tax_amount: taxPreview,
        revision_number: job.status === 'in_progress' ? nextRevision : 1,
        total_cost: totalPreview,
      },
      user?.full_name || 'Technician'
    );

    if (job.status !== 'awaiting_approval') {
      store.updateJobStatus(
        job.id,
        'awaiting_approval',
        'Revised estimate submitted for customer approval.',
        user?.full_name || 'Technician'
      );
    }

    setAdding(false);
    setRepairItem('');
    setDescription('');
    setPartsCost(0);
    setLaborCost(0);
    setQuantity(1);
    setFeedback(
      'Estimate line added and customer notified. Work requires customer approval before commencing.'
    );
  };

  const handleDecision = async (itemId: string, decision: 'approved' | 'declined') => {
    setErrorMsg(null);
    setFeedback(null);
    const note = comments[itemId] || '';
    store.updateEstimateItemStatus(itemId, decision, note, user?.full_name || 'Customer');
    setFeedback(
      `Estimate item marked as ${decision}. Timestamp & decision recorded on job card.`
    );
  };

  const handleAttemptStartRepair = () => {
    setErrorMsg(null);
    const res = store.updateJobStatus(
      job.id,
      'in_progress',
      'Customer approved repair scope. Work started.',
      user?.full_name
    );
    if (!res.success) {
      setErrorMsg(
        res.error || 'Server rule: cannot start repair while estimate items are pending.'
      );
    } else {
      setFeedback('All estimates authorized. Job status advanced to Repair In Progress.');
    }
  };

  return (
    <DashboardShell
      title="Repair Estimate"
      subtitle={`Job ${job.job_number}`}
      navItems={navItems}
    >
      <div className="max-w-2xl mx-auto space-y-5">
        <div>
          <Link
            href={`/job-cards/${job.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Job Card</span>
          </Link>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">Repair Estimate</h1>
          <p className="text-xs text-[#64748B]">
            Approve or reject itemized costs before technician repair work begins.
          </p>
        </div>

        {/* Server Business Rule Guard */}
        <div className="rounded-2xl bg-[#FEF3C7] border border-[#FDE68A] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-[#92400E]">
            <ShieldCheck className="w-5 h-5 text-[#B45309] shrink-0" />
            <span>
              {pendingItems.length > 0
                ? `${pendingItems.length} item(s) require customer approval before repair work starts.`
                : 'No pending approvals blocking repair work.'}
            </span>
          </div>
          {canEditEstimate && job.status !== 'in_progress' && (
            <button
              type="button"
              onClick={handleAttemptStartRepair}
              className="px-4 py-2 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
            >
              Start Repair Work
            </button>
          )}
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626] flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{errorMsg}</span>
          </div>
        )}

        {feedback && (
          <div className="p-3.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#16A34A] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Screen 14 Clean Itemized Ledger Card */}
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4">
          {items.length === 0 ? (
            <div className="py-6 text-center text-sm text-[#64748B]">
              No repair estimate items added to this job card yet.
            </div>
          ) : (
            <>
              <div className="divide-y divide-[#E2E8F0]">
                {items.map((item) => (
                  <div key={item.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#1E293B]">{item.name}</span>
                          {item.revision_number && item.revision_number > 1 && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#DBEAFE] text-[#2563EB]">
                              Rev {item.revision_number}
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                              item.status === 'approved'
                                ? 'bg-[#DCFCE7] text-[#16A34A]'
                                : item.status === 'declined'
                                ? 'bg-[#FEE2E2] text-[#DC2626]'
                                : 'bg-[#FEF3C7] text-[#B45309]'
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#64748B] mt-0.5">{item.reason}</p>
                        <div className="flex flex-wrap gap-3 text-[11px] text-[#64748B] mt-1">
                          <span>Parts: ${item.part_cost.toFixed(2)}</span>
                          <span>Labour: ${item.labor_cost.toFixed(2)}</span>
                          <span>Qty: {item.quantity || 1}</span>
                          <span>Tax: ${(item.tax_amount || 0).toFixed(2)}</span>
                        </div>
                        {item.approved_at && (
                          <div className="text-[11px] text-[#16A34A] font-medium mt-1">
                            Approved: {new Date(item.approved_at).toLocaleString()}
                          </div>
                        )}
                      </div>
                      <span className="text-base font-bold text-[#1E293B] shrink-0">
                        ${item.total_cost.toFixed(2)}
                      </span>
                    </div>

                    {item.customer_comment && (
                      <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 text-xs text-[#64748B]">
                        Owner Note: &ldquo;{item.customer_comment}&rdquo;
                      </div>
                    )}

                    {/* Screen 14 Full-Width Green Approve & Soft-Red Reject Buttons */}
                    {isCustomer && item.status === 'pending' && (
                      <div className="space-y-2.5 pt-2">
                        <input
                          type="text"
                          value={comments[item.id] || ''}
                          onChange={(e) =>
                            setComments((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          placeholder="Optional owner comment (e.g. Proceed with OEM parts)"
                          className="w-full px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#1E293B]"
                        />
                        <div className="grid grid-cols-1 gap-2">
                          <button
                            type="button"
                            onClick={() => void handleDecision(item.id, 'approved')}
                            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full text-xs font-semibold bg-[#16A34A] hover:bg-[#15803D] text-white transition-colors"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDecision(item.id, 'declined')}
                            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full text-xs font-semibold bg-[#FEE2E2] hover:bg-[#FECACA] text-[#DC2626] transition-colors"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold text-[#1E293B]">Total Amount</div>
                  <div className="text-[11px] text-[#64748B]">
                    Approved: ${approvedTotal.toFixed(2)}
                  </div>
                </div>
                <div className="text-2xl font-bold text-[#1E293B]">${grandTotal.toFixed(2)}</div>
              </div>
            </>
          )}
        </div>

        {/* Mechanic Add Line Item / Revised Estimate */}
        {canEditEstimate && (
          <form
            onSubmit={handleAddItem}
            className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#2563EB]" />
              <span>Add Repair Item or Revised Estimate</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                  Repair Item
                </label>
                <input
                  type="text"
                  required
                  value={repairItem}
                  onChange={(e) => setRepairItem(e.target.value)}
                  placeholder="Front Ceramic Brake Pad Kit"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                  Description / Finding Reason
                </label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Pads worn below 2.5mm threshold"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                  Parts ($)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={partsCost}
                  onChange={(e) => setPartsCost(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                  Labour ($)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={laborCost}
                  onChange={(e) => setLaborCost(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">Qty</label>
                <input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">Tax (%)</label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={taxRate}
                  onChange={(e) => setTaxRate(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                />
              </div>
              <div className="rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] px-3 py-2 text-xs">
                <div className="text-[10px] text-[#64748B]">Total</div>
                <div className="font-bold text-[#2563EB]">${totalPreview.toFixed(2)}</div>
              </div>
            </div>

            <button
              type="submit"
              disabled={adding}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
            >
              {adding ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <DollarSign className="w-4 h-4" />
              )}
              <span>Submit Estimate Item for Customer Approval</span>
            </button>
          </form>
        )}
      </div>
    </DashboardShell>
  );
}
