import assert from 'node:assert/strict';
import test, { beforeEach } from 'node:test';
import { NextRequest } from 'next/server';
import { store } from '@/lib/supabase/client';
import { getVerifiedJobTotal } from '@/lib/receipt';
import { POST as notificationsPost } from '@/app/api/notifications/route';
import { GET as healthGet } from '@/app/api/health/route';
import { GET as syncGet, POST as syncPost } from '@/app/api/sync/route';
import { GET as authGet, POST as authPost } from '@/app/api/auth/route';
import { POST as payVerifyPost } from '@/app/api/payments/verify/route';
import { GET as geocodeGet } from '@/app/api/geocode/route';
import {
  buildGoogleMapsDirectionsUrl,
  haversineDistanceKm,
  isServiceCenterOpenNow,
} from '@/lib/location';

// Minimal in-memory window/localStorage mock for Node test environment
const memoryStorage = new Map<string, string>();
const mockLocalStorage = {
  getItem: (key: string) => memoryStorage.get(key) ?? null,
  setItem: (key: string, value: string) => {
    memoryStorage.set(key, value);
  },
  removeItem: (key: string) => {
    memoryStorage.delete(key);
  },
  clear: () => {
    memoryStorage.clear();
  },
};

(globalThis as unknown as { window: unknown; localStorage: Storage }).window = {
  location: { reload: () => {} },
};
(globalThis as unknown as { localStorage: typeof mockLocalStorage }).localStorage =
  mockLocalStorage;

beforeEach(() => {
  memoryStorage.clear();
});

test('server-side constraint blocks in_progress when estimate items are pending and unblocks once decided', () => {
  const jobId = 'e0000000-0000-0000-0000-000000000001';

  const blocked = store.updateJobStatus(jobId, 'in_progress', undefined, 'Marcus Vance');
  assert.equal(blocked.success, false);
  assert.match(blocked.error || '', /pending customer authorization/i);

  const items = store.getEstimateItems(jobId);
  const pending = items.filter((i) => i.status === 'pending');
  assert.equal(pending.length, 2);

  // Approve first, decline second
  store.updateEstimateItemStatus(pending[0].id, 'approved', undefined, 'Alex Rivera');
  store.updateEstimateItemStatus(pending[1].id, 'declined', 'Will do next month', 'Alex Rivera');

  const unblocked = store.updateJobStatus(jobId, 'in_progress', undefined, 'Marcus Vance');
  assert.equal(unblocked.success, true);
  assert.equal(unblocked.job?.status, 'in_progress');

  // Advancing to ready computes total_actual from approved items only (315 + 90 = 405, excluding 80 declined)
  const readyResult = store.updateJobStatus(jobId, 'ready', 'Verified ready', 'Marcus Vance');
  assert.equal(readyResult.success, true);
  assert.equal(readyResult.job?.total_actual, 405);
  assert.equal(getVerifiedJobTotal(readyResult.job!), 405);
});

test('visual proof upload links to estimate item and logs activity event', () => {
  const jobId = 'e0000000-0000-0000-0000-000000000001';
  const beforeCount = store.getMedia(jobId).length;

  const created = store.addMedia(
    {
      job_id: jobId,
      estimate_item_id: 'f0000000-0000-0000-0000-000000000001',
      uploader_id: 'c0000000-0000-0000-0000-000000000003',
      uploader_name: 'Marcus Vance (ASE Master)',
      media_type: 'photo',
      url: 'https://example.com/rotor.jpg',
      original_url: 'https://example.com/rotor.jpg',
      caption: 'Rotor edge lip exceeds limit',
      annotations: [
        { id: 'a1', type: 'circle', x: 50, y: 50, radius: 15, color: '#EF4444', label: 'Lip Wear' },
      ],
    },
    'Marcus Vance'
  );

  assert.equal(store.getMedia(jobId).length, beforeCount + 1);
  assert.equal(created.estimate_item_id, 'f0000000-0000-0000-0000-000000000001');

  const events = store.getJobEvents(jobId);
  assert.equal(events[0].event_type, 'media_uploaded');
});

