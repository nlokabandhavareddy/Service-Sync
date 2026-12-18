'use client';

import React, { useState } from 'react';
import { store } from '@/lib/supabase/client';
import { useAuth } from '@/context/auth-context';
import { 
  X, 
  FilePlus, 
  AlertTriangle, 
  Sparkles
} from 'lucide-react';

interface AddEstimateItemModalProps {
  jobId: string;
  isOpen: boolean;
  onClose: () => void;
  onItemAdded?: () => void;
}

export function AddEstimateItemModal({
  jobId,
  isOpen,
  onClose,
  onItemAdded,
}: AddEstimateItemModalProps) {
  const { user } = useAuth();

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Brakes & Wheels');
  const [reason, setReason] = useState('');
  const [partCost, setPartCost] = useState<number | ''>('');
  const [laborCost, setLaborCost] = useState<number | ''>('');
  const [urgency, setUrgency] = useState<'critical' | 'recommended' | 'optional'>('recommended');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const numPart = typeof partCost === 'number' ? partCost : 0;
  const numLabor = typeof laborCost === 'number' ? laborCost : 0;
  const totalCost = Number((numPart + numLabor).toFixed(2));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please enter an item or service name.');
      return;
    }

    if (!reason.trim()) {
      setError('Please provide a diagnostic reason or inspection finding for the owner.');
      return;
    }

    if (totalCost <= 0) {
      setError('Please specify a valid part or labor cost.');
      return;
    }

    store.addEstimateItem(
      {
        job_id: jobId,
        name: `[${category}] ${name.trim()}`,
        reason: `[${urgency.toUpperCase()}] ${reason.trim()}`,
        part_cost: numPart,
        labor_cost: numLabor,
        total_cost: totalCost,
      },
      user?.full_name || 'Technician'
    );

    // Reset form
    setName('');
    setReason('');
    setPartCost('');
    setLaborCost('');
    setUrgency('recommended');
    onClose();
    if (onItemAdded) onItemAdded();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-lg rounded-3xl glass-panel border border-white/10 p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <FilePlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Add Pre-Work Estimate Item</h2>
              <p className="text-xs text-slate-400">Technician Diagnostic Finding & Quote</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Category & Urgency */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Service Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="Brakes & Wheels">Brakes & Wheels</option>
                <option value="Engine & Drivetrain">Engine & Drivetrain</option>
                <option value="Suspension & Steering">Suspension & Steering</option>
                <option value="Cooling & HVAC">Cooling & HVAC</option>
                <option value="Electrical & Sensors">Electrical & Sensors</option>
                <option value="Fluids & Maintenance">Fluids & Maintenance</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Urgency Level
              </label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as 'critical' | 'recommended' | 'optional')}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="critical">🔴 Critical Safety Concern</option>
                <option value="recommended">🟡 Recommended Service</option>
                <option value="optional">🟢 Optional / Preventive</option>
              </select>
            </div>
          </div>

          {/* Item Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Item or Repair Description *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Front Lower Control Arm Bushings Replacement"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-900 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Diagnostic Reason */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Diagnostic Finding / Reason for Customer *
            </label>
            <textarea
              required
              rows={3}
              placeholder="Explain to the customer why this part needs repair or replacement based on inspection..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-900 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Cost Inputs */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Parts Cost ($)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs text-slate-500">$</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={partCost}
                  onChange={(e) => setPartCost(e.target.value === '' ? '' : parseFloat(e.target.value))}
                  className="w-full pl-7 pr-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Labor Cost ($)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs text-slate-500">$</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={laborCost}
                  onChange={(e) => setLaborCost(e.target.value === '' ? '' : parseFloat(e.target.value))}
                  className="w-full pl-7 pr-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Calculated Total Card */}
          <div className="p-3.5 rounded-2xl bg-indigo-950/40 border border-indigo-500/20 flex items-center justify-between">
            <div className="text-xs text-slate-300">
              <span className="font-semibold text-white">Item Total: </span>
              <span className="text-slate-400 font-mono">(${numPart.toFixed(2)} + ${numLabor.toFixed(2)})</span>
            </div>
            <div className="text-base font-extrabold text-cyan-400 font-mono">
              ${totalCost.toFixed(2)}
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-amber-500/20 transition-all active:scale-95"
            >
              <Sparkles className="w-4 h-4" />
              <span>Add to Estimate</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
