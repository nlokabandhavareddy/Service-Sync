import os from 'node:os';
import { NextResponse } from 'next/server';
import { getSyncVersion } from '@/lib/local-db';

function getLanIp(): string {
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return 'localhost';
}

export async function GET() {
  const twilioConfigured = Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_PHONE_NUMBER
  );

  let localSqliteVersion: number | null = null;
  try {
    localSqliteVersion = getSyncVersion();
  } catch {
    localSqliteVersion = null;
  }

  const lanIp = getLanIp();

  return NextResponse.json({
    ok: true,
    mode: 'sqlite',
    database: 'web/data/servicesync.db',
    localSqliteReady: localSqliteVersion !== null,
    localSqliteVersion,
    lanSyncUrl: `http://${lanIp}:3000`,
    supabaseConfigured: false,
    supabaseReachable: null,
    twilioConfigured,
    timestamp: new Date().toISOString(),
  });
}
