import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/server';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://lplvscrlodpwmrtezfuh.supabase.co';
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwbHZzY3Jsb2Rwd21ydGV6ZnVoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4ODU1MDA1NCwiZXhwIjoyMTA0MTI2MDU0fQ.RD8cgDspwOUEtD8mctMdOU4oHIR4CsuVfTrASL15Ozg';
const PRIMARY_ORG_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';

interface ProfileMeta {
  bio?: string;
  danceRole?: string;
  discipline?: string;
  isPublic?: boolean;
  birthdate?: string;
  instagram?: string;
  tiktok?: string;
  facebook?: string;
  youtube?: string;
  password?: string;
  fires?: number;
  claps?: number;
  socialVisibility?: 'public' | 'match_only';
  matchedUserIds?: string[];
  ritmoPoints?: number;
  rankingPoints?: number;
  danceLevel?: 'Iniciación' | 'Intermedio' | 'Avanzado' | 'Master';
  plan?: 'free' | 'pro';
}

function parseMeta(nickname: string | null | undefined): ProfileMeta {
  if (!nickname) return {};
  try {
    if (nickname.startsWith('{') && nickname.endsWith('}')) {
      return JSON.parse(nickname);
    }
  } catch {
    // Not JSON, plain nickname
  }
  return {};
}

/**
 * GET /api/members
 * Returns all members from Supabase (profiles + organization_members)
 * Bypasses RLS to ensure accurate multi-device sync
 */
