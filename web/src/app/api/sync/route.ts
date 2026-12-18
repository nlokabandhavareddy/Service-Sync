import { NextRequest, NextResponse } from 'next/server';
import {
  applySyncAction,
  findAndSyncNearbyServiceCenters,
  getNearbyServiceCentersFromDb,
  getProfileBySessionId,
  getScopedWorkspace,
  getSyncVersion,
} from '@/lib/local-db';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/session-token';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

async function getRequestProfile(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  const rawToken =
    authHeader && authHeader.toLowerCase().startsWith('bearer ')
      ? authHeader.slice(7).trim()
      : req.cookies.get(SESSION_COOKIE_NAME)?.value || null;
  if (!rawToken) return null;
  const parsed = await verifySessionToken(rawToken);
  if (!parsed) return null;
  return getProfileBySessionId(parsed.sid);
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: NextRequest) {
  const action = req.nextUrl.searchParams.get('action');

  if (action === 'workspace') {
    const profile = await getRequestProfile(req);
    if (!profile) {
      return NextResponse.json(
        { error: 'Authentication required.' },
        { status: 401, headers: CORS_HEADERS }
      );
    }
    const workspace = getScopedWorkspace(profile.id, profile.role);
    return NextResponse.json(
      { profile, ...workspace },
      { headers: CORS_HEADERS }
    );
  }

  if (action === 'nearby') {
    const latStr = req.nextUrl.searchParams.get('lat');
    const lngStr = req.nextUrl.searchParams.get('lng');
    const radiusStr = req.nextUrl.searchParams.get('radiusKm');
    const search = req.nextUrl.searchParams.get('search') || '';
    const garages = await findAndSyncNearbyServiceCenters({
      lat: latStr !== null ? Number(latStr) : null,
      lng: lngStr !== null ? Number(lngStr) : null,
      radiusKm: radiusStr !== null ? Number(radiusStr) : 50,
      search,
    });
    return NextResponse.json({ garages }, { headers: CORS_HEADERS });
  }

  const profile = await getRequestProfile(req);

  if (action === 'messages') {
    if (!profile) {
      return NextResponse.json(
        { error: 'Authentication required.' },
        { status: 401, headers: CORS_HEADERS }
      );
    }
    const jobId = req.nextUrl.searchParams.get('jobId');
    const scoped = getScopedWorkspace(profile.id, profile.role);
    const list = jobId ? scoped.messages.filter((m) => m.job_id === jobId) : scoped.messages;
    return NextResponse.json({ messages: list }, { headers: CORS_HEADERS });
  }

  const clientVersionParam = req.nextUrl.searchParams.get('version');
  const currentVersion = getSyncVersion();

  if (clientVersionParam !== null && Number(clientVersionParam) === currentVersion) {
    return NextResponse.json(
      { changed: false, version: currentVersion },
      { headers: CORS_HEADERS }
    );
  }

  if (!profile) {
    return NextResponse.json(
      {
        changed: true,
        version: currentVersion,
        garages: getNearbyServiceCentersFromDb({}),
        technicians: [],
        profiles: [],
        vehicles: [],
        jobs: [],
        estimate_items: [],
        media: [],
        job_events: [],
        ratings: [],
        service_bays: [],
        payments: [],
        notifications: [],
        messages: [],
      },
      { headers: CORS_HEADERS }
    );
  }

  return NextResponse.json(
    { changed: true, ...getScopedWorkspace(profile.id, profile.role) },
    { headers: CORS_HEADERS }
  );
}

export async function POST(req: NextRequest) {
  let body: { action?: string; payload?: Record<string, unknown> };
  try {
    body = (await req.json()) as { action?: string; payload?: Record<string, unknown> };
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON payload' },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  if (!body.action) {
    return NextResponse.json(
      { ok: false, error: 'Missing action' },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  if (body.action === 'nearby_garages') {
    const p = body.payload || {};
    const garages = await findAndSyncNearbyServiceCenters({
      lat: typeof p.lat === 'number' ? p.lat : null,
      lng: typeof p.lng === 'number' ? p.lng : null,
      radiusKm: typeof p.radiusKm === 'number' ? p.radiusKm : 50,
      search: typeof p.search === 'string' ? p.search : '',
    });
    return NextResponse.json({ ok: true, garages }, { headers: CORS_HEADERS });
  }

  // Test-only isolated DB reset when SERVICESYNC_DB_PATH is explicitly active
  if (body.action === 'reset_demo' && process.env.SERVICESYNC_DB_PATH) {
    const outcome = applySyncAction(body.action, body.payload || {});
    return NextResponse.json(outcome, {
      status: outcome.ok ? 200 : 400,
      headers: CORS_HEADERS,
    });
  }

  const profile = await getRequestProfile(req);
  if (!profile) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required.' },
      { status: 401, headers: CORS_HEADERS }
    );
  }

  const outcome = applySyncAction(body.action, body.payload || {});
  return NextResponse.json(outcome, {
    status: outcome.ok ? 200 : 400,
    headers: CORS_HEADERS,
  });
}
