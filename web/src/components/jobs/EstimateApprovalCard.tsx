'use client';

import React, { useState } from 'react';
import { Job, MediaItem } from '@/types/database';
import { store } from '@/lib/supabase/client';
import { useAuth } from '@/context/auth-context';
import { AddEstimateItemModal } from './AddEstimateItemModal';
import { AnnotatedImage } from '@/components/media/AnnotatedImage';
import { 
  FileText, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Plus, 
  ShieldCheck, 
  ShieldAlert, 
  Sparkles, 
  MessageSquare, 
  Check,
  Camera,
  X
} from 'lucide-react';

interface EstimateApprovalCardProps {
  job: Job;
  onJobUpdated?: () => void;
}

export function EstimateApprovalCard({ job, onJobUpdated }: EstimateApprovalCardProps) {
  const { role, user } = useAuth();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [declineItemId, setDeclineItemId] = useState<string | null>(null);
  const [declineComment, setDeclineComment] = useState('');
  const [previewMedia, setPreviewMedia] = useState<MediaItem | null>(null);
  const [serverTriggerMessage, setServerTriggerMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const estimateItems = job.estimate_items || [];
  const jobMedia = job.media || store.getMedia(job.id);
  const pendingItems = estimateItems.filter((i) => i.status === 'pending');
  const approvedItems = estimateItems.filter((i) => i.status === 'approved');
  const declinedItems = estimateItems.filter((i) => i.status === 'declined');

  const approvedTotal = approvedItems.reduce((acc, i) => acc + i.total_cost, 0);
  const pendingTotal = pendingItems.reduce((acc, i) => acc + i.total_cost, 0);
  const declinedTotal = declinedItems.reduce((acc, i) => acc + i.total_cost, 0);
  const totalActiveEstimate = approvedTotal + pendingTotal;

  // Handle Customer Individual Decision
  const handleDecision = (itemId: string, status: 'approved' | 'declined', comment?: string) => {
    store.updateEstimateItemStatus(
      itemId,
      status,
      comment,
      user?.role === 'customer' ? user.full_name : 'Customer Authorized'
    );
    setDeclineItemId(null);
    setDeclineComment('');
    setServerTriggerMessage(null);
    if (onJobUpdated) onJobUpdated();
  };

  // Handle Customer "Approve All Pending"
  const handleApproveAll = () => {
    pendingItems.forEach((item) => {
      store.updateEstimateItemStatus(
        item.id,
        'approved',
        'Customer approved all pre-work estimate items',
        user?.full_name || 'Customer'
      );
    });
    setServerTriggerMessage({
      type: 'success',
      text: 'All pending estimate items have been approved! Server constraints satisfied.',
    });
    if (onJobUpdated) onJobUpdated();
  };

  // Test Server-Side Database Trigger Constraint
  const handleTestServerConstraint = () => {
    const result = store.updateJobStatus(
      job.id,
      'in_progress',
      undefined,
      user?.full_name || 'Technician'
    );

    if (!result.success) {
      setServerTriggerMessage({
        type: 'error',
        text: `DATABASE TRIGGER REJECTED: ${result.error}`,
      });
    } else {
      setServerTriggerMessage({
        type: 'success',
        text: 'DATABASE CONSTRAINT PASSED: Work successfully advanced to "Repair in progress"!',
      });
      if (onJobUpdated) onJobUpdated();
    }
  };

  return (
    <div className="rounded-3xl glass-panel p-6 sm:p-7 border border-white/10 space-y-6 shadow-2xl">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <FileText className="w-4 h-4" />
            </span>
            <h2 className="text-base sm:text-lg font-bold text-white">
              Pre-Work Estimate & Approval Flow
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              Phase 2 Active
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Work cannot begin until every line item is authorized or declined by the vehicle owner.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Mechanic Button */}
          {role !== 'customer' && (
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 transition-all active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Add Estimate Item</span>
            </button>
          )}

          {/* Customer "Approve All" Button */}
          {pendingItems.length > 0 && (
            <button
              onClick={handleApproveAll}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white shadow-lg shadow-emerald-600/25 transition-all active:scale-95"
            >
              <Check className="w-4 h-4" />
              <span>Approve All ({pendingItems.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* SERVER-SIDE ENFORCEMENT GUARD BANNER */}
      <div className={`p-4 rounded-2xl border transition-all ${
        pendingItems.length > 0
          ? 'bg-amber-950/30 border-amber-500/30 text-amber-200'
          : 'bg-emerald-950/30 border-emerald-500/30 text-emerald-200'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            {pendingItems.length > 0 ? (
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 flex-shrink-0">
                <ShieldAlert className="w-5 h-5 animate-pulse" />
              </div>
            ) : (
              <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 flex-shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
            )}
            <div>
              <div className="text-xs font-bold flex items-center gap-2">
                <span>PostgreSQL Trigger Guard:</span>
                <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-black/40 border border-white/10">
                  check_estimate_approval_before_repair()
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                {pendingItems.length > 0 ? (
                  <span>
                    <strong className="text-amber-300">{pendingItems.length} item(s) pending customer authorization.</strong> Stage progression to &quot;Repair in progress&quot; is strictly locked by database constraint.
                  </span>
                ) : (
                  <span>
                    <strong className="text-emerald-300">All estimate items decided.</strong> Zero pending items. The shop floor is clear to commence repair work.
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Test Trigger Button */}
          <button
            onClick={handleTestServerConstraint}
            className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-200 hover:text-white transition-all shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Test Trigger Constraint</span>
          </button>
        </div>

        {/* Server Trigger Response Toast / Box */}
        {serverTriggerMessage && (
          <div className={`mt-3 p-3 rounded-xl text-xs font-mono border ${
            serverTriggerMessage.type === 'error'
              ? 'bg-rose-950/80 border-rose-500/50 text-rose-200'
              : 'bg-emerald-950/80 border-emerald-500/50 text-emerald-200'
          }`}>
            <div className="flex items-center justify-between">
              <span className="font-bold">{serverTriggerMessage.text}</span>
              <button
                onClick={() => setServerTriggerMessage(null)}
                className="text-[10px] underline hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Financial Transparency Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800">
          <div className="text-[10px] font-semibold uppercase text-slate-400">Total Estimate</div>
          <div className="text-base sm:text-lg font-mono font-extrabold text-white mt-0.5">
            ${totalActiveEstimate.toFixed(2)}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">{estimateItems.length} line items</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-500/20">
          <div className="text-[10px] font-semibold uppercase text-emerald-400">Authorized Work</div>
          <div className="text-base sm:text-lg font-mono font-extrabold text-emerald-300 mt-0.5">
            ${approvedTotal.toFixed(2)}
          </div>
          <div className="text-[10px] text-emerald-400/70 mt-0.5">{approvedItems.length} approved</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-amber-950/30 border border-amber-500/20">
          <div className="text-[10px] font-semibold uppercase text-amber-400">Pending Review</div>
          <div className="text-base sm:text-lg font-mono font-extrabold text-amber-300 mt-0.5">
            ${pendingTotal.toFixed(2)}
          </div>
          <div className="text-[10px] text-amber-400/70 mt-0.5">{pendingItems.length} awaiting decision</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-900/40 border border-slate-800/80">
          <div className="text-[10px] font-semibold uppercase text-slate-400">Declined / Deferred</div>
          <div className="text-base sm:text-lg font-mono font-extrabold text-slate-400 line-through mt-0.5">
            ${declinedTotal.toFixed(2)}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">{declinedItems.length} declined by owner</div>
        </div>
      </div>

      {/* LINE ITEMS BREAKDOWN */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-400 px-1 font-semibold">
          <span>Inspection & Estimate Line Items ({estimateItems.length})</span>
          <span>Parts / Labor / Total</span>
        </div>

        {estimateItems.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800 text-center text-xs text-slate-500">
            No estimate items prepared for this vehicle yet.
          </div>
        ) : (
          estimateItems.map((item) => {
            const isPending = item.status === 'pending';
            const isApproved = item.status === 'approved';
            const isDeclined = item.status === 'declined';
            const linkedPhotos = jobMedia.filter((m) => m.estimate_item_id === item.id);

            return (
              <div
                key={item.id}
                className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                  isPending
                    ? 'bg-slate-900/80 border-amber-500/40 shadow-lg shadow-amber-500/5'
                    : isApproved
                    ? 'bg-slate-900/50 border-emerald-500/30'
                    : 'bg-slate-900/30 border-slate-800 opacity-75'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Item Description & Reason */}
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-xs font-bold ${isDeclined ? 'line-through text-slate-400' : 'text-white'}`}>
                        {item.name}
                      </span>

                      {/* Status Tag */}
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 ${
                        isApproved
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : isDeclined
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse'
                      }`}>
                        {isApproved && <CheckCircle2 className="w-3 h-3" />}
                        {isDeclined && <XCircle className="w-3 h-3" />}
                        {isPending && <Clock className="w-3 h-3" />}
                        <span>{item.status}</span>
                      </span>
                    </div>

                    {/* Diagnostic Reason */}
                    {item.reason && (
                      <p className="text-xs text-slate-400 leading-relaxed">
                        <span className="text-slate-300 font-medium">Technician Finding: </span>
                        {item.reason}
                      </p>
                    )}

                    {/* Customer Comment / Decline Note */}
                    {item.customer_comment && (
                      <div className="text-[11px] text-slate-300 flex items-center gap-1.5 pt-1">
                        <MessageSquare className="w-3 h-3 text-indigo-400" />
                        <span className="italic">&quot;{item.customer_comment}&quot;</span>
                      </div>
                    )}

                    {/* Linked Visual Proof Thumbnails */}
                    {linkedPhotos.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        {linkedPhotos.map((media) => (
                          <button
                            key={media.id}
                            type="button"
                            onClick={() => setPreviewMedia(media)}
                            className="group/thumb flex items-center gap-2 p-1.5 pr-2.5 rounded-xl bg-slate-950/80 border border-red-500/30 hover:border-red-400/60 transition-all text-left"
                          >
                            <div className="w-10 h-8 rounded-lg overflow-hidden bg-slate-900 shrink-0">
                              <AnnotatedImage
                                media={media}
                                showAnnotations={true}
                                compact={true}
                                alt={media.caption || 'Defect proof'}
                              />
                            </div>
                            <div className="text-[10px]">
                              <div className="font-bold text-red-300 flex items-center gap-1 group-hover/thumb:text-red-200">
                                <Camera className="w-3 h-3" />
                                <span>Visual Proof</span>
                              </div>
                              <div className="text-slate-400">
                                {media.annotations?.length || 0} markup(s) • Click to inspect
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Financial Breakdown & Decision Actions */}
                  <div className="flex flex-wrap items-center justify-between md:justify-end gap-4 border-t md:border-t-0 pt-3 md:pt-0 border-slate-800">
                    <div className="text-right">
                      <div className="text-[11px] text-slate-400 font-mono">
                        Parts: ${item.part_cost.toFixed(2)} | Labor: ${item.labor_cost.toFixed(2)}
                      </div>
                      <div className={`text-sm sm:text-base font-mono font-extrabold ${
                        isDeclined ? 'line-through text-slate-500' : 'text-white'
                      }`}>
                        ${item.total_cost.toFixed(2)}
                      </div>
                    </div>

                    {/* Customer Decision Buttons */}
                    <div className="flex items-center gap-2">
                      {isPending ? (
                        <>
                          <button
                            onClick={() => handleDecision(item.id, 'approved')}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/25 transition-all active:scale-95"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>

                          <button
                            onClick={() => setDeclineItemId(item.id)}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-600/20 hover:bg-rose-600 border border-rose-500/40 text-rose-300 hover:text-white transition-all active:scale-95"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Decline</span>
                          </button>
                        </>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleDecision(item.id, isApproved ? 'declined' : 'approved')}
                            className="text-[10px] text-slate-400 hover:text-white underline"
                          >
                            Change to {isApproved ? 'Decline' : 'Approve'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Decline Note Dialog if Decline Clicked */}
                {declineItemId === item.id && (
                  <div className="mt-3 pt-3 border-t border-slate-800/80 animate-in fade-in duration-200">
                    <label className="block text-[11px] font-semibold text-rose-300 mb-1.5">
                      Optional note or reason for declining this item:
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="e.g. Will replace brake pads next month / check warranty coverage"
                        value={declineComment}
                        onChange={(e) => setDeclineComment(e.target.value)}
                        className="flex-1 px-3 py-1.5 text-xs rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-rose-500"
                      />
                      <button
                        onClick={() => handleDecision(item.id, 'declined', declineComment || undefined)}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white"
                      >
                        Confirm Decline
                      </button>
                      <button
                        onClick={() => setDeclineItemId(null)}
                        className="px-3 py-1.5 rounded-xl text-xs font-medium text-slate-400 hover:text-white"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Add Estimate Item Modal (Technician) */}
      <AddEstimateItemModal
        jobId={job.id}
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onItemAdded={() => {
          if (onJobUpdated) onJobUpdated();
        }}
      />

      {/* Quick Visual Proof Lightbox */}
      {previewMedia && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md"
          onClick={() => setPreviewMedia(null)}
        >
          <div
            className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-slate-950 px-5 py-3 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Camera className="w-4 h-4 text-red-400" />
                <span>Linked Diagnostic Visual Proof</span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewMedia(null)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-black p-4 flex items-center justify-center">
              <AnnotatedImage
                media={previewMedia}
                showAnnotations={true}
                containerClassName="relative inline-block rounded-lg overflow-hidden"
                className="block max-h-[60vh] w-auto max-w-full"
              />
            </div>
            {previewMedia.caption && (
              <div className="bg-slate-950 px-5 py-3 border-t border-slate-800 text-xs text-slate-300">
                {previewMedia.caption}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
