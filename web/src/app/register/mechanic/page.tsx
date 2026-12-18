'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Award,
  Building2,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Search,
  User,
  Wrench,
} from 'lucide-react';
import { AuthShell } from '@/components/auth/AuthShell';
import { useAuth } from '@/context/auth-context';
import { store } from '@/lib/supabase/client';
import { Garage } from '@/types/database';

export default function MechanicRegisterPage() {
  const router = useRouter();
  const { registerMechanic } = useAuth();
  const [garages, setGarages] = useState<Garage[]>([]);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [experience, setExperience] = useState('');
  const [specialization, setSpecialization] = useState('');

  const [registerNewCenter, setRegisterNewCenter] = useState(false);
  const [selectedGarageId, setSelectedGarageId] = useState('');
  const [serviceCenterName, setServiceCenterName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [centerPhone, setCenterPhone] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [locating, setLocating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);

  useEffect(() => {
    setGarages(store.getGarages());
    const unsub = store.subscribe('garages', () => setGarages(store.getGarages()));
    return () => unsub();
  }, []);

  const handleGeocodeNewCenter = async () => {
    const query = [address, city, stateName, postalCode].filter(Boolean).join(', ').trim();
    if (query.length < 3) {
      setErrorMsg('Enter workshop address, city, or postal code to detect coordinates.');
      return;
    }
    setLocating(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        latitude?: number;
        longitude?: number;
      };
      if (!res.ok || !json.ok || json.latitude == null || json.longitude == null) {
        setErrorMsg(json.error || 'Could not resolve workshop coordinates.');
      } else {
        setLatitude(String(json.latitude));
        setLongitude(String(json.longitude));
      }
    } catch {
      setErrorMsg('Unable to reach geocoding service.');
    } finally {
      setLocating(false);
    }
  };

  const handleDetectGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(String(pos.coords.latitude));
        setLongitude(String(pos.coords.longitude));
        setLocating(false);
      },
      () => {
        setLocating(false);
        setErrorMsg('GPS permission denied. Enter address and click Geocode.');
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmittedMsg(null);

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    let resolvedGarageId: string | undefined = selectedGarageId || undefined;
    let centerLabel = serviceCenterName.trim();

    if (registerNewCenter) {
      const latNum = Number(latitude);
      const lngNum = Number(longitude);
      if (!centerLabel || !address.trim()) {
        setErrorMsg('Enter your new Service Center name and workshop address.');
        return;
      }
      if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
        setErrorMsg('Click Geocode or GPS so your new service center has real map coordinates.');
        return;
      }

      setLoading(true);
      const createdCenter = await store.createGarageRecord({
        name: centerLabel,
        address: [address, city, stateName, postalCode].filter(Boolean).join(', '),
        city,
        state: stateName,
        postal_code: postalCode,
        latitude: latNum,
        longitude: lngNum,
        phone: centerPhone.trim() || phone.trim(),
        services_offered: [
          'General Service',
          'Engine Repair',
          'Brake Service',
          'Oil Change',
          'AC Repair',
          ...(specialization.trim() ? [specialization.trim()] : []),
        ],
      });
      if (!createdCenter.success || !createdCenter.garage) {
        setLoading(false);
        setErrorMsg(createdCenter.error || 'Could not register the new service center.');
        return;
      }
      resolvedGarageId = createdCenter.garage.id;
      centerLabel = createdCenter.garage.name;
    } else {
      const chosenGarage = garages.find((g) => g.id === selectedGarageId);
      centerLabel = chosenGarage?.name || serviceCenterName.trim();
      resolvedGarageId = chosenGarage?.id;
    }

    if (!centerLabel) {
      setLoading(false);
      setErrorMsg('Please select or register your Service Center.');
      return;
    }

    setLoading(true);
    const res = await registerMechanic({
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password,
      experience: experience.trim(),
      specialization: specialization.trim(),
      serviceCenterDetails: centerLabel,
      address: address.trim(),
      garageId: resolvedGarageId,
    });
    setLoading(false);

    if (res.error) {
      setErrorMsg(res.error ?? 'Mechanic registration failed.');
      return;
    }

    setSubmittedMsg('Mechanic account created! Redirecting to your dashboard...');
    router.replace('/mechanic/dashboard');
  };

  return (
    <AuthShell backHref="/select-role" backLabel="Back">
      <div className="w-full max-w-md sm:max-w-lg mx-auto rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-1.5">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center text-[#2563EB]">
            <Wrench className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#1E293B]">Mechanic Registration</h1>
          <p className="text-xs text-[#64748B]">Join as a Professional</p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {submittedMsg ? (
          <div className="p-5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] space-y-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#16A34A]">Submitted</p>
                <p className="text-xs text-[#1E293B]">{submittedMsg}</p>
              </div>
            </div>
            <Link
              href="/login/mechanic"
              className="block w-full py-2.5 rounded-full text-center text-xs font-semibold bg-[#2563EB] text-white"
            >
              Go to Mechanic Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="relative">
              <User className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
              />
            </div>

            <div className="relative">
              <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
              />
            </div>

            <div className="relative">
              <Phone className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone Number"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm Password"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative">
                <Award className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  placeholder="Experience (Years)"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
                />
              </div>

              <input
                type="text"
                required
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                placeholder="Specialization (e.g. Brakes, EV)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
              />
            </div>

            {/* Choose Existing vs Register Real Service Center */}
            <label className="flex items-center gap-2 text-xs font-semibold text-[#2563EB] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={registerNewCenter}
                onChange={(e) => setRegisterNewCenter(e.target.checked)}
                className="rounded border-[#CBD5E1] text-[#2563EB]"
              />
              <span>Register a New Service Center with GPS Coordinates</span>
            </label>

            {!registerNewCenter && (
              <select
                value={selectedGarageId}
                onChange={(e) => {
                  setSelectedGarageId(e.target.value);
                  const g = garages.find((item) => item.id === e.target.value);
                  if (g) {
                    setServiceCenterName(g.name);
                    setAddress(g.address);
                  }
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-sm text-[#1E293B]"
              >
                <option value="">Select Registered Service Center</option>
                {garages.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            )}

            <div className="relative">
              <Building2 className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={serviceCenterName}
                onChange={(e) => setServiceCenterName(e.target.value)}
                placeholder="Service Center Name"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
              />
            </div>

            <div className="relative">
              <MapPin className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Workshop Street Address"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] focus:border-[#2563EB] text-sm text-[#1E293B] placeholder-[#94A3B8] focus:outline-none"
              />
            </div>

            {registerNewCenter && (
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    className="px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                  />
                  <input
                    type="text"
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="State"
                    className="px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                  />
                  <input
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="Postal Code"
                    className="px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                  />
                </div>

                <input
                  type="tel"
                  value={centerPhone}
                  onChange={(e) => setCenterPhone(e.target.value)}
                  placeholder="Service Center Phone (defaults to your phone)"
                  className="w-full px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                />

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    step="any"
                    required
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    placeholder="Latitude"
                    className="px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                  />
                  <input
                    type="number"
                    step="any"
                    required
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                    placeholder="Longitude"
                    className="px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={locating}
                    onClick={() => void handleGeocodeNewCenter()}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB]"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>Geocode Address</span>
                  </button>
                  <button
                    type="button"
                    disabled={locating}
                    onClick={handleDetectGps}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-full text-xs font-semibold bg-[#FFFFFF] border border-[#E2E8F0] text-[#1E293B]"
                  >
                    <Compass className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>Use GPS</span>
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors disabled:opacity-60"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Register</span>
            </button>

            <p className="text-center text-xs text-[#64748B] pt-1">
              Already have an account?{' '}
              <Link href="/login/mechanic" className="font-semibold text-[#2563EB] hover:underline">
                Login
              </Link>
            </p>
          </form>
        )}
      </div>
    </AuthShell>
  );
}
