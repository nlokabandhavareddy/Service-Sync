'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Job, STAGE_CONFIG, Technician } from '@/types/database';
import { store } from '@/lib/supabase/client';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Star,
  Wrench,
} from 'lucide-react';

interface ShopFloorDashboardProps {
  onOpenJobInTracker: (jobId: string) => void;
  onOpenCreateJob: () => void;
}

const STANDARD_BAYS = [
  'Bay 1 (Quick Lube & Tire)',
  'Bay 2 (Diagnostic Lift)',
  'Bay 3 (Hydraulic Lift)',
  'Bay 4 (EV & Hybrid Specialist)',
  'Bay 5 (Alignment Rig)',
];

export function ShopFloorDashboard({
  onOpenJobInTracker,
  onOpenCreateJob,
}: ShopFloorDashboardProps) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);

  const refreshFloor = useCallback(() => {
    setJobs(store.getJobs());
    setTechnicians(store.getTechnicians());
  }, []);

  useEffect(() => {
    refreshFloor();
    const unsubJobs = store.subscribe('jobs', () => refreshFloor());
    const unsubEstimates = store.subscribe('estimate_items', () => refreshFloor());
    const unsubRatings = store.subscribe('ratings', () => refreshFloor());
    return () => {
      unsubJobs();
      unsubEstimates();
      unsubRatings();
    };
  }, [refreshFloor]);

  const activeJobs = jobs.filter(
    (j) => j.status !== 'completed' && j.status !== 'cancelled'
  );
  const completedJobs = jobs.filter((j) => j.status === 'completed');

  const jobsWithPending = activeJobs.filter((j) =>
    (j.estimate_items || []).some((item) => item.status === 'pending')
  );
  const pendingValue = activeJobs.reduce(
    (sum, j) =>
      sum +
      (j.estimate_items || [])
        .filter((i) => i.status === 'pending')
        .reduce((acc, i) => acc + i.total_cost, 0),
    0
  );

  const garages = store.getGarages();
  const primaryGarage = garages[0];

  const bayNames = Array.from(
    new Set([
      ...STANDARD_BAYS,
      ...activeJobs.map((j) => j.bay_number).filter(Boolean),
    ])
  );

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl glass-panel border border-white/10">
          <div className="text-[11px] font-semibold uppercase text-slate-400">
            Active Floor Jobs
          </div>
          <div className="text-2xl font-mono font-extrabold text-white mt-1">
            {activeJobs.length}
          </div>
          <div className="text-[11px] text-cyan-400 mt-0.5">
            Live across {bayNames.length} bays
          </div>
        </div>

        <div className="p-4 rounded-2xl glass-panel border border-amber-500/25 bg-amber-950/15">
          <div className="text-[11px] font-semibold uppercase text-amber-400">
            Pending Approvals
          </div>
          <div className="text-2xl font-mono font-extrabold text-amber-300 mt-1">
            ${pendingValue.toFixed(2)}
          </div>
          <div className="text-[11px] text-amber-400/80 mt-0.5">
            {jobsWithPending.length} vehicle(s) waiting
          </div>
        </div>

        <div className="p-4 rounded-2xl glass-panel border border-emerald-500/25 bg-emerald-950/15">
          <div className="text-[11px] font-semibold uppercase text-emerald-400">
            Archived to Vault
          </div>
          <div className="text-2xl font-mono font-extrabold text-emerald-300 mt-1">
            {completedJobs.length}
          </div>
          <div className="text-[11px] text-emerald-400/80 mt-0.5">
            Verified digital receipts
          </div>
        </div>

        <div className="p-4 rounded-2xl glass-panel border border-indigo-500/25">
          <div className="text-[11px] font-semibold uppercase text-indigo-300">
            Garage Rating
          </div>
          <div className="text-2xl font-mono font-extrabold text-amber-400 mt-1 flex items-center gap-1.5">
            <Star className="w-5 h-5 fill-amber-400" />
            <span>{primaryGarage?.rating_avg.toFixed(2) || '4.92'}</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {primaryGarage?.rating_count || 142} verified reviews
          </div>
        </div>
      </div>

      {/* Live Bay Allocation Grid */}
      <div className="rounded-3xl glass-panel p-6 border border-white/10 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-amber-400" />
              <span>Live Service Bay Allocation</span>
            </h2>
            <p className="text-xs text-slate-400">
              Real-time lift occupancy and stage status across the shop floor
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCreateJob}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white self-start"
          >
            + Assign Vehicle to Bay
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {bayNames.map((bay) => {
            const occupant = activeJobs.find((j) => j.bay_number === bay);
            const stageCfg = occupant ? STAGE_CONFIG[occupant.status] : null;

            return (
              <div
                key={bay}
                onClick={() => occupant && onOpenJobInTracker(occupant.id)}
                className={`p-4 rounded-2xl border transition-all ${
                  occupant
                    ? 'bg-slate-900/80 border-indigo-500/35 hover:border-indigo-400 cursor-pointer'
                    : 'bg-slate-950/50 border-slate-800/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-bold text-white truncate">{bay}</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                      occupant
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    {occupant ? 'Occupied' : 'Available'}
                  </span>
                </div>

                {occupant ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-cyan-300">
                        {occupant.vehicle?.license_plate}
                      </span>
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-md"
                        style={{
                          backgroundColor: `${stageCfg?.color}20`,
                          color: stageCfg?.color,
                        }}
                      >
                        {stageCfg?.label}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-white">
                      {occupant.vehicle?.year} {occupant.vehicle?.make}{' '}
                      {occupant.vehicle?.model}
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1 border-t border-slate-800/80">
                      <span>Tech: {occupant.technician?.name || 'Unassigned'}</span>
                      <span className="text-indigo-400 font-semibold flex items-center gap-1">
                        Open <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-slate-500 py-4 text-center">
                    Bay clear and ready for next check-in
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Row: Pending Approvals Queue + Technician Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-3xl glass-panel p-6 border border-white/10 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>Pending Customer Approvals Queue</span>
            </h3>
            <span className="text-[11px] text-slate-400">
              {jobsWithPending.length} job(s) blocked
            </span>
          </div>

          {jobsWithPending.length === 0 ? (
            <div className="p-6 rounded-2xl bg-emerald-950/20 border border-emerald-500/20 text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>All active estimate items have been authorized or declined.</span>
            </div>
          ) : (
            <div className="space-y-3">
              {jobsWithPending.map((job) => {
                const pendingCount = (job.estimate_items || []).filter(
                  (i) => i.status === 'pending'
                ).length;
                return (
                  <div
                    key={job.id}
                    onClick={() => onOpenJobInTracker(job.id)}
                    className="p-3.5 rounded-2xl bg-slate-900/70 border border-amber-500/30 hover:border-amber-400 cursor-pointer flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">
                        {job.vehicle?.year} {job.vehicle?.make} {job.vehicle?.model}{' '}
                        <span className="font-mono text-cyan-400">
                          ({job.vehicle?.license_plate})
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Owner: {job.customer?.full_name} • {pendingCount} pending item(s)
                      </div>
                    </div>
                    <span className="text-xs font-bold text-amber-300 flex items-center gap-1 shrink-0">
                      Review <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-3xl glass-panel p-6 border border-white/10 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-400" />
              <span>Technician Transparency Leaderboard</span>
            </h3>
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <Activity className="w-3 h-3 text-emerald-400" />
              Live Ratings
            </span>
          </div>

          <div className="space-y-2.5">
            {[...technicians]
              .sort((a, b) => b.rating_avg - a.rating_avg)
              .map((tech) => {
                const assignedCount = activeJobs.filter(
                  (j) => j.technician_id === tech.id
                ).length;

                return (
                  <div
                    key={tech.id}
                    className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-300 shrink-0">
                        <Wrench className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {tech.name}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {tech.specialization}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold text-amber-400 flex items-center justify-end gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                        <span>{tech.rating_avg.toFixed(2)}</span>
                        <span className="text-[10px] text-slate-500 font-normal">
                          ({tech.rating_count})
                        </span>
                      </div>
                      <div className="text-[10px] text-cyan-400">
                        {assignedCount} active job(s)
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
}
