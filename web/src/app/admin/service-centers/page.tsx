'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Compass,
  Loader2,
  MapPin,
  Phone,
  Plus,
  Search,
  Star,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { ImageSourcePicker } from '@/components/media/ImageSourcePicker';
import { getAdminNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { Garage } from '@/types/database';

const AVAILABLE_SERVICES = [
  'General Service',
  'Engine Repair',
  'Brake Service',
  'Oil Change',
  'AC Repair',
  'Electrical Repair',
  'Tyre Service',
  'Wheel Alignment',
  'EV Diagnostics',
];

export default function AdminServiceCentersPage() {
  const [garages, setGarages] = useState<Garage[]>([]);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [operatingHours, setOperatingHours] = useState('Mon-Sat: 8:00 AM - 7:00 PM');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [totalBays, setTotalBays] = useState(6);
  const [selectedServices, setSelectedServices] = useState<string[]>([
    'General Service',
    'Brake Service',
    'Oil Change',
  ]);
  const [imageUrl, setImageUrl] = useState('');

  const [uploadingImg, setUploadingImg] = useState(false);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadGarages = useCallback(() => {
    setGarages(store.getGarages());
  }, []);

  useEffect(() => {
    loadGarages();
    const unsub = store.subscribe('garages', loadGarages);
    return () => unsub();
  }, [loadGarages]);

  const toggleService = (srv: string) => {
    setSelectedServices((prev) =>
      prev.includes(srv) ? prev.filter((s) => s !== srv) : [...prev, srv]
    );
  };

  const handleGeocodeAddress = async () => {
    const query = [address, city, stateName, postalCode].filter(Boolean).join(', ').trim();
    if (query.length < 3) {
      setFeedback({ type: 'err', text: 'Enter address, city, or postal code first.' });
      return;
    }
    setLocating(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        latitude?: number;
        longitude?: number;
        city?: string;
        state?: string;
        postalCode?: string;
      };
      if (!res.ok || !json.ok || json.latitude == null || json.longitude == null) {
        setFeedback({ type: 'err', text: json.error || 'Could not geocode address.' });
      } else {
        setLatitude(String(json.latitude));
        setLongitude(String(json.longitude));
        if (!city && json.city) setCity(json.city);
        if (!stateName && json.state) setStateName(json.state);
        if (!postalCode && json.postalCode) setPostalCode(json.postalCode);
        setFeedback({
          type: 'ok',
          text: `Resolved coordinates (${json.latitude.toFixed(5)}, ${json.longitude.toFixed(5)}).`,
        });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Network error reaching geocoding service.' });
    } finally {
      setLocating(false);
    }
  };

  const handleUseBrowserGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setFeedback({ type: 'err', text: 'Browser GPS unavailable.' });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLatitude(String(lat));
        setLongitude(String(lng));
        try {
          const res = await fetch(`/api/geocode?lat=${lat}&lng=${lng}`);
          const data = (await res.json()) as {
            city?: string;
            state?: string;
            postalCode?: string;
          };
          if (!city && data.city) setCity(data.city);
          if (!stateName && data.state) setStateName(data.state);
          if (!postalCode && data.postalCode) setPostalCode(data.postalCode);
        } catch {
          // Keep coords even if reverse geocode fails
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setFeedback({ type: 'err', text: 'Location permission denied. Enter coordinates or geocode address.' });
      }
    );
  };

  const handleImageFile = async (file: File) => {
    setUploadingImg(true);
    setFeedback(null);
    const url = await store.uploadFileToStorage('garages', file);
    setUploadingImg(false);
    if (url) {
      setImageUrl(url);
      setFeedback({ type: 'ok', text: 'Service center photo uploaded to Supabase Storage.' });
    } else {
      setFeedback({ type: 'err', text: 'Could not upload service center photo.' });
    }
  };

  const handleRegisterCenter = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const latNum = Number(latitude);
    const lngNum = Number(longitude);
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      setFeedback({
        type: 'err',
        text: 'Please resolve or enter valid GPS latitude and longitude coordinates.',
      });
      return;
    }

    setSaving(true);
    const res = await store.createGarageRecord({
      name,
      address: [address, city, stateName, postalCode].filter(Boolean).join(', '),
      city,
      state: stateName,
      postal_code: postalCode,
      latitude: latNum,
      longitude: lngNum,
      phone,
      email,
      operating_hours: operatingHours,
      services_offered: selectedServices,
      image_url: imageUrl || undefined,
      total_bays: Number(totalBays) || 6,
    });
    setSaving(false);

    if (!res.success) {
      setFeedback({ type: 'err', text: res.error || 'Could not register service center.' });
      return;
    }

    setName('');
    setAddress('');
    setCity('');
    setStateName('');
    setPostalCode('');
    setPhone('');
    setEmail('');
    setLatitude('');
    setLongitude('');
    setImageUrl('');
    setFeedback({
      type: 'ok',
      text: `Registered "${res.garage?.name}" with live GPS coordinates and default service bays.`,
    });
  };

  return (
    <DashboardShell
      title="Service Centers"
      subtitle="Register & manage partner garages with verified GPS coordinates"
      navItems={getAdminNavItems()}
    >
      <div className="space-y-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B]">
            Service Center Registration &amp; Directory
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            Every registered garage includes real coordinates, services, hours, and contact details
            so customers find accurate nearby workshops.
          </p>
        </div>

        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
              feedback.type === 'ok'
                ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#16A34A]'
                : 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
            }`}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Register Service Center Form */}
        <form
          onSubmit={handleRegisterCenter}
          className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 sm:p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#1E293B] flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#2563EB]" />
            <span>Register New Service Center</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Service Center Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Marina Bay Auto Specialists"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs sm:text-sm text-[#1E293B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Contact Number
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 44 2811 4500"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs sm:text-sm text-[#1E293B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Contact Email (Optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="support@garage.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs sm:text-sm text-[#1E293B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Street Address
              </label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="42 Mount Road, Guindy"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs sm:text-sm text-[#1E293B]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">City</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Chennai"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs sm:text-sm text-[#1E293B]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">Postal Code</label>
              <input
                type="text"
                required
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="600032"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs sm:text-sm text-[#1E293B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5 items-end">
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">State</label>
              <input
                type="text"
                required
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="Tamil Nadu"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs sm:text-sm text-[#1E293B]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Latitude
              </label>
              <input
                type="number"
                step="any"
                required
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="13.0067"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs sm:text-sm text-[#1E293B]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Longitude
              </label>
              <input
                type="number"
                step="any"
                required
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="80.2206"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs sm:text-sm text-[#1E293B]"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={locating}
                onClick={() => void handleGeocodeAddress()}
                className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2.5 rounded-full text-xs font-semibold bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2563EB]"
              >
                {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                <span>Geocode</span>
              </button>
              <button
                type="button"
                disabled={locating}
                onClick={handleUseBrowserGps}
                className="inline-flex items-center justify-center gap-1 px-3 py-2.5 rounded-full text-xs font-semibold bg-[#F8FAFC] border border-[#E2E8F0] text-[#1E293B]"
                title="Use Current GPS"
              >
                <Compass className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>GPS</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Opening Hours
              </label>
              <input
                type="text"
                value={operatingHours}
                onChange={(e) => setOperatingHours(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs sm:text-sm text-[#1E293B]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1">
                Service Bays
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={totalBays}
                onChange={(e) => setTotalBays(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs sm:text-sm text-[#1E293B]"
              />
            </div>
          </div>

          {/* Services Checkboxes */}
          <div>
            <label className="block text-xs font-semibold text-[#1E293B] mb-2">
              Available Services
            </label>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_SERVICES.map((srv) => {
                const active = selectedServices.includes(srv);
                return (
                  <button
                    key={srv}
                    type="button"
                    onClick={() => toggleService(srv)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-[#2563EB] border-[#2563EB] text-white'
                        : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B]'
                    }`}
                  >
                    {srv}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Service Center Image Upload with Camera & Saved Files */}
          <div>
            <label className="block text-xs font-semibold text-[#1E293B] mb-1">
              Service Center Image
            </label>
            <ImageSourcePicker
              label="Upload Service Center Photo (Camera or Saved Files)"
              loading={uploadingImg}
              onFileSelected={handleImageFile}
            />
            {imageUrl && (
              <p className="text-[11px] text-[#16A34A] mt-1 truncate">Uploaded: {imageUrl}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Building2 className="w-4 h-4" />}
            <span>Register Service Center</span>
          </button>
        </form>

        {/* Registered Service Centers Directory */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {garages.map((g) => (
            <div
              key={g.id}
              className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#1E293B]">{g.name}</h3>
                  <p className="text-xs text-[#64748B] flex items-start gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                    <span>{g.address}</span>
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-xs font-bold shrink-0">
                  <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                  {g.rating_avg.toFixed(1)}
                </span>
              </div>

              <div className="text-xs text-[#64748B] space-y-1">
                <div className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>{g.phone}</span>
                </div>
                {g.latitude != null && g.longitude != null && (
                  <div className="text-[11px] text-[#2563EB] font-medium">
                    GPS: {g.latitude.toFixed(4)}, {g.longitude.toFixed(4)}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0]">
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                    g.is_active !== false
                      ? 'bg-[#DCFCE7] text-[#16A34A]'
                      : 'bg-[#FEE2E2] text-[#DC2626]'
                  }`}
                >
                  {g.is_active !== false ? 'Active' : 'Inactive'}
                </span>

                <button
                  type="button"
                  onClick={() => void store.toggleGarageActive(g.id, g.is_active === false)}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#2563EB] text-[#1E293B]"
                >
                  {g.is_active !== false ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
