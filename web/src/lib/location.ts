'use client';

import { useCallback, useEffect, useState } from 'react';
import { CustomerLocationState } from '@/types/database';

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function parseMinutesFrom12h(timeStr: string): number | null {
  const match = timeStr.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const mins = Number(match[2] || 0);
  const meridiem = match[3].toUpperCase();
  if (meridiem === 'PM' && hours !== 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  return hours * 60 + mins;
}

export function isServiceCenterOpenNow(operatingHours?: string): {
  isOpen: boolean;
  label: string;
} {
  if (!operatingHours) return { isOpen: true, label: 'Open Now' };
  const lower = operatingHours.toLowerCase();
  if (lower.includes('24 hours') || lower.includes('24/7')) {
    return { isOpen: true, label: 'Open 24 Hours' };
  }

  const now = new Date();
  const day = now.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  if (lower.includes('mon-sat') && day === 0) {
    return { isOpen: false, label: 'Closed Today (Sunday)' };
  }
  if (lower.includes('mon-fri') && (day === 0 || day === 6)) {
    return { isOpen: false, label: 'Closed Weekend' };
  }

  const timeRangeMatch = operatingHours.match(
    /(\d{1,2}(?::\d{2})?\s*(?:AM|PM))\s*[-–]\s*(\d{1,2}(?::\d{2})?\s*(?:AM|PM))/i
  );
  if (!timeRangeMatch) {
    return { isOpen: true, label: 'Open' };
  }

  const openMin = parseMinutesFrom12h(timeRangeMatch[1]);
  const closeMin = parseMinutesFrom12h(timeRangeMatch[2]);
  if (openMin === null || closeMin === null) {
    return { isOpen: true, label: 'Open' };
  }

  const nowMin = now.getHours() * 60 + now.getMinutes();
  const isOpen = nowMin >= openMin && nowMin < closeMin;
  return {
    isOpen,
    label: isOpen ? 'Open Now' : 'Closed Now',
  };
}

export function buildGoogleMapsDirectionsUrl(params: {
  destLat?: number | null;
  destLng?: number | null;
  destAddress?: string;
  originLat?: number | null;
  originLng?: number | null;
}): string {
  const destination =
    params.destLat != null && params.destLng != null
      ? `${params.destLat},${params.destLng}`
      : encodeURIComponent(params.destAddress || '');
  const origin =
    params.originLat != null && params.originLng != null
      ? `&origin=${params.originLat},${params.originLng}`
      : '';
  return `https://www.google.com/maps/dir/?api=1&destination=${destination}${origin}&travelmode=driving`;
}

const EMPTY_LOCATION: CustomerLocationState = {
  latitude: null,
  longitude: null,
  city: '',
  area: '',
  state: '',
  postalCode: '',
  formattedAddress: '',
  source: 'none',
  permissionDenied: false,
};

export function useCustomerLocation(userId?: string) {
  const [location, setLocation] = useState<CustomerLocationState>(EMPTY_LOCATION);
  const [detecting, setDetecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Scope session cache privately to the logged-in user in this browser tab/session
  const storageKey = userId ? `servicesync_private_loc_${userId}` : null;

  const savePrivateLocation = useCallback(
    (next: CustomerLocationState) => {
      setLocation(next);
      if (storageKey && typeof window !== 'undefined') {
        try {
          window.sessionStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage quota issues
        }
      }
    },
    [storageKey]
  );

  const detectGpsLocation = useCallback(async () => {
    setErrorMsg(null);
    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      const next: CustomerLocationState = {
        ...EMPTY_LOCATION,
        permissionDenied: true,
      };
      savePrivateLocation(next);
      setErrorMsg(
        'Browser geolocation is unavailable on this device. Search by city, area, or postal code below.'
      );
      return;
    }

    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        try {
          const res = await fetch(`/api/geocode?lat=${lat}&lng=${lng}`);
          const data = (await res.json()) as {
            ok?: boolean;
            area?: string;
            city?: string;
            state?: string;
            postalCode?: string;
            formattedAddress?: string;
          };
          savePrivateLocation({
            latitude: lat,
            longitude: lng,
            area: data.area || '',
            city: data.city || '',
            state: data.state || '',
            postalCode: data.postalCode || '',
            formattedAddress:
              data.formattedAddress || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
            source: 'gps',
            permissionDenied: false,
          });
        } catch {
          savePrivateLocation({
            latitude: lat,
            longitude: lng,
            area: '',
            city: '',
            state: '',
            formattedAddress: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
            source: 'gps',
            permissionDenied: false,
          });
        } finally {
          setDetecting(false);
        }
      },
      (err) => {
        setDetecting(false);
        const denied = err.code === err.PERMISSION_DENIED;
        savePrivateLocation({
          ...EMPTY_LOCATION,
          permissionDenied: true,
        });
        setErrorMsg(
          denied
            ? 'Location access is required for automatic nearby results. Please allow location permission or search manually by city, area, or postal code.'
            : 'Unable to determine your exact GPS position. Use the manual city, area, or postal code search.'
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 120000,
      }
    );
  }, [savePrivateLocation]);

  const setManualLocation = useCallback(
    async (query: string): Promise<boolean> => {
      const clean = query.trim();
      if (clean.length < 2) {
        setErrorMsg('Enter a city, area, or postal code (minimum 2 characters).');
        return false;
      }

      setDetecting(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(clean)}`);
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          latitude?: number;
          longitude?: number;
          area?: string;
          city?: string;
          state?: string;
          postalCode?: string;
          formattedAddress?: string;
        };

        if (!res.ok || !data.ok || data.latitude == null || data.longitude == null) {
          setErrorMsg(data.error || `Could not locate "${clean}".`);
          return false;
        }

        savePrivateLocation({
          latitude: data.latitude,
          longitude: data.longitude,
          area: data.area || '',
          city: data.city || '',
          state: data.state || '',
          postalCode: data.postalCode || '',
          formattedAddress: data.formattedAddress || clean,
          source: 'manual',
          permissionDenied: false,
        });
        return true;
      } catch {
        setErrorMsg('Could not resolve that location right now. Please try again.');
        return false;
      } finally {
        setDetecting(false);
      }
    },
    [savePrivateLocation]
  );

  // Restore private location cache for this user or trigger automatic detection on first visit
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (storageKey) {
      try {
        const raw = window.sessionStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as CustomerLocationState;
          if (parsed.latitude != null && parsed.longitude != null) {
            setLocation(parsed);
            return;
          }
        }
      } catch {
        // Ignore parse failures
      }
    }
    void detectGpsLocation();
  }, [storageKey, detectGpsLocation]);

  return {
    location,
    detecting,
    errorMsg,
    detectGpsLocation,
    setManualLocation,
  };
}
