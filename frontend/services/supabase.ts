import AsyncStorage from '@react-native-async-storage/async-storage';
import { SYNC_BASE_URL } from './api';

export const SUPABASE_URL = SYNC_BASE_URL;
export const SUPABASE_ANON_KEY = 'sqlite-local';

const SESSION_KEY = 'servicesync_mobile_session';

export type UserRole = 'customer' | 'mechanic' | 'admin';

export interface MobileProfile {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  role: UserRole;
  approval_status: 'pending' | 'approved' | 'rejected';
  is_active?: boolean;
  address?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  experience?: string;
  specialization?: string;
  service_center_details?: string;
  garage_id?: string;
  avatar_url?: string;
}

export interface MobileSession {
  access_token: string;
  refresh_token?: string;
  user: { id: string; email: string };
  profile: MobileProfile;
}

function makeUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function normalizeAssetUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  if (url.startsWith('/api/uploads/')) {
    return `${SYNC_BASE_URL}${url}`;
  }
  if (url.startsWith('/uploads/')) {
    return `${SYNC_BASE_URL}/api${url}`;
  }
  return url;
}

function normalizeProfile(profile: MobileProfile): MobileProfile {
  return {
    ...profile,
    avatar_url: normalizeAssetUrl(profile.avatar_url),
  };
}

function buildHeaders(token?: string | null, extra?: Record<string, string>) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
  return headers;
}

async function postSync(action: string, payload: Record<string, unknown>, token?: string | null) {
  try {
    const res = await fetch(`${SYNC_BASE_URL}/api/sync`, {
      method: 'POST',
      headers: buildHeaders(token),
      body: JSON.stringify({ action, payload }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || json?.ok === false) {
      return { ok: false, error: json?.error || `SQLite sync error (${res.status})` };
    }
    return { ok: true, result: json?.result, snapshot: json?.snapshot };
  } catch (err: any) {
    return {
      ok: false,
      error:
        err?.message ||
        `Cannot reach local SQLite server at ${SYNC_BASE_URL}. Start web/ server on port 3000.`,
    };
  }
}

export async function getMobileSession(): Promise<MobileSession | null> {
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as MobileSession;
  } catch {
    return null;
  }
}

export async function saveMobileSession(session: MobileSession): Promise<void> {
  const normalized: MobileSession = {
    ...session,
    profile: normalizeProfile(session.profile),
  };
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(normalized));
  await AsyncStorage.setItem('access_token', normalized.access_token);
  await AsyncStorage.setItem('user_role', normalized.profile.role);
  await AsyncStorage.setItem('user_id', normalized.user.id);
}

export async function clearMobileSession(): Promise<void> {
  try {
    const existing = await getMobileSession();
    if (existing?.access_token) {
      void fetch(`${SYNC_BASE_URL}/api/auth`, {
        method: 'POST',
        headers: buildHeaders(existing.access_token),
        body: JSON.stringify({ action: 'signout' }),
      }).catch(() => null);
    }
  } catch {
    // Ignore cleanup errors
  }
  await AsyncStorage.multiRemove([SESSION_KEY, 'access_token', 'user_role', 'user_id']);
}

export async function signInWithRoleMobile(
  email: string,
  password: string,
  expectedRole?: UserRole
): Promise<{ session?: MobileSession; error?: string; unconfirmedEmail?: boolean }> {
  try {
    const authRes = await fetch(`${SYNC_BASE_URL}/api/auth`, {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({
        action: 'signin',
        email: email.trim().toLowerCase(),
        password,
        expectedRole,
      }),
    });
    const authJson = await authRes.json().catch(() => null);
    if (!authRes.ok || !authJson?.ok || !authJson?.access_token || !authJson?.profile) {
      return {
        error: authJson?.error || 'Invalid email or password.',
      };
    }

    const session: MobileSession = {
      access_token: authJson.access_token as string,
      user: {
        id: authJson.profile.id,
        email: authJson.profile.email,
      },
      profile: normalizeProfile(authJson.profile as MobileProfile),
    };
    await saveMobileSession(session);
    return { session };
  } catch (err: any) {
    return {
      error:
        err?.message ||
        `Cannot reach SQLite server at ${SYNC_BASE_URL}. Ensure web/ server is running on port 3000.`,
    };
  }
}