export async function GET() {
  try {
    const supabase = createAdminSupabaseClient();

    const [profilesRes, orgMembersRes, orgsRes] = await Promise.all([
      supabase.from('profiles').select('*'),
      supabase.from('organization_members').select('*'),
      supabase.from('organizations').select('id, name').limit(1),
    ]);

    if (profilesRes.error) {
      return NextResponse.json({ success: false, error: profilesRes.error.message }, { status: 500 });
    }

    const orgMap = new Map<string, string>();
    if (orgMembersRes.data) {
      orgMembersRes.data.forEach((om: any) => {
        orgMap.set(om.user_id, om.role);
      });
    }

    const members = (profilesRes.data || []).map((p: any) => {
      const meta = parseMeta(p.nickname);
      const orgRole = orgMap.get(p.id);

      let role = 'student';
      if (p.system_role === 'superadmin') {
        role = 'superadmin';
      } else if (orgRole) {
        role = orgRole;
      }

      return {
        id: p.id,
        name: p.full_name || 'Usuario',
        email: p.email || `${(p.full_name || 'usuario').toLowerCase().replace(/\s+/g, '')}@comunydance.com`,
        role,
        status: 'Activo',
        isPublic: meta.isPublic ?? true,
        discipline: meta.discipline || (role === 'teacher' ? 'Profesor SBK' : 'Salsa & Bachata'),
        danceRole: meta.danceRole || 'both',
        phone: p.phone || '',
        birthdate: meta.birthdate || '',
        instagram: meta.instagram || '',
        tiktok: meta.tiktok || '',
        facebook: meta.facebook || '',
        youtube: meta.youtube || '',
        bio: meta.bio || '',
        avatar: role === 'superadmin' ? '👑' : role === 'teacher' ? '🕺' : role === 'reception' ? '👩‍💼' : '💃',
        avatarUrl: p.avatar_url || '',
        password: meta.password || undefined,
        fires: meta.fires || 0,
        claps: meta.claps || 0,
        socialVisibility: meta.socialVisibility || 'public',
        matchedUserIds: Array.isArray(meta.matchedUserIds) ? meta.matchedUserIds : [],
        ritmoPoints: meta.ritmoPoints || 0,
        rankingPoints: meta.rankingPoints || 0,
        danceLevel: meta.danceLevel || 'Iniciación',
        plan: meta.plan || 'free',
      };
    });

    return NextResponse.json({ success: true, members, organization: orgsRes.data?.[0] || null });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

/**
 * POST /api/members
 * Creates a real authenticated member in Supabase Auth, profiles, and organization_members.
 * This ensures the user can log in with their email and password from any computer or mobile.
 */
export async function POST(request: Request) {
  try {
    const supabase = createAdminSupabaseClient();
    const body = await request.json();
    const { name, email, password, role = 'student', discipline, danceRole = 'both', phone, bio } = body;

    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanName = (name || '').trim();
    const userPassword = password && password.length >= 6 ? password : 'ComunyDance2026!';
    const isSuper = role === 'superadmin';

    // 1. Get primary organization
    const orgRes = await supabase.from('organizations').select('id').limit(1);
    const orgId = orgRes.data?.[0]?.id || PRIMARY_ORG_ID;

    // 2. Create user in Supabase Auth via Admin API (with 1 automatic retry on 500)
    let userId: string;

    const callAuthAdmin = async (retries = 2): Promise<{ ok: boolean; json: any }> => {
      for (let attempt = 0; attempt < retries; attempt++) {
        try {
          const r = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
            method: 'POST',
            headers: {
              'apikey': SERVICE_ROLE_KEY,
              'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              email: cleanEmail,
              password: userPassword,
              email_confirm: true,
              user_metadata: { full_name: cleanName },
            }),
          });
          const j = await r.json();
          if (r.ok || j.code !== 500) return { ok: r.ok, json: j };
          // Server error — wait 800ms and retry
          await new Promise<void>(res => setTimeout(res, 800));
        } catch (fetchErr: any) {
          if (attempt === retries - 1) return { ok: false, json: { msg: `Red: ${fetchErr.message}` } };
          await new Promise<void>(res => setTimeout(res, 800));
        }
      }
      return { ok: false, json: { msg: 'Supabase Auth no disponible tras reintentos.' } };
    };

    const { ok: authOk, json: authJson } = await callAuthAdmin();

    if (authOk && authJson.id) {
      userId = authJson.id;
    } else if (
      authJson.code === 422 ||
      authJson.msg?.includes('already been registered') ||
      authJson.message?.includes('already registered') ||
      authJson.error_code === 'email_exists'
    ) {
      // User already exists in Auth — retrieve their existing profile
      const { data: existingProf } = await supabase.from('profiles').select('id').eq('email', cleanEmail).maybeSingle();
      if (existingProf) {
        userId = existingProf.id;
      } else {
        return NextResponse.json({ success: false, error: 'El email ya está registrado pero no tiene perfil vinculado. Contacta al administrador.' }, { status: 400 });
      }
    } else {
      const errorMsg = authJson.msg || authJson.message || authJson.error_description || 'Error creando usuario en Supabase Auth.';
      return NextResponse.json({ success: false, error: errorMsg }, { status: 400 });
    }

    // 3. Prepare extra metadata (stored in nickname column)
    const meta: ProfileMeta = {
      bio: bio || '',
      danceRole: danceRole || 'both',
      discipline: discipline || (role === 'teacher' ? 'Profesor SBK' : 'Salsa & Bachata'),
      isPublic: true,
      password: userPassword,
    };

    // 4. Upsert into profiles
    const profilePayload: Record<string, any> = {
      id: userId,
      email: cleanEmail,
      full_name: cleanName,
      phone: phone || null,
      system_role: isSuper ? 'superadmin' : 'user',
      nickname: JSON.stringify(meta),
      updated_at: new Date().toISOString(),
    };

    await supabase.from('profiles').upsert(profilePayload);

    // 5. Upsert into organization_members
    const orgMemberPayload = {
      organization_id: orgId,
      user_id: userId,
      role: isSuper ? 'owner' : (role as any),
    };

    await supabase.from('organization_members').upsert(orgMemberPayload, { onConflict: 'organization_id,user_id' });

    const created = {
      id: userId,
      name: cleanName,
      email: cleanEmail,
      role,
      status: 'Activo',
      isPublic: true,
      discipline: meta.discipline,
      danceRole: meta.danceRole,
      bio: meta.bio,
      phone: phone || '',
      avatar: role === 'superadmin' ? '👑' : role === 'teacher' ? '🕺' : role === 'reception' ? '👩‍💼' : '💃',
      password: userPassword,
    };

    return NextResponse.json({ success: true, member: created });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

/**
 * PATCH /api/members
 * Updates member details and role in Supabase with admin privileges
 */
export async function PATCH(request: Request) {
  try {
    const supabase = createAdminSupabaseClient();
    const body = await request.json();
    const { userId, updates } = body;

    if (!userId) {
      return NextResponse.json({ success: false, error: 'userId is required' }, { status: 400 });
    }

    const isSuper = updates.role === 'superadmin';

    // 1. Fetch existing profile to preserve metadata
    const { data: existingProf } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();

    const existingMeta = parseMeta(existingProf?.nickname);
    const updatedMeta: ProfileMeta = {
      ...existingMeta,
      ...(updates.bio !== undefined ? { bio: updates.bio } : {}),
      ...(updates.danceRole !== undefined ? { danceRole: updates.danceRole } : {}),
      ...(updates.discipline !== undefined ? { discipline: updates.discipline } : {}),
      ...(updates.isPublic !== undefined ? { isPublic: updates.isPublic } : {}),
      ...(updates.birthdate !== undefined ? { birthdate: updates.birthdate } : {}),
      ...(updates.instagram !== undefined ? { instagram: updates.instagram } : {}),
      ...(updates.tiktok !== undefined ? { tiktok: updates.tiktok } : {}),
      ...(updates.facebook !== undefined ? { facebook: updates.facebook } : {}),
      ...(updates.youtube !== undefined ? { youtube: updates.youtube } : {}),
      ...(updates.socialVisibility !== undefined ? { socialVisibility: updates.socialVisibility } : {}),
      ...(updates.matchedUserIds !== undefined ? { matchedUserIds: updates.matchedUserIds } : {}),
      ...(updates.ritmoPoints !== undefined ? { ritmoPoints: updates.ritmoPoints } : {}),
      ...(updates.rankingPoints !== undefined ? { rankingPoints: updates.rankingPoints } : {}),
      ...(updates.danceLevel !== undefined ? { danceLevel: updates.danceLevel } : {}),
      ...(updates.plan !== undefined ? { plan: updates.plan } : {}),
      ...(updates.password !== undefined && updates.password.trim() !== '' ? { password: updates.password } : {}),
    };

    // 2. Build profile update payload
    const profileUpdate: Record<string, any> = {
      updated_at: new Date().toISOString(),
      nickname: JSON.stringify(updatedMeta),
    };

    if (updates.name !== undefined) profileUpdate.full_name = updates.name;
    if (updates.phone !== undefined) profileUpdate.phone = updates.phone;
    if (updates.avatarUrl !== undefined) profileUpdate.avatar_url = updates.avatarUrl;
    if (updates.role !== undefined) {
      profileUpdate.system_role = isSuper ? 'superadmin' : 'user';
    }

    const { error: profUpdateErr } = await supabase.from('profiles').update(profileUpdate).eq('id', userId);
    if (profUpdateErr) {
      return NextResponse.json({ success: false, error: `Error actualizando perfil: ${profUpdateErr.message}` }, { status: 400 });
    }

    // 3. Update password in Supabase Auth if provided
    if (updates.password && updates.password.trim().length >= 6) {
      try {
        await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
          method: 'PUT',
          headers: {
            'apikey': SERVICE_ROLE_KEY,
            'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ password: updates.password.trim() }),
        });
      } catch (authErr) {
        console.warn('Auth password update note:', authErr);
      }
    }

    // 4. Update organization_members if role changed
    if (updates.role !== undefined) {
      const orgRole = isSuper ? 'owner' : updates.role;
      const { data: orgs } = await supabase.from('organizations').select('id').limit(1);
      const orgId = orgs?.[0]?.id || PRIMARY_ORG_ID;

      await supabase.from('organization_members').upsert(
        {
          organization_id: orgId,
          user_id: userId,
          role: orgRole,
        },
        { onConflict: 'organization_id,user_id' }
      );
    }

    return NextResponse.json({ success: true, updated: updates });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

/**
 * DELETE /api/members
 * Permanently deletes a member from Supabase (Auth users + organization_members + profiles)
 */
export async function DELETE(request: Request) {
  try {
    const supabase = createAdminSupabaseClient();
    const url = new URL(request.url);
    let userId = url.searchParams.get('userId');

    if (!userId) {
      try {
        const body = await request.json();
        userId = body.userId;
      } catch {
        // no body
      }
    }

    if (!userId) {
      return NextResponse.json({ success: false, error: 'userId is required' }, { status: 400 });
    }

    // 1. Delete from Supabase Auth via Admin API (which cascades to profiles and org_members)
    try {
      await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
        method: 'DELETE',
        headers: {
          'apikey': SERVICE_ROLE_KEY,
          'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
        },
      });
    } catch (authErr) {
      console.warn('Auth admin delete note:', authErr);
    }

    // 2. Explicitly ensure deleted from organization_members and profiles
    await supabase.from('organization_members').delete().eq('user_id', userId);
    await supabase.from('profiles').delete().eq('id', userId);

    return NextResponse.json({ success: true, deleted: userId });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