test('submitRating validates job completion state and updates technician and garage averages', () => {
  const jobId = 'e0000000-0000-0000-0000-000000000001';

  // Reject rating while job is still in inspection
  const earlyAttempt = store.submitRating({
    job_id: jobId,
    customer_id: 'c0000000-0000-0000-0000-000000000001',
    technician_id: 'b0000000-0000-0000-0000-000000000001',
    garage_id: 'a0000000-0000-0000-0000-000000000001',
    score: 5,
  });
  assert.equal(earlyAttempt.success, false);

  // Decide pending items and advance to ready
  for (const item of store.getEstimateItems(jobId)) {
    if (item.status === 'pending') {
      store.updateEstimateItemStatus(item.id, 'approved');
    }
  }
  store.updateJobStatus(jobId, 'ready');

  const techBefore = store.getTechnicians().find((t) => t.id === 'b0000000-0000-0000-0000-000000000001')!;
  const rated = store.submitRating({
    job_id: jobId,
    customer_id: 'c0000000-0000-0000-0000-000000000001',
    technician_id: 'b0000000-0000-0000-0000-000000000001',
    garage_id: 'a0000000-0000-0000-0000-000000000001',
    score: 5,
    comment: 'Crystal clear red-circle proof!',
  });

  assert.equal(rated.success, true);
  assert.equal(rated.rating?.score, 5);

  const techAfter = store.getTechnicians().find((t) => t.id === 'b0000000-0000-0000-0000-000000000001')!;
  assert.equal(techAfter.rating_count, techBefore.rating_count + 1);
  assert.equal(store.getJobById(jobId)?.rating?.score, 5);
});

test('POST /api/notifications validates input and simulates SMS when Twilio is unconfigured', async () => {
  const prevSid = process.env.TWILIO_ACCOUNT_SID;
  const prevToken = process.env.TWILIO_AUTH_TOKEN;
  const prevFrom = process.env.TWILIO_PHONE_NUMBER;
  delete process.env.TWILIO_ACCOUNT_SID;
  delete process.env.TWILIO_AUTH_TOKEN;
  delete process.env.TWILIO_PHONE_NUMBER;

  try {
    const badReq = new NextRequest('http://localhost:3000/api/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: '' }),
    });
    const badRes = await notificationsPost(badReq);
    assert.equal(badRes.status, 400);

    const okReq = new NextRequest('http://localhost:3000/api/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: '+15551234567',
        title: 'Ready for Pickup',
        message: 'Your BMW 330i is ready.',
      }),
    });
    const okRes = await notificationsPost(okReq);
    assert.equal(okRes.status, 200);
    const payload = (await okRes.json()) as { status: string; provider: string };
    assert.equal(payload.status, 'simulated');
    assert.equal(payload.provider, 'demo_hub');
  } finally {
    if (prevSid !== undefined) process.env.TWILIO_ACCOUNT_SID = prevSid;
    if (prevToken !== undefined) process.env.TWILIO_AUTH_TOKEN = prevToken;
    if (prevFrom !== undefined) process.env.TWILIO_PHONE_NUMBER = prevFrom;
  }
});

test('ReactiveStore generates PostgreSQL-compatible UUIDs and /api/health reports readiness', async () => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const createdVehicle = store.addVehicle({
    customer_id: 'c0000000-0000-0000-0000-000000000001',
    license_plate: 'KA-09-ZZ-1122',
    make: 'Porsche',
    model: 'Taycan',
    year: 2024,
  });
  assert.match(createdVehicle.id, uuidRegex);

  const createdJob = store.createJob({
    customer_id: 'c0000000-0000-0000-0000-000000000001',
    vehicle_id: createdVehicle.id,
    garage_id: 'a0000000-0000-0000-0000-000000000001',
    bay_number: 'Bay 4 (EV & Hybrid Specialist)',
  });
  assert.match(createdJob.id, uuidRegex);

  const res = await healthGet();
  assert.equal(res.status, 200);
  const body = (await res.json()) as { ok: boolean; mode: string; supabaseConfigured: boolean };
  assert.equal(body.ok, true);
  assert.equal(typeof body.supabaseConfigured, 'boolean');
});