export async function resendConfirmationMobile(
  _email: string
): Promise<{ ok: boolean; message?: string; error?: string }> {
  return {
    ok: true,
    message: 'Email verification is disabled in SQLite mode — you can sign in immediately.',
  };
}

export async function registerUserMobile(params: {
  role: 'customer' | 'mechanic';
  fullName: string;
  email: string;
  phone: string;
  password: string;
  address: string;
  city?: string;
  state?: string;
  postalCode?: string;
  experience?: string;
  specialization?: string;
  serviceCenterDetails?: string;
  garageId?: string;
}): Promise<{ ok: boolean; autoSignedIn?: boolean; message?: string; error?: string }> {
  try {
    const res = await fetch(`${SYNC_BASE_URL}/api/auth`, {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({
        action: 'signup',
        role: params.role,
        fullName: params.fullName.trim(),
        email: params.email.trim().toLowerCase(),
        phone: params.phone.trim(),
        password: params.password,
        address: params.address.trim(),
        city: params.city?.trim() || null,
        state: params.state?.trim() || null,
        postalCode: params.postalCode?.trim() || null,
        experience: params.experience?.trim() || null,
        specialization: params.specialization?.trim() || null,
        serviceCenterDetails: params.serviceCenterDetails?.trim() || null,
        garageId: params.garageId || null,
      }),
    });

    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok) {
      return {
        ok: false,
        error: json?.error || 'Registration failed.',
      };
    }

    if (
      json?.autoSignedIn &&
      json?.access_token &&
      json?.profile &&
      (params.role === 'customer' || params.role === 'mechanic')
    ) {
      await saveMobileSession({
        access_token: json.access_token as string,
        user: { id: json.profile.id, email: json.profile.email },
        profile: normalizeProfile(json.profile as MobileProfile),
      });
      return {
        ok: true,
        autoSignedIn: true,
        message:
          params.role === 'mechanic'
            ? 'Mechanic account created in SQLite! Signing you in...'
            : 'Customer account created in SQLite! Signing you in...',
      };
    }

    return {
      ok: true,
      autoSignedIn: false,
      message:
        json?.message ||
        (params.role === 'mechanic'
          ? 'Mechanic account created! You can now sign in.'
          : 'Customer account created! You can now sign in.'),
    };
  } catch (err: any) {
    return {
      ok: false,
      error:
        err?.message ||
        `Cannot reach SQLite server at ${SYNC_BASE_URL}. Start web/ server on port 3000.`,
    };
  }
}

export async function fetchSyncedWorkspace() {
  const session = await getMobileSession();
  const token = session?.access_token;
  const userId = session?.user?.id;

  const emptyState = {
    session: null as MobileSession | null,
    garages: [] as any[],
    technicians: [] as any[],
    profiles: [] as any[],
    vehicles: [] as any[],
    jobs: [] as any[],
    estimate_items: [] as any[],
    media: [] as any[],
    job_events: [] as any[],
    ratings: [] as any[],
    service_bays: [] as any[],
    payments: [] as any[],
    notifications: [] as any[],
  };

  if (!session || !token || !userId) {
    return emptyState;
  }

  try {
    const res = await fetch(`${SYNC_BASE_URL}/api/sync?action=workspace`, {
      headers: buildHeaders(token),
    });
    if (!res.ok) {
      return { ...emptyState, session };
    }
    const data = await res.json();
    const freshProfile = data.profile
      ? normalizeProfile(data.profile as MobileProfile)
      : session.profile;
    const freshSession: MobileSession = { ...session, profile: freshProfile };
    await saveMobileSession(freshSession);

    const media = Array.isArray(data.media)
      ? data.media.map((m: any) => ({
          ...m,
          url: normalizeAssetUrl(m.url) || m.url,
          original_url: normalizeAssetUrl(m.original_url) || m.original_url,
          annotated_url: normalizeAssetUrl(m.annotated_url) || m.annotated_url,
        }))
      : [];

    const profiles = Array.isArray(data.profiles)
      ? data.profiles.map((p: MobileProfile) => normalizeProfile(p))
      : [];

    const notifications = Array.isArray(data.notifications)
      ? data.notifications.map((n: any) => ({
          ...n,
          is_read: n.is_read ?? n.read ?? false,
        }))
      : [];

    const vehicles = Array.isArray(data.vehicles)
      ? data.vehicles.map((v: any) => ({
          ...v,
          image_url: normalizeAssetUrl(v.image_url) || v.image_url,
        }))
      : [];

    return {
      session: freshSession,
      garages: Array.isArray(data.garages) ? data.garages : [],
      technicians: Array.isArray(data.technicians) ? data.technicians : [],
      profiles,
      vehicles,
      jobs: Array.isArray(data.jobs) ? data.jobs : [],
      estimate_items: Array.isArray(data.estimate_items) ? data.estimate_items : [],
      media,
      job_events: Array.isArray(data.job_events) ? data.job_events : [],
      ratings: Array.isArray(data.ratings) ? data.ratings : [],
      service_bays: Array.isArray(data.service_bays) ? data.service_bays : [],
      payments: Array.isArray(data.payments) ? data.payments : [],
      notifications,
    };
  } catch {
    return { ...emptyState, session };
  }
}

