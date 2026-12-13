import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/server';

const PRIMARY_ORG_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
const FALLBACK_USER_ID = 'ee1c44a2-b0eb-49f7-bf1c-af16512cad0f';

const DEFAULT_SITE_CONFIG = {
  siteName: 'COMUNY DANCE',
  siteTagline: 'Plataforma global y comunidad de baile',
  heroTitle: 'Plataforma Integral de Gestión y Comunidad de Baile SBK',
  heroSubtitle:
    'Comuny Dance une a escuelas, profesores y bailarines de Salsa, Bachata y Kizomba con gestión de clases, eventos sociales, retos con Puntos de Ritmo y comunidad real.',
  instagramUrl: '',
  facebookUrl: '',
  tiktokUrl: '',
  youtubeUrl: '',
};

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      return JSON.parse(trimmed) as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function parseProgramDesc(desc: string | null | undefined) {
  const parsed = safeJsonParse<any>(desc, null);
  if (parsed && typeof parsed === 'object') {
    return {
      text: parsed.text || '',
      level: parsed.level || 'Iniciación',
      xpPoints: parsed.xpPoints || 100,
      modules: Array.isArray(parsed.modules) ? parsed.modules : [],
      teacherIds: Array.isArray(parsed.teacherIds) ? parsed.teacherIds : [],
      teacherNames: Array.isArray(parsed.teacherNames) ? parsed.teacherNames : [],
      schoolId: parsed.schoolId || '',
      schoolName: parsed.schoolName || '',
    };
  }
  return {
    text: desc || '',
    level: 'Iniciación',
    xpPoints: 100,
    modules: [{ id: 'm1', title: 'Módulo 1: Fundamentos', videoUrl: 'https://youtube.com', duration: '15 min', notes: '' }],
    teacherIds: [] as string[],
    teacherNames: [] as string[],
    schoolId: '',
    schoolName: '',
  };
}

function parseGroupMeta(rawName: string | null | undefined) {
  const parsed = safeJsonParse<any>(rawName, null);
  if (parsed && typeof parsed === 'object') {
    return {
      name: parsed.name || 'Clase SBK',
      time: parsed.time || 'Horario programado',
      teacherIds: Array.isArray(parsed.teacherIds) ? parsed.teacherIds : [],
      teacherNames: Array.isArray(parsed.teacherNames) ? parsed.teacherNames : [],
      schoolId: parsed.schoolId || '',
      schoolName: parsed.schoolName || '',
      createdById: parsed.createdById || '',
      isListPublic: parsed.isListPublic !== false,
      attendance: parsed.attendance && typeof parsed.attendance === 'object' ? parsed.attendance : {},
      attendanceByDate: parsed.attendanceByDate && typeof parsed.attendanceByDate === 'object' ? parsed.attendanceByDate : {},
    };
  }
  return {
    name: rawName || 'Clase SBK',
    time: 'Horario programado',
    teacherIds: [] as string[],
    teacherNames: [] as string[],
    schoolId: '',
    schoolName: '',
    createdById: '',
    isListPublic: true,
    attendance: {} as Record<string, 'present' | 'absent'>,
    attendanceByDate: {} as Record<string, Record<string, 'present' | 'absent'>>,
  };
}

function parseQuestDesc(rawDesc: string | null | undefined) {
  const parsed = safeJsonParse<any>(rawDesc, null);
  if (parsed && typeof parsed === 'object') {
    return {
      program: parsed.program || 'General',
      linkedType: parsed.linkedType || 'none',
      linkedId: parsed.linkedId || '',
      linkedName: parsed.linkedName || '',
      rewardType: parsed.rewardType || 'points',
      benefitText: parsed.benefitText || '',
      streakTarget: Number(parsed.streakTarget) || 0,
      streakScope: (parsed.streakScope || 'any') as 'classes' | 'socials' | 'any',
      streakProgress: parsed.streakProgress && typeof parsed.streakProgress === 'object' ? parsed.streakProgress : {} as Record<string, string[]>,
      submittedByUserIds: Array.isArray(parsed.submittedByUserIds) ? parsed.submittedByUserIds : [],
      approvedUserIds: Array.isArray(parsed.approvedUserIds) ? parsed.approvedUserIds : [],
    };
  }
  return {
    program: rawDesc || 'General',
    linkedType: 'none',
    linkedId: '',
    linkedName: '',
    rewardType: 'points',
    benefitText: '',
    streakTarget: 0,
    streakScope: 'any' as 'classes' | 'socials' | 'any',
    streakProgress: {} as Record<string, string[]>,
    submittedByUserIds: [] as string[],
    approvedUserIds: [] as string[],
  };
}

async function awardAttendanceAndLinkedQuests(
  supabase: any,
  params: { userId: string; targetType: 'session' | 'social_event'; targetId: string; targetName: string; rankingPoints: number; dateKey?: string }
) {
  const { userId, targetType, targetId, targetName, rankingPoints } = params;
  const dateKey = params.dateKey || new Date().toISOString().split('T')[0];
  const rewardKey = targetType === 'session' ? `session:${targetId}:${dateKey}` : `social_event:${targetId}`;
  const streakKey = `${targetType}:${targetId}:${dateKey}`;

  const { data: prof } = await supabase.from('profiles').select('nickname').eq('id', userId).maybeSingle();
  const pMeta = safeJsonParse<any>(prof?.nickname, {});
  const rewardedIds: string[] = Array.isArray(pMeta.rewardedAttendanceIds) ? pMeta.rewardedAttendanceIds : [];

  let pointsAdded = 0;
  if (!rewardedIds.includes(rewardKey)) {
    rewardedIds.push(rewardKey);
    pMeta.rewardedAttendanceIds = rewardedIds;
    pMeta.rankingPoints = (Number(pMeta.rankingPoints) || 0) + rankingPoints;
    pointsAdded = rankingPoints;
    await supabase.from('profiles').update({ nickname: JSON.stringify(pMeta) }).eq('id', userId);
  }

  // Auto-complete any active quests linked to this session or social_event, plus streak quests
  const { data: questsData } = await supabase.from('quests').select('*').eq('is_active', true);
  const completedQuests: string[] = [];
  for (const q of questsData || []) {
    const qMeta = parseQuestDesc(q.description);
    let questModified = false;
    let shouldCompleteNow = false;

    if (qMeta.linkedType === targetType && qMeta.linkedId === targetId && !qMeta.approvedUserIds.includes(userId)) {
      shouldCompleteNow = true;
    }

    if (qMeta.streakTarget > 0 && !qMeta.approvedUserIds.includes(userId)) {
      const scopeMatches =
        qMeta.streakScope === 'any' ||
        (qMeta.streakScope === 'classes' && targetType === 'session') ||
        (qMeta.streakScope === 'socials' && targetType === 'social_event');
      if (scopeMatches) {
        const userLog: string[] = Array.isArray(qMeta.streakProgress[userId]) ? qMeta.streakProgress[userId] : [];
        if (!userLog.includes(streakKey)) {
          userLog.push(streakKey);
          qMeta.streakProgress[userId] = userLog;
          questModified = true;
        }
        if (userLog.length >= qMeta.streakTarget) {
          shouldCompleteNow = true;
        }
      }
    }

    if (shouldCompleteNow) {
      qMeta.approvedUserIds.push(userId);
      if (!qMeta.submittedByUserIds.includes(userId)) qMeta.submittedByUserIds.push(userId);
      await supabase.from('quests').update({ description: JSON.stringify(qMeta) }).eq('id', q.id);

      const pts = Number(q.points_reward) || 20;
      pMeta.ritmoPoints = (Number(pMeta.ritmoPoints) || 0) + pts;
      await supabase.from('profiles').update({ nickname: JSON.stringify(pMeta) }).eq('id', userId);

      await supabase.from('notifications').insert({
        user_id: userId,
        title: `🏆 Reto Completado: ${q.title}`,
        message: qMeta.benefitText
          ? `Por asistir a "${targetName}" ganaste +${pts} Puntos de Ritmo y el beneficio: ${qMeta.benefitText}`
          : `Por asistir a "${targetName}" ganaste +${pts} Puntos de Ritmo.`,
        type: 'quest',
        is_read: false,
      });
      completedQuests.push(q.title);
    } else if (questModified) {
      await supabase.from('quests').update({ description: JSON.stringify(qMeta) }).eq('id', q.id);
    }
  }

  return {
    pointsAdded,
    totalRankingPoints: Number(pMeta.rankingPoints) || 0,
    completedQuests,
  };
}

