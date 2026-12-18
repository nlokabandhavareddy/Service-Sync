import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { saveBase64Upload, saveBinaryUpload } from '@/lib/local-db';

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