export async function addVehicleMobile(params: {
  license_plate: string;
  make: string;
  model: string;
  year: number;
  fuel_type: string;
  vehicle_type: string;
  mileage?: number;
  image_url?: string | null;
}) {
  const session = await getMobileSession();
  if (!session) return { error: 'Please sign in first.' };

  const id = makeUuid();
  let resolvedImage = params.image_url || undefined;
  if (resolvedImage && resolvedImage.startsWith('data:image/')) {
    try {
      const upRes = await fetch(`${SYNC_BASE_URL}/api/upload`, {
        method: 'POST',
        headers: buildHeaders(session.access_token),
        body: JSON.stringify({
          folder: 'vehicles',
          id: `${id}-${Date.now()}`,
          dataUrl: resolvedImage,
        }),
      });
      const upJson = await upRes.json().catch(() => null);
      if (upRes.ok && upJson?.url) {
        resolvedImage = upJson.url;
      }
    } catch {
      // Fall back to direct payload so local-db can persist it
    }
  }

  const vehicle = {
    id,
    customer_id: session.user.id,
    license_plate: params.license_plate.trim().toUpperCase(),
    make: params.make.trim(),
    model: params.model.trim(),
    year: Number(params.year),
    fuel_type: params.fuel_type,
    vehicle_type: params.vehicle_type,
    mileage: Number(params.mileage) || 0,
    image_url: resolvedImage,
    created_at: new Date().toISOString(),
  };
  const res = await postSync('add_vehicle', { vehicle }, session.access_token);
  return res.ok ? { data: res.result || vehicle } : { error: res.error };
}

export async function bookServiceMobile(params: {
  vehicle_id: string;
  garage_id: string;
  service_type: string;
  preferred_time: string;
  customer_concern: string;
  intake_mileage?: number;
}) {
  const session = await getMobileSession();
  if (!session) return { error: 'Please sign in first.' };

  const id = makeUuid();
  const job_number = `SS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const booking_reference = `BK-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
  const now = new Date().toISOString();

  const job = {
    id,
    job_number,
    booking_reference,
    customer_id: session.user.id,
    vehicle_id: params.vehicle_id,
    garage_id: params.garage_id,
    bay_number: 'Intake Queue',
    status: 'checked_in',
    service_type: params.service_type,
    booking_date: now,
    preferred_time: params.preferred_time,
    intake_mileage: params.intake_mileage || 0,
    customer_concern: params.customer_concern.trim(),
    current_stage_notes: `Booked from mobile app (${params.service_type} • Ref: ${booking_reference}).`,
    total_estimate: 0,
    total_actual: 0,
    payment_status: 'unpaid',
    paid_amount: 0,
    created_at: now,
    updated_at: now,
  };

  const event = {
    id: makeUuid(),
    job_id: id,
    actor_id: session.user.id,
    actor_name: session.profile.full_name,
    event_type: 'status_change',
    title: `Mobile Booking Confirmed (${booking_reference})`,
    description: `${params.service_type} scheduled for ${params.preferred_time}.`,
    metadata: { status: 'checked_in' },
    created_at: now,
  };

  const res = await postSync('book_service', { job, event }, session.access_token);
  return res.ok ? { data: res.result || job } : { error: res.error };
}

