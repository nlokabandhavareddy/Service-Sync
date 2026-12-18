'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Job, MediaItem, Vehicle } from '@/types/database';
import { store } from '@/lib/supabase/client';
import { useAuth } from '@/context/auth-context';
import { AnnotatedImage } from '@/components/media/AnnotatedImage';
import { downloadJobReceipt, getVerifiedJobTotal } from '@/lib/receipt';
import {
  Archive,
  ArrowRight,
  Calendar,
  Camera,
  Car,
  CheckCircle2,
  Download,
  FileCheck2,
  Gauge,
  ShieldCheck,
  Star,
  Wrench,
  X,
} from 'lucide-react';

interface VehicleHistoryVaultProps {
  onOpenJobInTracker: (jobId: string) => void;
}

export function VehicleHistoryVault({ onOpenJobInTracker }: VehicleHistoryVaultProps) {
  const { role, user } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('all');
  const [previewMedia, setPreviewMedia] = useState<MediaItem | null>(null);

  const refreshVault = useCallback(() => {
    const allVehicles =
      role === 'customer' ? store.getVehicles(user?.id) : store.getVehicles();
    const allJobs = store.getJobs();
    setVehicles(allVehicles);
    setJobs(allJobs);
  }, [role, user?.id]);

  useEffect(() => {
    refreshVault();
    const unsubJobs = store.subscribe('jobs', () => refreshVault());
    const unsubRatings = store.subscribe('ratings', () => refreshVault());
    const unsubMedia = store.subscribe('media', () => refreshVault());
    return () => {
      unsubJobs();
      unsubRatings();
      unsubMedia();
    };
  }, [refreshVault]);

  const visibleVehicleIds = new Set(vehicles.map((v) => v.id));
  const vaultJobs = jobs.filter(
    (j) =>
      visibleVehicleIds.has(j.vehicle_id) &&
      (selectedVehicleId === 'all' || j.vehicle_id === selectedVehicleId) &&
      (j.status === 'completed' || j.status === 'ready')
  );

  const totalVerifiedSpend = vaultJobs.reduce(
    (sum, j) => sum + (j.total_actual > 0 ? j.total_actual : j.total_estimate),
    0
  );

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Vault Hero */}
      <div className="rounded-3xl glass-panel p-6 border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <Archive className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">Vehicle History Vault</h2>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Phase 4 Live
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Tamper-evident digital logbook of verified repairs, annotated inspection proofs, and receipts.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-2xl bg-slate-900/80 border border-slate-800 text-right">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Archived Records</div>
            <div className="text-sm font-mono font-bold text-white">{vaultJobs.length} Visit(s)</div>
          </div>
          <div className="px-4 py-2 rounded-2xl bg-emerald-950/40 border border-emerald-500/25 text-right">
            <div className="text-[10px] uppercase tracking-wider text-emerald-400">Verified Spend</div>
            <div className="text-sm font-mono font-bold text-emerald-300">
              ${totalVerifiedSpend.toFixed(2)}
            </div>
          </div>
        </div>
      </div>

      {/* Vehicle Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedVehicleId('all')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all shrink-0 ${
            selectedVehicleId === 'all'
              ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/25'
              : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-white'
          }`}
        >
          <Car className="w-3.5 h-3.5" />
          <span>All Vehicles ({vehicles.length})</span>
        </button>

        {vehicles.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setSelectedVehicleId(v.id)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all shrink-0 ${
              selectedVehicleId === v.id
                ? 'bg-indigo-600/25 border-indigo-500 text-white'
                : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <span className="font-mono font-bold text-cyan-400">{v.license_plate}</span>
            <span>
              {v.year} {v.make} {v.model}
            </span>
          </button>
        ))}
      </div>

      {/* Vault Service Records */}
      {vaultJobs.length === 0 ? (
        <div className="rounded-3xl glass-panel p-12 border border-dashed border-slate-800 text-center space-y-2">
          <FileCheck2 className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-sm font-bold text-slate-300">No Completed Service Records Yet</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Once a job card reaches &quot;Ready for Pickup&quot; or &quot;Completed &amp; Archived&quot;, its verified receipt, ratings, and inspection photos appear here permanently.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {vaultJobs.map((job) => {
            const approvedItems = (job.estimate_items || []).filter(
              (item) => item.status === 'approved'
            );
            const billed = getVerifiedJobTotal(job);
            const photos = job.media || [];

            return (
              <div
                key={job.id}
                className="rounded-3xl glass-panel p-6 border border-white/10 space-y-4 shadow-xl"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-cyan-300 bg-cyan-500/15 border border-cyan-500/30 px-2.5 py-0.5 rounded-lg">
                        {job.vehicle?.license_plate}
                      </span>
                      <span className="text-xs font-mono text-slate-400">#{job.job_number}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        {job.status === 'completed' ? 'Archived' : 'Ready for Pickup'}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white">
                      {job.vehicle?.year} {job.vehicle?.make} {job.vehicle?.model}
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        {new Date(job.updated_at).toLocaleDateString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <Gauge className="w-3.5 h-3.5 text-slate-500" />
                        {job.intake_mileage?.toLocaleString() || '—'} mi
                      </span>
                      <span className="flex items-center gap-1">
                        <Wrench className="w-3.5 h-3.5 text-indigo-400" />
                        {job.technician?.name || 'Master Technician'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-right">
                      <div className="text-[10px] uppercase text-slate-400">Verified Receipt</div>
                      <div className="text-lg font-mono font-extrabold text-emerald-400">
                        ${billed.toFixed(2)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadJobReceipt(job)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-slate-700 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Receipt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenJobInTracker(job.id)}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition-colors"
                    >
                      <span>View Job</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Repairs Performed & Rating */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2 space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Authorized Services Completed ({approvedItems.length})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {approvedItems.map((item) => (
                        <div
                          key={item.id}
                          className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="text-slate-200 font-medium truncate">{item.name}</span>
                          <span className="font-mono text-emerald-300 font-bold shrink-0">
                            ${item.total_cost.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Customer Review</span>
                    </div>
                    {job.rating ? (
                      <>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-4 h-4 ${
                                s <= job.rating!.score
                                  ? 'text-amber-400 fill-amber-400'
                                  : 'text-slate-700'
                              }`}
                            />
                          ))}
                          <span className="ml-1.5 text-xs font-bold text-white">
                            {job.rating.score}.0
                          </span>
                        </div>
                        {job.rating.comment && (
                          <p className="text-[11px] text-slate-300 italic line-clamp-3">
                            &quot;{job.rating.comment}&quot;
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="text-[11px] text-slate-500">
                        Awaiting customer star rating. Open job to submit review.
                      </p>
                    )}
                  </div>
                </div>

                {/* Archived Visual Proof */}
                {photos.length > 0 && (
                  <div className="pt-2 border-t border-slate-800/80 space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5 text-red-400" />
                      <span>Archived Visual Proof ({photos.length})</span>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      {photos.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setPreviewMedia(m)}
                          className="w-24 aspect-[4/3] rounded-xl overflow-hidden border border-slate-800 hover:border-red-500/60 bg-slate-900 transition-all hover:scale-105 cursor-pointer"
                          title={m.caption || 'Click to inspect visual proof'}
                        >
                          <AnnotatedImage media={m} showAnnotations={true} compact={true} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Archived Visual Proof Lightbox */}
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
                <span>Archived Inspection Visual Proof</span>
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
