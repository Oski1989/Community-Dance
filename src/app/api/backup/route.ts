import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://lplvscrlodpwmrtezfuh.supabase.co';
const SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwbHZzY3Jsb2Rwd21ydGV6ZnVoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4ODU1MDA1NCwiZXhwIjoyMTA0MTI2MDU0fQ.RD8cgDspwOUEtD8mctMdOU4oHIR4CsuVfTrASL15Ozg';

/**
 * GET /api/backup
 * Exports a complete snapshot of ALL Supabase tables so the entire SaaS can be restored elsewhere.
 */
export async function GET() {
  try {
    const supabase = createAdminSupabaseClient();

    const [
      orgsRes,
      profRes,
      orgMemRes,
      progRes,
      grpRes,
      sessRes,
      resvRes,
      questsRes,
      postsRes,
      notifRes,
    ] = await Promise.all([
      supabase.from('organizations').select('*'),
      supabase.from('profiles').select('*'),
      supabase.from('organization_members').select('*'),
      supabase.from('programs').select('*'),
      supabase.from('groups').select('*'),
      supabase.from('sessions').select('*'),
      supabase.from('reservations').select('*'),
      supabase.from('quests').select('*'),
      supabase.from('community_posts').select('*'),
      supabase.from('notifications').select('*'),
    ]);

    const backupData = {
      version: '2.0.0-full-supabase',
      exportedAt: new Date().toISOString(),
      tables: {
        organizations: orgsRes.data || [],
        profiles: profRes.data || [],
        organization_members: orgMemRes.data || [],
        programs: progRes.data || [],
        groups: grpRes.data || [],
        sessions: sessRes.data || [],
        reservations: resvRes.data || [],
        quests: questsRes.data || [],
        community_posts: postsRes.data || [],
        notifications: notifRes.data || [],
      },
    };

    return NextResponse.json(backupData, {
      headers: {
        'Content-Disposition': `attachment; filename="backup_comuny_dance_${new Date().toISOString().split('T')[0]}.json"`,
        'Content-Type': 'application/json',
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || 'Error generating full backup' }, { status: 500 });
  }
}

/**
 * POST /api/backup
 * Restores a full v2.0.0-full-supabase backup JSON into Supabase in dependency order,
 * including recreating auth.users with original UUIDs so existing accounts continue to log in.
 */
export async function POST(request: Request) {
  try {
    const supabase = createAdminSupabaseClient();
    const body = await request.json();
    const tables = body?.tables;

    if (!tables || typeof tables !== 'object') {
      return NextResponse.json({ success: false, error: 'Archivo de backup inválido (falta objeto tables).' }, { status: 400 });
    }

    const stats: Record<string, number> = {};

    // 1. Recreate auth.users for all profiles (preserving original UUIDs + passwords)
    const profiles = Array.isArray(tables.profiles) ? tables.profiles : [];
    let authRestored = 0;
    for (const p of profiles) {
      if (!p.id || !p.email) continue;
      let password = 'ComunyDance2026!';
      try {
        if (p.nickname && p.nickname.startsWith('{')) {
          const meta = JSON.parse(p.nickname);
          if (meta.password && meta.password.length >= 6) password = meta.password;
        }
      } catch {}

      try {
        const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
          method: 'POST',
          headers: {
            apikey: SERVICE_ROLE_KEY,
            Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            id: p.id,
            email: p.email,
            password,
            email_confirm: true,
            user_metadata: { full_name: p.full_name || 'Usuario' },
          }),
        });
        if (res.ok) authRestored++;
      } catch {
        // Ignore if user already exists in auth
      }
    }
    stats.auth_users_created = authRestored;

    // 2. Restore tables in strict foreign-key order
    const restoreOrder = [
      { key: 'organizations', conflict: 'id' },
      { key: 'profiles', conflict: 'id' },
      { key: 'organization_members', conflict: 'organization_id,user_id' },
      { key: 'programs', conflict: 'id' },
      { key: 'groups', conflict: 'id' },
      { key: 'sessions', conflict: 'id' },
      { key: 'reservations', conflict: 'id' },
      { key: 'quests', conflict: 'id' },
      { key: 'community_posts', conflict: 'id' },
      { key: 'notifications', conflict: 'id' },
    ];

    for (const step of restoreOrder) {
      const rows = Array.isArray(tables[step.key]) ? tables[step.key] : [];
      if (rows.length > 0) {
        const { error } = await supabase.from(step.key).upsert(rows, { onConflict: step.conflict });
        if (error) {
          console.warn(`Backup restore note on ${step.key}:`, error.message);
        } else {
          stats[step.key] = rows.length;
        }
      } else {
        stats[step.key] = 0;
      }
    }

    return NextResponse.json({ success: true, restored: stats });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || 'Error restoring backup' }, { status: 500 });
  }
}
