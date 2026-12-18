import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { getProfileBySessionId, saveBase64Upload, saveBinaryUpload } from '@/lib/local-db';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/session-token';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
]);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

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
    const authHeader = req.headers.get('authorization');
    const rawToken =
      authHeader && authHeader.toLowerCase().startsWith('bearer ')
        ? authHeader.slice(7).trim()
        : req.cookies.get(SESSION_COOKIE_NAME)?.value || null;
    const parsed = await verifySessionToken(rawToken);
    const profile = parsed ? getProfileBySessionId(parsed.sid) : null;
    if (!profile) {
      return NextResponse.json(
        { ok: false, error: 'Authentication required to upload files.' },
        { status: 401, headers: CORS_HEADERS }
      );
    }

    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file');
      const folder = String(formData.get('folder') || 'general');
      if (!file || !(file instanceof File)) {
        return NextResponse.json(
          { ok: false, error: 'Missing uploaded file.' },
          { status: 400, headers: CORS_HEADERS }
        );
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json(
          { ok: false, error: 'File exceeds 10 MB upload limit.' },
          { status: 413, headers: CORS_HEADERS }
        );
      }
      if (file.type && !ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
        return NextResponse.json(
          { ok: false, error: 'Unsupported file type.' },
          { status: 415, headers: CORS_HEADERS }
        );
      }
      const buffer = new Uint8Array(await file.arrayBuffer());
      const url = saveBinaryUpload(folder, file.name || 'upload.bin', buffer);
      return NextResponse.json({ ok: true, url }, { headers: CORS_HEADERS });
    }

    const body = (await req.json()) as {
      folder?: string;
      dataUrl?: string;
      id?: string;
    };
    if (!body.dataUrl) {
      return NextResponse.json(
        { ok: false, error: 'Missing dataUrl.' },
        { status: 400, headers: CORS_HEADERS }
      );
    }
    if (body.dataUrl.length > MAX_UPLOAD_BYTES * 1.4) {
      return NextResponse.json(
        { ok: false, error: 'Payload exceeds 10 MB limit.' },
        { status: 413, headers: CORS_HEADERS }
      );
    }
    const mimeMatch = /^data:([a-zA-Z0-9+.-]+\/[a-zA-Z0-9+.-]+);base64,/.exec(body.dataUrl);
    if (!mimeMatch || !ALLOWED_MIME_TYPES.has(mimeMatch[1].toLowerCase())) {
      return NextResponse.json(
        { ok: false, error: 'Unsupported media MIME type.' },
        { status: 415, headers: CORS_HEADERS }
      );
    }

    const url = saveBase64Upload(
      body.id || crypto.randomUUID(),
      body.dataUrl,
      body.folder || 'general'
    );
    if (!url) {
      return NextResponse.json(
        { ok: false, error: 'Invalid base64 media payload.' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    return NextResponse.json({ ok: true, url }, { headers: CORS_HEADERS });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Upload failed.' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