/**
 * GET /api/data
 * Fetches programs, sessions, quests, community posts, social events, schools, site_config, rewards, and notifications from Supabase.
 */
export async function GET(request: Request) {
  try {
    const supabase = createAdminSupabaseClient();
    const url = new URL(request.url);
    const type = url.searchParams.get('type') || 'all';
    const userId = url.searchParams.get('userId') || '';

    const result: Record<string, any> = { success: true };

    if (type === 'all' || type === 'site_config' || type === 'schools') {
      const { data: orgs, error: orgErr } = await supabase
        .from('organizations')
        .select('*')
        .order('created_at', { ascending: true });

      if (!orgErr && orgs) {
        const primary = orgs.find((o: any) => o.id === PRIMARY_ORG_ID) || orgs[0];
        if (type === 'all' || type === 'site_config') {
          const cfg = safeJsonParse<any>(primary?.description, {});
          result.siteConfig = {
            siteName: cfg.siteName || DEFAULT_SITE_CONFIG.siteName,
            siteTagline: cfg.siteTagline || DEFAULT_SITE_CONFIG.siteTagline,
            heroTitle: cfg.heroTitle || DEFAULT_SITE_CONFIG.heroTitle,
            heroSubtitle: cfg.heroSubtitle || DEFAULT_SITE_CONFIG.heroSubtitle,
            logoUrl: cfg.logoUrl || '',
            instagramUrl: cfg.instagramUrl || '',
            facebookUrl: cfg.facebookUrl || '',
            tiktokUrl: cfg.tiktokUrl || '',
            youtubeUrl: cfg.youtubeUrl || '',
          };
        }

        if (type === 'all' || type === 'schools') {
          result.schools = orgs
            .map((o: any) => {
              const meta = safeJsonParse<any>(o.description, {});
              return {
                id: o.id,
                name: o.name,
                slug: o.slug,
                isPrimary: o.id === PRIMARY_ORG_ID,
                ownerId: meta.ownerId || '',
                ownerName: meta.ownerName || 'Dirección',
                location: meta.location || 'Ciudad',
                plan: (meta.plan as 'free' | 'pro') || 'free',
                linkedTeacherIds: Array.isArray(meta.linkedTeacherIds) ? meta.linkedTeacherIds : [],
                pendingRequests: Array.isArray(meta.pendingRequests) ? meta.pendingRequests : [],
              };
            })
            .filter((s: any) => !s.isPrimary || s.ownerId);
        }
      }
    }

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
            : [{ id: `mod_${p.id}`, title: 'Módulo 1: Fundamentos', videoUrl: 'https://youtube.com', duration: '15 min', notes: '' }],
          teacherIds: meta.teacherIds,
          teacherNames: meta.teacherNames,
          schoolId: meta.schoolId,
          schoolName: meta.schoolName,
        };
      });
    }

    if (type === 'all' || type === 'sessions') {
      const [sessRes, resRes, profsRes] = await Promise.all([
        supabase.from('sessions').select('*, groups(id, name)').order('start_time', { ascending: true }),
        supabase.from('reservations').select('id, session_id, user_id, status, dance_role_used'),
        supabase.from('profiles').select('id, full_name, email, avatar_url'),
      ]);
      if (sessRes.error) throw new Error(`sessions: ${sessRes.error.message}`);

      const profilesById = new Map<string, any>();
      for (const p of profsRes.data || []) {
        profilesById.set(p.id, p);
      }

      const todayKey = new Date().toISOString().split('T')[0];
      const resList = resRes.data || [];
      result.sessions = (sessRes.data || []).map((s: any) => {
        const gMeta = parseGroupMeta(s.groups?.name);
        const sRes = resList.filter((r: any) => r.session_id === s.id && r.status !== 'cancelled');
        const confirmed = sRes.filter((r: any) => r.status === 'confirmed').length;
        const waitlist = sRes.filter((r: any) => r.status === 'waitlist').length;
        const leaders = sRes.filter((r: any) => r.status === 'confirmed' && r.dance_role_used === 'leader').length;
        const followers = sRes.filter((r: any) => r.status === 'confirmed' && r.dance_role_used === 'follower').length;

        const todayMap = gMeta.attendanceByDate?.[todayKey] || {};
        const enrolledStudents = sRes.map((r: any) => {
          const prof = profilesById.get(r.user_id);
          return {
            reservationId: r.id,
            userId: r.user_id,
            name: prof?.full_name || prof?.email || 'Alumno',
            email: prof?.email || '',
            avatarUrl: prof?.avatar_url || '',
            danceRole: r.dance_role_used || 'unspecified',
            status: r.status,
            attendance: todayMap[r.user_id] || 'pending',
          };
        });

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
          schoolId: gMeta.schoolId,
          schoolName: gMeta.schoolName,
          createdById: gMeta.createdById,
          isListPublic: gMeta.isListPublic,
          attendanceByDate: gMeta.attendanceByDate || {},
          checkinCode: `CL-${String(s.id).slice(0, 6).toUpperCase()}`,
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
      result.quests = (data || []).map((q: any) => {
        const qMeta = parseQuestDesc(q.description);
        return {
          id: q.id,
          title: q.title,
          program: qMeta.program,
          points: q.points_reward || 20,
          status: q.is_active === false ? 'approved' : 'submitted',
          teacher: q.profiles?.full_name || 'Profesor',
          teacherId: q.created_by_teacher_id,
          linkedType: qMeta.linkedType,
          linkedId: qMeta.linkedId,
          linkedName: qMeta.linkedName,
          rewardType: qMeta.rewardType,
          benefitText: qMeta.benefitText,
          streakTarget: qMeta.streakTarget,
          streakScope: qMeta.streakScope,
          streakProgress: qMeta.streakProgress,
          submittedByUserIds: qMeta.submittedByUserIds,
          approvedUserIds: qMeta.approvedUserIds,
        };
      });
    }

    if (type === 'all' || type === 'community_posts') {
      const { data, error } = await supabase
        .from('community_posts')
        .select('*, profiles(full_name, system_role, avatar_url)')
        .or('media_url.is.null,and(media_url.neq.social_event,media_url.neq.reward_item)')
        .order('created_at', { ascending: false });
      if (error) throw new Error(`community_posts: ${error.message}`);
      result.communityPosts = (data || []).map((p: any) => ({
        id: p.id,
        user: p.profiles?.full_name || 'Miembro Comuny Dance',
        avatarUrl: p.profiles?.avatar_url || '',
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
        const parsed = safeJsonParse<any>(e.content, { title: e.content });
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
          flyerUrl: parsed.flyerUrl || '',
          schoolId: parsed.schoolId || '',
          schoolName: parsed.schoolName || '',
          ownerId: parsed.ownerId || e.user_id || '',
          createdAt: e.created_at,
          isListPublic: parsed.isListPublic !== false,
          checkinCode: `EV-${String(e.id).slice(0, 6).toUpperCase()}`,
          attendees: Array.isArray(parsed.attendees) ? parsed.attendees : [],
        };
      });
    }

    if (type === 'all' || type === 'rewards') {
      const { data, error } = await supabase
        .from('community_posts')
        .select('*')
        .eq('media_url', 'reward_item')
        .order('created_at', { ascending: false });
      if (!error && data) {
        result.rewards = data.map((r: any) => {
          const parsed = safeJsonParse<any>(r.content, { title: r.content });
          return {
            id: r.id,
            title: parsed.title || 'Premio',
            description: parsed.description || '',
            costPoints: Number(parsed.costPoints) || 50,
            schoolId: parsed.schoolId || '',
            schoolName: parsed.schoolName || 'Comuny Dance',
            redeemedBy: Array.isArray(parsed.redeemedBy) ? parsed.redeemedBy : [],
          };
        });
      } else {
        result.rewards = [];
      }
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
          const parsedMsg = safeJsonParse<any>(n.message, null);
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
            requestId: parsedMsg?.requestId,
            schoolId: parsedMsg?.schoolId,
            schoolName: parsedMsg?.schoolName,
            teacherId: parsedMsg?.teacherId,
            direction: parsedMsg?.direction,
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
 * Creates programs, sessions (enforcing free plan limits), reservations, quests, posts, social events (enforcing free plan limits), schools, link requests, rewards, redemptions, and toques with mutual Match.
 */
export async function POST(request: Request) {
  try {
    const supabase = createAdminSupabaseClient();
    const body = await request.json();
    const { entity, payload } = body;

    const { data: orgs } = await supabase.from('organizations').select('id').limit(1);
    const orgId = orgs?.[0]?.id || PRIMARY_ORG_ID;

    if (entity === 'school') {
      const slugBase = (payload.name || 'escuela').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const slug = `${slugBase}-${Date.now().toString().slice(-4)}`;
      const metaDesc = JSON.stringify({
        isSchool: true,
        ownerId: payload.ownerId || '',
        ownerName: payload.ownerName || 'Director',
        location: payload.location || 'Ciudad',
        plan: payload.plan || 'free',
        linkedTeacherIds: [],
        pendingRequests: [],
      });

      const { data, error } = await supabase
        .from('organizations')
        .insert({
          name: payload.name,
          slug,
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
          slug: data.slug,
          isPrimary: false,
          ownerId: payload.ownerId || '',
          ownerName: payload.ownerName || 'Director',
          location: payload.location || 'Ciudad',
          plan: payload.plan || 'free',
          linkedTeacherIds: [],
          pendingRequests: [],
        },
      });
    }

    if (entity === 'school_link_request') {
      const { schoolId, teacherId, teacherName, direction } = payload; // 'school_to_teacher' | 'teacher_to_school'
      const { data: org } = await supabase.from('organizations').select('*').eq('id', schoolId).maybeSingle();
      if (!org) return NextResponse.json({ success: false, error: 'Escuela no encontrada' }, { status: 404 });

      const meta = safeJsonParse<any>(org.description, {});
      const linked: string[] = Array.isArray(meta.linkedTeacherIds) ? meta.linkedTeacherIds : [];
      if (linked.includes(teacherId)) {
        return NextResponse.json({ success: false, error: 'Este profesor ya está vinculado a la escuela.' }, { status: 400 });
      }

      const pending: any[] = Array.isArray(meta.pendingRequests) ? meta.pendingRequests : [];
      const alreadyPending = pending.find((r) => r.teacherId === teacherId && r.status === 'pending');
      if (alreadyPending) {
        return NextResponse.json({ success: false, error: 'Ya existe una solicitud pendiente para esta vinculación.' }, { status: 400 });
      }

      const reqId = `link_${Date.now()}`;
      const newReq = {
        id: reqId,
        teacherId,
        teacherName: teacherName || 'Profesor',
        direction,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      meta.pendingRequests = [newReq, ...pending];

      await supabase.from('organizations').update({ description: JSON.stringify(meta) }).eq('id', schoolId);

      // Notify recipient
      const recipientId = direction === 'school_to_teacher' ? teacherId : meta.ownerId;
      if (recipientId) {
        const title =
          direction === 'school_to_teacher'
            ? `🏛️ Invitación de ${org.name}`
            : `🕺 Solicitud de ${teacherName || 'Profesor'}`;
        const text =
          direction === 'school_to_teacher'
            ? `${org.name} quiere vincularte como profesor de su escuela.`
            : `${teacherName || 'Un profesor'} solicita vincularse a tu escuela ${org.name}.`;
        await supabase.from('notifications').insert({
          user_id: recipientId,
          title,
          message: JSON.stringify({
            text,
            requestId: reqId,
            schoolId,
            schoolName: org.name,
            teacherId,
            direction,
          }),
          type: 'link_request',
          is_read: false,
        });
      }

      return NextResponse.json({ success: true, request: newReq });
    }

    if (entity === 'program') {
      const modules = [
        { id: `mod_${Date.now()}`, title: 'Módulo 1: Fundamentos Básicos', videoUrl: 'https://youtube.com', duration: '15 min', notes: '' },
      ];
      const teacherIds = Array.isArray(payload.teacherIds) ? payload.teacherIds.slice(0, 2) : [];
      const teacherNames = Array.isArray(payload.teacherNames) ? payload.teacherNames.slice(0, 2) : [];
      const metaDesc = JSON.stringify({
        text: payload.description || `Programa de ${payload.discipline} nivel ${payload.level}`,
        level: payload.level || 'Iniciación',
        xpPoints: Number(payload.xpPoints) || 100,
        modules,
        teacherIds,
        teacherNames,
        schoolId: payload.schoolId || '',
        schoolName: payload.schoolName || '',
      });

      const { data, error } = await supabase
        .from('programs')
        .insert({
          organization_id: payload.schoolId || orgId,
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
          xpPoints: Number(payload.xpPoints) || 100,
          modules,
          teacherIds,
          teacherNames,
          schoolId: payload.schoolId || '',
          schoolName: payload.schoolName || '',
        },
      });
    }

    if (entity === 'session') {
      const creatorRole = payload.creatorRole || 'student';
      const creatorId = payload.creatorId || '';
      let schoolId = payload.schoolId || '';
      let schoolName = payload.schoolName || '';

      // Auto-resolve school if teacher/owner has a linked/owned school and didn't specify one
      if (!schoolId && creatorId) {
        const { data: orgsData } = await supabase.from('organizations').select('id, name, description');
        const matchedOrg = (orgsData || []).find((o: any) => {
          const m = safeJsonParse<any>(o.description, {});
          return m.ownerId === creatorId || (Array.isArray(m.linkedTeacherIds) && m.linkedTeacherIds.includes(creatorId));
        });
        if (matchedOrg) {
          schoolId = matchedOrg.id;
          schoolName = matchedOrg.name;
        }
      }

      // Plan limits check (bypassed only for superadmin)
      if (creatorRole !== 'superadmin') {
        const { data: allSessions } = await supabase.from('sessions').select('id, groups(name)');
        const sessList = (allSessions || []).map((s: any) => parseGroupMeta(s.groups?.name));

        if (creatorRole === 'owner' && schoolId) {
          const { data: sch } = await supabase.from('organizations').select('description').eq('id', schoolId).maybeSingle();
          const schPlan = safeJsonParse<any>(sch?.description, {}).plan || 'free';
          if (schPlan === 'free') {
            const schoolCount = sessList.filter((g) => g.schoolId === schoolId).length;
            if (schoolCount >= 15) {
              return NextResponse.json(
                { success: false, error: 'Límite del Plan Gratis alcanzado: máximo 15 clases activas por escuela. Solicita Plan Pro al SuperAdmin.' },
                { status: 403 }
              );
            }
          }
        } else if (creatorRole === 'teacher' && creatorId) {
          const { data: prof } = await supabase.from('profiles').select('nickname').eq('id', creatorId).maybeSingle();
          const tPlan = safeJsonParse<any>(prof?.nickname, {}).plan || 'free';
          if (tPlan === 'free') {
            const tCount = sessList.filter((g) => g.createdById === creatorId || g.teacherIds.includes(creatorId)).length;
            if (tCount >= 10) {
              return NextResponse.json(
                { success: false, error: 'Límite del Plan Gratis alcanzado: máximo 10 clases activas por profesor. Solicita Plan Pro al SuperAdmin.' },
                { status: 403 }
              );
            }
          }
        }
      }

      const teacherIds = Array.isArray(payload.teacherIds) ? payload.teacherIds.slice(0, 2) : [];
      const teacherNames = Array.isArray(payload.teacherNames) ? payload.teacherNames.slice(0, 2) : [];
      const groupMeta = JSON.stringify({
        name: payload.name,
        time: payload.time || 'Horario programado',
        teacherIds,
        teacherNames,
        schoolId: schoolId || '',
        schoolName: schoolName || '',
        createdById: creatorId,
        isListPublic: payload.isListPublic !== false,
        attendance: {},
      });

      const { data: group, error: grpErr } = await supabase
        .from('groups')
        .insert({
          organization_id: schoolId || orgId,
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
          organization_id: schoolId || orgId,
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
          schoolId: schoolId || '',
          schoolName: schoolName || '',
          createdById: creatorId,
          isListPublic: payload.isListPublic !== false,
          checkinCode: `CL-${String(sess.id).slice(0, 6).toUpperCase()}`,
          enrolledStudents: [],
        },
      });
    }

    if (entity === 'reservation') {
      const userId = payload.userId;
      if (!userId) {
        return NextResponse.json({ success: false, error: 'Debes iniciar sesión para inscribirte.' }, { status: 401 });
      }

      const [profRes, orgRes] = await Promise.all([
        supabase.from('profiles').select('system_role').eq('id', userId).maybeSingle(),
        supabase.from('organization_members').select('role').eq('user_id', userId).maybeSingle(),
      ]);
      const userRole = profRes.data?.system_role === 'superadmin' ? 'superadmin' : (orgRes.data?.role || 'student');
      if (userRole !== 'student') {
        return NextResponse.json({ success: false, error: 'Solo los alumnos pueden inscribirse en las clases.' }, { status: 403 });
      }

      const { data: already } = await supabase
        .from('reservations')
        .select('id')
        .eq('session_id', payload.sessionId)
        .eq('user_id', userId)
        .neq('status', 'cancelled')
        .maybeSingle();

      if (already) {
        const { error: delErr } = await supabase.from('reservations').delete().eq('id', already.id);
        if (delErr) return NextResponse.json({ success: false, error: delErr.message }, { status: 400 });
        return NextResponse.json({
          success: true,
          enrolled: false,
          isWaitlist: false,
          message: 'Has cancelado tu inscripción en esta clase.',
        });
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
        enrolled: true,
        isWaitlist,
        message: isWaitlist ? 'Añadido a lista de espera.' : 'Inscripción confirmada en la base de datos.',
      });
    }

    if (entity === 'quest') {
      const teacherId = payload.teacherId && payload.teacherId.includes('-') ? payload.teacherId : FALLBACK_USER_ID;
      const questMeta = JSON.stringify({
        program: payload.program || 'General',
        linkedType: payload.linkedType || 'none',
        linkedId: payload.linkedId || '',
        linkedName: payload.linkedName || '',
        rewardType: payload.rewardType || 'points',
        benefitText: payload.benefitText || '',
        streakTarget: Number(payload.streakTarget) || 0,
        streakScope: payload.streakScope || 'any',
        streakProgress: {},
        submittedByUserIds: [],
        approvedUserIds: [],
      });

      const { data, error } = await supabase
        .from('quests')
        .insert({
          organization_id: orgId,
          created_by_teacher_id: teacherId,
          title: payload.title,
          description: questMeta,
          points_reward: Number(payload.points) || 20,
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
          program: payload.program || 'General',
          points: data.points_reward,
          status: 'submitted',
          teacher: payload.teacherName || 'Profesor',
          teacherId,
          linkedType: payload.linkedType || 'none',
          linkedId: payload.linkedId || '',
          linkedName: payload.linkedName || '',
          rewardType: payload.rewardType || 'points',
          benefitText: payload.benefitText || '',
          streakTarget: Number(payload.streakTarget) || 0,
          streakScope: payload.streakScope || 'any',
          streakProgress: {},
          submittedByUserIds: [],
          approvedUserIds: [],
        },
      });
    }

    if (entity === 'submit_quest') {
      const { questId, studentUserId } = payload;
      const { data: q } = await supabase.from('quests').select('*').eq('id', questId).maybeSingle();
      if (!q) return NextResponse.json({ success: false, error: 'Reto no encontrado' }, { status: 404 });
      const meta = parseQuestDesc(q.description);
      if (!meta.submittedByUserIds.includes(studentUserId)) {
        meta.submittedByUserIds.push(studentUserId);
      }
      await supabase.from('quests').update({ description: JSON.stringify(meta) }).eq('id', questId);
      return NextResponse.json({ success: true, submittedByUserIds: meta.submittedByUserIds });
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
          avatarUrl: payload.avatarUrl || '',
          role: (payload.userRole || 'MIEMBRO').toUpperCase(),
          time: 'Justo ahora',
          content: data.content,
          likes: 0,
        },
      });
    }

    if (entity === 'social_event') {
      const creatorRole = payload.creatorRole || 'owner';
      const userId = payload.userId && payload.userId.includes('-') ? payload.userId : FALLBACK_USER_ID;
      const schoolId = payload.schoolId || '';

      // Plan limits check for School ('owner') on 'free' plan: max 2/week or 8/month
      if (creatorRole === 'owner') {
        let schPlan = 'free';
        if (schoolId) {
          const { data: sch } = await supabase.from('organizations').select('description').eq('id', schoolId).maybeSingle();
          schPlan = safeJsonParse<any>(sch?.description, {}).plan || 'free';
        }
        if (schPlan === 'free') {
          const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
          const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
          const { data: recentEvents } = await supabase
            .from('community_posts')
            .select('created_at, content, user_id')
            .eq('media_url', 'social_event')
            .gte('created_at', thirtyDaysAgo);

          const myEvents = (recentEvents || []).filter((ev: any) => {
            const p = safeJsonParse<any>(ev.content, {});
            return (schoolId && p.schoolId === schoolId) || p.ownerId === userId || ev.user_id === userId;
          });
          const weekCount = myEvents.filter((ev: any) => ev.created_at >= sevenDaysAgo).length;

          if (weekCount >= 2 || myEvents.length >= 8) {
            return NextResponse.json(
              { success: false, error: 'Límite del Plan Gratis alcanzado: máximo 2 eventos por semana (8 al mes). Solicita Plan Pro al SuperAdmin.' },
              { status: 403 }
            );
          }
        }
      }

      const eventPayload = {
        title: payload.title,
        date: payload.date,
        location: payload.location,
        description: payload.description || '',
        price: payload.price || 'Entrada Libre',
        organizer: payload.organizer || 'Comuny Dance',
        badge: payload.badge || 'Social SBK',
        capacity: payload.capacity || 100,
        flyerUrl: payload.flyerUrl || '',
        schoolId: schoolId || '',
        schoolName: payload.schoolName || '',
        ownerId: userId,
        isListPublic: payload.isListPublic !== false,
        attendees: [],
      };
      const { data, error } = await supabase
        .from('community_posts')
        .insert({
          organization_id: schoolId || orgId,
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
          checkinCode: `EV-${String(data.id).slice(0, 6).toUpperCase()}`,
          createdAt: data.created_at,
        },
      });
    }

    if (entity === 'rsvp_social') {
      const { eventId, userId, name, avatarUrl, danceRole, rsvpStatus } = payload;
      const { data: ev } = await supabase.from('community_posts').select('content').eq('id', eventId).maybeSingle();
      if (!ev) return NextResponse.json({ success: false, error: 'Evento no encontrado' }, { status: 404 });

      const parsed = safeJsonParse<any>(ev.content, {});
      const attendees: any[] = Array.isArray(parsed.attendees) ? parsed.attendees : [];
      const existsIdx = attendees.findIndex((a) => a.userId === userId);
      let joined = false;
      let finalStatus: 'going' | 'maybe' | 'not_going' = 'going';

      if (rsvpStatus === 'not_going' || (!rsvpStatus && existsIdx >= 0)) {
        if (existsIdx >= 0) attendees.splice(existsIdx, 1);
        joined = false;
        finalStatus = 'not_going';
      } else {
        const nextStatus: 'going' | 'maybe' = rsvpStatus === 'maybe' ? 'maybe' : 'going';
        finalStatus = nextStatus;
        if (existsIdx >= 0) {
          attendees[existsIdx] = {
            ...attendees[existsIdx],
            name: name || attendees[existsIdx].name || 'Bailarín',
            avatarUrl: avatarUrl || attendees[existsIdx].avatarUrl || '',
            danceRole: danceRole || attendees[existsIdx].danceRole || 'both',
            rsvpStatus: nextStatus,
          };
        } else {
          attendees.push({
            userId,
            name: name || 'Bailarín',
            avatarUrl: avatarUrl || '',
            danceRole: danceRole || 'both',
            rsvpStatus: nextStatus,
            attendance: 'pending',
          });
        }
        joined = true;
      }
      parsed.attendees = attendees;

      await supabase.from('community_posts').update({ content: JSON.stringify(parsed) }).eq('id', eventId);
      return NextResponse.json({ success: true, joined, rsvpStatus: finalStatus, attendees });
    }

    if (entity === 'qr_checkin') {
      const { code, userId, userName, danceRole } = payload;
      const cleanCode = String(code || '').trim().toUpperCase();
      if (!cleanCode || !userId) {
        return NextResponse.json({ success: false, error: 'Código QR y usuario son obligatorios.' }, { status: 400 });
      }

      // 1. Try matching a Class (session)
      const { data: allSessions } = await supabase.from('sessions').select('*, groups(id, name)');
      const matchedSess = (allSessions || []).find(
        (s: any) => `CL-${String(s.id).slice(0, 6).toUpperCase()}` === cleanCode || String(s.id).toUpperCase() === cleanCode
      );

      if (matchedSess) {
        const gMeta = parseGroupMeta(matchedSess.groups?.name);
        // Ensure student has a reservation row if not already enrolled
        const { data: existingRes } = await supabase
          .from('reservations')
          .select('id')
          .eq('session_id', matchedSess.id)
          .eq('user_id', userId)
          .maybeSingle();

        if (!existingRes) {
          await supabase.from('reservations').insert({
            organization_id: matchedSess.organization_id || orgId,
            session_id: matchedSess.id,
            user_id: userId,
            dance_role_used: danceRole === 'leader' ? 'leader' : danceRole === 'follower' ? 'follower' : 'unspecified',
            status: 'confirmed',
          });
        }

        const todayKey = new Date().toISOString().split('T')[0];
        gMeta.attendance[userId] = 'present';
        if (!gMeta.attendanceByDate || typeof gMeta.attendanceByDate !== 'object') {
          gMeta.attendanceByDate = {};
        }
        if (!gMeta.attendanceByDate[todayKey]) gMeta.attendanceByDate[todayKey] = {};
        gMeta.attendanceByDate[todayKey][userId] = 'present';
        await supabase.from('groups').update({ name: JSON.stringify(gMeta) }).eq('id', matchedSess.group_id);

        const rewardRes = await awardAttendanceAndLinkedQuests(supabase, {
          userId,
          targetType: 'session',
          targetId: matchedSess.id,
          targetName: gMeta.name,
          rankingPoints: 15,
          dateKey: todayKey,
        });

        return NextResponse.json({
          success: true,
          kind: 'session',
          title: gMeta.name,
          ...rewardRes,
        });
      }

      // 2. Try matching a Social Event
      const { data: allEvents } = await supabase.from('community_posts').select('*').eq('media_url', 'social_event');
      const matchedEvent = (allEvents || []).find(
        (e: any) => `EV-${String(e.id).slice(0, 6).toUpperCase()}` === cleanCode || String(e.id).toUpperCase() === cleanCode
      );

      if (matchedEvent) {
        const evMeta = safeJsonParse<any>(matchedEvent.content, {});
        const attendees: any[] = Array.isArray(evMeta.attendees) ? evMeta.attendees : [];
        const existingIdx = attendees.findIndex((a) => a.userId === userId);
        if (existingIdx >= 0) {
          attendees[existingIdx].attendance = 'present';
        } else {
          attendees.push({
            userId,
            name: userName || 'Bailarín',
            avatarUrl: '',
            danceRole: danceRole || 'both',
            attendance: 'present',
          });
        }
        evMeta.attendees = attendees;
        await supabase.from('community_posts').update({ content: JSON.stringify(evMeta) }).eq('id', matchedEvent.id);

        const rewardRes = await awardAttendanceAndLinkedQuests(supabase, {
          userId,
          targetType: 'social_event',
          targetId: matchedEvent.id,
          targetName: evMeta.title || 'Evento Social',
          rankingPoints: 25,
        });

        return NextResponse.json({
          success: true,
          kind: 'social_event',
          title: evMeta.title || 'Evento Social',
          ...rewardRes,
        });
      }

      return NextResponse.json({ success: false, error: `Código QR "${cleanCode}" no encontrado.` }, { status: 404 });
    }

    if (entity === 'reward') {
      const rewardPayload = {
        title: payload.title,
        description: payload.description || '',
        costPoints: Number(payload.costPoints) || 50,
        schoolId: payload.schoolId || '',
        schoolName: payload.schoolName || 'Comuny Dance',
        redeemedBy: [],
      };
      const { data, error } = await supabase
        .from('community_posts')
        .insert({
          organization_id: payload.schoolId || orgId,
          user_id: payload.userId || FALLBACK_USER_ID,
          content: JSON.stringify(rewardPayload),
          media_url: 'reward_item',
        })
        .select()
        .single();

      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      return NextResponse.json({ success: true, item: { id: data.id, ...rewardPayload } });
    }

    if (entity === 'redeem_reward') {
      const { rewardId, userId, userName } = payload;
      const [rewRes, profRes] = await Promise.all([
        supabase.from('community_posts').select('content').eq('id', rewardId).maybeSingle(),
        supabase.from('profiles').select('nickname').eq('id', userId).maybeSingle(),
      ]);

      if (!rewRes.data) return NextResponse.json({ success: false, error: 'Premio no encontrado' }, { status: 404 });
      const reward = safeJsonParse<any>(rewRes.data.content, {});
      const profMeta = safeJsonParse<any>(profRes.data?.nickname, {});
      const currentPts = Number(profMeta.ritmoPoints) || 0;
      const cost = Number(reward.costPoints) || 50;

      if (currentPts < cost) {
        return NextResponse.json(
          { success: false, error: `Te faltan Puntos de Ritmo (${currentPts}/${cost} pts).` },
          { status: 400 }
        );
      }

      profMeta.ritmoPoints = currentPts - cost;
      const redeemedBy = Array.isArray(reward.redeemedBy) ? reward.redeemedBy : [];
      redeemedBy.unshift({ userId, userName: userName || 'Alumno', redeemedAt: new Date().toISOString() });
      reward.redeemedBy = redeemedBy;

      await Promise.all([
        supabase.from('profiles').update({ nickname: JSON.stringify(profMeta) }).eq('id', userId),
        supabase.from('community_posts').update({ content: JSON.stringify(reward) }).eq('id', rewardId),
        supabase.from('notifications').insert({
          user_id: userId,
          title: `🎁 Premio Canjeado: ${reward.title}`,
          message: `Has canjeado "${reward.title}" por ${cost} Puntos de Ritmo. Saldo restante: ${profMeta.ritmoPoints} pts.`,
          type: 'quest',
          is_read: false,
        }),
      ]);

      return NextResponse.json({ success: true, remainingPoints: profMeta.ritmoPoints, redeemedBy });
    }

    if (entity === 'nudge_member') {
      const { targetUserId, emojiType, fromUserId, fromUserName } = payload;
      if (fromUserId && targetUserId && fromUserId === targetUserId) {
        return NextResponse.json({ success: false, error: 'No puedes darte toques a ti mismo.' }, { status: 400 });
      }
      const [targetProf, senderProf] = await Promise.all([
        supabase.from('profiles').select('nickname, full_name').eq('id', targetUserId).maybeSingle(),
        fromUserId ? supabase.from('profiles').select('nickname, full_name').eq('id', fromUserId).maybeSingle() : Promise.resolve({ data: null }),
      ]);

      const meta = safeJsonParse<any>(targetProf.data?.nickname, {});
      const fires = (meta.fires || 0) + (emojiType === 'fire' ? 1 : 0);
      const claps = (meta.claps || 0) + (emojiType === 'clap' ? 1 : 0);
      meta.fires = fires;
      meta.claps = claps;

      const receivedFrom: string[] = Array.isArray(meta.receivedToquesFrom) ? meta.receivedToquesFrom : [];
      if (fromUserId && !receivedFrom.includes(fromUserId)) {
        receivedFrom.push(fromUserId);
      }
      meta.receivedToquesFrom = receivedFrom;

      // Check for mutual match!
      let isNewMatch = false;
      const senderMeta = safeJsonParse<any>(senderProf?.data?.nickname, {});
      const senderReceivedFrom: string[] = Array.isArray(senderMeta.receivedToquesFrom) ? senderMeta.receivedToquesFrom : [];

      if (fromUserId && senderReceivedFrom.includes(targetUserId)) {
        const targetMatches: string[] = Array.isArray(meta.matchedUserIds) ? meta.matchedUserIds : [];
        const senderMatches: string[] = Array.isArray(senderMeta.matchedUserIds) ? senderMeta.matchedUserIds : [];
        if (!targetMatches.includes(fromUserId)) {
          targetMatches.push(fromUserId);
          isNewMatch = true;
        }
        if (!senderMatches.includes(targetUserId)) {
          senderMatches.push(targetUserId);
          isNewMatch = true;
        }
        meta.matchedUserIds = targetMatches;
        senderMeta.matchedUserIds = senderMatches;
        await supabase.from('profiles').update({ nickname: JSON.stringify(senderMeta), updated_at: new Date().toISOString() }).eq('id', fromUserId);
      }

      const { error } = await supabase
        .from('profiles')
        .update({ nickname: JSON.stringify(meta), updated_at: new Date().toISOString() })
        .eq('id', targetUserId);

      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });

      const senderName = fromUserName || 'Un compañero';
      const emoji = emojiType === 'fire' ? '🔥' : '👏';
      const notifTitle = emojiType === 'fire' ? `🔥 ${senderName} te envió fuego` : `👏 ${senderName} te aplaudió`;

      await supabase.from('notifications').insert({
        user_id: targetUserId,
        title: notifTitle,
        message: JSON.stringify({
          text: `${emoji} ${senderName} te ha enviado un toque en Comuny Dance.`,
          fromUserId: fromUserId || '',
          fromUserName: senderName,
          emojiType,
        }),
        type: 'toque',
        is_read: false,
      });

      if (isNewMatch && fromUserId) {
        const targetName = targetProf.data?.full_name || 'tu compañero';
        await supabase.from('notifications').insert([
          {
            user_id: targetUserId,
            title: `✨ ¡Match de Ritmo con ${senderName}!`,
            message: `Ambos os disteis toque. Ya podéis ver vuestras redes sociales en Integrantes.`,
            type: 'announcement',
            is_read: false,
          },
          {
            user_id: fromUserId,
            title: `✨ ¡Match de Ritmo con ${targetName}!`,
            message: `Ambos os disteis toque. Ya podéis ver vuestras redes sociales en Integrantes.`,
            type: 'announcement',
            is_read: false,
          },
        ]);
      }

      return NextResponse.json({ success: true, fires, claps, isNewMatch });
    }

    return NextResponse.json({ success: false, error: 'Entidad desconocida' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

/**
 * PATCH /api/data
 * Updates site_config, schools/plans, link responses, programs, sessions, social_events, attendance, community_posts, quests, and notifications.
 */
export async function PATCH(request: Request) {
  try {
    const supabase = createAdminSupabaseClient();
    const body = await request.json();
    const { entity, id, payload } = body;

    if (entity === 'site_config') {
      const { data: org } = await supabase.from('organizations').select('description').eq('id', PRIMARY_ORG_ID).maybeSingle();
      const existing = safeJsonParse<any>(org?.description, {});
      const updated = {
        ...existing,
        siteName: payload.siteName ?? DEFAULT_SITE_CONFIG.siteName,
        siteTagline: payload.siteTagline ?? DEFAULT_SITE_CONFIG.siteTagline,
        heroTitle: payload.heroTitle ?? DEFAULT_SITE_CONFIG.heroTitle,
        heroSubtitle: payload.heroSubtitle ?? DEFAULT_SITE_CONFIG.heroSubtitle,
        logoUrl: payload.logoUrl ?? '',
        instagramUrl: payload.instagramUrl ?? '',
        facebookUrl: payload.facebookUrl ?? '',
        tiktokUrl: payload.tiktokUrl ?? '',
        youtubeUrl: payload.youtubeUrl ?? '',
      };

      const { error } = await supabase
        .from('organizations')
        .update({ name: updated.siteName, description: JSON.stringify(updated), updated_at: new Date().toISOString() })
        .eq('id', PRIMARY_ORG_ID);
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      return NextResponse.json({ success: true, siteConfig: updated });
    }

    if (entity === 'school_plan') {
      const { data: org } = await supabase.from('organizations').select('description').eq('id', id).maybeSingle();
      if (!org) return NextResponse.json({ success: false, error: 'Escuela no encontrada' }, { status: 404 });
      const meta = safeJsonParse<any>(org.description, {});
      meta.plan = payload.plan === 'pro' ? 'pro' : 'free';
      const { error } = await supabase.from('organizations').update({ description: JSON.stringify(meta) }).eq('id', id);
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      return NextResponse.json({ success: true, plan: meta.plan });
    }

    if (entity === 'teacher_plan') {
      const { data: prof } = await supabase.from('profiles').select('nickname').eq('id', id).maybeSingle();
      if (!prof) return NextResponse.json({ success: false, error: 'Profesor no encontrado' }, { status: 404 });
      const meta = safeJsonParse<any>(prof.nickname, {});
      meta.plan = payload.plan === 'pro' ? 'pro' : 'free';
      const { error } = await supabase.from('profiles').update({ nickname: JSON.stringify(meta) }).eq('id', id);
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      return NextResponse.json({ success: true, plan: meta.plan });
    }

    if (entity === 'respond_link_request') {
      const { schoolId, requestId, teacherId, accept } = payload;
      const { data: org } = await supabase.from('organizations').select('*').eq('id', schoolId).maybeSingle();
      if (!org) return NextResponse.json({ success: false, error: 'Escuela no encontrada' }, { status: 404 });

      const meta = safeJsonParse<any>(org.description, {});
      const pending: any[] = Array.isArray(meta.pendingRequests) ? meta.pendingRequests : [];
      const reqItem = pending.find((r) => (requestId && r.id === requestId) || (teacherId && r.teacherId === teacherId));
      const linked: string[] = Array.isArray(meta.linkedTeacherIds) ? meta.linkedTeacherIds : [];

      // Mark any matching link_request notifications as read so they don't keep showing action buttons
      const { data: linkNotifs } = await supabase
        .from('notifications')
        .select('id, message')
        .eq('type', 'link_request')
        .eq('is_read', false);
      const idsToRead = (linkNotifs || [])
        .filter((n: any) => {
          const nm = safeJsonParse<any>(n.message, {});
          return (requestId && nm.requestId === requestId) || (nm.schoolId === schoolId && nm.teacherId === teacherId);
        })
        .map((n: any) => n.id);
      if (idsToRead.length > 0) {
        await supabase.from('notifications').update({ is_read: true }).in('id', idsToRead);
      }

      if (!reqItem && (!accept || (teacherId && linked.includes(teacherId)))) {
        return NextResponse.json({ success: true, alreadyProcessed: true, linkedTeacherIds: linked });
      }

      meta.pendingRequests = pending.filter((r) => !(requestId && r.id === requestId) && !(teacherId && r.teacherId === teacherId));
      if (accept && teacherId && !linked.includes(teacherId)) {
        linked.push(teacherId);
      }
      meta.linkedTeacherIds = linked;

      await supabase.from('organizations').update({ description: JSON.stringify(meta) }).eq('id', schoolId);

      const notifyUserId = reqItem?.direction === 'school_to_teacher' ? meta.ownerId : teacherId;
      if (notifyUserId) {
        await supabase.from('notifications').insert({
          user_id: notifyUserId,
          title: accept ? `✅ Vinculación aceptada (${org.name})` : `❌ Vinculación rechazada (${org.name})`,
          message: accept
            ? `La vinculación entre ${reqItem?.teacherName || 'el profesor'} y ${org.name} ha sido aceptada.`
            : `La solicitud de vinculación con ${org.name} fue rechazada.`,
          type: 'announcement',
          is_read: false,
        });
      }

      return NextResponse.json({ success: true, linkedTeacherIds: linked });
    }

    if (entity === 'program') {
      const metaDesc = JSON.stringify({
        text: payload.description || '',
        level: payload.level || 'Iniciación',
        xpPoints: Number(payload.xpPoints) || 100,
        modules: payload.modules || [],
        teacherIds: Array.isArray(payload.teacherIds) ? payload.teacherIds.slice(0, 2) : [],
        teacherNames: Array.isArray(payload.teacherNames) ? payload.teacherNames.slice(0, 2) : [],
        schoolId: payload.schoolId || '',
        schoolName: payload.schoolName || '',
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
        ...existingMeta,
        name: payload.name ?? existingMeta.name,
        time: payload.time ?? existingMeta.time,
        schoolId: payload.schoolId !== undefined ? payload.schoolId : existingMeta.schoolId,
        schoolName: payload.schoolName !== undefined ? payload.schoolName : existingMeta.schoolName,
        isListPublic: payload.isListPublic !== undefined ? payload.isListPublic : existingMeta.isListPublic,
        teacherIds,
        teacherNames,
      });

      const nextOrgId = payload.schoolId ? payload.schoolId : undefined;

      await supabase
        .from('groups')
        .update({
          ...(nextOrgId ? { organization_id: nextOrgId } : {}),
          name: updatedGroupMeta,
          teacher_id: teacherIds[0] || null,
          capacity_total: payload.capacity || 20,
          updated_at: new Date().toISOString(),
        })
        .eq('id', sess.group_id);

      const { error } = await supabase
        .from('sessions')
        .update({
          ...(nextOrgId ? { organization_id: nextOrgId } : {}),
          teacher_id: teacherIds[0] || null,
          capacity_total: payload.capacity || 20,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      return NextResponse.json({ success: true });
    }

    if (entity === 'attendance') {
      const { studentUserId, status, date } = payload;
      const dateKey = date || new Date().toISOString().split('T')[0];
      const { data: sess } = await supabase.from('sessions').select('group_id').eq('id', id).maybeSingle();
      if (!sess) return NextResponse.json({ success: false, error: 'Clase no encontrada' }, { status: 404 });

      const { data: grp } = await supabase.from('groups').select('name').eq('id', sess.group_id).maybeSingle();
      const existingMeta = parseGroupMeta(grp?.name);
      existingMeta.attendance[studentUserId] = status;
      if (!existingMeta.attendanceByDate || typeof existingMeta.attendanceByDate !== 'object') {
        existingMeta.attendanceByDate = {};
      }
      if (!existingMeta.attendanceByDate[dateKey]) existingMeta.attendanceByDate[dateKey] = {};
      existingMeta.attendanceByDate[dateKey][studentUserId] = status;

      const { error } = await supabase
        .from('groups')
        .update({ name: JSON.stringify(existingMeta), updated_at: new Date().toISOString() })
        .eq('id', sess.group_id);

      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });

      let rewardRes = null;
      if (status === 'present') {
        rewardRes = await awardAttendanceAndLinkedQuests(supabase, {
          userId: studentUserId,
          targetType: 'session',
          targetId: id,
          targetName: existingMeta.name,
          rankingPoints: 15,
          dateKey,
        });
      }
      return NextResponse.json({
        success: true,
        attendance: existingMeta.attendance,
        attendanceByDate: existingMeta.attendanceByDate,
        rewardRes,
      });
    }

    if (entity === 'social_event') {
      const { data: existing } = await supabase.from('community_posts').select('content').eq('id', id).maybeSingle();
      const prev = safeJsonParse<any>(existing?.content, {});
      const eventPayload = {
        ...prev,
        title: payload.title ?? prev.title,
        date: payload.date ?? prev.date,
        location: payload.location ?? prev.location,
        description: payload.description ?? prev.description ?? '',
        price: payload.price ?? prev.price ?? 'Entrada Libre',
        flyerUrl: payload.flyerUrl !== undefined ? payload.flyerUrl : prev.flyerUrl || '',
        isListPublic: payload.isListPublic !== undefined ? payload.isListPublic : prev.isListPublic !== false,
      };
      const { error } = await supabase
        .from('community_posts')
        .update({ content: JSON.stringify(eventPayload), updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      return NextResponse.json({ success: true });
    }

    if (entity === 'social_attendance') {
      const { studentUserId, status } = payload;
      const { data: ev } = await supabase.from('community_posts').select('content').eq('id', id).maybeSingle();
      if (!ev) return NextResponse.json({ success: false, error: 'Evento no encontrado' }, { status: 404 });
      const parsed = safeJsonParse<any>(ev.content, {});
      parsed.attendees = (Array.isArray(parsed.attendees) ? parsed.attendees : []).map((a: any) =>
        a.userId === studentUserId ? { ...a, attendance: status } : a
      );
      await supabase.from('community_posts').update({ content: JSON.stringify(parsed) }).eq('id', id);

      let rewardRes = null;
      if (status === 'present') {
        rewardRes = await awardAttendanceAndLinkedQuests(supabase, {
          userId: studentUserId,
          targetType: 'social_event',
          targetId: id,
          targetName: parsed.title || 'Evento Social',
          rankingPoints: 25,
        });
      }
      return NextResponse.json({ success: true, attendees: parsed.attendees, rewardRes });
    }

    if (entity === 'set_dance_level') {
      const { studentUserId, danceLevel, teacherName } = payload;
      const validLevels = ['Iniciación', 'Intermedio', 'Avanzado', 'Master'];
      if (!validLevels.includes(danceLevel)) {
        return NextResponse.json({ success: false, error: 'Nivel inválido' }, { status: 400 });
      }
      const { data: prof } = await supabase.from('profiles').select('nickname').eq('id', studentUserId).maybeSingle();
      if (!prof) return NextResponse.json({ success: false, error: 'Alumno no encontrado' }, { status: 404 });

      const meta = safeJsonParse<any>(prof.nickname, {});
      meta.danceLevel = danceLevel;
      await supabase.from('profiles').update({ nickname: JSON.stringify(meta), updated_at: new Date().toISOString() }).eq('id', studentUserId);

      await supabase.from('notifications').insert({
        user_id: studentUserId,
        title: `🎓 ¡Subida de Nivel a ${danceLevel}!`,
        message: `${teacherName || 'Tu profesor'} te ha asignado el nivel técnico: ${danceLevel}.`,
        type: 'quest',
        is_read: false,
      });

      return NextResponse.json({ success: true, danceLevel });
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
      const { data: q } = await supabase.from('quests').select('*').eq('id', id).maybeSingle();
      if (!q) return NextResponse.json({ success: false, error: 'Reto no encontrado' }, { status: 404 });

      const meta = parseQuestDesc(q.description);
      const studentUserId = payload?.studentUserId || '';
      const pts = Number(q.points_reward) || 20;

      if (studentUserId) {
        if (!meta.approvedUserIds.includes(studentUserId)) {
          meta.approvedUserIds.push(studentUserId);
          const { data: prof } = await supabase.from('profiles').select('nickname').eq('id', studentUserId).maybeSingle();
          const pMeta = safeJsonParse<any>(prof?.nickname, {});
          pMeta.ritmoPoints = (Number(pMeta.ritmoPoints) || 0) + pts;
          await supabase.from('profiles').update({ nickname: JSON.stringify(pMeta) }).eq('id', studentUserId);
          await supabase.from('notifications').insert({
            user_id: studentUserId,
            title: `🏆 Reto Completado: ${q.title}`,
            message: meta.benefitText
              ? `¡Has ganado +${pts} Puntos de Ritmo y el beneficio: ${meta.benefitText}!`
              : `¡Has ganado +${pts} Puntos de Ritmo!`,
            type: 'quest',
            is_read: false,
          });
        }
      }

      const { error } = await supabase
        .from('quests')
        .update({ is_active: studentUserId ? true : false, description: JSON.stringify(meta), updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      return NextResponse.json({ success: true, approvedUserIds: meta.approvedUserIds });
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
 * Deletes a program, session, social_event, community_post, quest, reward, or school from Supabase.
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

    if (entity === 'social_event' || entity === 'community_post' || entity === 'reward') {
      const { error } = await supabase.from('community_posts').delete().eq('id', id);
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      return NextResponse.json({ success: true });
    }

    if (entity === 'quest') {
      const { error } = await supabase.from('quests').delete().eq('id', id);
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      return NextResponse.json({ success: true });
    }

    if (entity === 'school') {
      if (id === PRIMARY_ORG_ID) {
        return NextResponse.json({ success: false, error: 'No se puede eliminar la organización principal.' }, { status: 400 });
      }
      const { error } = await supabase.from('organizations').delete().eq('id', id);
      if (error) return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: 'Entidad desconocida' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
