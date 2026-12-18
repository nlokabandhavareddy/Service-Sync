import { NextRequest, NextResponse } from 'next/server';
import {
  authenticateUserInDb,
  deleteSessionInDb,
  getProfileBySessionId,
  registerUserInDb,
  resetPasswordByEmailInDb,
  updatePasswordInDb,
} from '@/lib/local-db';
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
} from '@/lib/session-token';
import type { UserRole } from '@/types/database';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

const AUTH_RATE_LIMIT_WINDOW_MS = 60_000;
const AUTH_RATE_LIMIT_MAX = 250;
const authRateBuckets = new Map<string, number[]>();

function isAuthRateLimited(req: NextRequest): boolean {
  const clientIp =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'local';
  const now = Date.now();
  const timestamps = (authRateBuckets.get(clientIp) || []).filter(
    (t) => now - t < AUTH_RATE_LIMIT_WINDOW_MS
  );
  if (timestamps.length >= AUTH_RATE_LIMIT_MAX) {
    authRateBuckets.set(clientIp, timestamps);
    return true;
  }
  timestamps.push(now);
  authRateBuckets.set(clientIp, timestamps);
  return false;
}

function extractToken(req: NextRequest): string | null {
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  return req.cookies.get(SESSION_COOKIE_NAME)?.value || null;
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: NextRequest) {
  const rawToken = extractToken(req);
  if (!rawToken) {
    return NextResponse.json(
      { authenticated: false, user: null, profile: null },
      { headers: CORS_HEADERS }
    );
  }

  const parsed = await verifySessionToken(rawToken);
  if (!parsed) {
    return NextResponse.json(
      { authenticated: false, user: null, profile: null },
      { headers: CORS_HEADERS }
    );
  }

  const profile = getProfileBySessionId(parsed.sid);
  if (!profile) {
    return NextResponse.json(
      { authenticated: false, user: null, profile: null },
      { headers: CORS_HEADERS }
    );
  }

  return NextResponse.json(
    {
      authenticated: true,
      user: { id: profile.id, email: profile.email },
      profile,
    },
    { headers: CORS_HEADERS }
  );
}

export async function POST(req: NextRequest) {
  if (isAuthRateLimited(req)) {
    return NextResponse.json(
      { ok: false, error: 'Too many authentication attempts. Please try again shortly.' },
      { status: 429, headers: CORS_HEADERS }
    );
  }
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON request body.' },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const action = String(body.action || '');

  if (action === 'signout') {
    const rawToken = extractToken(req);
    if (rawToken) {
      const parsed = await verifySessionToken(rawToken);
      if (parsed) deleteSessionInDb(parsed.sid);
    }
    const res = NextResponse.json({ ok: true }, { headers: CORS_HEADERS });
    res.cookies.delete(SESSION_COOKIE_NAME);
    return res;
  }

  if (action === 'signin') {
    const email = String(body.email || '');
    const password = String(body.password || '');
    const expectedRole = body.expectedRole
      ? (String(body.expectedRole) as UserRole)
      : undefined;

    const outcome = authenticateUserInDb(email, password, expectedRole);
    if (!outcome.ok || !outcome.profile || !outcome.sessionId) {
      return NextResponse.json(
        {
          ok: false,
          error: outcome.error || 'Authentication failed.',
          inactiveAccount: outcome.inactiveAccount,
          pendingApproval: outcome.pendingApproval,
        },
        { status: 401, headers: CORS_HEADERS }
      );
    }

    const token = await signSessionToken({
      sid: outcome.sessionId,
      uid: outcome.profile.id,
      role: outcome.profile.role,
      approval_status: outcome.profile.approval_status || 'approved',
      is_active: outcome.profile.is_active !== false,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 30,
    });

    const res = NextResponse.json(
      {
        ok: true,
        access_token: token,
        user: { id: outcome.profile.id, email: outcome.profile.email },
        profile: outcome.profile,
      },
      { headers: CORS_HEADERS }
    );

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  }

  if (action === 'signup') {
    const role = String(body.role || 'customer') === 'mechanic' ? 'mechanic' : 'customer';
    const outcome = registerUserInDb({
      role,
      fullName: String(body.fullName || ''),
      email: String(body.email || ''),
      phone: String(body.phone || ''),
      password: String(body.password || ''),
      address: String(body.address || ''),
      city: body.city ? String(body.city) : undefined,
      state: body.state ? String(body.state) : undefined,
      postalCode: body.postalCode ? String(body.postalCode) : undefined,
      experience: body.experience ? String(body.experience) : undefined,
      specialization: body.specialization ? String(body.specialization) : undefined,
      serviceCenterDetails: body.serviceCenterDetails
        ? String(body.serviceCenterDetails)
        : undefined,
      garageId: body.garageId ? String(body.garageId) : undefined,
    });

    if (!outcome.ok || !outcome.profile) {
      return NextResponse.json(
        { ok: false, error: outcome.error || 'Registration failed.' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    let token: string | undefined;
    if (outcome.autoSignedIn && outcome.sessionId) {
      token = await signSessionToken({
        sid: outcome.sessionId,
        uid: outcome.profile.id,
        role: outcome.profile.role,
        approval_status: outcome.profile.approval_status || 'approved',
        is_active: outcome.profile.is_active !== false,
        exp: Date.now() + 1000 * 60 * 60 * 24 * 30,
      });
    }

    const res = NextResponse.json(
      {
        ok: true,
        autoSignedIn: Boolean(outcome.autoSignedIn),
        access_token: token,
        user: { id: outcome.profile.id, email: outcome.profile.email },
        profile: outcome.profile,
        message:
          role === 'mechanic'
            ? 'Mechanic account created! Signing you in...'
            : 'Customer account created! Signing you in...',
      },
      { headers: CORS_HEADERS }
    );

    if (token) {
      res.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });
    }
    return res;
  }

  if (action === 'update_password') {
    const rawToken = extractToken(req);
    const parsed = await verifySessionToken(rawToken);
    if (!parsed) {
      return NextResponse.json(
        { ok: false, error: 'Authentication required.' },
        { status: 401, headers: CORS_HEADERS }
      );
    }
    const newPassword = String(body.password || '');
    const outcome = updatePasswordInDb(parsed.uid, newPassword);
    return NextResponse.json(outcome, {
      status: outcome.ok ? 200 : 400,
      headers: CORS_HEADERS,
    });
  }

  if (action === 'reset_password') {
    const email = String(body.email || '');
    const newPassword = body.password ? String(body.password) : undefined;
    const outcome = resetPasswordByEmailInDb(email, newPassword);
    return NextResponse.json(outcome, {
      status: outcome.ok ? 200 : 400,
      headers: CORS_HEADERS,
    });
  }

  return NextResponse.json(
    { ok: false, error: `Unknown auth action: ${action}` },
    { status: 400, headers: CORS_HEADERS }
  );
}
