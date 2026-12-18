import { NextRequest, NextResponse } from 'next/server';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

interface GeocodePayload {
  ok: boolean;
  latitude: number;
  longitude: number;
  area: string;
  city: string;
  state: string;
  postalCode: string;
  formattedAddress: string;
}

function formatReadable(parts: {
  area?: string;
  city?: string;
  state?: string;
  fallback?: string;
}): string {
  const unique: string[] = [];
  for (const val of [parts.area, parts.city, parts.state]) {
    const clean = (val || '').trim();
    if (clean && !unique.some((u) => u.toLowerCase() === clean.toLowerCase())) {
      unique.push(clean);
    }
  }
  if (unique.length > 0) return unique.join(', ');
  return parts.fallback || 'Detected Location';
}

function buildQueryCandidates(raw: string): string[] {
  const trimmed = raw.trim();
  const collapsed = trimmed.replace(/([a-zA-Z])\1+/g, '$1');
  const candidates = [trimmed];
  if (collapsed.toLowerCase() !== trimmed.toLowerCase()) {
    candidates.push(collapsed);
  }
  return candidates;
}

async function queryNominatim(q: string): Promise<GeocodePayload | null> {
  try {
    const nomUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=1&q=${encodeURIComponent(
      q
    )}`;
    const res = await fetch(nomUrl, {
      headers: {
        'User-Agent': 'ServiceSync/1.0 (Vehicle Service Transparency Platform)',
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;

    const items = (await res.json()) as Array<{
      lat: string;
      lon: string;
      display_name?: string;
      address?: Record<string, string>;
    }>;
    if (!Array.isArray(items) || items.length === 0) return null;

    const first = items[0];
    const addr = first.address || {};
    const area =
      addr.suburb ||
      addr.neighbourhood ||
      addr.city_district ||
      addr.road ||
      addr.village ||
      '';
    const city = addr.city || addr.town || addr.county || addr.state_district || '';
    const state = addr.state || addr.region || '';
    const postalCode = addr.postcode || '';

    return {
      ok: true,
      latitude: Number(first.lat),
      longitude: Number(first.lon),
      area,
      city,
      state,
      postalCode,
      formattedAddress: formatReadable({ area, city, state, fallback: first.display_name || q }),
    };
  } catch {
    return null;
  }
}

async function queryOpenMeteo(q: string): Promise<GeocodePayload | null> {
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      q
    )}&count=1&language=en&format=json`;
    const res = await fetch(url, {
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      results?: Array<{
        name?: string;
        latitude?: number;
        longitude?: number;
        admin1?: string;
        admin2?: string;
        country?: string;
        postcodes?: string[];
      }>;
    };
    const first = json?.results?.[0];
    if (!first || typeof first.latitude !== 'number' || typeof first.longitude !== 'number') {
      return null;
    }
    const city = first.name || first.admin2 || '';
    const state = first.admin1 || first.country || '';
    const postalCode = first.postcodes?.[0] || '';
    return {
      ok: true,
      latitude: first.latitude,
      longitude: first.longitude,
      area: '',
      city,
      state,
      postalCode,
      formattedAddress: formatReadable({ city, state, fallback: q }),
    };
  } catch {
    return null;
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const latRaw = searchParams.get('lat');
  const lngRaw = searchParams.get('lng');
  const qRaw = searchParams.get('q');

  try {
    if (qRaw !== null) {
      const q = qRaw.trim();
      if (q.length < 2 || q.length > 140) {
        return NextResponse.json(
          { ok: false, error: 'Please enter a valid city, area, or postal code.' },
          { status: 400, headers: CORS_HEADERS }
        );
      }

      const candidates = buildQueryCandidates(q);
      let resolved: GeocodePayload | null = null;
      for (const cand of candidates) {
        resolved = await queryNominatim(cand);
        if (resolved) break;
      }
      if (!resolved) {
        for (const cand of candidates) {
          resolved = await queryOpenMeteo(cand);
          if (resolved) break;
        }
      }

      if (!resolved) {
        return NextResponse.json(
          { ok: false, error: `Could not locate "${q}". Try adding city, state, or postal code.` },
          { status: 404, headers: CORS_HEADERS }
        );
      }

      return NextResponse.json(resolved, { headers: CORS_HEADERS });
    }

    if (latRaw === null || lngRaw === null) {
      return NextResponse.json(
        { ok: false, error: 'Provide either lat & lng or a search query q.' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const lat = Number(latRaw);
    const lng = Number(lngRaw);
    if (
      !Number.isFinite(lat) ||
      lat < -90 ||
      lat > 90 ||
      !Number.isFinite(lng) ||
      lng < -180 ||
      lng > 180
    ) {
      return NextResponse.json(
        { ok: false, error: 'Invalid latitude or longitude coordinates.' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    try {
      const nomRevUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&lat=${lat}&lon=${lng}`;
      const revRes = await fetch(nomRevUrl, {
        headers: {
          'User-Agent': 'ServiceSync/1.0 (Vehicle Service Transparency Platform)',
          Accept: 'application/json',
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      });
      if (revRes.ok) {
        const revData = (await revRes.json()) as {
          display_name?: string;
          address?: Record<string, string>;
        };
        const addr = revData.address || {};
        const area =
          addr.suburb ||
          addr.neighbourhood ||
          addr.city_district ||
          addr.town ||
          addr.village ||
          '';
        const city = addr.city || addr.town || addr.state_district || addr.county || '';
        const state = addr.state || '';
        const postalCode = addr.postcode || '';

        return NextResponse.json(
          {
            ok: true,
            latitude: lat,
            longitude: lng,
            area,
            city,
            state,
            postalCode,
            formattedAddress: formatReadable({
              area,
              city,
              state,
              fallback: revData.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
            }),
          } satisfies GeocodePayload,
          { headers: CORS_HEADERS }
        );
      }
    } catch {
      // Fall through to secondary geocoding provider
    }

    const bdcUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`;
    const bdcRes = await fetch(bdcUrl, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (bdcRes.ok) {
      const bdc = (await bdcRes.json()) as {
        locality?: string;
        city?: string;
        principalSubdivision?: string;
        postcode?: string;
      };
      const area = bdc.locality || '';
      const city = bdc.city || bdc.locality || '';
      const state = bdc.principalSubdivision || '';
      return NextResponse.json(
        {
          ok: true,
          latitude: lat,
          longitude: lng,
          area,
          city,
          state,
          postalCode: bdc.postcode || '',
          formattedAddress: formatReadable({ area, city, state }),
        } satisfies GeocodePayload,
        { headers: CORS_HEADERS }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        latitude: lat,
        longitude: lng,
        area: '',
        city: '',
        state: '',
        postalCode: '',
        formattedAddress: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      } satisfies GeocodePayload,
      { headers: CORS_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to resolve location details.' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
