'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  FileText,
  ImagePlus,
  Loader2,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { ImageSourcePicker } from '@/components/media/ImageSourcePicker';
import { useAuth } from '@/context/auth-context';
import { getCustomerNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { Garage, Job, Vehicle } from '@/types/database';

const SERVICE_TYPES = [
  'General Service',
  'Engine Repair',
  'Brake Service',
  'Oil Change',
  'AC Repair',
  'Electrical Repair',
  'Tyre Service',
  'Other',
];

function BookServiceContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [garages, setGarages] = useState<Garage[]>([]);

  const [vehicleId, setVehicleId] = useState(searchParams.get('vehicleId') || '');
  const [garageId, setGarageId] = useState(searchParams.get('garageId') || '');
  const [serviceType, setServiceType] = useState(SERVICE_TYPES[0]);
  const [preferredDate, setPreferredDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [preferredTime, setPreferredTime] = useState('10:00 AM');
  const [odometer, setOdometer] = useState<number>(0);
  const [problemDescription, setProblemDescription] = useState('');
  const [supportingUrl, setSupportingUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedJob, setConfirmedJob] = useState<Job | null>(null);

  useEffect(() => {
    if (!user) return;
    const vList = store.getVehicles(user.id);
    const gList = store.getGarages();
    setVehicles(vList);
    setGarages(gList);
    if (!vehicleId && vList.length > 0) {
      setVehicleId(vList[0].id);
      setOdometer(vList[0].mileage ?? 0);
    }
    if (!garageId && gList.length > 0) {
      setGarageId(gList[0].id);
    }
  }, [user, vehicleId, garageId]);

  const handleUploadSupporting = async (file: File) => {
    if (!file) return;
    setUploading(true);
    const url = await store.uploadFileToStorage('bookings', file);
    setUploading(false);
    if (url) setSupportingUrl(url);
  };

  const handleBook = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!user) return;
    if (!vehicleId) {
      setErrorMsg('Please select or add a vehicle first.');
      return;
    }
    if (!garageId) {
      setErrorMsg('Please select a service center.');
      return;
    }

    setSubmitting(true);
    const created = store.bookService({
      customer_id: user.id,
      vehicle_id: vehicleId,
      garage_id: garageId,
      bay_number: 'Intake Queue',
      service_type: serviceType,
      booking_date: new Date(preferredDate).toISOString(),
      preferred_time: preferredTime,
      intake_mileage: Number(odometer) || undefined,
      customer_concern: problemDescription.trim(),
      actor_name: user.full_name,
    });

    if (supportingUrl && created) {
      store.addMedia({
        job_id: created.id,
        uploader_id: user.id,
        uploader_name: user.full_name,
        url: supportingUrl,
        media_type: 'photo',
        caption: `Customer booking supporting photo (${serviceType})`,
        annotations: [],
      });
    }

    setSubmitting(false);
    setConfirmedJob(created);
  };

  return (
    <DashboardShell
      title="Book Service"
      subtitle="Schedule appointment and open Digital Job Card"
      navItems={getCustomerNavItems()}
    >
      <div className="max-w-xl mx-auto space-y-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">Book Service</h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Schedule your vehicle appointment and generate a live Digital Job Card.
          </p>
        </div>

        {confirmedJob ? (
          <div className="rounded-2xl bg-[#FFFFFF] border border-[#BBF7D0] shadow-sm p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-7 h-7 text-[#16A34A] shrink-0" />
              <div>
                <h2 className="text-lg font-bold text-[#16A34A]">Booking Confirmed</h2>
                <p className="text-xs text-[#64748B] mt-1">
                  Your service center has been notified and your Digital Job Card is active.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 text-xs">
              <div>
                <span className="text-[#64748B] block">Booking Reference</span>
                <span className="text-base font-bold text-[#2563EB]">
                  {confirmedJob.booking_reference || confirmedJob.job_number}
                </span>
              </div>
              <div>
                <span className="text-[#64748B] block">Digital Job Card</span>
                <span className="text-base font-bold text-[#1E293B]">
                  {confirmedJob.job_number}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link
                href={`/job-cards/${confirmedJob.id}`}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
              >
                <FileText className="w-4 h-4" />
                <span>Open Job Card</span>
              </Link>
              <Link
                href={`/customer/tracking/${confirmedJob.id}`}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB]"
              >
                Live Tracking
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleBook}
            className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-7 space-y-4"
          >
            {errorMsg && (
              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626] flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                <span>{errorMsg}</span>
              </div>
            )}

            {vehicles.length === 0 && (
              <div className="p-4 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] text-xs text-[#92400E] flex items-center justify-between gap-3">
                <span>Please register at least one vehicle before booking service.</span>
                <Link
                  href="/customer/vehicles"
                  className="px-3 py-1.5 rounded-full bg-[#F59E0B] text-white font-semibold shrink-0"
                >
                  Add Vehicle
                </Link>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                Select Vehicle
              </label>
              <select
                required
                value={vehicleId}
                onChange={(e) => {
                  setVehicleId(e.target.value);
                  const found = vehicles.find((v) => v.id === e.target.value);
                  if (found) setOdometer(found.mileage ?? 0);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
              >
                <option value="">Choose a vehicle</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.year} {v.make} {v.model} ({v.license_plate})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                Select Service Center
              </label>
              <select
                required
                value={garageId}
                onChange={(e) => setGarageId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
              >
                <option value="">Choose service center</option>
                {garages.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                Service Type
              </label>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
              >
                {SERVICE_TYPES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                  Preferred Date
                </label>
                <input
                  type="date"
                  required
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                  Preferred Time
                </label>
                <select
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
                >
                  {['09:00 AM', '10:00 AM', '11:30 AM', '02:00 PM', '04:00 PM'].map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                Current Odometer (mi)
              </label>
              <input
                type="number"
                min={0}
                value={odometer}
                onChange={(e) => setOdometer(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                Description
              </label>
              <textarea
                rows={3}
                value={problemDescription}
                onChange={(e) => setProblemDescription(e.target.value)}
                placeholder="Engine check, noise when braking, or warning light..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                Upload Supporting Image (Optional)
              </label>
              <ImageSourcePicker
                label={uploading ? 'Uploading photo...' : 'Upload Supporting Vehicle Photo'}
                sublabel="Take a photo with Camera or select from Saved Files"
                loading={uploading}
                onFileSelected={handleUploadSupporting}
              >
                <ImagePlus className="w-4 h-4" />
                <span>{uploading ? 'Uploading photo...' : 'Upload Photo (Camera or Saved Files)'}</span>
              </ImageSourcePicker>
              {supportingUrl && (
                <p className="text-[11px] text-[#16A34A] mt-1 truncate">
                  Photo attached: {supportingUrl}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || vehicles.length === 0}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white disabled:opacity-50 transition-colors"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CalendarPlus className="w-4 h-4" />
              )}
              <span>Confirm Booking</span>
            </button>
          </form>
        )}
      </div>
    </DashboardShell>
  );
}

export default function BookServicePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-[#64748B]">
          Loading booking form...
        </div>
      }
    >
      <BookServiceContent />
    </Suspense>
  );
}
