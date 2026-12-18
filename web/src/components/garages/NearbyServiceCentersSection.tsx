'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Building2,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Compass,
  FileText,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  Search,
  Star,
  X,
} from 'lucide-react';
import { InteractiveServiceMap } from '@/components/maps/InteractiveServiceMap';
import { useAuth } from '@/context/auth-context';
import {
  buildGoogleMapsDirectionsUrl,
  isServiceCenterOpenNow,
  useCustomerLocation,
} from '@/lib/location';
import { store } from '@/lib/supabase/client';
import { Garage, Job, Vehicle } from '@/types/database';

const RADIUS_OPTIONS = [5, 10, 20, 50] as const;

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

export interface NearbyServiceCentersSectionProps {
  compact?: boolean;
  defaultShowMap?: boolean;
}

export function NearbyServiceCentersSection({
  compact = false,
  defaultShowMap = false,
}: NearbyServiceCentersSectionProps) {
  const { user } = useAuth();
  const { location, detecting, errorMsg: locError, detectGpsLocation, setManualLocation } =
    useCustomerLocation(user?.id);

  const [radiusKm, setRadiusKm] = useState<number>(20);
  const [searchQuery, setSearchQuery] = useState('');
  const [manualQuery, setManualQuery] = useState('');
  const [changingLocation, setChangingLocation] = useState(false);
  const [showMap, setShowMap] = useState(defaultShowMap);

  const [centers, setCenters] = useState<Garage[]>([]);
  const [loadingCenters, setLoadingCenters] = useState(false);
  const [selectedGarage, setSelectedGarage] = useState<Garage | null>(null);
  const [detailGarage, setDetailGarage] = useState<Garage | null>(null);

  // Integrated inline booking state inside Details modal
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [bookingVehicleId, setBookingVehicleId] = useState('');
  const [bookingServiceType, setBookingServiceType] = useState(SERVICE_TYPES[0]);
  const [bookingDate, setBookingDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [bookingTime, setBookingTime] = useState('10:00 AM');
  const [bookingNotes, setBookingNotes] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedJob, setConfirmedJob] = useState<Job | null>(null);

  const fetchNearby = useCallback(async () => {
    setLoadingCenters(true);
    try {
      const results = await store.getNearbyServiceCenters({
        lat: location.latitude,
        lng: location.longitude,
        radiusKm,
        search: searchQuery,
      });
      setCenters(results);
      if (results.length > 0) {
        setSelectedGarage((prev) =>
          prev && results.some((r) => r.id === prev.id) ? prev : results[0]
        );
      }
    } finally {
      setLoadingCenters(false);
    }
  }, [location.latitude, location.longitude, radiusKm, searchQuery]);

  useEffect(() => {
    void fetchNearby();
  }, [fetchNearby]);

  useEffect(() => {
    const unsubGarages = store.subscribe('garages', () => void fetchNearby());
    return () => unsubGarages();
  }, [fetchNearby]);

  useEffect(() => {
    if (!user) return;
    const syncVeh = () => {
      const list = store.getVehicles(user.id);
      setVehicles(list);
      if (!bookingVehicleId && list.length > 0) setBookingVehicleId(list[0].id);
    };
    syncVeh();
    const unsub = store.subscribe('vehicles', syncVeh);
    return () => unsub();
  }, [user, bookingVehicleId]);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await setManualLocation(manualQuery);
    if (ok) {
      setChangingLocation(false);
    }
  };

  const openDetailsModal = (g: Garage) => {
    setDetailGarage(g);
    setSelectedGarage(g);
    setConfirmedJob(null);
    setBookingError(null);
    if (g.services_offered && g.services_offered.length > 0) {
      const matched = SERVICE_TYPES.find((s) =>
        g.services_offered!.some((gs) => gs.toLowerCase().includes(s.toLowerCase()))
      );
      if (matched) setBookingServiceType(matched);
    }
  };

  const handleInlineBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !detailGarage) return;
    setBookingError(null);
    if (!bookingVehicleId) {
      setBookingError('Please add or select a registered vehicle before booking.');
      return;
    }

    setBookingSubmitting(true);
    const chosenVehicle = vehicles.find((v) => v.id === bookingVehicleId);
    const created = store.bookService({
      customer_id: user.id,
      vehicle_id: bookingVehicleId,
      garage_id: detailGarage.id,
      bay_number: 'Intake Queue',
      service_type: bookingServiceType,
      booking_date: new Date(bookingDate).toISOString(),
      preferred_time: bookingTime,
      intake_mileage: chosenVehicle?.mileage ?? undefined,
      customer_concern: bookingNotes.trim() || `${bookingServiceType} requested`,
      actor_name: user.full_name,
    });
    setBookingSubmitting(false);
    setConfirmedJob(created);
  };

  const displayedCenters = compact ? centers.slice(0, 4) : centers;
  const hasLocation = location.latitude != null && location.longitude != null;

  return (
    <div className="space-y-4">
      {/* Location Detection & Manual Search Strip */}
      <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center text-[#2563EB] shrink-0">
              {detecting ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <MapPin className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
                {location.source === 'gps'
                  ? 'Automatic GPS Location'
                  : location.source === 'manual'
                  ? 'Selected Service Area'
                  : 'Customer Location'}
              </div>
              <div className="text-sm sm:text-base font-bold text-[#1E293B]">
                {detecting
                  ? 'Detecting your current location...'
                  : hasLocation
                  ? `Current Location: ${location.formattedAddress}`
                  : 'Location access not granted yet'}
              </div>
              {hasLocation && location.postalCode && (
                <div className="text-[11px] text-[#64748B]">Postal Code: {location.postalCode}</div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void detectGpsLocation()}
              disabled={detecting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2563EB] disabled:opacity-50"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Detect GPS</span>
            </button>

            <button
              type="button"
              onClick={() => setChangingLocation((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#2563EB] text-[#1E293B]"
            >
              <span>Change Location</span>
            </button>

            {compact && (
              <>
                <button
                  type="button"
                  onClick={() => setShowMap((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{showMap ? 'Hide Map' : 'View on Map'}</span>
                </button>
                <Link
                  href="/customer/service-centers"
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-full text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  <span>View All</span>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Permission Denied Notice OR Error */}
        {(location.permissionDenied || locError) && (
          <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
            <span>
              {locError ||
                'Location access is required for automatic nearby results. Allow browser location or search manually by city, area, or postal code.'}
            </span>
          </div>
        )}

        {/* Manual City / Area / Postal Code Search */}
        {(changingLocation || location.permissionDenied || !hasLocation) && (
          <form onSubmit={handleManualSubmit} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={manualQuery}
                onChange={(e) => setManualQuery(e.target.value)}
                placeholder="Enter city, area, or postal code (e.g., Anna Nagar Chennai, 600040, Bengaluru)..."
                className="w-full pl-10 pr-4 py-2 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] focus:border-[#2563EB] text-xs sm:text-sm text-[#1E293B] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={detecting}
              className="px-5 py-2 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white shrink-0 disabled:opacity-50"
            >
              Set Location
            </button>
          </form>
        )}

        {/* Search Service Centers + Distance Radius Pills */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1 border-t border-[#E2E8F0]">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search service center name, brake/AC service, area..."
              className="w-full pl-10 pr-4 py-2 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-xs sm:text-sm text-[#1E293B] focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#64748B] mr-1">Radius:</span>
            {RADIUS_OPTIONS.map((km) => (
              <button
                key={km}
                type="button"
                onClick={() => setRadiusKm(km)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  radiusKm === km
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE]'
                }`}
              >
                {km} KM
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Map Section */}
      {showMap && (
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#1E293B]">
                Interactive Nearby Service Centers Map
              </h3>
              <p className="text-xs text-[#64748B]">
                Blue dot marks your current location. Tap any garage pin to inspect distance or
                open directions.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#EFF6FF] text-[11px] font-semibold text-[#2563EB]">
              {centers.length} center{centers.length === 1 ? '' : 's'} within {radiusKm} KM
            </span>
          </div>

          <InteractiveServiceMap
            customerLat={location.latitude}
            customerLng={location.longitude}
            customerLabel={location.formattedAddress}
            garages={centers}
            selectedGarageId={selectedGarage?.id}
            onSelectGarage={(g) => setSelectedGarage(g)}
            heightClass={compact ? 'h-72 sm:h-80' : 'h-80 sm:h-[430px]'}
          />
        </div>
      )}

      {/* Nearby Service Center Cards Grid */}
      {loadingCenters ? (
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] p-10 text-center text-xs text-[#64748B] flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
          <span>Querying nearby verified service centers...</span>
        </div>
      ) : displayedCenters.length === 0 ? (
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] p-8 text-center space-y-3">
          <Building2 className="w-8 h-8 text-[#94A3B8] mx-auto" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-[#1E293B]">
              No service centers found within {radiusKm} KM
            </h3>
            <p className="text-xs text-[#64748B] max-w-md mx-auto">
              Try increasing the search radius to 50 KM, clearing the service keyword filter, or
              switching your search location.
            </p>
          </div>
          {radiusKm < 50 && (
            <button
              type="button"
              onClick={() => setRadiusKm(50)}
              className="px-4 py-2 rounded-full text-xs font-semibold bg-[#2563EB] text-white"
            >
              Expand Search to 50 KM
            </button>
          )}
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 ${
            compact ? 'md:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3'
          } gap-4`}
        >
          {displayedCenters.map((g) => {
            const openStatus = isServiceCenterOpenNow(g.operating_hours);
            const directionsUrl = buildGoogleMapsDirectionsUrl({
              destLat: g.latitude,
              destLng: g.longitude,
              destAddress: g.address,
              originLat: location.latitude,
              originLng: location.longitude,
            });
            const isSelected = selectedGarage?.id === g.id;

            return (
              <div
                key={g.id}
                onClick={() => setSelectedGarage(g)}
                className={`rounded-2xl bg-[#FFFFFF] border overflow-hidden shadow-sm flex flex-col justify-between transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#2563EB] ring-1 ring-[#BFDBFE]'
                    : 'border-[#E2E8F0] hover:border-[#94A3B8]'
                }`}
              >
                <div>
                  {/* Service Center Image + Distance + Open/Closed Pill */}
                  <div className="h-40 bg-[#EFF6FF] relative overflow-hidden border-b border-[#E2E8F0]">
                    {g.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={g.image_url}
                        alt={g.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-[#2563EB]">
                        <Building2 className="w-10 h-10" />
                      </div>
                    )}

                    <span
                      className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-sm ${
                        openStatus.isOpen
                          ? 'bg-[#DCFCE7] text-[#16A34A]'
                          : 'bg-[#FEE2E2] text-[#DC2626]'
                      }`}
                    >
                      {openStatus.label}
                    </span>

                    {g.distance_km != null && (
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#FFFFFF]/95 border border-[#E2E8F0] text-[11px] font-bold text-[#2563EB] inline-flex items-center gap-1 shadow-sm">
                        <Navigation className="w-3 h-3" />
                        {g.distance_km.toFixed(1)} KM
                      </span>
                    )}
                  </div>

                  <div className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-[#1E293B] leading-snug">
                        {g.name}
                      </h3>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-xs font-bold shrink-0">
                        <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                        {g.rating_avg.toFixed(1)}
                      </span>
                    </div>

                    <p className="text-xs text-[#64748B] flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#94A3B8] shrink-0 mt-0.5" />
                      <span>
                        {[
                          g.address,
                          g.city && !g.address.toLowerCase().includes(g.city.toLowerCase()) ? g.city : null,
                          g.state && !g.address.toLowerCase().includes(g.state.toLowerCase()) ? g.state : null,
                          g.postal_code && !g.address.includes(g.postal_code) ? g.postal_code : null,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </span>
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B]">
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-[#2563EB]" />
                        {g.phone || 'Contact Shop'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#16A34A]" />
                        {g.operating_hours || 'Mon-Sat: 8:00 AM - 7:00 PM'}
                      </span>
                    </div>

                    {/* Available Services Pills */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(g.services_offered || ['General Service', 'Brake Service', 'Oil Change'])
                        .slice(0, 4)
                        .map((srv) => (
                          <span
                            key={srv}
                            className="px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[10px] font-semibold"
                          >
                            {srv}
                          </span>
                        ))}
                    </div>
                  </div>
                </div>

                {/* Actions Row: View Details, Book Service, Get Directions */}
                <div className="px-4 py-3 border-t border-[#E2E8F0] bg-[#F8FAFC] grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openDetailsModal(g);
                    }}
                    className="py-2 rounded-full text-[11px] font-semibold bg-[#FFFFFF] border border-[#E2E8F0] hover:border-[#2563EB] text-[#1E293B]"
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openDetailsModal(g);
                    }}
                    className="py-2 rounded-full text-[11px] font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                  >
                    Book Service
                  </button>
                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="py-2 rounded-full text-[11px] font-semibold bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2563EB] text-center"
                  >
                    Directions
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Service Center Details + Integrated Vehicle Booking Modal */}
      {detailGarage && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          onClick={() => setDetailGarage(null)}
        >
          <div
            className="max-w-xl w-full rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-[#1E293B]">{detailGarage.name}</h2>
                  <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-xs font-bold">
                    ★ {detailGarage.rating_avg.toFixed(1)}
                  </span>
                </div>
                <p className="text-xs text-[#64748B] mt-0.5">{detailGarage.address}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailGarage(null)}
                className="p-1.5 rounded-full bg-[#F8FAFC] text-[#64748B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {detailGarage.image_url && (
              <div className="h-44 rounded-xl overflow-hidden border border-[#E2E8F0]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={detailGarage.image_url}
                  alt={detailGarage.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5">
              <div>
                <span className="text-[#64748B] block">Contact Number</span>
                <span className="font-bold text-[#1E293B]">{detailGarage.phone || 'N/A'}</span>
              </div>
              <div>
                <span className="text-[#64748B] block">Opening Hours</span>
                <span className="font-bold text-[#1E293B]">
                  {detailGarage.operating_hours || 'Mon-Sat: 8:00 AM - 7:00 PM'}
                </span>
              </div>
              <div>
                <span className="text-[#64748B] block">Distance</span>
                <span className="font-bold text-[#2563EB]">
                  {detailGarage.distance_km != null
                    ? `${detailGarage.distance_km.toFixed(1)} KM from your location`
                    : 'Distance available once location is set'}
                </span>
              </div>
              <div>
                <span className="text-[#64748B] block">Service Bays</span>
                <span className="font-bold text-[#1E293B]">{detailGarage.total_bays} Bays</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(detailGarage.services_offered || SERVICE_TYPES).map((srv) => (
                <span
                  key={srv}
                  className="px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[11px] font-semibold"
                >
                  {srv}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={buildGoogleMapsDirectionsUrl({
                  destLat: detailGarage.latitude,
                  destLng: detailGarage.longitude,
                  destAddress: detailGarage.address,
                  originLat: location.latitude,
                  originLng: location.longitude,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#2563EB]"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Get Directions</span>
              </a>
              <Link
                href={`/customer/book-service?garageId=${detailGarage.id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#F8FAFC] border border-[#E2E8F0] text-[#1E293B]"
              >
                <CalendarPlus className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>Open Full Booking Page</span>
              </Link>
            </div>

            {/* Integrated Booking Form inside Details Modal */}
            <div className="pt-4 border-t border-[#E2E8F0]">
              {confirmedJob ? (
                <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] p-4 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#16A34A]">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Booking Confirmed at {detailGarage.name}</span>
                  </div>
                  <p className="text-xs text-[#1E293B]">
                    Booking Ref:{' '}
                    <strong className="text-[#2563EB]">
                      {confirmedJob.booking_reference || confirmedJob.job_number}
                    </strong>{' '}
                    • Job Card: <strong>{confirmedJob.job_number}</strong>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/job-cards/${confirmedJob.id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#2563EB] text-white"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Open Digital Job Card</span>
                    </Link>
                    <Link
                      href={`/customer/tracking/${confirmedJob.id}`}
                      className="px-4 py-2 rounded-full text-xs font-semibold bg-[#FFFFFF] border border-[#E2E8F0] text-[#1E293B]"
                    >
                      Live Tracking
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleInlineBook} className="space-y-3">
                  <h3 className="text-sm font-bold text-[#1E293B]">
                    Quick Book at {detailGarage.name}
                  </h3>

                  {bookingError && (
                    <div className="p-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626]">
                      {bookingError}
                    </div>
                  )}

                  {vehicles.length === 0 ? (
                    <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E] flex items-center justify-between gap-2">
                      <span>Register a vehicle first to book service here.</span>
                      <Link
                        href="/customer/vehicles"
                        className="px-3 py-1 rounded-full bg-[#2563EB] text-white font-semibold shrink-0"
                      >
                        Add Vehicle
                      </Link>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#1E293B] mb-1">
                            Select Vehicle
                          </label>
                          <select
                            required
                            value={bookingVehicleId}
                            onChange={(e) => setBookingVehicleId(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                          >
                            {vehicles.map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.year} {v.make} {v.model} ({v.license_plate})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-[#1E293B] mb-1">
                            Service Type
                          </label>
                          <select
                            value={bookingServiceType}
                            onChange={(e) => setBookingServiceType(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                          >
                            {SERVICE_TYPES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#1E293B] mb-1">
                            Preferred Date
                          </label>
                          <input
                            type="date"
                            required
                            value={bookingDate}
                            onChange={(e) => setBookingDate(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#1E293B] mb-1">
                            Preferred Time
                          </label>
                          <select
                            value={bookingTime}
                            onChange={(e) => setBookingTime(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                          >
                            {['09:00 AM', '10:00 AM', '11:30 AM', '02:00 PM', '04:00 PM'].map(
                              (t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              )
                            )}
                          </select>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={bookingNotes}
                        onChange={(e) => setBookingNotes(e.target.value)}
                        placeholder="Describe vehicle concern (optional)..."
                        className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] text-xs text-[#1E293B]"
                      />

                      <button
                        type="submit"
                        disabled={bookingSubmitting}
                        className="w-full py-2.5 rounded-full text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                      >
                        {bookingSubmitting ? 'Saving Booking...' : 'Confirm Booking'}
                      </button>
                    </>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