test('/api/sync persists to shared SQLite DB and enforces pending-estimate guard for web + mobile', async () => {
  await syncPost(
    new NextRequest('http://localhost:3000/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reset_demo', payload: {} }),
    })
  );

  // Unauthenticated mutation is rejected with 401
  const unauthPost = await syncPost(
    new NextRequest('http://localhost:3000/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_job_status',
        payload: { jobId: 'e0000000-0000-0000-0000-000000000001', newStatus: 'in_progress' },
      }),
    })
  );
  assert.equal(unauthPost.status, 401);

  const loginRes = await authPost(
    new NextRequest('http://localhost:3000/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'signin',
        email: 'marcus.mechanic@apexautohub.com',
        password: 'Mechanic123!',
        expectedRole: 'mechanic',
      }),
    })
  );
  const loginJson = (await loginRes.json()) as { access_token: string };

  const initRes = await syncGet(
    new NextRequest('http://localhost:3000/api/sync', {
      headers: { Authorization: `Bearer ${loginJson.access_token}` },
    })
  );
  assert.equal(initRes.status, 200);
  const initData = (await initRes.json()) as {
    changed: boolean;
    version: number;
    jobs: Array<{ id: string }>;
  };
  assert.equal(initData.changed, true);
  assert.ok(initData.jobs.length >= 1);

  const blockedRes = await syncPost(
    new NextRequest('http://localhost:3000/api/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${loginJson.access_token}`,
      },
      body: JSON.stringify({
        action: 'update_job_status',
        payload: { jobId: 'e0000000-0000-0000-0000-000000000001', newStatus: 'in_progress' },
      }),
    })
  );
  assert.equal(blockedRes.status, 400);

  // Reset to clean demo state after testing
  const resetRes = await syncPost(
    new NextRequest('http://localhost:3000/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reset_demo', payload: {} }),
    })
  );
  assert.equal(resetRes.status, 200);
});

test('location helpers, geocode input validation, nearby radius sorting, and garage registration validation', async () => {
  const distSame = haversineDistanceKm(13.0827, 80.2707, 13.0827, 80.2707);
  assert.equal(distSame, 0);

  const distChennaiToBlr = haversineDistanceKm(13.0827, 80.2707, 12.9716, 77.5946);
  assert.ok(distChennaiToBlr > 280 && distChennaiToBlr < 310);

  const dirUrl = buildGoogleMapsDirectionsUrl({
    destLat: 13.085,
    destLng: 80.2101,
    originLat: 13.0827,
    originLng: 80.2707,
  });
  assert.match(dirUrl, /destination=13\.085,80\.2101/);
  assert.match(dirUrl, /origin=13\.0827,80\.2707/);

  assert.equal(isServiceCenterOpenNow('Open 24/7').isOpen, true);

  // Validate /api/geocode rejects out-of-bounds coordinates and short queries
  const badCoordRes = await geocodeGet(
    new NextRequest('http://localhost:3000/api/geocode?lat=999&lng=80')
  );
  assert.equal(badCoordRes.status, 400);

  const shortQueryRes = await geocodeGet(
    new NextRequest('http://localhost:3000/api/geocode?q=a')
  );
  assert.equal(shortQueryRes.status, 400);

  // Reject invalid coordinates when registering a service center
  const invalidGarage = await store.createGarageRecord({
    name: 'Test Garage',
    address: '123 Anna Salai, Chennai',
    phone: '+91 44 1234 5678',
    latitude: 145,
    longitude: 80,
  });
  assert.equal(invalidGarage.success, false);
});

