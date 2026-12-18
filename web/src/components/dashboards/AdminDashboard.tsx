'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Database,
  Download,
  LayoutDashboard,
  LayoutGrid,
  Plus,
  ShieldCheck,
  Star,
  UserCheck,
  Users,
  Wrench,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { store } from '@/lib/supabase/client';
import {
  Garage,
  Job,
  PaymentRecord,
  Profile,
  Rating,
  ServiceBay,
  STAGE_CONFIG,
  Technician,
  Vehicle,
} from '@/types/database';
import { Navbar } from '@/components/navigation/Navbar';
import { ShopFloorDashboard } from '@/components/shop/ShopFloorDashboard';
import { LiveJobView } from '@/components/jobs/LiveJobView';
import { CreateJobModal } from '@/components/jobs/CreateJobModal';
import { CloudReadinessPanel } from '@/components/schema/CloudReadinessPanel';

type AdminTab =
  | 'overview'
  | 'mechanics'
  | 'customers'
  | 'assign'
  | 'centers'
  | 'payments'
  | 'ratings'
  | 'database';

export function AdminDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [selectedJobId, setSelectedJobId] = useState<string | undefined>(undefined);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [garages, setGarages] = useState<Garage[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [bays, setBays] = useState<ServiceBay[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Add Service Center state
  const [garageName, setGarageName] = useState('');
  const [garageAddr, setGarageAddr] = useState('');
  const [garagePhone, setGaragePhone] = useState('');
  const [garageEmail, setGarageEmail] = useState('');

  // Add Service Bay state
  const [bayGarageId, setBayGarageId] = useState('');
  const [bayName, setBayName] = useState('');
  const [bayType, setBayType] = useState('General Service');

  // Job Assignment Draft state
  const [assignDrafts, setAssignDrafts] = useState<Record<string, { techId: string; bay: string }>>({});

  const refreshAll = useCallback(() => {
    const profs = store.getProfiles();
    const techs = store.getTechnicians();
    const gList = store.getGarages();
    const vList = store.getVehicles();
    const jList = store.getJobs();
    const bList = store.getServiceBays();
    const pList = store.getPayments();
    const rList = store.getRatings();

    setProfiles(profs);
    setTechnicians(techs);
    setGarages(gList);
    setVehicles(vList);
    setJobs(jList);
    setBays(bList);
    setPayments(pList);
    setRatings(rList);

    if (!bayGarageId && gList.length > 0) setBayGarageId(gList[0].id);

    setAssignDrafts((prev) => {
      const next = { ...prev };
      jList.forEach((j) => {
        if (!next[j.id]) {
          next[j.id] = { techId: j.technician_id || '', bay: j.bay_number };
        }
      });
      return next;
    });
  }, [bayGarageId]);

  useEffect(() => {
    refreshAll();
    const unsubs = [
      store.subscribe('profiles', refreshAll),
      store.subscribe('technicians', refreshAll),
      store.subscribe('garages', refreshAll),
      store.subscribe('vehicles', refreshAll),
      store.subscribe('jobs', refreshAll),
      store.subscribe('service_bays', refreshAll),
      store.subscribe('payments', refreshAll),
      store.subscribe('ratings', refreshAll),
    ];
    return () => unsubs.forEach((u) => u());
  }, [refreshAll]);

  if (!user) return null;

  const customers = profiles.filter((p) => p.role === 'customer');
  const mechanicProfiles = profiles.filter((p) => p.role === 'mechanic');
  const pendingMechanics = mechanicProfiles.filter((m) => m.approval_status === 'pending');
  const activeJobs = jobs.filter((j) => j.status !== 'completed' && j.status !== 'cancelled');
  const totalRevenue = payments.reduce((sum, p) => sum + (p.status === 'paid' ? Number(p.amount) : 0), 0);

  const notifyAction = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(null), 4000);
  };

  const handleMechanicDecision = async (profileId: string, status: 'approved' | 'rejected') => {
    const res = await store.approveOrRejectMechanic(profileId, status, garages[0]?.id);
    if (res.success) {
      notifyAction(
        status === 'approved'
          ? 'Mechanic account approved and added to active technicians roster.'
          : 'Mechanic application declined.'
      );
    } else {
      notifyAction(res.error || 'Action failed');
    }
  };

  const handleSaveAssignment = async (jobId: string) => {
    const draft = assignDrafts[jobId];
    if (!draft) return;
    const res = await store.assignJobMechanicAndBay(jobId, draft.techId, draft.bay, user.full_name);
    notifyAction(res.success ? 'Technician and bay assigned.' : res.error || 'Assignment failed');
  };

  const handleCreateGarage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!garageName.trim() || !garageAddr.trim() || !garagePhone.trim()) return;
    const res = await store.createGarageRecord({
      name: garageName,
      address: garageAddr,
      phone: garagePhone,
      email: garageEmail,
    });
    if (res.success) {
      setGarageName('');
      setGarageAddr('');
      setGaragePhone('');
      setGarageEmail('');
      notifyAction('Service center added.');
    }
  };

  const handleAddBay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bayGarageId || !bayName.trim()) return;
    store.addServiceBay({ garage_id: bayGarageId, bay_name: bayName, bay_type: bayType });
    setBayName('');
    notifyAction('Service bay added.');
  };

  const exportRevenueCsv = () => {
    const rows = [
      ['Transaction Ref', 'Job ID', 'Amount', 'Method', 'Status', 'Date'],
      ...payments.map((p) => [
        p.transaction_ref,
        p.job_id,
        String(p.amount),
        p.method,
        p.status,
        p.created_at,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `servicesync-payments-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const TABS: Array<{ id: AdminTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'overview', label: 'Shop Floor & Active Jobs', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'mechanics', label: 'Mechanics & Approvals', icon: <UserCheck className="w-4 h-4" />, badge: pendingMechanics.length || undefined },
    { id: 'customers', label: 'Manage Customers', icon: <Users className="w-4 h-4" /> },
    { id: 'assign', label: 'Assign Mechanics', icon: <Wrench className="w-4 h-4" /> },
    { id: 'centers', label: 'Centers & Bays', icon: <LayoutGrid className="w-4 h-4" /> },
    { id: 'payments', label: 'Payments & Reports', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'ratings', label: 'Technician Ratings', icon: <Star className="w-4 h-4" /> },
    { id: 'database', label: 'Database Management', icon: <Database className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900">
      <Navbar onOpenCreateJob={() => setIsCreateModalOpen(true)} />

      <div className="bg-gradient-to-r from-blue-800 via-blue-700 to-blue-900 text-white px-4 py-2.5 text-xs shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-100" />
            <span className="font-bold text-white">Service Center Admin Dashboard</span>
            <span className="text-blue-100">• Manager: {user.full_name}</span>
          </div>
          {pendingMechanics.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab('mechanics')}
              className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-bold text-[11px]"
            >
              {pendingMechanics.length} Pending Mechanic Approval(s)
            </button>
          )}
        </div>
      </div>

      <main className="ss-royal-surface flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Top 4 Admin KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl glass-panel border border-blue-100">
            <div className="text-[11px] uppercase font-semibold text-slate-500">Total Customers</div>
            <div className="text-2xl font-mono font-extrabold text-blue-900 mt-1">{customers.length}</div>
          </div>
          <div className="p-4 rounded-2xl glass-panel border border-blue-100">
            <div className="text-[11px] uppercase font-semibold text-slate-500">Total Mechanics</div>
            <div className="text-2xl font-mono font-extrabold text-blue-900 mt-1">
              {mechanicProfiles.length}
              {pendingMechanics.length > 0 && (
                <span className="text-xs font-sans text-amber-600 ml-2">
                  ({pendingMechanics.length} pending)
                </span>
              )}
            </div>
          </div>
          <div className="p-4 rounded-2xl glass-panel border border-blue-100">
            <div className="text-[11px] uppercase font-semibold text-slate-500">Service Centers</div>
            <div className="text-2xl font-mono font-extrabold text-blue-900 mt-1">{garages.length}</div>
          </div>
          <div className="p-4 rounded-2xl glass-panel border border-blue-100">
            <div className="text-[11px] uppercase font-semibold text-slate-500">Active Service Jobs</div>
            <div className="text-2xl font-mono font-extrabold text-blue-700 mt-1">{activeJobs.length}</div>
          </div>
        </div>

        {statusBanner && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{statusBanner}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-blue-100">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === t.id
                  ? 'bg-gradient-to-r from-blue-700 to-blue-800 text-white shadow-md shadow-blue-700/20'
                  : 'bg-white text-slate-600 hover:text-blue-700 border border-blue-100 hover:border-blue-300'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
              {t.badge !== undefined && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-400 text-slate-950 font-extrabold">
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* TAB: OVERVIEW + SHOP FLOOR + ACTIVE JOBS */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <ShopFloorDashboard
              onOpenJobInTracker={(jobId) => setSelectedJobId(jobId)}
              onOpenCreateJob={() => setIsCreateModalOpen(true)}
            />
            {jobs.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-white">Inspect Digital Job Card</h3>
                <LiveJobView
                  initialJobId={selectedJobId || jobs[0]?.id}
                  onOpenCreateJob={() => setIsCreateModalOpen(true)}
                />
              </div>
            )}
          </div>
        )}

        {/* TAB: APPROVE MECHANIC ACCOUNTS & MANAGE MECHANICS */}
        {activeTab === 'mechanics' && (
          <div className="space-y-6">
            <div className="space-y-3">
              <h2 className="text-base font-bold text-white">
                Pending Mechanic Account Approvals ({pendingMechanics.length})
              </h2>
              {pendingMechanics.length === 0 ? (
                <div className="p-6 rounded-2xl glass-panel border border-white/10 text-xs text-slate-400">
                  No pending mechanic applications right now.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {pendingMechanics.map((m) => (
                    <div
                      key={m.id}
                      className="p-5 rounded-2xl glass-panel border border-amber-500/30 space-y-3"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="text-sm font-bold text-white">{m.full_name}</div>
                          <div className="text-xs text-slate-400">
                            {m.email} • {m.phone || 'No phone'}
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-500/20 text-amber-300 border border-amber-400/30">
                          Pending
                        </span>
                      </div>
                      <div className="text-xs text-slate-300 space-y-1">
                        <div>Experience: {m.experience || 'Not specified'}</div>
                        <div>Specialization: {m.specialization || 'General Service'}</div>
                        <div>Service Center: {m.service_center_details || 'Default Center'}</div>
                      </div>
                      <div className="flex gap-2.5 pt-2">
                        <button
                          type="button"
                          onClick={() => void handleMechanicDecision(m.id, 'approved')}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve Mechanic</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleMechanicDecision(m.id, 'rejected')}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <h2 className="text-base font-bold text-white">
                Mechanic Roster &amp; Account Status ({mechanicProfiles.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {mechanicProfiles.map((m) => (
                  <div key={m.id} className="p-4 rounded-2xl glass-panel border border-white/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-white">{m.full_name}</span>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                          m.approval_status === 'approved'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                            : m.approval_status === 'rejected'
                            ? 'bg-rose-500/15 text-rose-300 border-rose-400/30'
                            : 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                        }`}
                      >
                        {m.approval_status || 'approved'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">{m.email}</div>
                    <div className="text-xs text-indigo-300">{m.specialization || 'General Service'}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB: MANAGE CUSTOMERS */}
        {activeTab === 'customers' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-white">Registered Customers ({customers.length})</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {customers.map((c) => {
                const cVeh = vehicles.filter((v) => v.customer_id === c.id);
                const cJobs = jobs.filter((j) => j.customer_id === c.id);
                return (
                  <div key={c.id} className="p-5 rounded-2xl glass-panel border border-white/10 space-y-2">
                    <div className="text-sm font-bold text-white">{c.full_name}</div>
                    <div className="text-xs text-slate-400">{c.email}</div>
                    {c.phone && <div className="text-xs text-slate-400">{c.phone}</div>}
                    {c.address && <div className="text-[11px] text-slate-500">{c.address}</div>}
                    <div className="flex gap-2 pt-2 text-[11px]">
                      <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-400/30">
                        {cVeh.length} Vehicle(s)
                      </span>
                      <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-400/30">
                        {cJobs.length} Job(s)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB: ASSIGN MECHANICS */}
        {activeTab === 'assign' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-white">Assign Mechanics &amp; Service Bays</h2>
            <div className="space-y-3">
              {jobs.map((j) => {
                const draft = assignDrafts[j.id] || { techId: j.technician_id || '', bay: j.bay_number };
                return (
                  <div
                    key={j.id}
                    className="p-5 rounded-2xl glass-panel border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-cyan-300">{j.job_number}</span>
                        <span className="text-sm font-bold text-white">
                          {j.vehicle ? `${j.vehicle.make} ${j.vehicle.model} (${j.vehicle.license_plate})` : 'Vehicle'}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {STAGE_CONFIG[j.status]?.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Customer: {j.customer?.full_name || 'Owner'} • {j.customer_concern || 'Standard service'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <select
                        value={draft.techId}
                        onChange={(e) =>
                          setAssignDrafts((prev) => ({
                            ...prev,
                            [j.id]: { ...draft, techId: e.target.value },
                          }))
                        }
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      >
                        <option value="">-- Unassigned --</option>
                        {technicians.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({t.specialization})
                          </option>
                        ))}
                      </select>

                      <select
                        value={draft.bay}
                        onChange={(e) =>
                          setAssignDrafts((prev) => ({
                            ...prev,
                            [j.id]: { ...draft, bay: e.target.value },
                          }))
                        }
                        className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      >
                        <option value={j.bay_number}>{j.bay_number}</option>
                        {bays.map((b) => (
                          <option key={b.id} value={b.bay_name}>
                            {b.bay_name}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => void handleSaveAssignment(j.id)}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white"
                      >
                        Save Assignment
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB: SERVICE CENTERS & MANAGE SERVICE BAYS */}
        {activeTab === 'centers' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-purple-400" />
                <span>Service Centers ({garages.length})</span>
              </h2>
              <div className="space-y-3">
                {garages.map((g) => (
                  <div key={g.id} className="p-4 rounded-2xl glass-panel border border-white/10">
                    <div className="text-sm font-bold text-white">{g.name}</div>
                    <div className="text-xs text-slate-400 mt-1">{g.address}</div>
                    <div className="text-xs text-slate-400">{g.phone} • ★ {Number(g.rating_avg).toFixed(2)}</div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleCreateGarage} className="p-5 rounded-2xl glass-panel border border-white/10 space-y-3">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">Add Service Center</h3>
                <input
                  type="text"
                  required
                  value={garageName}
                  onChange={(e) => setGarageName(e.target.value)}
                  placeholder="Center Name"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                />
                <input
                  type="text"
                  required
                  value={garageAddr}
                  onChange={(e) => setGarageAddr(e.target.value)}
                  placeholder="Address"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={garagePhone}
                    onChange={(e) => setGaragePhone(e.target.value)}
                    placeholder="Phone"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                  <input
                    type="email"
                    value={garageEmail}
                    onChange={(e) => setGarageEmail(e.target.value)}
                    placeholder="Email (optional)"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>
                <button type="submit" className="w-full py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white">
                  Add Service Center
                </button>
              </form>
            </div>

            <div className="space-y-4">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <LayoutGrid className="w-5 h-5 text-cyan-400" />
                <span>Manage Service Bays ({bays.length})</span>
              </h2>
              <div className="space-y-2.5">
                {bays.map((b) => (
                  <div
                    key={b.id}
                    className="p-4 rounded-2xl glass-panel border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">{b.bay_name}</div>
                      <div className="text-[11px] text-slate-400">{b.bay_type}</div>
                    </div>
                    <select
                      value={b.status}
                      onChange={(e) =>
                        store.updateServiceBayStatus(
                          b.id,
                          e.target.value as 'available' | 'occupied' | 'maintenance'
                        )
                      }
                      className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                    >
                      <option value="available">Available</option>
                      <option value="occupied">Occupied</option>
                      <option value="maintenance">Maintenance</option>
                    </select>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddBay} className="p-5 rounded-2xl glass-panel border border-white/10 space-y-3">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">Add Service Bay</h3>
                <select
                  value={bayGarageId}
                  onChange={(e) => setBayGarageId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                >
                  {garages.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={bayName}
                    onChange={(e) => setBayName(e.target.value)}
                    placeholder="Bay 6 (ADAS Calibration)"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={bayType}
                    onChange={(e) => setBayType(e.target.value)}
                    placeholder="Bay Type"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>
                <button type="submit" className="w-full py-2 rounded-xl text-xs font-bold bg-cyan-600 text-white">
                  <Plus className="w-3.5 h-3.5 inline mr-1" />
                  Add Bay
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB: PAYMENTS & REPORTS */}
        {activeTab === 'payments' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white">Payments &amp; Revenue Reports</h2>
                <p className="text-xs text-slate-400">
                  Total Collected: <span className="text-emerald-300 font-mono font-bold">${totalRevenue.toFixed(2)}</span> • {payments.length} Transaction(s)
                </p>
              </div>
              <button
                type="button"
                onClick={exportRevenueCsv}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-white/10"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV Report</span>
              </button>
            </div>

            {payments.length === 0 ? (
              <div className="p-8 rounded-2xl glass-panel border border-white/10 text-center text-xs text-slate-400">
                No customer payments recorded yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {payments.map((p) => (
                  <div
                    key={p.id}
                    className="p-4 rounded-2xl glass-panel border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-cyan-300 mr-2">{p.transaction_ref}</span>
                      <span className="text-slate-300">{p.method}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-emerald-300">${Number(p.amount).toFixed(2)}</span>
                      <span className="text-slate-500">{new Date(p.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: TECHNICIAN RATINGS */}
        {activeTab === 'ratings' && (
          <div className="space-y-5">
            <h2 className="text-base font-bold text-white">Per-Technician Accountability &amp; Ratings</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {technicians.map((t) => (
                <div key={t.id} className="p-5 rounded-2xl glass-panel border border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white">{t.name}</span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/30 text-xs font-bold">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      {Number(t.rating_avg).toFixed(2)}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400">{t.specialization}</div>
                  <div className="text-[11px] text-slate-500">{t.rating_count} verified review(s)</div>
                </div>
              ))}
            </div>
            {ratings.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold text-slate-300 uppercase">Recent Reviews</h3>
                {ratings.map((r) => (
                  <div key={r.id} className="p-4 rounded-2xl glass-panel border border-white/10 text-xs">
                    <div className="font-bold text-amber-300">★ {r.score}/5</div>
                    <div className="text-slate-300 mt-1">{r.comment || 'No comment left.'}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: DATABASE MANAGEMENT */}
        {activeTab === 'database' && (
          <div className="space-y-6">
            <CloudReadinessPanel />
            <div className="p-6 rounded-3xl glass-panel border border-white/10 space-y-3">
              <h3 className="text-sm font-bold text-white">Live Database Table Summary (RLS Enforced)</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-white/10">profiles: {profiles.length}</div>
                <div className="p-3 rounded-xl bg-slate-950 border border-white/10">garages: {garages.length}</div>
                <div className="p-3 rounded-xl bg-slate-950 border border-white/10">technicians: {technicians.length}</div>
                <div className="p-3 rounded-xl bg-slate-950 border border-white/10">vehicles: {vehicles.length}</div>
                <div className="p-3 rounded-xl bg-slate-950 border border-white/10">jobs: {jobs.length}</div>
                <div className="p-3 rounded-xl bg-slate-950 border border-white/10">service_bays: {bays.length}</div>
                <div className="p-3 rounded-xl bg-slate-950 border border-white/10">payments: {payments.length}</div>
                <div className="p-3 rounded-xl bg-slate-950 border border-white/10">ratings: {ratings.length}</div>
              </div>
            </div>
          </div>
        )}
      </main>

      <CreateJobModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onJobCreated={(jobId) => {
          setSelectedJobId(jobId);
          setActiveTab('overview');
        }}
      />
    </div>
  );
}
