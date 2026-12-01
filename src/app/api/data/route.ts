import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/server';

const PRIMARY_ORG_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
const FALLBACK_USER_ID = 'ee1c44a2-b0eb-49f7-bf1c-af16512cad0f';

function parseProgramDesc(desc: string | null | undefined): {
  text: string;
  level: string;
  xpPoints: number;
  modules: Array<{ id: string; title: string; videoUrl: string }>;
} {
  if (desc && desc.startsWith('{') && desc.endsWith('}')) {
    try {
      const parsed = JSON.parse(desc);
      return {
        text: parsed.text || '',
        level: parsed.level || 'Iniciación',
        xpPoints: parsed.xpPoints || 100,
        modules: Array.isArray(parsed.modules) ? parsed.modules : [],
      };
    } catch {
      // plain text
    }
  }
  return {
    text: desc || '',
    level: 'Iniciación',
    xpPoints: 100,
    modules: [{ id: 'm1', title: 'Módulo 1: Fundamentos', videoUrl: 'https://youtube.com' }],
  };
}

/**
 * GET /api/data
 * Fetches programs, sessions, quests, and community posts from Supabase using admin client.
 */
export async function GET(request: Request) {
  try {
    const supabase = createAdminSupabaseClient();
    const url = new URL(request.url);
    const type = url.searchParams.get('type') || 'all';

    const result: Record<string, any> = { success: true };

    if (type === 'all' || type === 'programs') {
      const { data, error } = await supabase
        .from('programs')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw new Error(`programs: ${error.message}`);
      result.programs = (data || []).map((p: any) => {
        const meta = parseProgramDesc(p.description);
        return {
          id: p.id,
          name: p.name,
          discipline: p.discipline || 'Salsa & Bachata',
          level: meta.level,
          description: meta.text,
          modulesCount: meta.modules.length || 1,
          xpPoints: meta.xpPoints,
          modules: meta.modules.length > 0
            ? meta.modules
            : [{ id: `mod_${p.id}`, title: 'Módulo 1: Fundamentos', videoUrl: 'https://youtube.com' }],
        };
      });
    }

    if (type === 'all' || type === 'sessions') {
      const [sessRes, resRes] = await Promise.all([
        supabase.from('sessions').select('*, groups(name)').order('start_time', { ascending: true }),
        supabase.from('reservations').select('session_id, status, dance_role_used'),
      ]);
      if (sessRes.error) throw new Error(`sessions: ${sessRes.error.message}`);

      const resList = resRes.data || [];
      result.sessions = (sessRes.data || []).map((s: any) => {
        const sRes = resList.filter((r: any) => r.session_id === s.id);
        const confirmed = sRes.filter((r: any) => r.status === 'confirmed').length;
        const waitlist = sRes.filter((r: any) => r.status === 'waitlist').length;
        const leaders = sRes.filter((r: any) => r.status === 'confirmed' && r.dance_role_used === 'leader').length;
        const followers = sRes.filter((r: any) => r.status === 'confirmed' && r.dance_role_used === 'follower').length;

        return {
          id: s.id,
          name: s.groups?.name || 'Clase SBK',
          time: s.start_time
            ? new Date(s.start_time).toLocaleString('es-ES', {
                weekday: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'Horario programado',
          confirmed,
          capacity: s.capacity_total || 20,
          leaders,
          followers,
          waitlist,
        };
      });
    }

    if (type === 'all' || type === 'quests') {
      const { data, error } = await supabase
        .from('quests')
        .select('*, profiles(full_name)')
        .order('created_at', { ascending: false });
      if (error) throw new Error(`quests: ${error.message}`);
      result.quests = (data || []).map((q: any) => ({
        id: q.id,
        title: q.title,
        program: q.description || 'General',
        points: q.points_reward || 20,
        status: q.is_active === false ? 'approved' : 'submitted',
        teacher: q.profiles?.full_name || 'Profesor',
      }));
    }

    if (type === 'all' || type === 'community_posts') {
      const { data, error } = await supabase
        .from('community_posts')
        .select('*, profiles(full_name, system_role)')
        .or('media_url.is.null,media_url.neq.social_event')
        .order('created_at', { ascending: false });
      if (error) throw new Error(`community_posts: ${error.message}`);
      result.communityPosts = (data || []).map((p: any) => ({
        id: p.id,
        user: p.profiles?.full_name || 'Miembro Comuny Dance',
        role: (p.profiles?.system_role || 'MIEMBRO').toUpperCase(),
        time: new Date(p.created_at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
        content: p.content,
        likes: p.likes_count || 0,
      }));
    }

    if (type === 'all' || type === 'social_events') {
      const { data, error } = await supabase
        .from('community_posts')
        .select('*')
        .eq('media_url', 'social_event')
        .order('created_at', { ascending: false });
      if (error) throw new Error(`social_events: ${error.message}`);
      result.socialEvents = (data || []).map((e: any) => {
        let parsed: any = {};
        try {
          parsed = JSON.parse(e.content);
        } catch {
          parsed = { title: e.content };
        }
        return {
          id: e.id,
          title: parsed.title || 'Evento Social SBK',
          date: parsed.date || 'Próximamente',
          location: parsed.location || 'Por confirmar',
          description: parsed.description || '',
          price: parsed.price || 'Entrada Libre',
          organizer: parsed.organizer || 'Comuny Dance',
          badge: parsed.badge || 'Social SBK',
          capacity: parsed.capacity || 100,
        };
      });
    }

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

/**
 * POST /api/data
 * Creates a program, session, reservation, quest, or community_post in Supabase.
 */
export async function POST(request: Request) {
  try {
    const supabase = createAdminSupabaseClient();
    const body = await request.json();
    const { entity, payload } = body;

    const { data: orgs } = await supabase.from('organizations').select('id').limit(1);
    const orgId = orgs?.[0]?.id || PRIMARY_ORG_ID;

    if (entity === 'program') {
      const modules = [
        { id: `mod_${Date.now()}`, title: 'Módulo 1: Fundamentos Básicos', videoUrl: 'https://youtube.com' },
      ];
      const metaDesc = JSON.stringify({
        text: payload.description || `Programa de ${payload.discipline} nivel ${payload.level}`,
        level: payload.level || 'Iniciación',
        xpPoints: 100,
        modules,
      });

      const { data, error } = await supabase
        .from('programs')
        .insert({
          organization_id: orgId,
          name: payload.name,
          discipline: payload.discipline || 'Salsa & Bachata',
          description: metaDesc,
        })
        .select()
        .single();

      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });

      return NextResponse.json({
        success: true,
        item: {
          id: data.id,
          name: data.name,
          discipline: data.discipline,
          level: payload.level || 'Iniciación',
          description: payload.description || `Nivel ${payload.level}`,
          modulesCount: 1,
          xpPoints: 100,
          modules,
        },
      });
    }

    if (entity === 'session') {
      // 1. Create a group first (required FK group_id in sessions)
      const { data: group, error: grpErr } = await supabase
        .from('groups')
        .insert({
          organization_id: orgId,
          name: payload.name,
          capacity_total: payload.capacity || 20,
        })
        .select()
        .single();

      if (grpErr || !group) {
        return NextResponse.json({ success: false, error: grpErr?.message || 'Error creando grupo de sesión' }, { status: 400 });
      }

      const startTime = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const endTime = new Date(startTime.getTime() + 60 * 60 * 1000);

      const { data: sess, error: sessErr } = await supabase
        .from('sessions')
        .insert({
          organization_id: orgId,
          group_id: group.id,
          start_time: startTime.toISOString(),
          end_time: endTime.toISOString(),
          capacity_total: payload.capacity || 20,
          status: 'scheduled',
        })
        .select()
        .single();

      if (sessErr || !sess) {
        return NextResponse.json({ success: false, error: sessErr?.message || 'Error creando sesión' }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        item: {
          id: sess.id,
          name: payload.name,
          time: payload.time || 'Horario programado',
          confirmed: 0,
          capacity: sess.capacity_total,
          leaders: 0,
          followers: 0,
          waitlist: 0,
        },
      });
    }

    if (entity === 'reservation') {
      const userId = payload.userId || FALLBACK_USER_ID;
      const { data: sess } = await supabase.from('sessions').select('capacity_total').eq('id', payload.sessionId).maybeSingle();
      const { data: existingRes } = await supabase
        .from('reservations')
        .select('id')
        .eq('session_id', payload.sessionId)
        .eq('status', 'confirmed');

      const capacity = sess?.capacity_total || 20;
      const isWaitlist = (existingRes?.length || 0) >= capacity;

      const { error } = await supabase.from('reservations').insert({
        organization_id: orgId,
        session_id: payload.sessionId,
        user_id: userId,
        dance_role_used: payload.danceRole === 'leader' ? 'leader' : payload.danceRole === 'follower' ? 'follower' : 'unspecified',
        status: isWaitlist ? 'waitlist' : 'confirmed',
      });

      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });

      return NextResponse.json({
        success: true,
        isWaitlist,
        message: isWaitlist ? 'Añadido a lista de espera.' : 'Reserva confirmada en la base de datos.',
      });
    }

    if (entity === 'quest') {
      const teacherId = payload.teacherId && payload.teacherId.includes('-') ? payload.teacherId : FALLBACK_USER_ID;
      const { data, error } = await supabase
        .from('quests')
        .insert({
          organization_id: orgId,
          created_by_teacher_id: teacherId,
          title: payload.title,
          description: payload.program || 'Reto técnico de baile',
          points_reward: payload.points || 20,
          is_active: true,
        })
        .select()
        .single();

      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });

      return NextResponse.json({
        success: true,
        item: {
          id: data.id,
          title: data.title,
          program: data.description,
          points: data.points_reward,
          status: 'submitted',
          teacher: payload.teacherName || 'Profesor',
        },
      });
    }

    if (entity === 'community_post') {
      const userId = payload.userId && payload.userId.includes('-') ? payload.userId : FALLBACK_USER_ID;
      const { data, error } = await supabase
        .from('community_posts')
        .insert({
          organization_id: orgId,
          user_id: userId,
          content: payload.content,
        })
        .select()
        .single();

      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });

      return NextResponse.json({
        success: true,
        item: {
          id: data.id,
          user: payload.userName || 'Miembro Comuny Dance',
          role: (payload.userRole || 'MIEMBRO').toUpperCase(),
          time: 'Justo ahora',
          content: data.content,
          likes: 0,
        },
      });
    }

    if (entity === 'social_event') {
      const userId = payload.userId && payload.userId.includes('-') ? payload.userId : FALLBACK_USER_ID;
      const eventPayload = {
        title: payload.title,
        date: payload.date,
        location: payload.location,
        description: payload.description || '',
        price: payload.price || 'Entrada Libre',
        organizer: payload.organizer || 'Comuny Dance',
        badge: payload.badge || 'Social SBK',
        capacity: payload.capacity || 100,
      };
      const { data, error } = await supabase
        .from('community_posts')
        .insert({
          organization_id: orgId,
          user_id: userId,
          content: JSON.stringify(eventPayload),
          media_url: 'social_event',
        })
        .select()
        .single();

      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });

      return NextResponse.json({
        success: true,
        item: {
          id: data.id,
          ...eventPayload,
        },
      });
    }

    if (entity === 'nudge_member') {
      const { targetUserId, emojiType } = payload; // emojiType: 'fire' | 'clap'
      const { data: prof } = await supabase.from('profiles').select('nickname').eq('id', targetUserId).maybeSingle();
      let meta: any = {};
      if (prof?.nickname && prof.nickname.startsWith('{') && prof.nickname.endsWith('}')) {
        try { meta = JSON.parse(prof.nickname); } catch {}
      }
      const fires = (meta.fires || 0) + (emojiType === 'fire' ? 1 : 0);
      const claps = (meta.claps || 0) + (emojiType === 'clap' ? 1 : 0);
      meta.fires = fires;
      meta.claps = claps;

      const { error } = await supabase
        .from('profiles')
        .update({ nickname: JSON.stringify(meta), updated_at: new Date().toISOString() })
        .eq('id', targetUserId);

      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      return NextResponse.json({ success: true, fires, claps });
    }

    return NextResponse.json({ success: false, error: 'Entidad desconocida' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

/**
 * PATCH /api/data
 * Updates a program or approves a quest in Supabase.
 */
export async function PATCH(request: Request) {
  try {
    const supabase = createAdminSupabaseClient();
    const body = await request.json();
    const { entity, id, payload } = body;

    if (entity === 'program') {
      const metaDesc = JSON.stringify({
        text: payload.description || '',
        level: payload.level || 'Iniciación',
        xpPoints: payload.xpPoints || 100,
        modules: payload.modules || [],
      });

      const { error } = await supabase
        .from('programs')
        .update({
          name: payload.name,
          discipline: payload.discipline,
          description: metaDesc,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      return NextResponse.json({ success: true });
    }

    if (entity === 'approve_quest') {
      const { error } = await supabase
        .from('quests')
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      return NextResponse.json({ success: true });
    }

    if (entity === 'react_post') {
      const { data: post } = await supabase.from('community_posts').select('likes_count').eq('id', id).maybeSingle();
      const nextLikes = (post?.likes_count || 0) + 1;
      const { error } = await supabase
        .from('community_posts')
        .update({ likes_count: nextLikes, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      return NextResponse.json({ success: true, likes: nextLikes });
    }

    return NextResponse.json({ success: false, error: 'Entidad desconocida' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
