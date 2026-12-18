'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Archive,
  Bell,
  Building2,
  CalendarPlus,
  Car,
  CheckCircle2,
  CreditCard,
  Download,
  FileCheck2,
  LogOut,
  MapPin,
  Phone,
  Plus,
  Radio,
  ShieldCheck,
  Star,
  Trash2,
  User as UserIcon,
  Wrench,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { store } from '@/lib/supabase/client';
import { Garage, Job, NotificationLog, PaymentRecord, STAGE_CONFIG, Technician, Vehicle } from '@/types/database';
import { Navbar } from '@/components/navigation/Navbar';
import { LiveJobView } from '@/components/jobs/LiveJobView';
import { VehicleHistoryVault } from '@/components/vault/VehicleHistoryVault';
import { downloadJobReceipt, getVerifiedJobTotal } from '@/lib/receipt';

type CustomerTab =
  | 'live'
  | 'vehicles'
  | 'centers'
  | 'book'
  | 'history'
  | 'payments'
  | 'notifications'
  | 'profile';

export function CustomerDashboard() {
  const router = useRouter();
  const { user, signOut, refreshProfile } = useAuth();

  const [activeTab, setActiveTab] = useState<CustomerTab>('live');
  const [selectedJobId, setSelectedJobId] = useState<string | undefined>(undefined);

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [garages, setGarages] = useState<Garage[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);

  // Add Vehicle form
  const [plate, setPlate] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('2024');
  const [color, setColor] = useState('');
  const [vin, setVin] = useState('');
  const [mileage, setMileage] = useState('');
  const [vehicleMsg, setVehicleMsg] = useState<string | null>(null);

  // Book Service form
  const [bookVehicleId, setBookVehicleId] = useState('');
  const [bookGarageId, setBookGarageId] = useState('');
  const [bookServiceType, setBookServiceType] = useState('40-Point Safety & Brake Inspection');
  const [bookDate, setBookDate] = useState('');
  const [bookConcern, setBookConcern] = useState('');
  const [bookingMsg, setBookingMsg] = useState<string | null>(null);

  // Payment state
  const [paymentMethod, setPaymentMethod] = useState('Credit / Debit Card');
  const [payingJobId, setPayingJobId] = useState<string | null>(null);
  const [paymentMsg, setPaymentMsg] = useState<string | null>(null);

  // Profile form
  const [profName, setProfName] = useState(user?.full_name || '');
  const [profPhone, setProfPhone] = useState(user?.phone || '');
  const [profAddress, setProfAddress] = useState(user?.address || '');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const refreshData = useCallback(() => {
    if (!user) return;
    const myVehicles = store.getVehicles(user.id);
    const allGarages = store.getGarages();
    const allTechs = store.getTechnicians();
    const myJobs = store.getJobs().filter((j) => j.customer_id === user.id);
    const myPayments = store.getPayments(user.id);
    const notifs = store.getNotifications();

    setVehicles(myVehicles);
    setGarages(allGarages);
    setTechnicians(allTechs);
    setJobs(myJobs);
    setPayments(myPayments);
    setNotifications(notifs);

    if (!bookVehicleId && myVehicles.length > 0) setBookVehicleId(myVehicles[0].id);
    if (!bookGarageId && allGarages.length > 0) setBookGarageId(allGarages[0].id);
  }, [user, bookVehicleId, bookGarageId]);

  useEffect(() => {
    refreshData();
    const unsubs = [
      store.subscribe('jobs', refreshData),
      store.subscribe('vehicles', refreshData),
      store.subscribe('garages', refreshData),
      store.subscribe('estimate_items', refreshData),
      store.subscribe('media', refreshData),
      store.subscribe('payments', refreshData),
      store.subscribe('notifications', refreshData),
    ];
    return () => unsubs.forEach((u) => u());
  }, [refreshData]);

  useEffect(() => {
    if (user) {
      setProfName(user.full_name || '');
      setProfPhone(user.phone || '');
      setProfAddress(user.address || '');
    }
  }, [user]);

  if (!user) return null;

  const pendingApprovalsCount = jobs.reduce(
    (sum, j) => sum + (j.estimate_items || []).filter((i) => i.status === 'pending').length,
    0
  );

  const handleAddVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!plate.trim() || !make.trim() || !model.trim()) return;
    const created = store.addVehicle({
      customer_id: user.id,
      license_plate: plate.toUpperCase().trim(),
      make: make.trim(),
      model: model.trim(),
      year: parseInt(year, 10) || 2024,
      color: color.trim() || undefined,
      vin: vin.trim() || undefined,
      mileage: parseInt(mileage, 10) || 0,
    });
    setPlate('');
    setMake('');
    setModel('');
    setColor('');
    setVin('');
    setMileage('');
    setBookVehicleId(created.id);
    setVehicleMsg(`Added ${created.year} ${created.make} ${created.model} (${created.license_plate}).`);
    setTimeout(() => setVehicleMsg(null), 4000);
  };

  const handleBookService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookVehicleId || !bookGarageId) {
      setBookingMsg('Please add/select a vehicle and a service center first.');
      return;
    }
    const veh = vehicles.find((v) => v.id === bookVehicleId);
    const createdJob = store.bookService({
      customer_id: user.id,
      vehicle_id: bookVehicleId,
      garage_id: bookGarageId,
      bay_number: 'Intake Queue',
      service_type: bookServiceType,
      booking_date: bookDate ? new Date(bookDate).toISOString() : new Date().toISOString(),
      customer_concern: bookConcern.trim() || `${bookServiceType} requested`,
      intake_mileage: veh?.mileage || 0,
      actor_name: user.full_name,
    });
    setBookConcern('');
    setBookingMsg(`Booked! Digital Job Card ${createdJob.job_number} is now active.`);
    setSelectedJobId(createdJob.id);
    setActiveTab('live');
  };

  const handlePayJob = async (job: Job) => {
    const amount = getVerifiedJobTotal(job);
    if (amount <= 0) {
      setPaymentMsg('This job currently has $0.00 balance.');
      return;
    }
    setPayingJobId(job.id);
    const res = await store.createPayment({
      job_id: job.id,
      customer_id: user.id,
      garage_id: job.garage_id,
      amount,
      method: paymentMethod,
    });
    setPayingJobId(null);
    if (!res.success) {
      setPaymentMsg(res.error || 'Payment failed');
    } else {
      setPaymentMsg(`Payment of $${amount.toFixed(2)} confirmed (${res.payment?.transaction_ref}).`);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await store.updateProfileRecord(user.id, {
      full_name: profName.trim(),
      phone: profPhone.trim(),
      address: profAddress.trim(),
    });
    if (res.success) {
      await refreshProfile();
      setProfileMsg('Profile saved to SQLite database.');
    } else {
      setProfileMsg(res.error || 'Unable to update profile.');
    }
    setTimeout(() => setProfileMsg(null), 4000);
  };

  const TABS: Array<{ id: CustomerTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'live', label: 'Live Tracking & Approvals', icon: <Radio className="w-4 h-4" />, badge: pendingApprovalsCount || undefined },
    { id: 'vehicles', label: 'My Vehicles', icon: <Car className="w-4 h-4" />, badge: vehicles.length || undefined },
    { id: 'centers', label: 'Find Service Centers', icon: <Building2 className="w-4 h-4" /> },
    { id: 'book', label: 'Book Service', icon: <CalendarPlus className="w-4 h-4" /> },
    { id: 'history', label: 'Service History', icon: <Archive className="w-4 h-4" /> },
    { id: 'payments', label: 'Payments', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" />, badge: notifications.filter((n) => !n.read).length || undefined },
    { id: 'profile', label: 'Profile', icon: <UserIcon className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900">
      <Navbar />

      <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 text-white px-4 py-2.5 text-xs shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-100" />
            <span className="font-bold text-white">Customer Dashboard</span>
            <span className="text-blue-100">• Welcome, {user.full_name}</span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-blue-100">
            <span>{vehicles.length} Vehicle(s)</span>
            <span>•</span>
            <span>{jobs.length} Job Card(s)</span>
            {pendingApprovalsCount > 0 && (
              <>
                <span>•</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-bold">
                  {pendingApprovalsCount} Estimate Item(s) Awaiting Approval
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <main className="ss-royal-surface flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Responsive Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-blue-100">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === t.id
                  ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md shadow-blue-600/20'
                  : 'bg-white text-slate-600 hover:text-blue-700 border border-blue-100 hover:border-blue-300'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
              {t.badge !== undefined && t.badge > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                    activeTab === t.id ? 'bg-white/25 text-white' : 'bg-blue-50 text-blue-700'
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* TAB: LIVE TRACKING + DIGITAL JOB CARDS + ESTIMATE APPROVAL */}
        {activeTab === 'live' && (
          <div className="space-y-6">
            {jobs.length > 0 ? (
              <>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {jobs.map((j) => (
                    <button
                      key={j.id}
                      type="button"
                      onClick={() => setSelectedJobId(j.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all shrink-0 ${
                        (selectedJobId || jobs[0]?.id) === j.id
                          ? 'bg-cyan-500/20 border-cyan-400/50 text-white'
                          : 'bg-slate-900/70 border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span className="font-mono text-cyan-300 mr-1.5">{j.job_number}</span>
                      <span>{j.vehicle ? `${j.vehicle.make} ${j.vehicle.model}` : 'Vehicle'}</span>
                      <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                        {STAGE_CONFIG[j.status]?.label}
                      </span>
                    </button>
                  ))}
                </div>
                <LiveJobView
                  initialJobId={selectedJobId || jobs[0]?.id}
                  onOpenCreateJob={() => setActiveTab('book')}
                  onOpenVault={() => setActiveTab('history')}
                />
              </>
            ) : (
              <div className="p-10 rounded-3xl glass-panel border border-white/10 text-center space-y-4 max-w-xl mx-auto">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-300">
                  <Wrench className="w-7 h-7" />
                </div>
                <h2 className="text-lg font-bold text-white">No Active Digital Job Cards Yet</h2>
                <p className="text-xs text-slate-400">
                  Add a vehicle under &ldquo;My Vehicles&rdquo; and book a service appointment to watch live bay progress, photo proofs, and cost estimates here.
                </p>
                <div className="flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('vehicles')}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-white/10"
                  >
                    + Add Vehicle
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('book')}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500 to-indigo-600 text-white"
                  >
                    Book Service Now
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: MY VEHICLES */}
        {activeTab === 'vehicles' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Car className="w-5 h-5 text-cyan-400" />
                <span>My Registered Vehicles ({vehicles.length})</span>
              </h2>
              {vehicles.length === 0 ? (
                <div className="p-8 rounded-2xl glass-panel border border-white/10 text-xs text-slate-400 text-center">
                  No vehicles saved to your account yet. Add your vehicle on the right.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {vehicles.map((v) => (
                    <div
                      key={v.id}
                      className="p-5 rounded-2xl glass-panel border border-white/10 space-y-3 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-400/30">
                            {v.license_plate}
                          </span>
                          <button
                            type="button"
                            onClick={() => store.deleteVehicle(v.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10"
                            title="Remove vehicle"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <h3 className="text-base font-bold text-white mt-3">
                          {v.year} {v.make} {v.model}
                        </h3>
                        <p className="text-xs text-slate-400 mt-1">
                          {v.color || 'Standard Finish'} • {(v.mileage || 0).toLocaleString()} mi
                        </p>
                        {v.vin && (
                          <p className="text-[11px] font-mono text-slate-500 mt-1">VIN: {v.vin}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setBookVehicleId(v.id);
                          setActiveTab('book');
                        }}
                        className="w-full py-2 rounded-xl text-xs font-bold bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-200 border border-indigo-500/30"
                      >
                        Book Service for This Vehicle
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={handleAddVehicle}
              className="p-6 rounded-2xl glass-panel border border-cyan-500/25 space-y-3.5 h-fit"
            >
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-cyan-400" />
                <span>Add New Vehicle</span>
              </h3>
              {vehicleMsg && (
                <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-200">
                  {vehicleMsg}
                </div>
              )}
              <input
                type="text"
                required
                value={plate}
                onChange={(e) => setPlate(e.target.value)}
                placeholder="License Plate (e.g. KA-01-MJ-2024)"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={make}
                  onChange={(e) => setMake(e.target.value)}
                  placeholder="Make (e.g. BMW)"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                />
                <input
                  type="text"
                  required
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="Model (e.g. 330i)"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  placeholder="Year"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                />
                <input
                  type="number"
                  value={mileage}
                  onChange={(e) => setMileage(e.target.value)}
                  placeholder="Mileage"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
              <input
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="Color (optional)"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
              <input
                type="text"
                value={vin}
                onChange={(e) => setVin(e.target.value)}
                placeholder="VIN (optional)"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500 to-indigo-600 text-white"
              >
                Save Vehicle to Vault
              </button>
            </form>
          </div>
        )}

        {/* TAB: FIND SERVICE CENTERS */}
        {activeTab === 'centers' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-cyan-400" />
              <span>Verified ServiceSync Partner Centers ({garages.length})</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {garages.map((g) => {
                const centerTechs = technicians.filter((t) => t.garage_id === g.id && t.is_active);
                return (
                  <div
                    key={g.id}
                    className="p-6 rounded-2xl glass-panel border border-white/10 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-white">{g.name}</h3>
                        <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-1">
                          <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          <span>{g.address}</span>
                        </p>
                        <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-1">
                          <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span>{g.phone}</span>
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold">
                          <Star className="w-3.5 h-3.5 fill-amber-400" />
                          <span>{Number(g.rating_avg).toFixed(2)}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">
                          {g.total_bays} Service Bays
                        </div>
                      </div>
                    </div>

                    {centerTechs.length > 0 && (
                      <div className="pt-3 border-t border-white/10 space-y-2">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Certified Technicians
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {centerTechs.map((t) => (
                            <span
                              key={t.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-200"
                            >
                              <Wrench className="w-3 h-3 text-indigo-400" />
                              <span>{t.name}</span>
                              <span className="text-amber-300">★ {Number(t.rating_avg).toFixed(1)}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setBookGarageId(g.id);
                        setActiveTab('book');
                      }}
                      className="w-full py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500 to-indigo-600 text-white"
                    >
                      Book Appointment Here
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB: BOOK SERVICE */}
        {activeTab === 'book' && (
          <div className="max-w-2xl mx-auto p-6 sm:p-8 rounded-3xl glass-panel border border-cyan-500/25 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <CalendarPlus className="w-5 h-5 text-cyan-400" />
                <span>Book Transparent Service Appointment</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Creates an instant Digital Job Card so you receive inspection photos, videos, and upfront quotes before any repair starts.
              </p>
            </div>

            {bookingMsg && (
              <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-200">
                {bookingMsg}
              </div>
            )}

            {vehicles.length === 0 ? (
              <div className="p-5 rounded-2xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-200 space-y-3">
                <p>You need at least one saved vehicle before booking service.</p>
                <button
                  type="button"
                  onClick={() => setActiveTab('vehicles')}
                  className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold"
                >
                  Go to My Vehicles
                </button>
              </div>
            ) : (
              <form onSubmit={handleBookService} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Select Vehicle
                    </label>
                    <select
                      value={bookVehicleId}
                      onChange={(e) => setBookVehicleId(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                    >
                      {vehicles.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.license_plate} — {v.year} {v.make} {v.model}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Select Service Center
                    </label>
                    <select
                      value={bookGarageId}
                      onChange={(e) => setBookGarageId(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                    >
                      {garages.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Service Package / Type
                    </label>
                    <select
                      value={bookServiceType}
                      onChange={(e) => setBookServiceType(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                    >
                      <option>40-Point Safety &amp; Brake Inspection</option>
                      <option>Periodic Maintenance &amp; Oil Service</option>
                      <option>Engine Check-Light Diagnostics</option>
                      <option>Suspension, Steering &amp; Alignment</option>
                      <option>EV High-Voltage Battery &amp; Thermal Check</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Preferred Drop-Off Date &amp; Time
                    </label>
                    <input
                      type="datetime-local"
                      value={bookDate}
                      onChange={(e) => setBookDate(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Describe Symptoms or Notes for Mechanic
                  </label>
                  <textarea
                    rows={3}
                    value={bookConcern}
                    onChange={(e) => setBookConcern(e.target.value)}
                    placeholder="e.g., Slight squeaking noise on braking at low speeds..."
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl text-sm font-bold bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-lg"
                >
                  Confirm Booking &amp; Create Digital Job Card
                </button>
              </form>
            )}
          </div>
        )}

        {/* TAB: SERVICE HISTORY */}
        {activeTab === 'history' && (
          <VehicleHistoryVault
            onOpenJobInTracker={(jobId) => {
              setSelectedJobId(jobId);
              setActiveTab('live');
            }}
          />
        )}

        {/* TAB: PAYMENTS */}
        {activeTab === 'payments' && (
          <div className="space-y-6 max-w-4xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-cyan-400" />
                  <span>Approved Invoices &amp; Payments</span>
                </h2>
                <p className="text-xs text-slate-400">
                  Pay only for owner-approved estimate items — zero surprise charges.
                </p>
              </div>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white"
              >
                <option>Credit / Debit Card</option>
                <option>UPI / Instant Bank</option>
                <option>Apple Pay / Google Pay</option>
              </select>
            </div>

            {paymentMsg && (
              <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{paymentMsg}</span>
              </div>
            )}

            <div className="space-y-3">
              {jobs.map((j) => {
                const total = getVerifiedJobTotal(j);
                const isPaid =
                  j.payment_status === 'paid' || payments.some((p) => p.job_id === j.id && p.status === 'paid');
                return (
                  <div
                    key={j.id}
                    className="p-5 rounded-2xl glass-panel border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-cyan-300">{j.job_number}</span>
                        <span className="text-xs font-bold text-white">
                          {j.vehicle ? `${j.vehicle.year} ${j.vehicle.make} ${j.vehicle.model}` : 'Vehicle'}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            isPaid
                              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                              : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                          }`}
                        >
                          {isPaid ? 'PAID' : 'UNPAID'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        Stage: {STAGE_CONFIG[j.status]?.label} • Verified Total:{' '}
                        <span className="text-white font-mono font-bold">${total.toFixed(2)}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => downloadJobReceipt(j)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Receipt</span>
                      </button>
                      {!isPaid && total > 0 && (
                        <button
                          type="button"
                          disabled={payingJobId === j.id}
                          onClick={() => void handlePayJob(j)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500 to-emerald-500 text-white disabled:opacity-60"
                        >
                          <FileCheck2 className="w-3.5 h-3.5" />
                          <span>{payingJobId === j.id ? 'Processing...' : `Pay $${total.toFixed(2)}`}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB: NOTIFICATIONS */}
        {activeTab === 'notifications' && (
          <div className="max-w-3xl mx-auto space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Bell className="w-5 h-5 text-cyan-400" />
                <span>Service Notifications</span>
              </h2>
              <button
                type="button"
                onClick={() => store.markAllNotificationsRead()}
                className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
              >
                Mark all read
              </button>
            </div>
            {notifications.length === 0 ? (
              <div className="p-8 rounded-2xl glass-panel border border-white/10 text-center text-xs text-slate-400">
                No notifications yet. Milestone alerts appear here automatically as mechanics inspect and update your vehicle.
              </div>
            ) : (
              <div className="space-y-2.5">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-4 rounded-2xl glass-panel border border-white/10 flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">{n.title}</div>
                      <div className="text-xs text-slate-300 mt-0.5">{n.message}</div>
                      <div className="text-[10px] text-slate-500 mt-1">
                        {new Date(n.created_at).toLocaleString()}
                      </div>
                    </div>
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shrink-0">
                      {n.channel}
                    </span>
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
              <h2 className="text-lg font-bold text-white">Customer Profile</h2>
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
                <label className="block text-xs text-slate-400 mb-1">Email (Verified)</label>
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
              <div>
                <label className="block text-xs text-slate-400 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={profPhone}
                  onChange={(e) => setProfPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Address</label>
                <input
                  type="text"
                  value={profAddress}
                  onChange={(e) => setProfAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500 to-indigo-600 text-white"
              >
                Save Profile Changes
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
