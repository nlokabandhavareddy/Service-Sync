export const SESSION_COOKIE_NAME = 'servicesync_session';

export interface SessionTokenPayload {
  sid: string;
  uid: string;
  role: 'customer' | 'mechanic' | 'admin';
  approval_status: 'pending' | 'approved' | 'rejected';
  is_active: boolean;
  exp: number;
}

const AUTH_SECRET =
  process.env.SERVICESYNC_AUTH_SECRET || 'servicesync-sqlite-local-auth-secret-2026';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function getHmacKey(usage: 'sign' | 'verify'): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    'raw',
    enc.encode(AUTH_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    [usage]
  );
}

export async function signSessionToken(payload: SessionTokenPayload): Promise<string> {
  const enc = new TextEncoder();
  const body = toBase64Url(enc.encode(JSON.stringify(payload)));
  const key = await getHmacKey('sign');
  const sigBuffer = await crypto.subtle.sign('HMAC', key, enc.encode(body));
  const sig = toBase64Url(new Uint8Array(sigBuffer));
  return `${body}.${sig}`;
}

export async function verifySessionToken(token?: string | null): Promise<SessionTokenPayload | null> {
  if (!token || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  try {
    const sigBytes = fromBase64Url(sig);
    const bodyBytes = fromBase64Url(body);
    if (!sigBytes || !bodyBytes) return null;

    const enc = new TextEncoder();
    const key = await getHmacKey('verify');
    const sigCopy = new Uint8Array(sigBytes.length);
    sigCopy.set(sigBytes);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigCopy.buffer as ArrayBuffer,
      enc.encode(body)
    );
    if (!valid) return null;

    const parsed = JSON.parse(new TextDecoder().decode(bodyBytes)) as SessionTokenPayload;
    if (!parsed?.uid || !parsed?.sid || !parsed?.exp) return null;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}
