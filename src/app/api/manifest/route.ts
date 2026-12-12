import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const PRIMARY_ORG_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';

export async function GET() {
  let siteName = 'Conexión Dance';
  let siteTagline = 'Plataforma integral para escuelas, profesores y comunidad de baile SBK.';
  let logoUrl = '';

  try {
    const supabase = createAdminSupabaseClient();
    const { data: org } = await supabase
      .from('organizations')
      .select('name, description')
      .eq('id', PRIMARY_ORG_ID)
      .maybeSingle();

    if (org?.description && org.description.startsWith('{')) {
      const cfg = JSON.parse(org.description);
      if (cfg.siteName) siteName = cfg.siteName;
      if (cfg.siteTagline) siteTagline = cfg.siteTagline;
      if (cfg.logoUrl) logoUrl = cfg.logoUrl;
    } else if (org?.name) {
      siteName = org.name;
    }
  } catch {
    // fallback to defaults
  }

  const icons: any[] = logoUrl
    ? [
        {
          src: '/api/manifest/icon',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any maskable',
        },
        {
          src: '/api/manifest/icon',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any maskable',
        },
      ]
    : [
        {
          src: '/icon-192.png',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any maskable',
        },
        {
          src: '/icon-512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any maskable',
        },
      ];

  return NextResponse.json(
    {
      name: siteName,
      short_name: siteName.slice(0, 16),
      description: siteTagline,
      start_url: '/',
      display: 'standalone',
      background_color: '#090D16',
      theme_color: '#8B5CF6',
      icons,
    },
    {
      headers: {
        'Content-Type': 'application/manifest+json',
        'Cache-Control': 'no-store',
      },
    }
  );
}
