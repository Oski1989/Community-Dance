import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/server';

const PRIMARY_ORG_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
const FALLBACK_USER_ID = 'ee1c44a2-b0eb-49f7-bf1c-af16512cad0f';

function parseProgramDesc(desc: string | null | undefined): {
  text: string;
  level: string;
  xpPoints: number;
  modules: Array<{ id: string; title: string; videoUrl: string }>;
  teacherIds: string[];
  teacherNames: string[];
} {
  if (desc && desc.startsWith('{') && desc.endsWith('}')) {
    try {
      const parsed = JSON.parse(desc);
      return {
        text: parsed.text || '',
        level: parsed.level || 'Iniciación',
        xpPoints: parsed.xpPoints || 100,
        modules: Array.isArray(parsed.modules) ? parsed.modules : [],
        teacherIds: Array.isArray(parsed.teacherIds) ? parsed.teacherIds : [],
        teacherNames: Array.isArray(parsed.teacherNames) ? parsed.teacherNames : [],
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
    teacherIds: [],
    teacherNames: [],
  };
}

function parseGroupMeta(rawName: string | null | undefined): {
  name: string;
  time: string;
  teacherIds: string[];
  teacherNames: string[];
  attendance: Record<string, 'present' | 'absent'>;
} {
  if (rawName && rawName.startsWith('{') && rawName.endsWith('}')) {
    try {
      const parsed = JSON.parse(rawName);
      return {
        name: parsed.name || 'Clase SBK',
        time: parsed.time || 'Horario programado',
        teacherIds: Array.isArray(parsed.teacherIds) ? parsed.teacherIds : [],
        teacherNames: Array.isArray(parsed.teacherNames) ? parsed.teacherNames : [],
        attendance: parsed.attendance && typeof parsed.attendance === 'object' ? parsed.attendance : {},
      };
    } catch {
      // plain string
    }
  }
  return {
    name: rawName || 'Clase SBK',
    time: 'Horario programado',
    teacherIds: [],
    teacherNames: [],
    attendance: {},
  };
}

/**
 * GET /api/data
 * Fetches programs, sessions, quests, community posts, social events, and notifications from Supabase.
 */
export async function GET(request: Request) {
  try {
    const supabase = createAdminSupabaseClient();
    const url = new URL(request.url);
    const type = url.searchParams.get('type') || 'all';
    const userId = url.searchParams.get('userId') || '';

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
          teacherIds: meta.teacherIds,
          teacherNames: meta.teacherNames,
        };
      });
    }

    if (type === 'all' || type === 'sessions') {
      const [sessRes, resRes] = await Promise.all([
        supabase.from('sessions').select('*, groups(id, name)').order('start_time', { ascending: true }),
        supabase.from('reservations').select('id, session_id, user_id, status, dance_role_used, profiles(id, full_name, email, avatar_url)'),
      ]);
      if (sessRes.error) throw new Error(`sessions: ${sessRes.error.message}`);

      const resList = resRes.data || [];
      result.sessions = (sessRes.data || []).map((s: any) => {
        const gMeta = parseGroupMeta(s.groups?.name);
        const sRes = resList.filter((r: any) => r.session_id === s.id && r.status !== 'cancelled');
        const confirmed = sRes.filter((r: any) => r.status === 'confirmed').length;
        const waitlist = sRes.filter((r: any) => r.status === 'waitlist').length;
        const leaders = sRes.filter((r: any) => r.status === 'confirmed' && r.dance_role_used === 'leader').length;
        const followers = sRes.filter((r: any) => r.status === 'confirmed' && r.dance_role_used === 'follower').length;

        const enrolledStudents = sRes.map((r: any) => ({
          reservationId: r.id,
          userId: r.user_id,
          name: r.profiles?.full_name || 'Alumno',
          email: r.profiles?.email || '',
          avatarUrl: r.profiles?.avatar_url || '',
          danceRole: r.dance_role_used || 'unspecified',
          status: r.status,
          attendance: gMeta.attendance[r.user_id] || 'pending',
        }));

        return {
          id: s.id,
          groupId: s.group_id,
          name: gMeta.name,
          time: gMeta.time !== 'Horario programado'
            ? gMeta.time
            : s.start_time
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
          teacherIds: gMeta.teacherIds,
          teacherNames: gMeta.teacherNames,
          enrolledStudents,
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

    if ((type === 'notifications' || type === 'all') && userId) {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(30);
      if (!error && data) {
        result.notifications = data.map((n: any) => {
          let parsedMsg: any = null;
          if (n.message && n.message.startsWith('{') && n.message.endsWith('}')) {
            try { parsedMsg = JSON.parse(n.message); } catch {}
          }
          return {
            id: n.id,
            title: n.title,
            message: parsedMsg?.text || n.message,
            time: new Date(n.created_at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
            type: n.type || 'announcement',
            read: Boolean(n.is_read),
            fromUserId: parsedMsg?.fromUserId,
            fromUserName: parsedMsg?.fromUserName,
            emojiType: parsedMsg?.emojiType,
          };
        });
      } else {
        result.notifications = [];
      }
    }

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

/**
 * POST /api/data
 * Creates a program, session, reservation, quest, community_post, social_event, or nudge_member in Supabase.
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
      const teacherIds = Array.isArray(payload.teacherIds) ? payload.teacherIds.slice(0, 2) : [];
      const teacherNames = Array.isArray(payload.teacherNames) ? payload.teacherNames.slice(0, 2) : [];
      const metaDesc = JSON.stringify({
        text: payload.description || `Programa de ${payload.discipline} nivel ${payload.level}`,
        level: payload.level || 'Iniciación',
        xpPoints: 100,
        modules,
        teacherIds,
        teacherNames,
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
          teacherIds,
          teacherNames,
        },
      });
    }

    if (entity === 'session') {
      const teacherIds = Array.isArray(payload.teacherIds) ? payload.teacherIds.slice(0, 2) : [];
      const teacherNames = Array.isArray(payload.teacherNames) ? payload.teacherNames.slice(0, 2) : [];
      const groupMeta = JSON.stringify({
        name: payload.name,
        time: payload.time || 'Horario programado',
        teacherIds,
        teacherNames,
        attendance: {},
      });

      const { data: group, error: grpErr } = await supabase
        .from('groups')
        .insert({
          organization_id: orgId,
          name: groupMeta,
          teacher_id: teacherIds[0] || null,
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
          teacher_id: teacherIds[0] || null,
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
          groupId: group.id,
          name: payload.name,
          time: payload.time || 'Horario programado',
          confirmed: 0,
          capacity: sess.capacity_total,
          leaders: 0,
          followers: 0,
          waitlist: 0,
          teacherIds,
          teacherNames,
          enrolledStudents: [],
        },
      });
    }

    if (entity === 'reservation') {
      const userId = payload.userId;
      if (!userId) {
        return NextResponse.json({ success: false, error: 'Debes iniciar sesión para inscribirte.' }, { status: 401 });
      }

      // Enforce student-only enrollment
      const [profRes, orgRes] = await Promise.all([
        supabase.from('profiles').select('system_role').eq('id', userId).maybeSingle(),
        supabase.from('organization_members').select('role').eq('user_id', userId).maybeSingle(),
      ]);
      const userRole = profRes.data?.system_role === 'superadmin' ? 'superadmin' : (orgRes.data?.role || 'student');
      if (userRole !== 'student') {
        return NextResponse.json(
          { success: false, error: 'Solo los alumnos pueden inscribirse en las clases.' },
          { status: 403 }
        );
      }

      // Prevent duplicate reservation
      const { data: already } = await supabase
        .from('reservations')
        .select('id')
        .eq('session_id', payload.sessionId)
        .eq('user_id', userId)
        .neq('status', 'cancelled')
        .maybeSingle();

      if (already) {
        return NextResponse.json(
          { success: false, error: 'Ya estás inscrito en esta clase.' },
          { status: 400 }
        );
      }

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
        message: isWaitlist ? 'Añadido a lista de espera.' : 'Inscripción confirmada en la base de datos.',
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
      const { targetUserId, emojiType, fromUserId, fromUserName } = payload;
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

      // Insert real notification for targetUserId so they see who sent it and can return it
      const senderName = fromUserName || 'Un compañero';
      const emoji = emojiType === 'fire' ? '🔥' : '👏';
      const notifTitle = emojiType === 'fire' ? `🔥 ${senderName} te envió fuego` : `👏 ${senderName} te aplaudió`;
      const notifMsg = JSON.stringify({
        text: `${emoji} ${senderName} te ha enviado un toque en Comuny Dance.`,
        fromUserId: fromUserId || '',
        fromUserName: senderName,
        emojiType,
      });

      await supabase.from('notifications').insert({
        user_id: targetUserId,
        title: notifTitle,
        message: notifMsg,
        type: 'toque',
        is_read: false,
      });

      return NextResponse.json({ success: true, fires, claps });
    }

    return NextResponse.json({ success: false, error: 'Entidad desconocida' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

/**
 * PATCH /api/data
 * Updates a program, session, social_event, community_post, attendance, quest approval, post reaction, or notifications read state.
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
        teacherIds: Array.isArray(payload.teacherIds) ? payload.teacherIds.slice(0, 2) : [],
        teacherNames: Array.isArray(payload.teacherNames) ? payload.teacherNames.slice(0, 2) : [],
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

    if (entity === 'session') {
      const { data: sess } = await supabase.from('sessions').select('group_id').eq('id', id).maybeSingle();
      if (!sess) return NextResponse.json({ success: false, error: 'Clase no encontrada' }, { status: 404 });

      const { data: grp } = await supabase.from('groups').select('name').eq('id', sess.group_id).maybeSingle();
      const existingMeta = parseGroupMeta(grp?.name);
      const teacherIds = Array.isArray(payload.teacherIds) ? payload.teacherIds.slice(0, 2) : existingMeta.teacherIds;
      const teacherNames = Array.isArray(payload.teacherNames) ? payload.teacherNames.slice(0, 2) : existingMeta.teacherNames;

      const updatedGroupMeta = JSON.stringify({
        name: payload.name ?? existingMeta.name,
        time: payload.time ?? existingMeta.time,
        teacherIds,
        teacherNames,
        attendance: existingMeta.attendance,
      });

      await supabase
        .from('groups')
        .update({
          name: updatedGroupMeta,
          teacher_id: teacherIds[0] || null,
          capacity_total: payload.capacity || 20,
          updated_at: new Date().toISOString(),
        })
        .eq('id', sess.group_id);

      const { error } = await supabase
        .from('sessions')
        .update({
          teacher_id: teacherIds[0] || null,
          capacity_total: payload.capacity || 20,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      return NextResponse.json({ success: true });
    }

    if (entity === 'attendance') {
      const { studentUserId, status } = payload; // 'present' | 'absent'
      const { data: sess } = await supabase.from('sessions').select('group_id').eq('id', id).maybeSingle();
      if (!sess) return NextResponse.json({ success: false, error: 'Clase no encontrada' }, { status: 404 });

      const { data: grp } = await supabase.from('groups').select('name').eq('id', sess.group_id).maybeSingle();
      const existingMeta = parseGroupMeta(grp?.name);
      existingMeta.attendance[studentUserId] = status;

      const { error } = await supabase
        .from('groups')
        .update({ name: JSON.stringify(existingMeta), updated_at: new Date().toISOString() })
        .eq('id', sess.group_id);

      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      return NextResponse.json({ success: true, attendance: existingMeta.attendance });
    }

    if (entity === 'social_event') {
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
      const { error } = await supabase
        .from('community_posts')
        .update({ content: JSON.stringify(eventPayload), updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      return NextResponse.json({ success: true });
    }

    if (entity === 'community_post') {
      const { error } = await supabase
        .from('community_posts')
        .update({ content: payload.content, updated_at: new Date().toISOString() })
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

    if (entity === 'mark_notifications_read') {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', id);
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: 'Entidad desconocida' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

/**
 * DELETE /api/data
 * Deletes a program, session, social_event, or community_post from Supabase.
 */
export async function DELETE(request: Request) {
  try {
    const supabase = createAdminSupabaseClient();
    const url = new URL(request.url);
    const entity = url.searchParams.get('entity');
    const id = url.searchParams.get('id');

    if (!entity || !id) {
      return NextResponse.json({ success: false, error: 'entity e id son obligatorios' }, { status: 400 });
    }

    if (entity === 'program') {
      const { error } = await supabase.from('programs').delete().eq('id', id);
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      return NextResponse.json({ success: true });
    }

    if (entity === 'session') {
      const { data: sess } = await supabase.from('sessions').select('group_id').eq('id', id).maybeSingle();
      await supabase.from('reservations').delete().eq('session_id', id);
      const { error } = await supabase.from('sessions').delete().eq('id', id);
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      if (sess?.group_id) {
        await supabase.from('groups').delete().eq('id', sess.group_id);
      }
      return NextResponse.json({ success: true });
    }

    if (entity === 'social_event' || entity === 'community_post') {
      const { error } = await supabase.from('community_posts').delete().eq('id', id);
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: 'Entidad desconocida' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
