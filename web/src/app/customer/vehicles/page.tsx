'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  CalendarPlus,
  Car,
  CheckCircle2,
  Edit3,
  Eye,
  Fuel,
  Gauge,
  ImagePlus,
  Loader2,
  Plus,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { ImageSourcePicker } from '@/components/media/ImageSourcePicker';
import { useAuth } from '@/context/auth-context';
import { getCustomerNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { Vehicle } from '@/types/database';

export default function CustomerVehiclesPage() {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [detailVehicle, setDetailVehicle] = useState<Vehicle | null>(null);

  const [plateNumber, setPlateNumber] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const [fuelType, setFuelType] = useState('Petrol');
  const [vehicleType, setVehicleType] = useState('Sedan');
  const [insuranceDetails, setInsuranceDetails] = useState('');
  const [mileage, setMileage] = useState(0);
  const [imageUrl, setImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadVehicles = useCallback(() => {
    if (!user) return;
    setVehicles(store.getVehicles(user.id));
  }, [user]);

  useEffect(() => {
    loadVehicles();
    const unsub = store.subscribe('vehicles', loadVehicles);
    return () => unsub();
  }, [loadVehicles]);

  const openAddModal = () => {
    setEditingVehicle(null);
    setPlateNumber('');
    setMake('');
    setModel('');
    setYear(new Date().getFullYear());
    setFuelType('Petrol');
    setVehicleType('Sedan');
    setInsuranceDetails('');
    setMileage(0);
    setImageUrl('');
    setStatusMsg(null);
    setModalOpen(true);
  };

  const openEditModal = (v: Vehicle) => {
    setEditingVehicle(v);
    setPlateNumber(v.license_plate);
    setMake(v.make);
    setModel(v.model);
    setYear(v.year);
    setFuelType(v.fuel_type || 'Petrol');
    setVehicleType(v.vehicle_type || 'Sedan');
    setInsuranceDetails(v.insurance_details || '');
    setMileage(v.mileage ?? 0);
    setImageUrl(v.image_url || '');
    setStatusMsg(null);
    setModalOpen(true);
  };

  const handleImageUpload = async (file: File) => {
    if (!file) return;
    setUploadingImage(true);
    const uploaded = await store.uploadFileToStorage('vehicles', file);
    setUploadingImage(false);
    if (uploaded) {
      setImageUrl(uploaded);
      setStatusMsg({ type: 'ok', text: 'Vehicle image uploaded to Supabase Storage.' });
    } else {
      setStatusMsg({
        type: 'err',
        text: 'Could not upload image. Please check file format or connection.',
      });
    }
  };

  const handleSaveVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setStatusMsg(null);

    if (editingVehicle) {
      const res = await store.updateVehicle(editingVehicle.id, {
        license_plate: plateNumber.trim().toUpperCase(),
        make: make.trim(),
        model: model.trim(),
        year: Number(year),
        fuel_type: fuelType,
        vehicle_type: vehicleType,
        insurance_details: insuranceDetails.trim() || undefined,
        mileage: Number(mileage),
        image_url: imageUrl || undefined,
      });
      setSaving(false);
      if (!res.success) {
        setStatusMsg({ type: 'err', text: res.error || 'Failed to update vehicle.' });
        return;
      }
      setStatusMsg({ type: 'ok', text: 'Vehicle updated successfully.' });
    } else {
      store.addVehicle({
        customer_id: user.id,
        license_plate: plateNumber.trim().toUpperCase(),
        make: make.trim(),
        model: model.trim(),
        year: Number(year),
        fuel_type: fuelType,
        vehicle_type: vehicleType,
        insurance_details: insuranceDetails.trim() || undefined,
        mileage: Number(mileage),
        image_url: imageUrl || undefined,
      });
      setSaving(false);
      setStatusMsg({ type: 'ok', text: 'New vehicle saved to your account.' });
    }

    setModalOpen(false);
  };

  const handleDelete = (id: string) => {
    store.deleteVehicle(id);
    if (detailVehicle?.id === id) setDetailVehicle(null);
  };

  return (
    <DashboardShell
      title="My Vehicles"
      subtitle="Registered vehicles & mileage details"
      navItems={getCustomerNavItems()}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">My Vehicles</h1>
            <p className="text-xs sm:text-sm text-[#64748B]">
              Manage your garage-ready vehicles and service odometer readings.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Vehicle</span>
          </button>
        </div>

        {statusMsg && !modalOpen && (
          <div
            className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 ${
              statusMsg.type === 'ok'
                ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#16A34A]'
                : 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
            }`}
          >
            {statusMsg.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        {vehicles.length === 0 ? (
          <div className="rounded-2xl bg-[#FFFFFF] border border-dashed border-[#E2E8F0] p-12 text-center space-y-3">
            <Car className="w-10 h-10 text-[#2563EB] mx-auto" />
            <h2 className="text-base font-bold text-[#1E293B]">No vehicles registered yet</h2>
            <p className="text-xs text-[#64748B] max-w-md mx-auto">
              Register your vehicle to book service centers, track live bay work, and retain
              permanent inspection history.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Vehicle</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {vehicles.map((v) => (
              <div
                key={v.id}
                className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {/* Vehicle Image Hero matching Screen 9 */}
                  <div className="h-44 bg-[#EFF6FF] relative overflow-hidden flex items-center justify-center border-b border-[#E2E8F0]">
                    {v.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={v.image_url}
                        alt={`${v.make} ${v.model}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-[#2563EB]">
                        <Car className="w-11 h-11" />
                        <span className="text-xs font-medium text-[#64748B]">No photo added</span>
                      </div>
                    )}
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#FFFFFF]/95 border border-[#E2E8F0] text-[11px] font-bold text-[#2563EB]">
                      {v.license_plate}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDetailVehicle(v)}
                      className="absolute top-3 right-3 p-1.5 rounded-full bg-[#FFFFFF]/95 border border-[#E2E8F0] text-[#64748B] hover:text-[#2563EB]"
                      title="View Vehicle Details"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="p-4 sm:p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-[#1E293B]">
                          {v.make} {v.model}
                        </h3>
                        <p className="text-xs text-[#64748B]">
                          {v.year} • {v.vehicle_type || 'Passenger Vehicle'}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[11px] font-semibold text-[#2563EB]">
                        {(v.mileage ?? 0).toLocaleString()} mi
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 flex items-center gap-2">
                        <Fuel className="w-3.5 h-3.5 text-[#2563EB]" />
                        <span className="text-[#1E293B]">{v.fuel_type || 'Petrol'}</span>
                      </div>
                      <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 flex items-center gap-2">
                        <Gauge className="w-3.5 h-3.5 text-[#64748B]" />
                        <span className="text-[#1E293B] truncate">
                          {v.insurance_details ? 'Insured' : 'Standard'}
                        </span>
                      </div>
                    </div>

                    {v.insurance_details && (
                      <div className="text-xs text-[#64748B] flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                        <span className="truncate">{v.insurance_details}</span>
                      </div>
                    )}

                    {/* Screen 9 Pill Edit & Delete Side-by-Side Row */}
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(v)}
                        className="inline-flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-semibold bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2563EB] transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(v.id)}
                        className="inline-flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-semibold bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-[#E2E8F0] bg-[#F8FAFC]">
                  <Link
                    href={`/customer/book-service?vehicleId=${v.id}`}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    <span>Book Service</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Mobile Full-Width + Add Vehicle CTA matching Screen 9 */}
        <div className="sm:hidden pt-1">
          <button
            type="button"
            onClick={openAddModal}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Vehicle</span>
          </button>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="max-w-xl w-full rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-lg p-6 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h2 className="text-lg font-bold text-[#1E293B]">
                {editingVehicle ? 'Edit Vehicle' : 'Add New Vehicle'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg bg-[#F8FAFC] text-[#64748B] hover:text-[#1E293B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {statusMsg && (
              <div
                className={`p-3 rounded-lg text-xs border ${
                  statusMsg.type === 'ok'
                    ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#16A34A]'
                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
                }`}
              >
                {statusMsg.text}
              </div>
            )}

            <form onSubmit={handleSaveVehicle} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                    Registration Number
                  </label>
                  <input
                    type="text"
                    required
                    value={plateNumber}
                    onChange={(e) => setPlateNumber(e.target.value)}
                    placeholder="TN 07 BR 1234"
                    className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                    Manufacturing Year
                  </label>
                  <input
                    type="number"
                    required
                    min={1970}
                    max={2030}
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E293B] mb-1">Brand</label>
                  <input
                    type="text"
                    required
                    value={make}
                    onChange={(e) => setMake(e.target.value)}
                    placeholder="Toyota"
                    className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E293B] mb-1">Model</label>
                  <input
                    type="text"
                    required
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="Innova"
                    className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E293B] mb-1">Fuel Type</label>
                  <select
                    value={fuelType}
                    onChange={(e) => setFuelType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
                  >
                    <option value="Petrol">Petrol</option>
                    <option value="Diesel">Diesel</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Electric">Electric</option>
                    <option value="CNG">CNG</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                    Vehicle Type
                  </label>
                  <select
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
                  >
                    <option value="Sedan">Sedan</option>
                    <option value="SUV">SUV</option>
                    <option value="Hatchback">Hatchback</option>
                    <option value="Truck">Truck</option>
                    <option value="Coupe">Coupe</option>
                    <option value="EV">EV</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                    Current Odometer
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={mileage}
                    onChange={(e) => setMileage(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                  Insurance Details
                </label>
                <input
                  type="text"
                  value={insuranceDetails}
                  onChange={(e) => setInsuranceDetails(e.target.value)}
                  placeholder="Policy #POL-9941 • Comprehensive Valid 2027"
                  className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                  Upload Vehicle Image
                </label>
                <ImageSourcePicker
                  label={uploadingImage ? 'Uploading to Storage...' : 'Choose Vehicle Photo'}
                  sublabel="Use Camera or pick from Saved Files"
                  loading={uploadingImage}
                  onFileSelected={handleImageUpload}
                >
                  <ImagePlus className="w-4 h-4" />
                  <span>{uploadingImage ? 'Uploading to Storage...' : 'Choose Vehicle Photo (Camera / Files)'}</span>
                </ImageSourcePicker>
                {imageUrl && (
                  <p className="text-[11px] text-[#16A34A] mt-1 truncate">Uploaded: {imageUrl}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-semibold bg-[#FFFFFF] border border-[#E2E8F0] text-[#64748B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingVehicle ? 'Save Vehicle' : 'Add Vehicle'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailVehicle && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h2 className="text-lg font-bold text-[#1E293B]">
                {detailVehicle.year} {detailVehicle.make} {detailVehicle.model}
              </h2>
              <button
                type="button"
                onClick={() => setDetailVehicle(null)}
                className="p-1.5 rounded-lg bg-[#F8FAFC] text-[#64748B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-2 border-b border-[#E2E8F0]">
                <span className="text-[#64748B]">Registration Plate</span>
                <span className="font-bold text-[#2563EB]">{detailVehicle.license_plate}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-[#E2E8F0]">
                <span className="text-[#64748B]">Fuel Type</span>
                <span className="font-semibold text-[#1E293B]">
                  {detailVehicle.fuel_type || 'Petrol'}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-[#E2E8F0]">
                <span className="text-[#64748B]">Vehicle Type</span>
                <span className="font-semibold text-[#1E293B]">
                  {detailVehicle.vehicle_type || 'Sedan'}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-[#E2E8F0]">
                <span className="text-[#64748B]">Current Odometer</span>
                <span className="font-semibold text-[#1E293B]">
                  {(detailVehicle.mileage ?? 0).toLocaleString()} mi
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-[#64748B]">Insurance Details</span>
                <span className="font-semibold text-[#1E293B]">
                  {detailVehicle.insurance_details || 'Not specified'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