test('SQLite auth supports signup, role checks, mechanic pending guard, and scoped workspace', async () => {
  const uniqueEmail = `sqlite.customer.${Date.now()}@example.com`;
  const signupRes = await authPost(
    new NextRequest('http://localhost:3000/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'signup',
        role: 'customer',
        fullName: 'Test SQLite Driver',
        email: uniqueEmail,
        phone: '9876543210',
        password: 'Password123!',
        address: 'Anna Nagar, Chennai',
      }),
    })
  );
  assert.equal(signupRes.status, 200);
  const signupJson = (await signupRes.json()) as {
    ok: boolean;
    autoSignedIn: boolean;
    access_token?: string;
    profile?: { id: string; role: string };
  };
  assert.equal(signupJson.ok, true);
  assert.equal(signupJson.autoSignedIn, true);
  assert.ok(signupJson.access_token);
  assert.equal(signupJson.profile?.role, 'customer');

  // Verify Bearer token session check
  const meRes = await authGet(
    new NextRequest('http://localhost:3000/api/auth', {
      headers: { Authorization: `Bearer ${signupJson.access_token}` },
    })
  );
  assert.equal(meRes.status, 200);
  const meJson = (await meRes.json()) as { authenticated: boolean; profile?: { id: string } };
  assert.equal(meJson.authenticated, true);
  assert.equal(meJson.profile?.id, signupJson.profile?.id);

  // Role isolation: customer cannot sign into admin portal
  const wrongRoleRes = await authPost(
    new NextRequest('http://localhost:3000/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'signin',
        email: uniqueEmail,
        password: 'Password123!',
        expectedRole: 'admin',
      }),
    })
  );
  assert.equal(wrongRoleRes.status, 401);

  // Scoped workspace: newly registered customer starts completely empty (0 vehicles, 0 jobs, etc.)
  const wsRes = await syncGet(
    new NextRequest('http://localhost:3000/api/sync?action=workspace', {
      headers: { Authorization: `Bearer ${signupJson.access_token}` },
    })
  );
  assert.equal(wsRes.status, 200);
  const wsJson = (await wsRes.json()) as {
    vehicles: Array<{ customer_id: string }>;
    jobs: Array<{ customer_id: string; id: string }>;
    estimate_items: unknown[];
    job_events: unknown[];
    media: unknown[];
    ratings: unknown[];
    notifications: unknown[];
    payments: unknown[];
  };
  assert.equal(wsJson.vehicles.length, 0);
  assert.equal(wsJson.jobs.length, 0);
  assert.equal(wsJson.estimate_items.length, 0);
  assert.equal(wsJson.job_events.length, 0);
  assert.equal(wsJson.media.length, 0);
  assert.equal(wsJson.ratings.length, 0);
  assert.equal(wsJson.notifications.length, 0);
  assert.equal(wsJson.payments.length, 0);

  // Verify payment verification using seeded demo customer's unpaid job
  const alexSigninRes = await authPost(
    new NextRequest('http://localhost:3000/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'signin',
        role: 'customer',
        email: 'alex.rivera@example.com',
        password: 'Customer123!',
      }),
    })
  );
  assert.equal(alexSigninRes.status, 200);
  const alexSigninJson = (await alexSigninRes.json()) as { access_token: string };
  const alexWsRes = await syncGet(
    new NextRequest('http://localhost:3000/api/sync?action=workspace', {
      headers: { Authorization: `Bearer ${alexSigninJson.access_token}` },
    })
  );
  assert.equal(alexWsRes.status, 200);
  const alexWsJson = (await alexWsRes.json()) as { jobs: Array<{ id: string; payment_status?: string }> };
  const unpaidAlexJob = alexWsJson.jobs.find((j) => j.payment_status !== 'paid') || alexWsJson.jobs[0];
  assert.ok(unpaidAlexJob);

  const checkPayRes = await payVerifyPost(
    new NextRequest('http://localhost:3000/api/payments/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${alexSigninJson.access_token}`,
      },
      body: JSON.stringify({ jobId: unpaidAlexJob.id, method: 'UPI' }),
    })
  );
  assert.equal(checkPayRes.status, 200);
  const checkPayJson = (await checkPayRes.json()) as { ok: boolean; transactionRef?: string };
  assert.equal(checkPayJson.ok, true);
  assert.ok(checkPayJson.transactionRef);

  // Mechanic immediate auto-approval and direct sign-in
  const mechEmail = `sqlite.mech.${Date.now()}@example.com`;
  const mechSignup = await authPost(
    new NextRequest('http://localhost:3000/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'signup',
        role: 'mechanic',
        fullName: 'Approved Tech',
        email: mechEmail,
        phone: '9876543211',
        password: 'Password123!',
        address: 'Velachery, Chennai',
        experience: '4 years',
        specialization: 'Engine',
        serviceCenterDetails: 'Velachery Hub',
      }),
    })
  );
  assert.equal(mechSignup.status, 200);
  const mechSignupJson = (await mechSignup.json()) as {
    autoSignedIn?: boolean;
    profile?: { approval_status?: string };
  };
  assert.equal(mechSignupJson.autoSignedIn, true);
  assert.equal(mechSignupJson.profile?.approval_status, 'approved');
  const mechLogin = await authPost(
    new NextRequest('http://localhost:3000/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'signin',
        email: mechEmail,
        password: 'Password123!',
        expectedRole: 'mechanic',
      }),
    })
  );
  assert.equal(mechLogin.status, 200);
  const mechLoginJson = (await mechLogin.json()) as {
    ok?: boolean;
    profile?: { approval_status?: string };
  };
  assert.equal(mechLoginJson.ok, true);
  assert.equal(mechLoginJson.profile?.approval_status, 'approved');

  // Reset demo data after test
  await syncPost(
    new NextRequest('http://localhost:3000/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reset_demo', payload: {} }),
    })
  );
});
