import { NextRequest, NextResponse } from 'next/server';
import { writeFile, appendFile } from 'fs/promises';
import path from 'path';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function POST(req: NextRequest) {
  const ct = req.headers.get('content-type') ?? '';
  let filename: string, content: string, append = false;

  if (ct.includes('application/json')) {
    const body = await req.json();
    filename = body.filename;
    content = body.content;
    append = !!body.append;
  } else {
    // text/plain form submission: body is "key=value" where value is JSON or raw CSV
    // We use a single hidden input named "d" whose value is JSON: {"filename":...,"content":...}
    const raw = await req.text();
    const eq = raw.indexOf('=');
    const val = eq >= 0 ? raw.slice(eq + 1) : raw;
    try {
      const parsed = JSON.parse(decodeURIComponent(val));
      filename = parsed.filename;
      content = parsed.content;
      append = !!parsed.append;
    } catch {
      return new NextResponse('bad request', { status: 400 });
    }
  }

  if (!filename || typeof content !== 'string') {
    return NextResponse.json({ error: 'missing filename or content' }, { status: 400, headers: CORS });
  }
  const seedsDir = path.join(process.cwd(), 'public', 'seeds');
  const filePath = path.join(seedsDir, path.basename(filename));
  if (append) {
    await appendFile(filePath, content, 'utf8');
  } else {
    await writeFile(filePath, content, 'utf8');
  }
  return new NextResponse('<html><body>ok</body></html>', {
    headers: { ...CORS, 'Content-Type': 'text/html' },
  });
}
