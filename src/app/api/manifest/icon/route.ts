import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const PRIMARY_ORG_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';

export async function GET(request: Request) {
  let logoUrl = '';
  try {
    const supabase = createAdminSupabaseClient();
    const { data: org } = await supabase
      .from('organizations')
      .select('description')
      .eq('id', PRIMARY_ORG_ID)
      .maybeSingle();

    if (org?.description && org.description.startsWith('{')) {
      const cfg = JSON.parse(org.description);
      if (cfg.logoUrl) logoUrl = cfg.logoUrl;
    }
  } catch {
    // fallback below
  }

  if (logoUrl.startsWith('data:image/')) {
    const match = logoUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (match) {
      const mimeType = match[1];
      const buffer = Buffer.from(match[2], 'base64');
      return new NextResponse(buffer, {
        headers: {
          'Content-Type': mimeType,
          'Cache-Control': 'public, max-age=300',
        },
      });
    }
  }

  if (logoUrl.startsWith('http://') || logoUrl.startsWith('https://')) {
    try {
      const imgRes = await fetch(logoUrl);
      if (imgRes.ok) {
        const contentType = imgRes.headers.get('content-type') || 'image/png';
        const arrayBuf = await imgRes.arrayBuffer();
        return new NextResponse(Buffer.from(arrayBuf), {
          headers: {
            'Content-Type': contentType,
            'Cache-Control': 'public, max-age=300',
          },
        });
      }
    } catch {
      // fallback to static icon
    }
  }

  const origin = new URL(request.url).origin;
  return NextResponse.redirect(`${origin}/icon-512.png`);
}
