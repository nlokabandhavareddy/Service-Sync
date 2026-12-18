import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import TrackingMapCanvas, { TrackingGaragePin } from './TrackingMapCanvas';
import { SYNC_BASE_URL } from '../services/api';
import {
  bookServiceMobile,
  getNearbyServiceCentersMobile,
} from '../services/supabase';

const RADIUS_OPTIONS = [5, 10, 20, 50];
const SERVICE_TYPES = [
  'General Service',
  'Engine Repair',
  'Brake Service',
  'Oil Change',
  'AC Repair',
  'Electrical Repair',
  'Tyre Service',
];

interface LiveTrackingExplorerProps {
  vehicles: any[];
  mode?: 'tracking' | 'book';
  onBookingCreated?: () => void;
}

export function LiveTrackingExplorer({
  vehicles,
  mode = 'tracking',
  onBookingCreated,
}: LiveTrackingExplorerProps) {
  const { width } = useWindowDimensions();
  const isWide = width >= 960;
  const isMedium = width >= 640 && width < 960;

  const [customerCoords, setCustomerCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationLabel, setLocationLabel] = useState('Detecting your current location...');
  const [postalCode, setPostalCode] = useState('');
  const [detectingGps, setDetectingGps] = useState(false);
  const [changingLocation, setChangingLocation] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [manualSearching, setManualSearching] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);
  const [locationSource, setLocationSource] = useState<'gps' | 'manual'>('gps');
  const manualOverrideRef = useRef(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [radiusKm, setRadiusKm] = useState<number>(20);
  const [centers, setCenters] = useState<any[]>([]);
  const [loadingCenters, setLoadingCenters] = useState(false);
  const [selectedGarageId, setSelectedGarageId] = useState<string | null>(null);

  // Modals
  const [detailGarage, setDetailGarage] = useState<any | null>(null);
  const [bookGarage, setBookGarage] = useState<any | null>(null);
  const [selectedVehicleId, setSelectedVehicleId] = useState(vehicles[0]?.id || '');
  const [serviceType, setServiceType] = useState(SERVICE_TYPES[0]);
  const [concern, setConcern] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);

  const detectGps = () => {
    manualOverrideRef.current = false;
    setManualError(null);
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setLocationLabel('Search city, area, or postal code');
      setChangingLocation(true);
      return;
    }
    setDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCustomerCoords({ lat, lng });
        setLocationSource('gps');
        setSelectedGarageId(null);
        try {
          const res = await fetch(
            `${SYNC_BASE_URL}/api/geocode?lat=${lat}&lng=${lng}`
          );
          const json = await res.json();
          if (json?.ok && json.formattedAddress) {
            setLocationLabel(json.formattedAddress);
            setPostalCode(json.postalCode ? String(json.postalCode) : '');
          } else {
            const bdc = await fetch(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
            ).then((r) => r.json());
            const label = [bdc.locality, bdc.city, bdc.principalSubdivision]
              .filter(Boolean)
              .filter((v: string, i: number, arr: string[]) => arr.indexOf(v) === i)
              .join(', ');
            setLocationLabel(label || `${lat.toFixed(3)}, ${lng.toFixed(3)}`);
            setPostalCode(bdc.postcode ? String(bdc.postcode) : '');
          }
        } catch {
          setLocationLabel(`${lat.toFixed(3)}, ${lng.toFixed(3)}`);
        } finally {
          setDetectingGps(false);
        }
      },
      () => {
        setDetectingGps(false);
        setLocationLabel('Location permission denied — set city or postal code');
        setChangingLocation(true);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  useEffect(() => {
    let active = true;
    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          if (!active || manualOverrideRef.current) return;
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setCustomerCoords({ lat, lng });
          setLocationSource('gps');
          try {
            const res = await fetch(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
            );
            const json = await res.json();
            if (!active || manualOverrideRef.current) return;
            const label = [json.locality, json.city, json.principalSubdivision]
              .filter(Boolean)
              .filter((v, i, arr) => arr.indexOf(v) === i)
              .join(', ');
            setLocationLabel(label || `${lat.toFixed(3)}, ${lng.toFixed(3)}`);
            if (json.postcode) setPostalCode(String(json.postcode));
          } catch {
            if (active && !manualOverrideRef.current) {
              setLocationLabel(`${lat.toFixed(3)}, ${lng.toFixed(3)}`);
            }
          }
        },
        () => {
          if (!active || manualOverrideRef.current) return;
          setLocationLabel('Location permission denied — set city or postal code');
          setChangingLocation(true);
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    } else {
      const t = setTimeout(() => {
        if (!active || manualOverrideRef.current) return;
        setLocationLabel('Search city, area, or postal code');
        setChangingLocation(true);
      }, 0);
      return () => {
        active = false;
        clearTimeout(t);
      };
    }
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadCenters = async () => {
      setLoadingCenters(true);
      try {
        const list = await getNearbyServiceCentersMobile({
          lat: customerCoords?.lat ?? null,
          lng: customerCoords?.lng ?? null,
          radiusKm,
          search: searchQuery,
        });
        if (!active) return;
        setCenters(list);
        if (list.length > 0) {
          setSelectedGarageId((prev) =>
            prev && list.some((g: any) => g.id === prev) ? prev : list[0].id
          );
        } else {
          setSelectedGarageId(null);
        }
      } finally {
        if (active) setLoadingCenters(false);
      }
    };
    void loadCenters();
    return () => {
      active = false;
    };
  }, [customerCoords, radiusKm, searchQuery]);

  const handleManualSearch = async () => {
    const q = manualInput.trim();
    if (q.length < 2) {
      setManualError('Enter at least 2 characters (city, town, or pincode).');
      return;
    }

    setManualSearching(true);
    setManualError(null);
    manualOverrideRef.current = true;

    try {
      // Primary: server /api/geocode (handles Nominatim + Open-Meteo + typo collapse like pullivendula -> Pulivendula)
      try {
        const apiRes = await fetch(
          `${SYNC_BASE_URL}/api/geocode?q=${encodeURIComponent(q)}`
        );
        const apiJson = await apiRes.json().catch(() => null);
        if (apiRes.ok && apiJson?.ok && typeof apiJson.latitude === 'number') {
          setCustomerCoords({ lat: apiJson.latitude, lng: apiJson.longitude });
          setLocationLabel(apiJson.formattedAddress || q);
          setPostalCode(apiJson.postalCode ? String(apiJson.postalCode) : '');
          setLocationSource('manual');
          setSearchQuery('');
          setSelectedGarageId(null);
          setChangingLocation(false);
          return;
        }
      } catch {
        // Fallback to direct geocoders below
      }

      // Secondary client fallback: Open-Meteo Geocoding + Nominatim
      const collapsed = q.replace(/([a-zA-Z])\1+/g, '$1');
      for (const cand of collapsed.toLowerCase() !== q.toLowerCase() ? [q, collapsed] : [q]) {
        const omRes = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
            cand
          )}&count=1&language=en&format=json`
        );
        if (omRes.ok) {
          const omJson = await omRes.json();
          const first = omJson?.results?.[0];
          if (first && typeof first.latitude === 'number' && typeof first.longitude === 'number') {
            const label = [first.name, first.admin1].filter(Boolean).join(', ');
            setCustomerCoords({ lat: first.latitude, lng: first.longitude });
            setLocationLabel(label || cand);
            setPostalCode(first.postcodes?.[0] ? String(first.postcodes[0]) : '');
            setLocationSource('manual');
            setSearchQuery('');
            setSelectedGarageId(null);
            setChangingLocation(false);
            return;
          }
        }

        const nomRes = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(
            cand
          )}`
        );
        if (nomRes.ok) {
          const list = await nomRes.json();
          if (Array.isArray(list) && list[0]) {
            setCustomerCoords({ lat: Number(list[0].lat), lng: Number(list[0].lon) });
            setLocationLabel(list[0].display_name || cand);
            setPostalCode('');
            setLocationSource('manual');
            setSearchQuery('');
            setSelectedGarageId(null);
            setChangingLocation(false);
            return;
          }
        }
      }

      setManualError(`Could not find "${q}". Try adding state or postal code (e.g. Pulivendula, Andhra Pradesh).`);
    } catch {
      setManualError('Unable to locate that place right now. Please try again.');
    } finally {
      setManualSearching(false);
    }
  };

  const openDirections = (g: any) => {
    const dest =
      g.latitude != null && g.longitude != null
        ? `${g.latitude},${g.longitude}`
        : encodeURIComponent(g.address || g.name);
    const originPart =
      customerCoords != null ? `&origin=${customerCoords.lat},${customerCoords.lng}` : '';
    const url = `https://www.google.com/maps/dir/?api=1&destination=${dest}${originPart}`;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      void Linking.openURL(url);
    }
  };

  const handleConfirmBooking = async () => {
    const vId = selectedVehicleId || vehicles[0]?.id;
    if (!vId || !bookGarage?.id || !concern.trim()) {
      Alert.alert('Missing Details', 'Select your vehicle and describe the issue.');
      return;
    }
    setBookingLoading(true);
    try {
      const res = await bookServiceMobile({
        vehicle_id: vId,
        garage_id: bookGarage.id,
        service_type: serviceType,
        preferred_time: '10:00 AM',
        customer_concern: concern,
      });
      if (res.error) {
        Alert.alert('Booking Error', res.error);
        return;
      }
      setBookGarage(null);
      setConcern('');
      Alert.alert('Booked', 'Your service booking and digital job card are live!');
      onBookingCreated?.();
    } finally {
      setBookingLoading(false);
    }
  };

  const filteredCenters = centers.filter((g: any) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const text = [
      g.name,
      g.address,
      g.city,
      ...(Array.isArray(g.services) ? g.services : []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return text.includes(q);
  });

  const cardWidthStyle = isWide ? { width: '31.8%' as const } : isMedium ? { width: '48%' as const } : { width: '100%' as const };

  return (
    <View style={styles.root}>
      {/* Top Banner */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.bannerTitle}>
              {mode === 'book' ? 'Book Service' : 'Live Tracking'}
            </Text>
            <Text style={styles.muted}>
              {mode === 'book'
                ? 'Choose a nearby mechanic garage & schedule service'
                : 'Automatic location detection & verified partner garages'}
            </Text>
          </View>
          <View style={styles.customerBadgePill}>
            <View style={styles.customerGreenDot} />
            <Text style={styles.customerBadgeText}>Customer</Text>
          </View>
        </View>
      </View>

      <View style={{ gap: 4 }}>
        <Text style={styles.pageTitle}>
          {mode === 'book' ? 'Book Service' : 'Live Tracking'}
        </Text>
        <Text style={styles.muted}>
          {mode === 'book'
            ? 'Browse verified mechanic garages near you, inspect pricing and services, or confirm a booking in one tap.'
            : 'Find verified garages near your detected location or search any city, area, or postal code with live distance filtering and interactive directions.'}
        </Text>
      </View>

      {/* Location & Radius Search Strip */}
      <View style={styles.card}>
        <View style={[styles.rowBetween, { flexWrap: 'wrap', gap: 10 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
            <View style={styles.gpsIconBox}>
              <Ionicons name="location-outline" size={20} color="#2563EB" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.gpsLabel}>
                {locationSource === 'manual' ? 'SELECTED CUSTOMER LOCATION' : 'AUTOMATIC GPS LOCATION'}
              </Text>
              <Text style={styles.gpsAddress} numberOfLines={2}>
                Current Location: {locationLabel}
              </Text>
              {Boolean(postalCode) && (
                <Text style={styles.muted}>Postal Code: {postalCode}</Text>
              )}
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TouchableOpacity style={styles.detectBtn} onPress={detectGps} disabled={detectingGps}>
              <Ionicons name="compass-outline" size={14} color="#2563EB" />
              <Text style={styles.detectBtnText}>
                {detectingGps ? 'Detecting...' : 'Detect GPS'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.changeLocBtn}
              onPress={() => setChangingLocation((prev) => !prev)}
            >
              <Text style={styles.changeLocBtnText}>Change Location</Text>
            </TouchableOpacity>
          </View>
        </View>

        {changingLocation && (
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Enter city, area, or postal code (e.g. Pulivendula)..."
                value={manualInput}
                onChangeText={(txt) => {
                  setManualInput(txt);
                  if (manualError) setManualError(null);
                }}
                onSubmitEditing={() => void handleManualSearch()}
                returnKeyType="search"
              />
              <TouchableOpacity
                style={[styles.bluePillBtn, manualSearching && { opacity: 0.7 }]}
                disabled={manualSearching}
                onPress={() => void handleManualSearch()}
              >
                <Text style={styles.bluePillBtnText}>
                  {manualSearching ? 'Finding...' : 'Set'}
                </Text>
              </TouchableOpacity>
            </View>
            {Boolean(manualError) && (
              <Text style={{ fontSize: 12, color: '#DC2626', fontWeight: '500' }}>
                {manualError}
              </Text>
            )}
          </View>
        )}

        <View style={[styles.filterRow, isWide && styles.filterRowDesktop]}>
          <View style={[styles.searchBox, isWide && { flex: 1 }]}>
            <Ionicons name="search-outline" size={16} color="#94A3B8" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search service center name, brake/AC service, area..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          <View style={styles.radiusWrap}>
            <Text style={styles.muted}>Radius:</Text>
            {RADIUS_OPTIONS.map((km) => (
              <TouchableOpacity
                key={km}
                onPress={() => setRadiusKm(km)}
                style={[styles.radiusChip, radiusKm === km && styles.radiusChipActive]}
              >
                <Text
                  style={[styles.radiusChipText, radiusKm === km && { color: '#FFFFFF' }]}
                >
                  {km} KM
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {mode === 'tracking' && (
        <View style={styles.card}>
          <View style={[styles.rowBetween, { flexWrap: 'wrap', gap: 8 }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: '#1E293B' }}>
                Interactive Nearby Service Centers Map
              </Text>
              <Text style={styles.muted}>
                Blue dot marks your current location. Tap any garage pin to inspect distance or open
                directions.
              </Text>
            </View>
            <View style={styles.countBadgePill}>
              <Text style={styles.countBadgeText}>
                {filteredCenters.length} center{filteredCenters.length === 1 ? '' : 's'} within{' '}
                {radiusKm} KM
              </Text>
            </View>
          </View>

          <TrackingMapCanvas
            customerLat={customerCoords?.lat ?? null}
            customerLng={customerCoords?.lng ?? null}
            customerLabel={locationLabel}
            garages={filteredCenters as TrackingGaragePin[]}
            selectedGarageId={selectedGarageId}
            onSelectGarage={(g) => setSelectedGarageId(g.id)}
          />
        </View>
      )}

      {/* Screenshot 2: Mechanic Garages Grid directly underneath the Map */}
      {loadingCenters ? (
        <View style={[styles.card, { alignItems: 'center', paddingVertical: 28 }]}>
          <ActivityIndicator size="small" color="#2563EB" />
          <Text style={styles.muted}>Loading nearby verified mechanic garages...</Text>
        </View>
      ) : filteredCenters.length === 0 ? (
        <View style={[styles.card, { alignItems: 'center', paddingVertical: 28 }]}>
          <Ionicons name="business-outline" size={30} color="#94A3B8" />
          <Text style={{ fontSize: 14, fontWeight: '700', color: '#1E293B' }}>
            No service centers found within {radiusKm} KM
          </Text>
          {radiusKm < 50 && (
            <TouchableOpacity style={styles.bluePillBtn} onPress={() => setRadiusKm(50)}>
              <Text style={styles.bluePillBtnText}>Expand Search to 50 KM</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <View style={styles.garageGrid}>
          {filteredCenters.map((g: any) => {
            const isSelected = selectedGarageId === g.id;
            const servicesList: string[] = Array.isArray(g.services) && g.services.length > 0
              ? g.services
              : ['General Service', 'Oil Change', 'Brake Service'];
            return (
              <TouchableOpacity
                key={g.id}
                activeOpacity={0.92}
                onPress={() => setSelectedGarageId(g.id)}
                style={[
                  styles.garageCard,
                  cardWidthStyle,
                  isSelected && styles.garageCardSelected,
                ]}
              >
                <View>
                  <View style={styles.garageImgWrap}>
                    {g.image_url ? (
                      <Image source={{ uri: g.image_url }} style={styles.garageImg} />
                    ) : (
                      <View style={styles.garageImgFallback}>
                        <Ionicons name="car-sport-outline" size={34} color="#2563EB" />
                      </View>
                    )}

                    <View style={styles.openPill}>
                      <Text style={styles.openPillText}>Open Now</Text>
                    </View>

                    {g.distance_km != null && (
                      <View style={styles.distPill}>
                        <Ionicons name="paper-plane-outline" size={11} color="#2563EB" />
                        <Text style={styles.distPillText}>
                          {Number(g.distance_km).toFixed(1)} KM
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.garageBody}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.garageName} numberOfLines={2}>
                        {g.name}
                      </Text>
                      <View style={styles.starPill}>
                        <Ionicons name="star" size={12} color="#F59E0B" />
                        <Text style={styles.starPillText}>
                          {Number(g.rating_avg ?? g.rating ?? 4.7).toFixed(1)}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.infoIconRow}>
                      <Ionicons name="location-outline" size={14} color="#94A3B8" />
                      <Text style={styles.muted} numberOfLines={2}>
                        {[g.address, g.city, g.state, g.postal_code].filter(Boolean).join(', ')}
                      </Text>
                    </View>

                    {Boolean(g.phone) && (
                      <View style={styles.infoIconRow}>
                        <Ionicons name="call-outline" size={14} color="#2563EB" />
                        <Text style={[styles.muted, { color: '#2563EB', fontWeight: '600' }]}>
                          {g.phone}
                        </Text>
                      </View>
                    )}

                    <View style={styles.infoIconRow}>
                      <Ionicons name="time-outline" size={14} color="#16A34A" />
                      <Text style={styles.muted}>
                        {g.operating_hours || 'Mon-Sat: 8:30 AM - 7:00 PM'}
                      </Text>
                    </View>

                    <View style={styles.tagsWrap}>
                      {servicesList.slice(0, 4).map((srv) => (
                        <View key={srv} style={styles.serviceTag}>
                          <Text style={styles.serviceTagText}>{srv}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </View>

                <View style={styles.cardFooter}>
                  <TouchableOpacity
                    style={[styles.viewDetailsBtn, mode === 'tracking' && { flex: 1, alignItems: 'center' }]}
                    onPress={() => setDetailGarage(g)}
                  >
                    <Text style={styles.viewDetailsText}>View Details</Text>
                  </TouchableOpacity>
                  {mode === 'book' && (
                    <TouchableOpacity
                      style={styles.bookBtn}
                      onPress={() => {
                        setBookGarage(g);
                        if (!selectedVehicleId && vehicles[0]?.id) {
                          setSelectedVehicleId(vehicles[0].id);
                        }
                      }}
                    >
                      <Text style={styles.bookBtnText}>Book Service</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[styles.dirBtn, mode === 'tracking' && { flex: 1, alignItems: 'center' }]}
                    onPress={() => openDirections(g)}
                  >
                    <Text style={styles.dirBtnText}>Directions</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Garage Details Modal */}
      <Modal visible={Boolean(detailGarage)} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>{detailGarage?.name}</Text>
              <TouchableOpacity onPress={() => setDetailGarage(null)}>
                <Ionicons name="close" size={22} color="#1E293B" />
              </TouchableOpacity>
            </View>
            <Text style={styles.muted}>
              {[detailGarage?.address, detailGarage?.city, detailGarage?.state]
                .filter(Boolean)
                .join(', ')}
            </Text>
            <Text style={styles.muted}>Phone: {detailGarage?.phone || 'Available on booking'}</Text>
            <Text style={styles.muted}>
              Hours: {detailGarage?.operating_hours || 'Mon-Sat: 8:30 AM - 7:00 PM'}
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
              <TouchableOpacity
                style={[styles.dirBtn, { flex: 1, alignItems: 'center' }]}
                onPress={() => detailGarage && openDirections(detailGarage)}
              >
                <Text style={styles.dirBtnText}>Get Directions</Text>
              </TouchableOpacity>
              {mode === 'book' && (
                <TouchableOpacity
                  style={[styles.bookBtn, { flex: 1, alignItems: 'center' }]}
                  onPress={() => {
                    const target = detailGarage;
                    setDetailGarage(null);
                    setBookGarage(target);
                  }}
                >
                  <Text style={styles.bookBtnText}>Book Service</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Book Service Modal */}
      <Modal visible={Boolean(bookGarage)} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Book at {bookGarage?.name}</Text>
            <Text style={styles.muted}>Select Vehicle</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {vehicles.map((v: any) => (
                <TouchableOpacity
                  key={v.id}
                  onPress={() => setSelectedVehicleId(v.id)}
                  style={[
                    styles.radiusChip,
                    (selectedVehicleId || vehicles[0]?.id) === v.id && styles.radiusChipActive,
                    { marginRight: 6 },
                  ]}
                >
                  <Text
                    style={[
                      styles.radiusChipText,
                      (selectedVehicleId || vehicles[0]?.id) === v.id && { color: '#FFFFFF' },
                    ]}
                  >
                    {v.make} {v.model}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.muted}>Service Type</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {SERVICE_TYPES.map((st) => (
                <TouchableOpacity
                  key={st}
                  onPress={() => setServiceType(st)}
                  style={[
                    styles.radiusChip,
                    serviceType === st && styles.radiusChipActive,
                    { marginRight: 6 },
                  ]}
                >
                  <Text
                    style={[
                      styles.radiusChipText,
                      serviceType === st && { color: '#FFFFFF' },
                    ]}
                  >
                    {st}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TextInput
              style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]}
              multiline
              placeholder="Describe the vehicle concern..."
              value={concern}
              onChangeText={setConcern}
            />

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={[styles.viewDetailsBtn, { flex: 1, alignItems: 'center' }]}
                onPress={() => setBookGarage(null)}
              >
                <Text style={styles.viewDetailsText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.bookBtn, { flex: 1, alignItems: 'center' }]}
                onPress={() => void handleConfirmBooking()}
                disabled={bookingLoading}
              >
                <Text style={styles.bookBtnText}>
                  {bookingLoading ? 'Booking...' : 'Confirm Booking'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 14 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 12,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  bannerTitle: { fontSize: 16, fontWeight: '700', color: '#1E293B' },
  pageTitle: { fontSize: 22, fontWeight: '800', color: '#1E293B' },
  muted: { fontSize: 12, color: '#64748B', flexShrink: 1 },
  customerBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#EFF6FF',
  },
  customerGreenDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#16A34A' },
  customerBadgeText: { fontSize: 11, fontWeight: '600', color: '#2563EB' },
  gpsIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsLabel: { fontSize: 11, fontWeight: '700', color: '#2563EB', letterSpacing: 0.4 },
  gpsAddress: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
  detectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#EFF6FF',
  },
  detectBtnText: { fontSize: 12, fontWeight: '600', color: '#2563EB' },
  changeLocBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  changeLocBtnText: { fontSize: 12, fontWeight: '600', color: '#1E293B' },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#1E293B',
  },
  bluePillBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bluePillBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  filterRow: { gap: 10 },
  filterRowDesktop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 999,
    paddingHorizontal: 14,
    height: 40,
  },
  searchInput: { flex: 1, fontSize: 12, color: '#1E293B' },
  radiusWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  radiusChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  radiusChipActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  radiusChipText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  countBadgePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#EFF6FF',
  },
  countBadgeText: { fontSize: 11, fontWeight: '700', color: '#2563EB' },
  garageGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  garageCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  garageCardSelected: {
    borderColor: '#2563EB',
    borderWidth: 1.5,
  },
  garageImgWrap: {
    height: 148,
    backgroundColor: '#EFF6FF',
    position: 'relative',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  garageImg: { width: '100%', height: '100%' },
  garageImgFallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  openPill: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  openPillText: { fontSize: 11, fontWeight: '700', color: '#16A34A' },
  distPill: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  distPillText: { fontSize: 11, fontWeight: '700', color: '#2563EB' },
  garageBody: { padding: 14, gap: 8 },
  garageName: { fontSize: 15, fontWeight: '700', color: '#1E293B', flex: 1 },
  starPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  starPillText: { fontSize: 11, fontWeight: '700', color: '#B45309' },
  infoIconRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  serviceTag: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  serviceTagText: { fontSize: 11, fontWeight: '600', color: '#2563EB' },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  viewDetailsBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  viewDetailsText: { fontSize: 11, fontWeight: '600', color: '#1E293B' },
  bookBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#2563EB',
  },
  bookBtnText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  dirBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#EFF6FF',
  },
  dirBtnText: { fontSize: 11, fontWeight: '600', color: '#2563EB' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 18,
    gap: 10,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#1E293B' },
});
