'use client';

import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { Job } from '@/types/database';
import { store } from '@/lib/supabase/client';
import { useAuth } from '@/context/auth-context';
import { downloadJobReceipt, getVerifiedJobTotal } from '@/lib/receipt';
import {
  Archive,
  CheckCircle2,
  Download,
  FileCheck2,
  Receipt,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';

interface ServiceCompletionCardProps {
  job: Job;
  onJobUpdated?: () => void;
  onOpenVault?: () => void;
}

export function ServiceCompletionCard({
  job,
  onJobUpdated,
  onOpenVault,
}: ServiceCompletionCardProps) {
  const { role, user } = useAuth();
  const [selectedScore, setSelectedScore] = useState<number>(job.rating?.score || 5);
  const [hoverScore, setHoverScore] = useState<number | null>(null);
  const [comment, setComment] = useState<string>(job.rating?.comment || '');
  const [ratingError, setRatingError] = useState<string | null>(null);
  const [ratingSubmittedMsg, setRatingSubmittedMsg] = useState<string | null>(null);

  if (job.status !== 'ready' && job.status !== 'completed') {
    return null;
  }

  const estimateItems = job.estimate_items || [];
  const approvedItems = estimateItems.filter((item) => item.status === 'approved');
  const declinedItems = estimateItems.filter((item) => item.status === 'declined');
  const finalTotal = getVerifiedJobTotal(job);

  const fireCelebration = () => {
    try {
      confetti({
        particleCount: 70,
        spread: 65,
        origin: { y: 0.7 },
      });
    } catch {
      // Ignore confetti errors in non-DOM test environments
    }
  };

  const handleSubmitRating = (e: React.FormEvent) => {
    e.preventDefault();
    setRatingError(null);
    setRatingSubmittedMsg(null);

    if (!job.technician_id) {
      setRatingError('No assigned technician found on this job card.');
      return;
    }

    const result = store.submitRating({
      job_id: job.id,
      customer_id: job.customer_id,
      technician_id: job.technician_id,
      garage_id: job.garage_id,
      score: selectedScore,
      comment,
      actor_name: user?.full_name || 'Customer',
    });

    if (!result.success) {
      setRatingError(result.error || 'Unable to submit rating.');
      return;
    }

    fireCelebration();
    setRatingSubmittedMsg('Thank you! Your verified service review is now live.');
    onJobUpdated?.();
  };

  const handleArchiveJob = () => {
    const result = store.updateJobStatus(
      job.id,
      'completed',
      'Service closed, digital receipt finalized, and archived to Vehicle History Vault.',
      user?.full_name || 'Staff'
    );

    if (result.success) {
      fireCelebration();
      onJobUpdated?.();
    }
  };

  const handleDownloadReceipt = () => {
    downloadJobReceipt(job);
  };

  return (
    <div className="rounded-3xl glass-panel p-6 sm:p-7 border border-emerald-500/30 bg-gradient-to-br from-emerald-950/25 via-slate-900/90 to-indigo-950/25 space-y-6 shadow-2xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-white">
                Digital Service Receipt & Verified Review
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase tracking-wider">
                {job.status === 'completed' ? 'Archived in Vault' : 'Ready for Pickup'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Only customer-approved line items are included in the final digital receipt.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadReceipt}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span>Download Receipt</span>
          </button>

          {role !== 'customer' && job.status === 'ready' && (
            <button
              type="button"
              onClick={handleArchiveJob}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white shadow-lg shadow-emerald-600/25 transition-all"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Archive to History Vault</span>
            </button>
          )}

          {job.status === 'completed' && onOpenVault && (
            <button
              type="button"
              onClick={onOpenVault}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>Open History Vault</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Itemized Digital Receipt */}
        <div className="rounded-2xl bg-slate-950/70 border border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Authorized Work Summary
            </span>
            <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Zero Hidden Fees
            </span>
          </div>

          <div className="space-y-2.5">
            {approvedItems.length === 0 ? (
              <div className="text-xs text-slate-500 py-3">
                No chargeable line items approved for this visit.
              </div>
            ) : (
              approvedItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 p-3 rounded-xl bg-slate-900/70 border border-slate-800/80"
                >
                  <div>
                    <div className="text-xs font-semibold text-white">{item.name}</div>
                    <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                      Parts ${item.part_cost.toFixed(2)} + Labor ${item.labor_cost.toFixed(2)}
                    </div>
                  </div>
                  <div className="text-xs font-mono font-bold text-emerald-300 shrink-0">
                    ${item.total_cost.toFixed(2)}
                  </div>
                </div>
              ))
            )}

            {declinedItems.length > 0 && (
              <div className="pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
                <span className="font-semibold text-slate-300">Declined / Deferred ($0.00): </span>
                {declinedItems.map((d) => d.name).join(', ')}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-white">Total Verified Amount</div>
              <div className="text-[11px] text-slate-400">
                {approvedItems.length} authorized service item(s)
              </div>
            </div>
            <div className="text-xl font-mono font-extrabold text-emerald-400">
              ${finalTotal.toFixed(2)}
            </div>
          </div>
        </div>

        {/* Right: Customer Rating & Review */}
        <div className="rounded-2xl bg-slate-950/70 border border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Technician & Garage Rating
            </span>
            {job.rating && (
              <span className="text-[11px] font-bold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                Verified Review
              </span>
            )}
          </div>

          {job.rating ? (
            <div className="space-y-3 p-4 rounded-xl bg-slate-900/80 border border-amber-500/20">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-5 h-5 ${
                      star <= job.rating!.score
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-slate-700'
                    }`}
                  />
                ))}
                <span className="ml-2 text-sm font-bold text-white">
                  {job.rating.score}.0 / 5.0
                </span>
              </div>
              {job.rating.comment && (
                <p className="text-xs text-slate-300 italic leading-relaxed">
                  &quot;{job.rating.comment}&quot;
                </p>
              )}
              <div className="text-[11px] text-slate-400 pt-1">
                Rated for {job.technician?.name || 'Technician'} at {job.garage?.name} •{' '}
                {new Date(job.rating.created_at).toLocaleDateString()}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitRating} className="space-y-4">
              <div>
                <div className="text-xs text-slate-300 mb-2">
                  How was your service with{' '}
                  <strong className="text-white">{job.technician?.name || 'your technician'}</strong>?
                </div>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = (hoverScore ?? selectedScore) >= star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onMouseEnter={() => setHoverScore(star)}
                        onMouseLeave={() => setHoverScore(null)}
                        onClick={() => setSelectedScore(star)}
                        aria-label={`Rate ${star} stars`}
                        className="p-1 transition-transform hover:scale-110"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            active ? 'text-amber-400 fill-amber-400' : 'text-slate-700'
                          }`}
                        />
                      </button>
                    );
                  })}
                  <span className="ml-2 text-xs font-bold text-amber-300">
                    {hoverScore ?? selectedScore} / 5
                  </span>
                </div>
              </div>

              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share feedback on diagnostic clarity, visual proof, or repair turnaround..."
                className="w-full rounded-xl bg-slate-900 border border-slate-700 p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />

              {ratingError && (
                <div className="text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-xl p-2.5">
                  {ratingError}
                </div>
              )}

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-lg shadow-amber-500/20 transition-all"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Submit Verified Rating</span>
              </button>
            </form>
          )}

          {ratingSubmittedMsg && (
            <div className="text-xs text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 rounded-xl p-2.5">
              {ratingSubmittedMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
