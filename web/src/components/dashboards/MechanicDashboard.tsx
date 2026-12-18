'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  ClipboardCheck,
  LayoutGrid,
  LogOut,
  Plus,
  ShieldCheck,
  Star,
  User as UserIcon,
  Wrench,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { store } from '@/lib/supabase/client';
import { Job, ServiceBay, STAGE_CONFIG, Technician } from '@/types/database';
import { Navbar } from '@/components/navigation/Navbar';
import { LiveJobView } from '@/components/jobs/LiveJobView';
import { CreateJobModal } from '@/components/jobs/CreateJobModal';

type MechanicTab = 'assigned' | 'inspection' | 'bays' | 'completed' | 'profile';

export function MechanicDashboard() {
  const router = useRouter();
  const { user, signOut, refreshProfile } = useAuth();

  const [activeTab, setActiveTab] = useState<MechanicTab>('assigned');
  const [selectedJobId, setSelectedJobId] = useState<string | undefined>(undefined);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const [jobs, setJobs] = useState<Job[]>([]);
  const [bays, setBays] = useState<ServiceBay[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);

  const [profName, setProfName] = useState(user?.full_name || '');
  const [profPhone, setProfPhone] = useState(user?.phone || '');
  const [profExp, setProfExp] = useState(user?.experience || '');
  const [profSpec, setProfSpec] = useState(user?.specialization || '');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const refreshData = useCallback(() => {
    setJobs(store.getJobs());
    setBays(store.getServiceBays());
    setTechnicians(store.getTechnicians());
  }, []);

  useEffect(() => {
    refreshData();
    const unsubs = [
      store.subscribe('jobs', refreshData),
      store.subscribe('estimate_items', refreshData),
      store.subscribe('media', refreshData),
      store.subscribe('service_bays', refreshData),
      store.subscribe('technicians', refreshData),
    ];
    return () => unsubs.forEach((u) => u());
  }, [refreshData]);

  useEffect(() => {
    if (user) {
      setProfName(user.full_name || '');
      setProfPhone(user.phone || '');
      setProfExp(user.experience || '');
      setProfSpec(user.specialization || '');
    }
  }, [user]);

  if (!user) return null;

  const myTechRecord = technicians.find((t) => t.profile_id === user.id);
  const assignedJobs = jobs.filter(
    (j) =>
      j.status !== 'completed' &&
      j.status !== 'cancelled' &&
      (!myTechRecord || j.technician_id === myTechRecord.id || !j.technician_id)
  );
  const activeShopJobs = jobs.filter((j) => j.status !== 'completed' && j.status !== 'cancelled');
  const completedJobs = jobs.filter((j) => j.status === 'completed' || j.status === 'ready');

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await store.updateProfileRecord(user.id, {
      full_name: profName.trim(),
      phone: profPhone.trim(),
      experience: profExp.trim(),
      specialization: profSpec.trim(),
    });
    if (res.success) {
      await refreshProfile();
      setProfileMsg('Technician profile updated.');
    } else {
      setProfileMsg(res.error || 'Failed to update profile.');
    }
    setTimeout(() => setProfileMsg(null), 4000);
  };

  const TABS: Array<{ id: MechanicTab; label: string; icon: React.ReactNode; count?: number }> = [
    { id: 'assigned', label: 'Assigned Jobs', icon: <Wrench className="w-4 h-4" />, count: assignedJobs.length },
    { id: 'inspection', label: 'Inspection, Media & Estimates', icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'bays', label: 'Service Bay Information', icon: <LayoutGrid className="w-4 h-4" />, count: bays.length },
    { id: 'completed', label: 'Completed Jobs', icon: <CheckCircle2 className="w-4 h-4" />, count: completedJobs.length },
    { id: 'profile', label: 'Profile', icon: <UserIcon className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900">
      <Navbar onOpenCreateJob={() => setIsCreateModalOpen(true)} />

      <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 text-white px-4 py-2.5 text-xs shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-100" />
            <span className="font-bold text-white">Mechanic Workspace</span>
            <span className="text-blue-100">
              • {user.full_name} {myTechRecord ? `(${myTechRecord.specialization})` : ''}
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-blue-100">
            <span className="px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-white font-bold">
              Approved Technician
            </span>
            <span>{activeShopJobs.length} Active Shop Job(s)</span>
          </div>
        </div>
      </div>

      <main className="ss-royal-surface flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-blue-100 pb-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  activeTab === t.id
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-700 text-white shadow-md shadow-blue-600/20'
                    : 'bg-white text-slate-600 hover:text-blue-700 border border-blue-100 hover:border-blue-300'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
                {t.count !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                      activeTab === t.id ? 'bg-white/25 text-white' : 'bg-blue-50 text-blue-700'
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Digital Job Card</span>
          </button>
        </div>

        {/* TAB: ASSIGNED JOBS */}
        {activeTab === 'assigned' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-white">Assigned &amp; Intake Digital Job Cards</h2>
            {activeShopJobs.length === 0 ? (
              <div className="p-8 rounded-2xl glass-panel border border-white/10 text-center text-xs text-slate-400">
                No active jobs assigned right now. Click &ldquo;Create Digital Job Card&rdquo; or wait for Admin assignment.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeShopJobs.map((j) => {
                  const pendingEst = (j.estimate_items || []).filter((i) => i.status === 'pending').length;
                  const approvedEst = (j.estimate_items || []).filter((i) => i.status === 'approved').length;
                  return (
                    <div
                      key={j.id}
                      onClick={() => {
                        setSelectedJobId(j.id);
                        setActiveTab('inspection');
                      }}
                      className="p-5 rounded-2xl glass-panel border border-white/10 hover:border-indigo-400/50 cursor-pointer transition-all space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-cyan-300">{j.job_number}</span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-200 border border-indigo-400/30">
                          {STAGE_CONFIG[j.status]?.label}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-white">
                          {j.vehicle ? `${j.vehicle.year} ${j.vehicle.make} ${j.vehicle.model}` : 'Vehicle'}
                        </h3>
                        <p className="text-xs text-slate-400">
                          Plate: {j.vehicle?.license_plate} • {j.bay_number} • Customer: {j.customer?.full_name || 'Owner'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="px-2 py-0.5 rounded bg-slate-950 border border-white/10 text-slate-300">
                          Media: {(j.media || []).length}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                          Approved Estimates: {approvedEst}
                        </span>
                        {pendingEst > 0 && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold">
                            Pending Customer Approval: {pendingEst}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB: INSPECTION, MEDIA UPLOAD (PHOTO/VIDEO), COST ESTIMATES & PROGRESS */}
        {activeTab === 'inspection' && (
          <div className="space-y-4">
            {jobs.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {jobs.map((j) => (
                  <button
                    key={j.id}
                    type="button"
                    onClick={() => setSelectedJobId(j.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border shrink-0 ${
                      (selectedJobId || jobs[0]?.id) === j.id
                        ? 'bg-indigo-600/30 border-indigo-400 text-white'
                        : 'bg-slate-900 border-white/10 text-slate-400'
                    }`}
                  >
                    {j.job_number} — {j.vehicle?.license_plate || 'Vehicle'}
                  </button>
                ))}
              </div>
            )}
            <LiveJobView
              initialJobId={selectedJobId || jobs[0]?.id}
              onOpenCreateJob={() => setIsCreateModalOpen(true)}
            />
          </div>
        )}

        {/* TAB: SERVICE BAY INFORMATION */}
        {activeTab === 'bays' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <LayoutGrid className="w-5 h-5 text-indigo-400" />
              <span>Service Bay Telemetry ({bays.length} Bays)</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {bays.map((bay) => {
                const jobInBay = activeShopJobs.find((j) => j.bay_number === bay.bay_name);
                return (
                  <div
                    key={bay.id}
                    className="p-5 rounded-2xl glass-panel border border-white/10 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-white">{bay.bay_name}</span>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                          jobInBay || bay.status === 'occupied'
                            ? 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30'
                            : bay.status === 'maintenance'
                            ? 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                            : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                        }`}
                      >
                        {jobInBay ? 'occupied' : bay.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">Type: {bay.bay_type}</p>
                    {jobInBay ? (
                      <div className="p-3 rounded-xl bg-slate-950/70 border border-white/10 text-xs space-y-1">
                        <div className="font-mono text-cyan-300 font-bold">{jobInBay.job_number}</div>
                        <div className="text-white">
                          {jobInBay.vehicle?.make} {jobInBay.vehicle?.model} ({jobInBay.vehicle?.license_plate})
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500">Bay currently clear</div>
                    )}
                    <div className="flex gap-2 pt-1">
                      {(['available', 'occupied', 'maintenance'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => store.updateServiceBayStatus(bay.id, st)}
                          className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold uppercase border ${
                            bay.status === st
                              ? 'bg-indigo-600 text-white border-indigo-400'
                              : 'bg-slate-950 text-slate-400 border-white/10 hover:text-white'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB: COMPLETED JOBS */}
        {activeTab === 'completed' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-white">Completed &amp; Ready Jobs ({completedJobs.length})</h2>
            {completedJobs.length === 0 ? (
              <div className="p-8 rounded-2xl glass-panel border border-white/10 text-center text-xs text-slate-400">
                No completed jobs yet.
              </div>
            ) : (
              <div className="space-y-3">
                {completedJobs.map((j) => (
                  <div
                    key={j.id}
                    className="p-5 rounded-2xl glass-panel border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-cyan-300 font-bold">{j.job_number}</span>
                        <span className="text-sm font-bold text-white">
                          {j.vehicle?.year} {j.vehicle?.make} {j.vehicle?.model}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Total Approved: ${(j.total_actual || j.total_estimate).toFixed(2)} • Stage:{' '}
                        {STAGE_CONFIG[j.status]?.label}
                      </p>
                      {j.rating && (
                        <p className="text-xs text-amber-300 flex items-center gap-1 mt-1">
                          <Star className="w-3.5 h-3.5 fill-amber-400" />
                          <span>
                            {j.rating.score}/5 — {j.rating.comment || 'Verified review'}
                          </span>
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedJobId(j.id);
                        setActiveTab('inspection');
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-white/10"
                    >
                      Inspect Record
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: PROFILE */}
        {activeTab === 'profile' && (
          <div className="max-w-xl mx-auto p-6 sm:p-8 rounded-3xl glass-panel border border-white/10 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Mechanic Profile</h2>
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  router.push('/');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-600/20 hover:bg-rose-600/30 text-rose-200 border border-rose-500/30"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
            {profileMsg && (
              <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-200">
                {profileMsg}
              </div>
            )}
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Email</label>
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Phone</label>
                  <input
                    type="text"
                    value={profPhone}
                    onChange={(e) => setProfPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Experience</label>
                  <input
                    type="text"
                    value={profExp}
                    onChange={(e) => setProfExp(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Specialization</label>
                <input
                  type="text"
                  value={profSpec}
                  onChange={(e) => setProfSpec(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-500 to-purple-600 text-white"
              >
                Save Mechanic Profile
              </button>
            </form>
          </div>
        )}
      </main>

      <CreateJobModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onJobCreated={(jobId) => {
          setSelectedJobId(jobId);
          setActiveTab('inspection');
        }}
      />
    </div>
  );
}
