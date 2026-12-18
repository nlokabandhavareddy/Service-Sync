import { NextRequest, NextResponse } from 'next/server';

interface NotificationRequestBody {
  to?: string;
  title?: string;
  message?: string;
}

const NOTIF_WINDOW_MS = 60_000;
const NOTIF_MAX_PER_MIN = 60;
const notifBuckets = new Map<string, number[]>();

export async function POST(req: NextRequest) {
  const clientIp =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const now = Date.now();
  const recent = (notifBuckets.get(clientIp) || []).filter(
    (t) => now - t < NOTIF_WINDOW_MS
  );
  if (recent.length >= NOTIF_MAX_PER_MIN) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }
  recent.push(now);
  notifBuckets.set(clientIp, recent);
  let body: NotificationRequestBody;
  try {
    body = (await req.json()) as NotificationRequestBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const to = body.to?.trim();
  const title = body.title?.trim() || 'ServiceSync Update';
  const message = body.message?.trim();

  if (!to || !message) {
    return NextResponse.json(
      { error: 'Both "to" phone number and "message" are required.' },
      { status: 400 }
    );
  }

  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid || !authToken || !fromNumber) {
    return NextResponse.json({
      status: 'simulated',
      provider: 'demo_hub',
      to,
      body: `[ServiceSync] ${title}: ${message}`,
    });
  }

  try {
    const credentials = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
    const formData = new URLSearchParams({
      To: to,
      From: fromNumber,
      Body: `[ServiceSync] ${title}: ${message}`,
    });

    const twilioRes = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${credentials}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
      }
    );

    if (!twilioRes.ok) {
      const errText = await twilioRes.text();
      return NextResponse.json(
        { status: 'failed', provider: 'twilio', error: errText },
        { status: 502 }
      );
    }

    const result = (await twilioRes.json()) as { sid?: string };
    return NextResponse.json({
      status: 'sent',
      provider: 'twilio',
      sid: result.sid,
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: 'failed',
        provider: 'twilio',
        error: err instanceof Error ? err.message : 'Twilio dispatch failed',
      },
      { status: 500 }
    );
  }
}
