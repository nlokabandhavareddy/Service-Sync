import { NextRequest, NextResponse } from 'next/server';
import { getProfileBySessionId, recordVerifiedPaymentInDb } from '@/lib/local-db';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/session-token';

const ALLOWED_METHODS = ['UPI', 'Cards', 'Net Banking'] as const;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      jobId?: string;
      method?: string;
    };

    if (!body.jobId || !body.method) {
      return NextResponse.json(
        { ok: false, error: 'Missing jobId or payment method.' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const method = ALLOWED_METHODS.includes(body.method as (typeof ALLOWED_METHODS)[number])
      ? body.method
      : 'Cards';

    const authHeader = req.headers.get('authorization');
    const rawToken =
      authHeader && authHeader.toLowerCase().startsWith('bearer ')
        ? authHeader.slice(7).trim()
        : req.cookies.get(SESSION_COOKIE_NAME)?.value || null;

    if (!rawToken) {
      return NextResponse.json(
        { ok: false, error: 'Authentication required.' },
        { status: 401, headers: CORS_HEADERS }
      );
    }

    const parsed = await verifySessionToken(rawToken);
    const profile = parsed ? getProfileBySessionId(parsed.sid) : null;
    if (!profile) {
      return NextResponse.json(
        { ok: false, error: 'Authentication required.' },
        { status: 401, headers: CORS_HEADERS }
      );
    }

    const outcome = recordVerifiedPaymentInDb({
      jobId: body.jobId,
      customerId: profile.id,
      method,
      isAdminOverride: profile.role === 'admin',
    });

    if (!outcome.ok) {
      return NextResponse.json(
        { ok: false, error: outcome.error || 'Payment verification failed.' },
        { status: outcome.status || 400, headers: CORS_HEADERS }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        transactionRef: outcome.transactionRef,
        amount: outcome.amount,
        verifiedAmount: outcome.amount,
        payment: outcome.payment,
      },
      { headers: CORS_HEADERS }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Payment verification error.' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