export async function decideEstimateItemMobile(
  itemId: string,
  jobId: string,
  status: 'approved' | 'declined',
  comment?: string
) {
  const session = await getMobileSession();
  if (!session) return { ok: false, error: 'Sign in required' };

  const event = {
    id: makeUuid(),
    job_id: jobId,
    actor_id: session.user.id,
    actor_name: session.profile.full_name,
    event_type: 'estimate_decision',
    title: `Estimate ${status.toUpperCase()} via Mobile`,
    description: comment || `Marked ${status} on mobile.`,
    created_at: new Date().toISOString(),
  };

  return postSync(
    'update_estimate_item_status',
    {
      itemId,
      status,
      comment: comment || undefined,
      customerName: session.profile.full_name,
      event,
    },
    session.access_token
  );
}

export async function addEstimateItemMobile(params: {
  job_id: string;
  name: string;
  reason: string;
  part_cost: number;
  labor_cost: number;
  tax_amount?: number;
}) {
  const session = await getMobileSession();
  if (!session) return { error: 'Sign in required' };
  const tax = params.tax_amount || 0;
  const total_cost = Number((params.part_cost + params.labor_cost + tax).toFixed(2));
  const now = new Date().toISOString();

  const item = {
    id: makeUuid(),
    job_id: params.job_id,
    name: params.name.trim(),
    reason: params.reason.trim(),
    part_cost: params.part_cost,
    labor_cost: params.labor_cost,
    quantity: 1,
    tax_amount: tax,
    total_cost,
    status: 'pending',
    created_at: now,
  };

  const res = await postSync(
    'add_estimate_item',
    {
      item,
      moveJobToAwaiting: true,
      event: {
        id: makeUuid(),
        job_id: params.job_id,
        actor_id: session.user.id,
        actor_name: session.profile.full_name,
        event_type: 'estimate_added',
        title: `Estimate Added: ${item.name}`,
        description: `Total: $${total_cost.toFixed(2)}`,
        created_at: now,
      },
    },
    session.access_token
  );
  return res.ok ? { data: res.result || item } : { error: res.error };
}

export async function updateJobStatusMobile(jobId: string, nextStatus: string, notes?: string) {
  const session = await getMobileSession();
  if (!session) return { ok: false, error: 'Sign in required' };

  return postSync(
    'update_job_status',
    {
      jobId,
      newStatus: nextStatus,
      notes: notes || `Stage updated to ${nextStatus}`,
      actorName: session.profile.full_name,
    },
    session.access_token
  );
}

export async function uploadInspectionPhotoMobile(
  jobId: string,
  base64OrUri: string,
  caption: string
) {
  const session = await getMobileSession();
  if (!session) return { error: 'Sign in required' };

  let storedUrl = base64OrUri;
  if (base64OrUri.startsWith('data:image/')) {
    try {
      const upRes = await fetch(`${SYNC_BASE_URL}/api/upload`, {
        method: 'POST',
        headers: buildHeaders(session.access_token),
        body: JSON.stringify({
          folder: 'inspection-media',
          id: `${jobId}-${Date.now()}`,
          dataUrl: base64OrUri,
        }),
      });
      const upJson = await upRes.json().catch(() => null);
      if (upRes.ok && upJson?.url) {
        storedUrl = upJson.url;
      }
    } catch {
      // Fall back to direct URL if upload step fails
    }
  }

  const now = new Date().toISOString();
  const media = {
    id: makeUuid(),
    job_id: jobId,
    uploader_id: session.user.id,
    uploader_name: session.profile.full_name,
    media_type: 'photo',
    url: storedUrl,
    original_url: storedUrl,
    caption: caption.trim() || 'Inspection photo uploaded from mobile',
    annotations: [
      {
        id: `ann-${Date.now()}`,
        type: 'circle',
        x: 50,
        y: 50,
        radius: 16,
        color: '#EF4444',
        label: 'Inspection Finding',
      },
    ],
    created_at: now,
  };

  const event = {
    id: makeUuid(),
    job_id: jobId,
    actor_id: session.user.id,
    actor_name: session.profile.full_name,
    event_type: 'media_uploaded',
    title: 'Inspection Photo Uploaded (Mobile)',
    description: caption.trim() || 'Visual defect photo synced.',
    created_at: now,
  };

  const res = await postSync('add_media', { media, event }, session.access_token);
  return res.ok ? { data: res.result || media } : { error: res.error };
}

