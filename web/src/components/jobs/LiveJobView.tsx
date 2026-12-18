'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Job, JobStatus, STAGE_CONFIG } from '@/types/database';
import { store } from '@/lib/supabase/client';
import { useAuth } from '@/context/auth-context';
import { 
  CheckCircle2, 
  Clock, 
  MapPin, 
  User, 
  Star, 
  Phone, 
  AlertCircle, 
  ChevronRight, 
  Wrench, 
  Activity, 
  Radio,
  Sparkles,
  ShieldCheck
} from 'lucide-react';

import { EstimateApprovalCard } from './EstimateApprovalCard';
import { VisualProofGallery } from '@/components/media/VisualProofGallery';
import { ServiceCompletionCard } from './ServiceCompletionCard';

interface LiveJobViewProps {
  initialJobId?: string;
  onOpenCreateJob: () => void;
  onOpenVault?: () => void;
}

const STAGES_ORDER: JobStatus[] = [
  'checked_in',
  'inspection',
  'awaiting_approval',
  'in_progress',
  'quality_check',
  'ready',
];

export function LiveJobView({ initialJobId, onOpenCreateJob, onOpenVault }: LiveJobViewProps) {
  const { role, user } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [activeJobId, setActiveJobId] = useState<string | null>(initialJobId || null);
  const [lastActionMessage, setLastActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (initialJobId) {
      setActiveJobId(initialJobId);
    }
  }, [initialJobId]);

  const refreshData = useCallback(() => {
    const allJobs = store.getJobs();
    setJobs(allJobs);
    if (allJobs.length > 0 && !activeJobId) {
      // For customer, prefer their active (non-completed) job; otherwise first job
      const customerJob =
        allJobs.find(j => j.customer_id === user?.id && j.status !== 'completed' && j.status !== 'cancelled') ||
        allJobs.find(j => j.customer_id === user?.id) ||
        allJobs[0];
      setActiveJobId(customerJob.id);
    }
  }, [activeJobId, user?.id]);

  // Load jobs and handle real-time sync
  useEffect(() => {
    refreshData();

    // Subscribe to real-time events for jobs, estimate_items, media, ratings, and job_events
    const unsubJobs = store.subscribe('jobs', () => refreshData());
    const unsubEvents = store.subscribe('job_events', () => refreshData());
    const unsubEstimates = store.subscribe('estimate_items', () => refreshData());
    const unsubMedia = store.subscribe('media', () => refreshData());
    const unsubRatings = store.subscribe('ratings', () => refreshData());

    return () => {
      unsubJobs();
      unsubEvents();
      unsubEstimates();
      unsubMedia();
      unsubRatings();
    };
  }, [refreshData]);

  const activeJob = jobs.find(j => j.id === activeJobId) || jobs[0];

  if (!activeJob) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center rounded-3xl glass-panel border border-white/10 max-w-lg mx-auto mt-12">
        <div className="p-4 rounded-2xl bg-indigo-500/10 text-indigo-400 mb-4">
          <Wrench className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-bold text-white mb-2">No Active Vehicle Service</h3>
        <p className="text-sm text-slate-400 mb-6">
          There are currently no active digital job cards in the system.
        </p>
        <button
          onClick={onOpenCreateJob}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all shadow-lg shadow-indigo-600/30"
        >
          <Sparkles className="w-4 h-4" />
          <span>Create Digital Job Card</span>
        </button>
      </div>
    );
  }

  const currentStageIndex =
    activeJob.status === 'completed'
      ? STAGES_ORDER.length
      : STAGES_ORDER.indexOf(activeJob.status);

  // Mechanic Quick Advance Handler
  const handleAdvanceStage = (targetStatus: JobStatus) => {
    setActionError(null);
    setLastActionMessage(null);

    const result = store.updateJobStatus(
      activeJob.id,
      targetStatus,
      undefined,
      user?.full_name || 'Technician'
    );

    if (!result.success) {
      setActionError(result.error || 'Failed to update stage');
    } else {
      setLastActionMessage(`Live status advanced to "${STAGE_CONFIG[targetStatus]?.label}"!`);
      setTimeout(() => setLastActionMessage(null), 4000);
    }
  };

  const handleBayChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    store.updateJobBay(activeJob.id, e.target.value, user?.full_name || 'Staff');
    setLastActionMessage(`Bay updated to "${e.target.value}"`);
    setTimeout(() => setLastActionMessage(null), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-16">
      {/* Real-time Status Alert / Toast */}
      {lastActionMessage && (
        <div className="fixed top-20 right-4 z-50 p-4 rounded-2xl bg-emerald-500/90 text-white text-xs font-semibold shadow-2xl backdrop-blur-md flex items-center gap-2.5 border border-emerald-400/30 animate-in slide-in-from-top-2">
          <Radio className="w-4 h-4 animate-pulse text-white" />
          <span>{lastActionMessage}</span>
        </div>
      )}

      {actionError && (
        <div className="p-4 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs flex items-center justify-between gap-3 animate-shake">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span className="font-semibold">{actionError}</span>
          </div>
          <button 
            onClick={() => setActionError(null)} 
            className="text-xs underline text-rose-300 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Vehicle Job Selector Tabs (if multiple jobs) */}
      {jobs.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {jobs.map((j) => (
            <button
              key={j.id}
              onClick={() => setActiveJobId(j.id)}
              className={`flex-shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                activeJob.id === j.id
                  ? 'bg-indigo-600/20 border-indigo-500/40 text-white shadow-md shadow-indigo-600/20'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="font-mono font-bold text-cyan-400">{j.vehicle?.license_plate || j.job_number}</span>
              <span className="text-[11px] text-slate-400 truncate max-w-[120px]">
                {j.vehicle?.make} {j.vehicle?.model}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* HERO CARD: Vehicle & Current Bay Overview */}
      <div className="relative overflow-hidden rounded-3xl glass-panel p-6 border border-white/10 shadow-2xl">
        {/* Background Ambient Glow */}
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          {/* Vehicle Info */}
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="px-3 py-1 rounded-full text-xs font-mono font-black tracking-wider bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                {activeJob.vehicle?.license_plate || 'REG-PENDING'}
              </span>
              <span className="text-xs text-slate-400 font-mono">Job #{activeJob.job_number}</span>
              <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                Live Tracking Active
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {activeJob.vehicle?.year} {activeJob.vehicle?.make} {activeJob.vehicle?.model}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 flex items-center gap-2">
              <span>{activeJob.garage?.name || 'Apex Auto Hub'}</span>
              <span>•</span>
              <span className="text-slate-300 font-medium">Customer: {activeJob.customer?.full_name}</span>
            </p>
          </div>

          {/* Bay Card */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-slate-900/80 p-4 rounded-2xl border border-slate-800">
            <div className="p-3 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/20">
              <MapPin className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">Assigned Bay</div>
              <div className="text-sm font-bold text-white">{activeJob.bay_number}</div>
              <div className="text-[11px] text-emerald-400 flex items-center gap-1 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                <span>Active on Floor</span>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Reported Concern */}
        {activeJob.customer_concern && (
          <div className="mt-5 pt-4 border-t border-slate-800/80 text-xs text-slate-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-200">Owner Reported Symptom: </span>
              <span className="text-slate-400">&quot;{activeJob.customer_concern}&quot;</span>
            </div>
          </div>
        )}
      </div>

      {/* STAGE STEPPER (Real-Time 6-Stage Progress Indicator) */}
      <div className="rounded-3xl glass-panel p-6 border border-white/10 space-y-6 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-indigo-400" />
              <span>Real-Time Service Progress</span>
            </h2>
            <p className="text-xs text-slate-400">Updated automatically via Supabase Realtime</p>
          </div>
          <span 
            className="px-3 py-1 rounded-xl text-xs font-bold border"
            style={{ 
              backgroundColor: `${STAGE_CONFIG[activeJob.status]?.color}15`, 
              borderColor: `${STAGE_CONFIG[activeJob.status]?.color}40`,
              color: STAGE_CONFIG[activeJob.status]?.color 
            }}
          >
            {STAGE_CONFIG[activeJob.status]?.label}
          </span>
        </div>

        {/* Mobile-Friendly Stepper Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
          {STAGES_ORDER.map((stageKey, idx) => {
            const config = STAGE_CONFIG[stageKey];
            const isCompleted = currentStageIndex > idx;
            const isCurrent = currentStageIndex === idx;

            return (
              <div
                key={stageKey}
                className={`relative p-3 rounded-2xl border transition-all flex flex-col justify-between ${
                  isCurrent
                    ? 'bg-indigo-600/20 border-indigo-500 shadow-lg shadow-indigo-600/20 scale-[1.02]'
                    : isCompleted
                    ? 'bg-slate-900/60 border-emerald-500/30 text-emerald-400'
                    : 'bg-slate-900/30 border-slate-800 text-slate-500'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    isCurrent 
                      ? 'bg-indigo-500 text-white' 
                      : isCompleted 
                      ? 'bg-emerald-500/20 text-emerald-300' 
                      : 'bg-slate-800 text-slate-500'
                  }`}>
                    0{idx + 1}
                  </span>
                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : isCurrent ? (
                    <span className="flex h-2.5 w-2.5 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-indigo-500"></span>
                    </span>
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-slate-600" />
                  )}
                </div>

                <div>
                  <div className={`text-xs font-bold leading-snug ${isCurrent ? 'text-white' : isCompleted ? 'text-slate-200' : 'text-slate-500'}`}>
                    {config.label}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1 line-clamp-2">
                    {config.description}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Mechanic's Live Notes on Current Stage */}
        {activeJob.current_stage_notes && (
          <div className="p-4 rounded-2xl bg-indigo-950/40 border border-indigo-800/40 text-xs">
            <div className="flex items-center gap-1.5 text-indigo-300 font-semibold mb-1">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>Technician Stage Report:</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              {activeJob.current_stage_notes}
            </p>
          </div>
        )}
      </div>

      {/* ASSIGNED TECHNICIAN & SHOP OVERVIEW */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 rounded-3xl glass-panel p-6 border border-white/10 space-y-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-indigo-400" />
            <span>Assigned Technician</span>
          </div>

          <div className="flex items-center gap-3.5">
            <img
              src={activeJob.technician?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256'}
              alt={activeJob.technician?.name || 'Technician'}
              className="w-14 h-14 rounded-2xl object-cover border-2 border-indigo-500/40 shadow-lg shadow-indigo-500/20"
            />
            <div>
              <h3 className="text-sm font-bold text-white">{activeJob.technician?.name || 'Assigned Master Tech'}</h3>
              <p className="text-xs text-indigo-300 font-medium">{activeJob.technician?.specialization}</p>
              <div className="flex items-center gap-1.5 mt-1 text-xs text-amber-400 font-semibold">
                <Star className="w-3.5 h-3.5 fill-amber-400" />
                <span>{activeJob.technician?.rating_avg?.toFixed(2) || '4.95'}</span>
                <span className="text-[11px] text-slate-400 font-normal">
                  ({activeJob.technician?.rating_count || 87} reviews)
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1 text-emerald-400 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              ASE Certified Master
            </span>
            {activeJob.technician?.phone && (
              <a
                href={`tel:${activeJob.technician.phone}`}
                className="flex items-center gap-1 text-slate-400 hover:text-white transition-colors"
              >
                <Phone className="w-3 h-3" />
                <span>{activeJob.technician.phone}</span>
              </a>
            )}
          </div>
        </div>

        {/* SHOP TRANSPARENCY & FLOOR METRICS */}
        <div className="md:col-span-2 rounded-3xl glass-panel p-6 border border-white/10 space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Service Transparency Guarantee</span>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2.5 py-1 rounded-lg border border-emerald-800/50">
                100% Pre-Approval Enforced
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-3">
              At {activeJob.garage?.name || 'Apex Auto Hub'}, no surprise costs are ever billed. All inspection findings, parts costs, and labor rates must be individually authorized by the customer before repair begins.
            </p>

            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="p-3 rounded-2xl bg-slate-900/60 border border-slate-800 text-center">
                <div className="text-[10px] text-slate-400">Shop Bays</div>
                <div className="text-sm font-bold text-white mt-0.5">{activeJob.garage?.total_bays || 6} Lifts</div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-900/60 border border-slate-800 text-center">
                <div className="text-[10px] text-slate-400">Shop Rating</div>
                <div className="text-sm font-bold text-amber-400 mt-0.5">★ {activeJob.garage?.rating_avg || 4.9}</div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-900/60 border border-slate-800 text-center">
                <div className="text-[10px] text-slate-400">Guarantee</div>
                <div className="text-sm font-bold text-cyan-400 mt-0.5">Zero Surprises</div>
              </div>
            </div>
          </div>

          <div className="pt-2 text-xs text-slate-400 flex items-center justify-between">
            <span>Server trigger blocks repairs while items are pending</span>
            <span className="text-indigo-400 font-semibold flex items-center gap-1">
              Review and authorize estimate line items below <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>
      </div>

      {/* PHASE 2: INTERACTIVE PRE-WORK ESTIMATE APPROVAL COMPONENT */}
      <EstimateApprovalCard job={activeJob} onJobUpdated={refreshData} />

      {/* PHASE 3: VISUAL PROOF & ANNOTATION GALLERY */}
      <VisualProofGallery job={activeJob} />

      {/* PHASE 4: DIGITAL SERVICE RECEIPT, RATING & HISTORY VAULT ARCHIVAL */}
      <ServiceCompletionCard
        job={activeJob}
        onJobUpdated={refreshData}
        onOpenVault={onOpenVault}
      />

      {/* MECHANIC / ADMIN LIVE SIMULATOR CONTROL BAR */}
      {role !== 'customer' && (
        <div className="rounded-3xl p-6 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border-2 border-indigo-500/40 shadow-2xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
                <Wrench className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Technician Live Control Panel</h3>
                <p className="text-xs text-slate-400">Advance stages to observe instant customer live sync</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-[11px] text-slate-400">Move Bay:</label>
              <select
                value={activeJob.bay_number}
                onChange={handleBayChange}
                className="px-2.5 py-1 text-xs rounded-lg bg-slate-800 border border-slate-700 text-white focus:outline-none"
              >
                <option value="Bay 1 (Quick Lube & Tire)">Bay 1 (Quick Lube)</option>
                <option value="Bay 2 (Diagnostic Lift)">Bay 2 (Diagnostic Lift)</option>
                <option value="Bay 3 (Hydraulic Lift)">Bay 3 (Hydraulic Lift)</option>
                <option value="Bay 4 (EV & Hybrid Specialist)">Bay 4 (EV Specialist)</option>
                <option value="Bay 5 (Alignment Rig)">Bay 5 (Alignment Rig)</option>
              </select>
            </div>
          </div>

          {/* Quick Stage Buttons */}
          <div className="flex flex-wrap gap-2 pt-2">
            {STAGES_ORDER.map((stageKey) => {
              const config = STAGE_CONFIG[stageKey];
              const isCurrent = activeJob.status === stageKey;

              return (
                <button
                  key={stageKey}
                  onClick={() => handleAdvanceStage(stageKey)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    isCurrent
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                      : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700'
                  }`}
                >
                  <span>{config.label}</span>
                  {isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
                </button>
              );
            })}
            <button
              onClick={() => handleAdvanceStage('completed')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeJob.status === 'completed'
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                  : 'bg-emerald-950/60 text-emerald-300 hover:bg-emerald-900/80 border border-emerald-700/50'
              }`}
            >
              <span>Complete &amp; Archive</span>
              {activeJob.status === 'completed' && (
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              )}
            </button>
          </div>

          <div className="text-[11px] text-slate-400 flex items-center gap-1.5 pt-1">
            <AlertCircle className="w-3.5 h-3.5 text-indigo-400" />
            <span>
              Tip: Attempting to advance to <strong>&quot;Repair In Progress&quot;</strong> with pending estimate items triggers the server-side constraint rule!
            </span>
          </div>
        </div>
      )}

      {/* LIVE ACTIVITY FEED (JOB EVENTS) */}
      <div className="rounded-3xl glass-panel p-6 border border-white/10 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
            <h3 className="text-sm font-bold text-white">Live Activity Feed</h3>
          </div>
          <span className="text-[11px] text-slate-400 font-mono">
            {activeJob.events?.length || 0} Events Recorded
          </span>
        </div>

        <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-800">
          {activeJob.events && activeJob.events.length > 0 ? (
            activeJob.events.map((event, i) => (
              <div key={event.id} className="relative flex items-start gap-4 group">
                {/* Timeline Dot */}
                <span className={`absolute -left-6 top-1.5 w-3.5 h-3.5 rounded-full border-2 border-slate-900 ${
                  i === 0 ? 'bg-indigo-400 ring-4 ring-indigo-500/20' : 'bg-slate-600'
                }`} />

                <div className="flex-1 p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800/80">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">{event.title}</span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(event.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  {event.description && (
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      {event.description}
                    </p>
                  )}
                  {event.actor_name && (
                    <div className="mt-2 text-[10px] text-slate-400 flex items-center gap-1">
                      <span>Logged by:</span>
                      <span className="text-slate-300 font-medium">{event.actor_name}</span>
                    </div>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="text-xs text-slate-500">No activity logged yet.</div>
          )}
        </div>
      </div>
    </div>
  );
}
