'use client';

import React, { useState } from 'react';
import { store } from '@/lib/supabase/client';
import { useAuth } from '@/context/auth-context';
import { X, Sparkles, Car, User, Wrench, Gauge } from 'lucide-react';

interface CreateJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJobCreated?: (jobId: string) => void;
}

export function CreateJobModal({ isOpen, onClose, onJobCreated }: CreateJobModalProps) {
  const { user } = useAuth();
  const garages = store.getGarages();
  const technicians = store.getTechnicians();
  const customers = store.getProfiles().filter(p => p.role === 'customer');

  // Form State
  const [selectedCustomerId, setSelectedCustomerId] = useState(customers[0]?.id || '');
  const [licensePlate, setLicensePlate] = useState('KA-03-TR-9021');
  const [make, setMake] = useState('Audi');
  const [model, setModel] = useState('A4 45 TFSI Quattro');
  const [year, setYear] = useState('2023');
  const [color, setColor] = useState('Daytona Gray');
  const [selectedGarageId, setSelectedGarageId] = useState(garages[0]?.id || '');
  const [selectedBay, setSelectedBay] = useState('Bay 2 (Diagnostic Lift)');
  const [selectedTechId, setSelectedTechId] = useState(technicians[0]?.id || '');
  const [mileage, setMileage] = useState('24500');
  const [customerConcern, setCustomerConcern] = useState(
    'Check engine light illuminated after cold start. Intermittent rough idle.'
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!licensePlate.trim() || !make.trim() || !model.trim()) {
      setErrorMsg('Vehicle registration, make, and model are required.');
      return;
    }

    try {
      setIsSubmitting(true);

      // 1. Create or register vehicle
      const newVehicle = store.addVehicle({
        customer_id: selectedCustomerId,
        license_plate: licensePlate.toUpperCase().trim(),
        make: make.trim(),
        model: model.trim(),
        year: parseInt(year) || 2023,
        color: color.trim(),
        mileage: parseInt(mileage) || 0,
      });

      // 2. Create Digital Job Card
      const newJob = store.createJob({
        customer_id: selectedCustomerId,
        vehicle_id: newVehicle.id,
        garage_id: selectedGarageId,
        technician_id: selectedTechId,
        bay_number: selectedBay,
        intake_mileage: parseInt(mileage) || 0,
        customer_concern: customerConcern,
        current_stage_notes: `Checked in by ${user?.full_name || 'Staff'}. Assigned to ${selectedBay}. Pending preliminary diagnostic hookup.`,
        actor_name: user?.full_name || 'Staff',
      });

      setIsSubmitting(false);
      onClose();
      if (onJobCreated) {
        onJobCreated(newJob.id);
      }
    } catch (err: unknown) {
      setIsSubmitting(false);
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create job card');
    }
  };

  const bayOptions = [
    'Bay 1 (Quick Lube & Tire)',
    'Bay 2 (Diagnostic Lift)',
    'Bay 3 (Hydraulic Lift)',
    'Bay 4 (EV & Hybrid Specialist Station)',
    'Bay 5 (Alignment & Calibration Rig)',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">Create Digital Job Card</h2>
              <p className="text-xs text-slate-400">Instantly stream live service status to the vehicle owner</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMsg && (
            <div className="p-3 text-xs rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300">
              {errorMsg}
            </div>
          )}

          {/* Customer Selection */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <User className="w-3.5 h-3.5 text-indigo-400" />
              Vehicle Owner (Customer Account)
            </label>
            <select
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800/90 border border-slate-700 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} ({c.email})
                </option>
              ))}
            </select>
          </div>

          {/* Vehicle Information */}
          <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-800 space-y-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <Car className="w-3.5 h-3.5 text-cyan-400" />
              Vehicle Registration & Specifications
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Registration / Plate No. *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. KA-01-MJ-2024"
                  value={licensePlate}
                  onChange={(e) => setLicensePlate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white font-mono uppercase focus:ring-2 focus:ring-cyan-500/50 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Vehicle Make *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Audi, BMW, Honda"
                  value={make}
                  onChange={(e) => setMake(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:ring-2 focus:ring-cyan-500/50 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Vehicle Model *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. A4 Quattro, 330i, Model 3"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:ring-2 focus:ring-cyan-500/50 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Year</label>
                  <input
                    type="number"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:ring-2 focus:ring-cyan-500/50 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Color</label>
                  <input
                    type="text"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:ring-2 focus:ring-cyan-500/50 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Garage, Bay & Technician Assignment */}
          <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-800 space-y-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <Wrench className="w-3.5 h-3.5 text-amber-400" />
              Shop Routing & Technician Allocation
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Garage Facility</label>
                <select
                  value={selectedGarageId}
                  onChange={(e) => setSelectedGarageId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:ring-2 focus:ring-amber-500/50 focus:outline-none"
                >
                  {garages.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Assigned Service Bay *</label>
                <select
                  value={selectedBay}
                  onChange={(e) => setSelectedBay(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:ring-2 focus:ring-amber-500/50 focus:outline-none"
                >
                  {bayOptions.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Assigned Technician *</label>
                <select
                  value={selectedTechId}
                  onChange={(e) => setSelectedTechId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:ring-2 focus:ring-amber-500/50 focus:outline-none"
                >
                  {technicians.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} (⭐ {t.rating_avg.toFixed(1)})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Mileage & Reported Concerns */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="flex items-center gap-1 text-[11px] text-slate-400 mb-1">
                <Gauge className="w-3.5 h-3.5 text-indigo-400" />
                Intake Mileage (mi)
              </label>
              <input
                type="number"
                value={mileage}
                onChange={(e) => setMileage(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:ring-2 focus:ring-indigo-500/50 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] text-slate-400 mb-1">Owner Stated Concerns / Symptoms</label>
              <textarea
                rows={2}
                value={customerConcern}
                onChange={(e) => setCustomerConcern(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:ring-2 focus:ring-indigo-500/50 focus:outline-none"
                placeholder="Describe client symptoms, warning lights, or requested inspection..."
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white shadow-lg shadow-indigo-600/30 transition-all active:scale-95 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isSubmitting ? 'Creating Job...' : 'Create Live Job Card'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