export async function verifyAndPayMobile(
  jobId: string,
  method: 'UPI' | 'Cards' | 'Net Banking'
) {
  const session = await getMobileSession();
  if (!session) return { ok: false, error: 'Sign in required' };
  const res = await fetch(`${SYNC_BASE_URL}/api/payments/verify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ jobId, method }),
  });
  return res.json();
}

export async function submitRatingMobile(params: {
  job_id?: string;
  technician_id: string;
  garage_id?: string;
  score: number;
  quality_score?: number;
  communication_score?: number;
  transparency_score?: number;
  comment: string;
}): Promise<{ data?: any; error?: string; localFallback?: boolean }> {
  const session = await getMobileSession();
  if (!session) return { error: 'Sign in required' };
  const payload = {
    id: makeUuid(),
    job_id: params.job_id || makeUuid(),
    customer_id: session.user.id,
    technician_id: params.technician_id,
    garage_id: params.garage_id || '',
    score: params.score,
    quality_score: params.quality_score ?? params.score,
    communication_score: params.communication_score ?? params.score,
    transparency_score: params.transparency_score ?? params.score,
    comment: params.comment.trim() || 'Verified mobile customer review.',
    created_at: new Date().toISOString(),
  };

  const res = await postSync(
    'submit_rating',
    { rating: payload, allowDirect: true },
    session.access_token
  );
  if (res.ok) {
    return { data: res.result || payload };
  }
  return { error: res.error || 'Unable to save technician review.' };
}

export async function fetchMessagesMobile(jobId: string) {
  const session = await getMobileSession();
  if (!session) return [];
  try {
    const res = await fetch(
      `${SYNC_BASE_URL}/api/sync?action=messages&jobId=${encodeURIComponent(jobId)}`,
      { headers: buildHeaders(session.access_token) }
    );
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.messages) ? json.messages : [];
  } catch {
    return [];
  }
}

export async function sendMessageMobile(jobId: string, body: string) {
  const session = await getMobileSession();
  if (!session) return { error: 'Sign in required' };
  const message = {
    id: makeUuid(),
    job_id: jobId,
    sender_id: session.user.id,
    sender_name: session.profile.full_name,
    sender_role: session.profile.role,
    body: body.trim(),
    is_read: false,
    created_at: new Date().toISOString(),
  };
  const res = await postSync('add_message', { message }, session.access_token);
  return res.ok ? { data: res.result || message } : { error: res.error };
}

export async function approveOrRejectMechanicMobile(
  profileId: string,
  approval_status: 'approved' | 'rejected',
  garageId?: string
) {
  const session = await getMobileSession();
  if (!session) return { ok: false, error: 'Sign in required' };
  return postSync(
    'approve_or_reject_mechanic',
    {
      profileId,
      approvalStatus: approval_status,
      garageId: garageId || undefined,
    },
    session.access_token
  );
}

export async function getNearbyServiceCentersMobile(params: {
  lat?: number | null;
  lng?: number | null;
  radiusKm?: number;
  search?: string;
}): Promise<any[]> {
  try {
    const res = await fetch(`${SYNC_BASE_URL}/api/sync`, {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({
        action: 'nearby_garages',
        payload: {
          lat: params.lat ?? null,
          lng: params.lng ?? null,
          radiusKm: params.radiusKm ?? 50,
          search: params.search?.trim() || '',
        },
      }),
    });
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json?.garages)) return json.garages;
    }
  } catch {
    // Ignore transient failure
  }
  return [];
}

export async function fetchMyProfileMobile(): Promise<{
  profile?: MobileProfile;
  error?: string;
}> {
  const session = await getMobileSession();
  if (!session) return { error: 'Not signed in.' };
  try {
    const res = await fetch(`${SYNC_BASE_URL}/api/auth`, {
      headers: buildHeaders(session.access_token),
    });
    if (!res.ok) return { profile: session.profile };
    const json = await res.json();
    if (json?.authenticated && json?.profile) {
      const latest = normalizeProfile(json.profile as MobileProfile);
      await saveMobileSession({ ...session, profile: latest });
      return { profile: latest };
    }
    return { profile: session.profile };
  } catch (err: any) {
    return { profile: session.profile, error: err?.message };
  }
}

export async function updateMyProfileMobile(updates: {
  full_name: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  avatar_url?: string | null;
}): Promise<{ ok: boolean; profile?: MobileProfile; error?: string }> {
  const session = await getMobileSession();
  if (!session) return { ok: false, error: 'Sign in required.' };

  let resolvedAvatar = updates.avatar_url;
  if (resolvedAvatar && resolvedAvatar.startsWith('data:image/')) {
    try {
      const upRes = await fetch(`${SYNC_BASE_URL}/api/upload`, {
        method: 'POST',
        headers: buildHeaders(session.access_token),
        body: JSON.stringify({
          folder: 'avatars',
          id: `${session.user.id}-${Date.now()}`,
          dataUrl: resolvedAvatar,
        }),
      });
      const upJson = await upRes.json().catch(() => null);
      if (upRes.ok && upJson?.url) {
        resolvedAvatar = upJson.url;
      }
    } catch {
      // Keep original dataUrl fallback if needed
    }
  }

  const patchBody: Record<string, any> = {
    full_name: updates.full_name.trim(),
    phone: updates.phone?.trim() || null,
    address: updates.address?.trim() || null,
    city: updates.city?.trim() || null,
    state: updates.state?.trim() || null,
    postal_code: updates.postal_code?.trim() || null,
    updated_at: new Date().toISOString(),
  };
  if (resolvedAvatar !== undefined) {
    patchBody.avatar_url = resolvedAvatar;
  }

  const res = await postSync(
    'update_profile',
    { profileId: session.user.id, updates: patchBody },
    session.access_token
  );
  if (!res.ok) {
    return { ok: false, error: res.error || 'Could not update profile.' };
  }

  const serverProfile = (res.result || {}) as Partial<MobileProfile>;
  const updatedProfile: MobileProfile = normalizeProfile({
    ...session.profile,
    ...serverProfile,
    full_name: patchBody.full_name,
    phone: patchBody.phone ?? undefined,
    address: patchBody.address ?? undefined,
    city: patchBody.city ?? undefined,
    state: patchBody.state ?? undefined,
    postal_code: patchBody.postal_code ?? undefined,
    avatar_url:
      resolvedAvatar !== undefined
        ? resolvedAvatar ?? undefined
        : session.profile.avatar_url,
  });
  await saveMobileSession({ ...session, profile: updatedProfile });
  return { ok: true, profile: updatedProfile };
}

export async function markNotificationReadMobile(notificationId: string) {
  const session = await getMobileSession();
  if (!session) return { ok: false };
  return postSync('mark_notification_read', { notificationId }, session.access_token);
}

export async function markAllNotificationsReadMobile() {
  const session = await getMobileSession();
  if (!session) return { ok: false };
  return postSync(
    'mark_notifications_read',
    { userId: session.user.id },
    session.access_token
  );
}

export async function assignJobMechanicBayMobile(
  jobId: string,
  technicianId: string,
  bayNumber: string
) {
  const session = await getMobileSession();
  if (!session) return { ok: false, error: 'Sign in required' };
  return postSync(
    'assign_job_mechanic_bay',
    {
      jobId,
      technicianId,
      bayNumber,
      actorName: session.profile.full_name,
    },
    session.access_token
  );
}

export async function updateServiceBayStatusMobile(
  bayId: string,
  status: 'available' | 'occupied' | 'maintenance',
  assignedJobId?: string | null
) {
  const session = await getMobileSession();
  if (!session) return { ok: false, error: 'Sign in required' };
  return postSync(
    'update_service_bay_status',
    { bayId, status, assignedJobId },
    session.access_token
  );
}

export async function toggleGarageActiveMobile(garageId: string, isActive: boolean) {
  const session = await getMobileSession();
  if (!session) return { ok: false, error: 'Sign in required' };
  return postSync(
    'toggle_garage_active',
    { garageId, isActive },
    session.access_token
  );
}
