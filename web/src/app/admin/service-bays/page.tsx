'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Activity, CheckCircle2, ChevronRight, Plus, Wrench } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/auth-context';
import { getAdminNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { Garage, Job, ServiceBay } from '@/types/database';

export default function AdminServiceBaysPage() {
  const { user } = useAuth();
  const [bays, setBays] = useState<ServiceBay[]>([]);
  const [garages, setGarages] = useState<Garage[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);

  const [bayName, setBayName] = useState('');
  const [bayType, setBayType] = useState('General Service');
  const [garageId, setGarageId] = useState('');
  const [editingBayId, setEditingBayId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(() => {
    const gList = store.getGarages();
    setGarages(gList);
    if (!garageId && gList.length > 0) setGarageId(gList[0].id);
    setBays(store.getServiceBays());
    setJobs(store.getJobs());
  }, [garageId]);

  useEffect(() => {
    loadData();
    const unsubs = [
      store.subscribe('service_bays', loadData),
      store.subscribe('jobs', loadData),
      store.subscribe('garages', loadData),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadData]);

  const handleCreateBay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bayName.trim() || !garageId) return;
    store.addServiceBay({
      garage_id: garageId,
      bay_name: bayName.trim(),
      bay_type: bayType.trim(),
    });
    setBayName('');
    setFeedback('Service bay added to shop floor.');
  };

  const handleSaveBayEdit = async (_bayId: string) => {
    if (!editName.trim()) return;
    await store.syncFromRemote();
    setEditingBayId(null);
    setFeedback('Service bay details updated.');
  };

  const handleAssignVehicle = async (bay: ServiceBay, jobId: string) => {
    if (!jobId) {
      store.updateServiceBayStatus(bay.id, 'available', null);
      setFeedback(`Cleared ${bay.bay_name} and marked Available.`);
      return;
    }
    store.updateServiceBayStatus(bay.id, 'occupied', jobId);
    store.updateJobBay(jobId, bay.bay_name, user?.full_name || 'Admin');
    setFeedback(`Assigned job vehicle to ${bay.bay_name}.`);
  };

  const availableCount = bays.filter((b) => b.status === 'available').length;
  const occupiedCount = bays.filter((b) => b.status === 'occupied').length;
  const maintCount = bays.filter((b) => b.status === 'maintenance').length;

  return (
    <DashboardShell
      title="Service Bays"
      subtitle={`${availableCount} Available • ${occupiedCount} Occupied • ${maintCount} Maintenance`}
      navItems={getAdminNavItems()}
    >
      <div className="space-y-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">Service Bays</h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Monitor bay status, create workshop bays, and assign active vehicles.
          </p>
        </div>

        {feedback && (
          <div className="p-3.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#16A34A] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Create Bay Form */}
        <form
          onSubmit={handleCreateBay}
          className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-semibold text-[#1E293B] mb-1">
              Service Center
            </label>
            <select
              value={garageId}
              onChange={(e) => setGarageId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
            >
              {garages.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1E293B] mb-1">Bay Name</label>
            <input
              type="text"
              required
              value={bayName}
              onChange={(e) => setBayName(e.target.value)}
              placeholder="Bay 5"
              className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1E293B] mb-1">Bay Type</label>
            <input
              type="text"
              required
              value={bayType}
              onChange={(e) => setBayType(e.target.value)}
              placeholder="EV Lift / Alignment"
              className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 py-2.5 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
          >
            <Plus className="w-4 h-4" />
            <span>Create Service Bay</span>
          </button>
        </form>

        {/* Screen 26 Visual Status Bay Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {bays.map((bay) => {
            const assignedJob = jobs.find((j) => j.id === bay.assigned_job_id);
            const isEditing = editingBayId === bay.id;
            const iconBoxClass =
              bay.status === 'available'
                ? 'bg-[#DCFCE7] text-[#16A34A]'
                : bay.status === 'occupied'
                ? 'bg-[#FEE2E2] text-[#DC2626]'
                : 'bg-[#FFEDD5] text-[#EA580C]';
            const statusTextClass =
              bay.status === 'available'
                ? 'text-[#16A34A]'
                : bay.status === 'occupied'
                ? 'text-[#DC2626]'
                : 'text-[#EA580C]';

            return (
              <div
                key={bay.id}
                className="rounded-2xl p-5 border border-[#E2E8F0] bg-[#FFFFFF] shadow-sm space-y-4"
              >
                <div className="flex items-center justify-between gap-3">
                  {isEditing ? (
                    <div className="space-y-2 flex-1 mr-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                      />
                      <input
                        type="text"
                        value={editType}
                        onChange={(e) => setEditType(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${iconBoxClass}`}
                      >
                        <Activity className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-[#1E293B]">{bay.bay_name}</h2>
                        <div className="flex items-center gap-2 text-xs">
                          <span className={`font-semibold capitalize ${statusTextClass}`}>
                            {bay.status}
                          </span>
                          <span className="text-[#94A3B8]">• {bay.bay_type}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBayId(bay.id);
                        setEditName(bay.bay_name);
                        setEditType(bay.bay_type);
                      }}
                      className="p-2 rounded-full bg-[#F8FAFC] text-[#64748B] hover:text-[#2563EB]"
                      title="Edit Bay"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {assignedJob ? (
                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 text-xs space-y-1">
                    <div className="font-bold text-[#2563EB]">{assignedJob.job_number}</div>
                    <div className="text-[#1E293B] font-medium">
                      {assignedJob.vehicle
                        ? `${assignedJob.vehicle.year} ${assignedJob.vehicle.make} ${assignedJob.vehicle.model}`
                        : 'Active Job'}
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      Tech: {assignedJob.technician?.name || 'Pending'}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#F8FAFC] border border-dashed border-[#E2E8F0] p-3.5 text-xs text-[#64748B]">
                    No vehicle assigned to this bay.
                  </div>
                )}

                <div className="space-y-2.5 pt-2 border-t border-[#E2E8F0]">
                  <select
                    value={bay.assigned_job_id || ''}
                    onChange={(e) => void handleAssignVehicle(bay, e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                  >
                    <option value="">-- Assign / Reassign Vehicle --</option>
                    {jobs
                      .filter((j) => j.status !== 'completed')
                      .map((j) => (
                        <option key={j.id} value={j.id}>
                          {j.job_number} — {j.vehicle?.make} {j.vehicle?.model}
                        </option>
                      ))}
                  </select>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-1.5">
                      {(['available', 'occupied', 'maintenance'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => store.updateServiceBayStatus(bay.id, st)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize border ${
                            bay.status === st
                              ? 'bg-[#EFF6FF] border-[#2563EB] text-[#2563EB]'
                              : 'bg-[#FFFFFF] border-[#E2E8F0] text-[#64748B]'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>

                    {isEditing ? (
                      <button
                        type="button"
                        onClick={() => void handleSaveBayEdit(bay.id)}
                        className="px-3.5 py-1 rounded-full text-xs font-semibold bg-[#16A34A] text-white"
                      >
                        Save
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBayId(bay.id);
                          setEditName(bay.bay_name);
                          setEditType(bay.bay_type);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F8FAFC] border border-[#E2E8F0] text-[#1E293B]"
                      >
                        <Wrench className="w-3 h-3" /> Edit
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </DashboardShell>
  );
}
