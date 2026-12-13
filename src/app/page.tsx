'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Navbar } from '@/components/ui/Navbar';
import { Sidebar } from '@/components/ui/Sidebar';
import { StatCard, Modal } from '@/components/ui/StatCard';
import { AuthModal } from '@/components/ui/AuthModal';
import { NotificationsModal, NotificationItem } from '@/components/ui/NotificationsModal';
import { PwaInstallBanner } from '@/components/ui/PwaInstallBanner';
import { supabase } from '@/lib/supabase/client';
import {
  dbService,
  UserProfile,
  ProgramItem,
  SessionItem,
  QuestItem,
  CommunityPostItem,
  SocialEventItem,
  SiteConfig,
  SchoolItem,
  RewardItem,
} from '@/services/db.service';

interface ModuleItem {
  id: string;
  title: string;
  videoUrl: string;
  duration?: string;
  notes?: string;
}

export default function HomePage() {
  // User & Auth State (null means Guest mode)
  const [currentUser, setCurrentUser] = useState<{
    id?: string;
    name: string;
    email: string;
    role: string;
    orgName?: string;
    bio?: string;
    phone?: string;
    birthdate?: string;
    danceRole?: string;
    instagram?: string;
    tiktok?: string;
    facebook?: string;
    youtube?: string;
    showInRankings?: boolean;
    socialVisibility?: 'public' | 'match_only';
    matchedUserIds?: string[];
    ritmoPoints?: number;
    rankingPoints?: number;
    danceLevel?: 'Iniciación' | 'Intermedio' | 'Avanzado' | 'Master';
    avatar?: string;
    avatarUrl?: string;
  } | null>(null);

  // Student & Staff Profile Form State
  const [profileForm, setProfileForm] = useState({
    name: '',
    bio: '',
    phone: '',
    birthdate: '',
    danceRole: 'both',
    instagram: '',
    tiktok: '',
    facebook: '',
    youtube: '',
    showInRankings: true,
    socialVisibility: 'public' as 'public' | 'match_only',
    avatar: '💃',
    avatarUrl: '',
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isGuestBannerDismissed, setIsGuestBannerDismissed] = useState<boolean>(false);
  const [activeOrgName, setActiveOrgName] = useState<string>('Comuny Dance');
  const [activeOrgId, setActiveOrgId] = useState<string>('');

  // App Navigation & UI State
  const [activeTab, setActiveTab] = useState<string>('programs');
  const [academicsSubTab, setAcademicsSubTab] = useState<'classes' | 'courses'>('classes');
  const [communitySubTab, setCommunitySubTab] = useState<'feed' | 'members' | 'birthdays' | 'rankings'>('feed');
  const [lightboxImage, setLightboxImage] = useState<{ url: string; title: string } | null>(null);
  const [qrDoorModal, setQrDoorModal] = useState<{ title: string; code: string } | null>(null);
  const [isCheckinModalOpen, setIsCheckinModalOpen] = useState<boolean>(false);
  const [checkinCodeInput, setCheckinCodeInput] = useState<string>('');
  const [viewingProgram, setViewingProgram] = useState<ProgramItem | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  const navigateTo = (tab: string) => {
    if (tab === 'reservations') {
      setActiveTab('programs');
      setAcademicsSubTab('classes');
    } else if (tab === 'programs') {
      setActiveTab('programs');
    } else if (tab === 'members_public') {
      setActiveTab('community');
      setCommunitySubTab('members');
    } else if (tab === 'rankings') {
      setActiveTab('community');
      setCommunitySubTab('rankings');
    } else if (tab === 'calendar') {
      setActiveTab('community');
      setCommunitySubTab('birthdays');
    } else {
      setActiveTab(tab);
    }
  };
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [modalType, setModalType] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Syllabus Program Editor Modal State
  const [isSyllabusModalOpen, setIsSyllabusModalOpen] = useState<boolean>(false);
  const [editingProgram, setEditingProgram] = useState<ProgramItem | null>(null);

  // Notifications State (Starts empty, no mocks)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState<boolean>(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  // Real Database Entities State (Starts empty, no mocks)
  const [programs, setPrograms] = useState<ProgramItem[]>([]);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [quests, setQuests] = useState<QuestItem[]>([]);
  const [communityPosts, setCommunityPosts] = useState<CommunityPostItem[]>([]);
  const [members, setMembers] = useState<UserProfile[]>([]);
  const [socialEvents, setSocialEvents] = useState<SocialEventItem[]>([]);
  const [schools, setSchools] = useState<SchoolItem[]>([]);
  const [rewards, setRewards] = useState<RewardItem[]>([]);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>({
    siteName: 'COMUNY DANCE',
    siteTagline: 'Plataforma global y comunidad de baile',
    heroTitle: 'Plataforma Integral de Gestión y Comunidad de Baile SBK',
    heroSubtitle:
      'Comuny Dance une a escuelas, profesores y bailarines de Salsa, Bachata y Kizomba con gestión de clases, eventos sociales, retos con Puntos de Ritmo y comunidad real.',
    logoUrl: '',
    instagramUrl: '',
    facebookUrl: '',
    tiktokUrl: '',
    youtubeUrl: '',
  });

  // Directory Filters State
  const [filterDiscipline, setFilterDiscipline] = useState<string>('all');
  const [filterLevel, setFilterLevel] = useState<string>('all');
  const [filterSchoolId, setFilterSchoolId] = useState<string>('all');
  const [memberSearch, setMemberSearch] = useState<string>('');
  const [memberRoleFilter, setMemberRoleFilter] = useState<string>('all');
  const [onlyVisibleMembers, setOnlyVisibleMembers] = useState<boolean>(true);

  // Cloud Database Status & Guidance Modal
  const [isCloudConnected, setIsCloudConnected] = useState<boolean>(false);
  const [isCloudModalOpen, setIsCloudModalOpen] = useState<boolean>(false);
  const [isCheckingCloud, setIsCheckingCloud] = useState<boolean>(false);

  // Selected Member Profile Modal State
  const [selectedMemberProfile, setSelectedMemberProfile] = useState<UserProfile | null>(null);

  // Security Confirmation Modal State
  const [securityConfirmModal, setSecurityConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    requiredWord: string;
    typedWord: string;
    actionType: 'delete' | 'change_role';
    targetMemberId?: string;
    targetRole?: string;
  }>({
    isOpen: false,
    title: '',
    message: '',
    requiredWord: 'ELIMINAR',
    typedWord: '',
    actionType: 'delete',
  });

  // Creation Modal States
  // 1. Member creation (Direct or Invitation)
  const [memberCreateMode, setMemberCreateMode] = useState<'direct' | 'invite'>('direct');
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberPassword, setNewMemberPassword] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('student');
  const [newMemberDiscipline, setNewMemberDiscipline] = useState('Salsa & Bachata');
  const [newMemberDanceRole, setNewMemberDanceRole] = useState('both');
  const [newMemberPhone, setNewMemberPhone] = useState('');
  const [newMemberBio, setNewMemberBio] = useState('');

  // SuperAdmin Edit Member Modal State
  const [isEditMemberModalOpen, setIsEditMemberModalOpen] = useState<boolean>(false);
  const [editingMemberId, setEditingMemberId] = useState<string>('');
  const [editMemberName, setEditMemberName] = useState<string>('');
  const [editMemberEmail, setEditMemberEmail] = useState<string>('');
  const [editMemberPassword, setEditMemberPassword] = useState<string>('');
  const [editMemberRole, setEditMemberRole] = useState<string>('student');
  const [editMemberStatus, setEditMemberStatus] = useState<string>('Activo');
  const [editMemberDiscipline, setEditMemberDiscipline] = useState<string>('Salsa & Bachata');
  const [editMemberDanceRole, setEditMemberDanceRole] = useState<string>('both');
  const [editMemberPhone, setEditMemberPhone] = useState<string>('');
  const [editMemberBio, setEditMemberBio] = useState<string>('');

  // 2. Program creation
  const [newProgramName, setNewProgramName] = useState('');
  const [newProgramDiscipline, setNewProgramDiscipline] = useState('Salsa');
  const [newProgramLevel, setNewProgramLevel] = useState('Iniciación');
  const [newProgramTeacher1, setNewProgramTeacher1] = useState('');
  const [newProgramTeacher2, setNewProgramTeacher2] = useState('');

  // 3. Quest creation & Rewards
  const [newQuestTitle, setNewQuestTitle] = useState('');
  const [newQuestPoints, setNewQuestPoints] = useState(20);
  const [newQuestLinkedType, setNewQuestLinkedType] = useState<'none' | 'program' | 'session' | 'social_event'>('none');
  const [newQuestLinkedId, setNewQuestLinkedId] = useState('');
  const [newQuestRewardType, setNewQuestRewardType] = useState<'points' | 'benefit' | 'both'>('points');
  const [newQuestBenefitText, setNewQuestBenefitText] = useState('');
  const [newQuestStreakTarget, setNewQuestStreakTarget] = useState(0);
  const [newQuestStreakScope, setNewQuestStreakScope] = useState<'any' | 'classes' | 'socials'>('any');
  const [newRewardTitle, setNewRewardTitle] = useState('');
  const [newRewardDesc, setNewRewardDesc] = useState('');
  const [newRewardCost, setNewRewardCost] = useState(50);

  // 4. Community Post creation / editing
  const [newPostContent, setNewPostContent] = useState('');
  const [editingPostId, setEditingPostId] = useState<string | null>(null);

  // 5. Session creation / editing & attendance expansion
  const [newSessionName, setNewSessionName] = useState('');
  const [newSessionDays, setNewSessionDays] = useState<string[]>(['Mar', 'Jue']);
  const [newSessionStartTime, setNewSessionStartTime] = useState('19:30');
  const [newSessionEndTime, setNewSessionEndTime] = useState('20:30');
  const [newSessionTime, setNewSessionTime] = useState('Mar, Jue · 19:30 - 20:30');
  const [newSessionCapacity, setNewSessionCapacity] = useState(20);
  const [newSessionSchoolId, setNewSessionSchoolId] = useState('');
  const [newSessionListPublic, setNewSessionListPublic] = useState(true);
  const [newSessionTeacher1, setNewSessionTeacher1] = useState('');
  const [newSessionTeacher2, setNewSessionTeacher2] = useState('');
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);

  // 6. Social Event creation / editing + Flyer & Attendees
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventDay, setNewEventDay] = useState(() => new Date().toISOString().split('T')[0]);
  const [newEventStartTime, setNewEventStartTime] = useState('23:00');
  const [newEventEndTime, setNewEventEndTime] = useState('03:00');
  const [newEventDate, setNewEventDate] = useState('Este Viernes, 23:00 - 03:00');
  const [newEventLocation, setNewEventLocation] = useState('Sala Social Comuny Dance');
  const [newEventPrice, setNewEventPrice] = useState('10 € (Incluye consumición)');
  const [newEventDescription, setNewEventDescription] = useState('Fiesta social SBK abierta para todos los niveles.');
  const [newEventFlyerUrl, setNewEventFlyerUrl] = useState('');
  const [newEventListPublic, setNewEventListPublic] = useState(true);
  const [editingSocialEventId, setEditingSocialEventId] = useState<string | null>(null);
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);

  // 6b. Password change & QR camera scanner & link action lock
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isQrCameraActive, setIsQrCameraActive] = useState(false);
  const [qrScannerError, setQrScannerError] = useState('');
  const qrVideoRef = useRef<HTMLVideoElement | null>(null);
  const [respondingLinkIds, setRespondingLinkIds] = useState<Record<string, boolean>>({});
  const [reservingSessionIds, setReservingSessionIds] = useState<Record<string, boolean>>({});
  const [birthdayView, setBirthdayView] = useState<'calendar' | 'list'>('calendar');
  const [birthdayMonthFilter, setBirthdayMonthFilter] = useState<string>('all');
  const [birthdaySearch, setBirthdaySearch] = useState<string>('');
  const [birthdayCalendarMonth, setBirthdayCalendarMonth] = useState<number>(() => new Date().getMonth());
  const [attendanceDate, setAttendanceDate] = useState<string>(() => new Date().toISOString().split('T')[0]);

  // 7. School creation & linking
  const [newSchoolName, setNewSchoolName] = useState('');
  const [newSchoolLocation, setNewSchoolLocation] = useState('');
  const [newSchoolOwnerId, setNewSchoolOwnerId] = useState('');
  const [inviteTeacherId, setInviteTeacherId] = useState('');

  // Helper: Upload avatar image file or fallback to compressed Data URL
  const uploadAvatarFile = async (file: File): Promise<string | null> => {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${currentUser?.id || 'user'}_${Date.now()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (!uploadError) {
        const { data: publicUrlData } = supabase.storage
          .from('avatars')
          .getPublicUrl(filePath);
        if (publicUrlData?.publicUrl) return publicUrlData.publicUrl;
      }
    } catch (e) {
      console.warn('Storage upload note:', e);
    }

    return new Promise((resolve) => {
      const img = new Image();
      const reader = new FileReader();
      reader.onload = (e) => {
        img.src = e.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 720;
          const scaleSize = img.width > MAX_WIDTH ? MAX_WIDTH / img.width : 1;
          canvas.width = Math.round(img.width * scaleSize);
          canvas.height = Math.round(img.height * scaleSize);
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        };
        img.onerror = () => resolve(reader.result as string);
      };
      reader.readAsDataURL(file);
    });
  };

  // Helper: Fetch all members from real database (ZERO MOCK FALLBACKS)
  const fetchMembersFromDB = async () => {
    try {
      const dbMembers = await dbService.getMembers();
      setMembers(dbMembers);
    } catch (err) {
      console.warn('Sync members error:', err);
    }
  };

  // Handler to Execute Confirmed Security Action (Delete / Change Role)
  const handleExecuteConfirmAction = async () => {
    const { actionType, targetMemberId, targetRole } = securityConfirmModal;
    if (!targetMemberId) return;

    try {
      if (actionType === 'delete') {
        await dbService.deleteMember(targetMemberId);
        setMembers((prev) => prev.filter((m) => m.id !== targetMemberId));
        setToastMessage('🗑️ Cuenta de usuario eliminada permanentemente de la base de datos.');
      } else if (actionType === 'change_role' && targetRole) {
        await dbService.updateMemberRole(targetMemberId, targetRole);
        setMembers((prev) =>
          prev.map((m) => (m.id === targetMemberId ? { ...m, role: targetRole } : m))
        );
        setToastMessage(`👑 Rol actualizado exitosamente a ${targetRole.toUpperCase()} en la base de datos.`);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error al ejecutar la acción en la base de datos.');
    }

    setSecurityConfirmModal({
      isOpen: false,
      title: '',
      message: '',
      requiredWord: 'ELIMINAR',
      typedWord: '',
      actionType: 'delete',
    });
  };

  // Open Edit Member Modal (Only SuperAdmin)
  const handleOpenEditMemberModal = (m: UserProfile) => {
    if (currentUser?.role !== 'superadmin') {
      setErrorMessage('Solo el SuperAdministrador tiene permisos para editar usuarios.');
      return;
    }
    setEditingMemberId(m.id);
    setEditMemberName(m.name);
    setEditMemberEmail(m.email);
    setEditMemberPassword('');
    setEditMemberRole(m.role);
    setEditMemberStatus(m.status.includes('Activo') ? 'Activo' : 'Inactivo');
    setEditMemberDiscipline(m.discipline || 'Salsa & Bachata');
    setEditMemberDanceRole(m.danceRole || 'both');
    setEditMemberPhone(m.phone || '');
    setEditMemberBio(m.bio || '');
    setIsEditMemberModalOpen(true);
  };

  // Save Edited Member to Database (Only SuperAdmin)
  const handleSaveEditMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser?.role !== 'superadmin') {
      setErrorMessage('Solo el SuperAdministrador tiene permisos para editar usuarios.');
      return;
    }
    if (!editingMemberId) return;

    try {
      const updated = await dbService.updateMember(editingMemberId, {
        name: editMemberName,
        email: editMemberEmail,
        role: editMemberRole,
        status: editMemberStatus,
        discipline: editMemberDiscipline,
        danceRole: editMemberDanceRole,
        phone: editMemberPhone,
        bio: editMemberBio,
        ...(editMemberPassword.trim() ? { password: editMemberPassword.trim() } : {}),
      });

      setMembers((prev) => prev.map((m) => (m.id === editingMemberId ? updated : m)));

      if (currentUser?.id === editingMemberId) {
        setCurrentUser({
          ...currentUser,
          name: updated.name,
          email: updated.email,
          role: updated.role,
        });
      }

      setIsEditMemberModalOpen(false);
      setToastMessage(`✅ Usuario "${updated.name}" actualizado correctamente en la base de datos.`);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error al actualizar el usuario en la base de datos.');
    }
  };

  // Check Active Supabase Session on Mount & Fetch Real DB Data
  useEffect(() => {
    const initAuthAndData = async () => {
      try {
        // 1. Initialize Active Organization
        const org = await dbService.getPrimaryOrganization();
        setActiveOrgName(org.name);
        setActiveOrgId(org.id);

        // 2. Check Auth Session
        const { data: authData } = await supabase.auth.getSession();
        if (authData.session?.user) {
          const u = authData.session.user;
          let name = (u.user_metadata?.full_name as string) || u.email?.split('@')[0] || 'Usuario';

          // Fetch profile first to get system_role
          const { data: profData } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', u.id)
            .maybeSingle();

          let role = 'student';
          if (profData?.system_role === 'superadmin' || profData?.global_role === 'superadmin') {
            role = 'superadmin';
          } else {
            const { data: memberData } = await supabase
              .from('organization_members')
              .select('role')
              .eq('user_id', u.id)
              .maybeSingle();
            if (memberData?.role) role = memberData.role;
          }

          if (profData?.full_name) name = profData.full_name;

          let meta: any = {};
          if (profData?.nickname && profData.nickname.startsWith('{') && profData.nickname.endsWith('}')) {
            try { meta = JSON.parse(profData.nickname); } catch {}
          }

          const bio = meta.bio || profData?.bio || '';
          const phone = profData?.phone || '';
          const birthdate = meta.birthdate || profData?.birthdate || '';
          const danceRole = meta.danceRole || profData?.dance_role || 'both';
          const instagram = meta.instagram || '';
          const tiktok = meta.tiktok || '';
          const facebook = meta.facebook || '';
          const youtube = meta.youtube || '';
          const showInRankings = meta.isPublic ?? (profData?.show_in_rankings ?? true);
          const avatarUrl = profData?.avatar_url || '';

          setCurrentUser({
            id: u.id,
            name,
            email: u.email || '',
            role,
            bio,
            phone,
            birthdate,
            danceRole,
            instagram,
            tiktok,
            facebook,
            youtube,
            showInRankings,
            avatarUrl,
          });

          setProfileForm({
            name,
            bio,
            phone,
            birthdate,
            danceRole,
            instagram,
            tiktok,
            facebook,
            youtube,
            showInRankings,
            socialVisibility: meta.socialVisibility || 'public',
            avatar: '💃',
            avatarUrl,
          });
        }

        // 3. Load all real entities from Database (No mock data)
        const [dbMembers, dbProgs, dbSess, dbQ, dbPosts, dbSoc, dbSchools, dbSiteCfg, dbRewards] = await Promise.all([
          dbService.getMembers(),
          dbService.getPrograms(),
          dbService.getSessions(),
          dbService.getQuests(),
          dbService.getCommunityPosts(),
          dbService.getSocialEvents(),
          dbService.getSchools(),
          dbService.getSiteConfig(),
          dbService.getRewards(),
        ]);

        setMembers(dbMembers);
        setPrograms(dbProgs);
        setSessions(dbSess);
        setQuests(dbQ);
        setCommunityPosts(dbPosts);
        setSocialEvents(dbSoc);
        setSchools(dbSchools);
        if (dbSiteCfg) setSiteConfig(dbSiteCfg);
        setRewards(dbRewards);

        // Ensure currentUser & profileForm are populated from authoritative /api/members data
        if (authData.session?.user) {
          const matched = dbMembers.find(
            (m) => m.id === authData.session!.user.id || m.email.toLowerCase() === (authData.session!.user.email || '').toLowerCase()
          );
          if (matched) {
            setCurrentUser({
              id: matched.id,
              name: matched.name,
              email: matched.email,
              role: matched.role,
              bio: matched.bio || '',
              phone: matched.phone || '',
              birthdate: matched.birthdate || '',
              danceRole: matched.danceRole || 'both',
              instagram: matched.instagram || '',
              tiktok: matched.tiktok || '',
              facebook: matched.facebook || '',
              youtube: matched.youtube || '',
              showInRankings: matched.isPublic ?? true,
              socialVisibility: matched.socialVisibility || 'public',
              matchedUserIds: matched.matchedUserIds || [],
              ritmoPoints: matched.ritmoPoints || 0,
              rankingPoints: matched.rankingPoints || 0,
              danceLevel: matched.danceLevel || 'Iniciación',
              avatar: matched.avatar || '💃',
              avatarUrl: matched.avatarUrl || '',
            });
            setProfileForm({
              name: matched.name,
              bio: matched.bio || '',
              phone: matched.phone || '',
              birthdate: matched.birthdate || '',
              danceRole: matched.danceRole || 'both',
              instagram: matched.instagram || '',
              tiktok: matched.tiktok || '',
              facebook: matched.facebook || '',
              youtube: matched.youtube || '',
              showInRankings: matched.isPublic ?? true,
              socialVisibility: matched.socialVisibility || 'public',
              avatar: matched.avatar || '💃',
              avatarUrl: matched.avatarUrl || '',
            });
          }
          const dbNotifs = await dbService.getNotifications(authData.session.user.id);
          setNotifications(dbNotifs);
        }

        // Check active cloud database connectivity
        const cloudActive = await dbService.checkCloudConnection();
        setIsCloudConnected(cloudActive);
        // Flush any writes that were queued while offline
        if (cloudActive) {
          await dbService.syncPendingWrites();
        }
      } catch (err) {
        console.warn('Initialization notice:', err);
      }
    };

    initAuthAndData();
  }, []);

  // Theme initialization & persistence (Dark "Noche SBK" vs Light "Estudio Día")
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = window.localStorage.getItem('comuny_theme');
    if (saved === 'light' || saved === 'dark') {
      setTheme(saved);
      document.documentElement.setAttribute('data-theme', saved);
    }
  }, []);

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('comuny_theme', next);
      document.documentElement.setAttribute('data-theme', next);
    }
  };

  // Handler to verify cloud connection on demand
  const handleCheckCloudConnection = async () => {
    setIsCheckingCloud(true);
    try {
      const active = await dbService.checkCloudConnection();
      setIsCloudConnected(active);
      if (active) {
        // Flush any pending offline writes
        const synced = await dbService.syncPendingWrites();
        const syncMsg = synced > 0 ? ` Se sincronizaron ${synced} cambio(s) pendiente(s).` : '';
        setToastMessage(`✅ ¡Conectado con éxito a Supabase Nube! Sincronización multi-dispositivo activa.${syncMsg}`);
        await fetchMembersFromDB();
      } else {
        const pending = dbService.getPendingWritesCount();
        const pendingMsg = pending > 0 ? ` (${pending} cambio(s) pendientes de sincronizar)` : '';
        setToastMessage(`⚠️ Supabase sigue sin responder. Revisa que el proyecto no esté pausado en supabase.com.${pendingMsg}`);
      }
    } catch {
      setToastMessage('⚠️ Error comprobando conexión con la nube.');
    } finally {
      setIsCheckingCloud(false);
    }
  };

  // Helper: Require Login Guard
  const requireAuth = () => {
    if (!currentUser) {
      setIsAuthModalOpen(true);
      return false;
    }
    return true;
  };

  // Handle Logout
  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('Sign-out notice:', err);
    }
    if (typeof window !== 'undefined') {
      window.sessionStorage.clear();
      window.localStorage.removeItem('comuny_db_members');
    }
    setCurrentUser(null);
    setActiveTab('programs');
    setProfileForm({
      name: '',
      bio: '',
      phone: '',
      birthdate: '',
      danceRole: 'both',
      instagram: '',
      tiktok: '',
      facebook: '',
      youtube: '',
      showInRankings: true,
      socialVisibility: 'public',
      avatar: '💃',
      avatarUrl: '',
    });
    setToastMessage('🚪 Sesión cerrada exitosamente. Estás en Modo Visitante.');
  };

  // Handle Auth Success
  const handleAuthSuccess = async (user: { id?: string; name: string; email: string; role: string }) => {
    setCurrentUser(user);
    setToastMessage(`👋 Sesión iniciada como ${user.name} (${user.role.toUpperCase()}).`);

    // Fetch fresh members from Supabase and populate profileForm + currentUser completely
    try {
      const dbMembers = await dbService.getMembers();
      setMembers(dbMembers);
      const matched = dbMembers.find(
        (m) => (user.id && m.id === user.id) || m.email.toLowerCase() === user.email.toLowerCase()
      );
      if (matched) {
        setCurrentUser({
          id: matched.id,
          name: matched.name,
          email: matched.email,
          role: matched.role,
          bio: matched.bio || '',
          phone: matched.phone || '',
          birthdate: matched.birthdate || '',
          danceRole: matched.danceRole || 'both',
          instagram: matched.instagram || '',
          tiktok: matched.tiktok || '',
          facebook: matched.facebook || '',
          youtube: matched.youtube || '',
          showInRankings: matched.isPublic ?? true,
          socialVisibility: matched.socialVisibility || 'public',
          matchedUserIds: matched.matchedUserIds || [],
          ritmoPoints: matched.ritmoPoints || 0,
          rankingPoints: matched.rankingPoints || 0,
          danceLevel: matched.danceLevel || 'Iniciación',
          avatar: matched.avatar || '💃',
          avatarUrl: matched.avatarUrl || '',
        });
        setProfileForm({
          name: matched.name || user.name,
          bio: matched.bio || '',
          phone: matched.phone || '',
          birthdate: matched.birthdate || '',
          danceRole: matched.danceRole || 'both',
          instagram: matched.instagram || '',
          tiktok: matched.tiktok || '',
          facebook: matched.facebook || '',
          youtube: matched.youtube || '',
          showInRankings: matched.isPublic ?? true,
          socialVisibility: matched.socialVisibility || 'public',
          avatar: matched.avatar || '💃',
          avatarUrl: matched.avatarUrl || '',
        });
      }
      if (user.id || matched?.id) {
        const dbNotifs = await dbService.getNotifications((user.id || matched?.id)!);
        setNotifications(dbNotifs);
      }
    } catch {
      await fetchMembersFromDB();
    }
  };

  // Handle Open Program Editor
  const handleOpenProgramEditor = (prog: ProgramItem) => {
    if (!requireAuth()) return;
    setEditingProgram({ ...prog, modules: [...prog.modules] });
    setIsSyllabusModalOpen(true);
  };

  // Add Module to Editing Program
  const handleAddModule = () => {
    if (!editingProgram) return;
    const newMod: ModuleItem = {
      id: `m_${Date.now()}`,
      title: `Módulo ${editingProgram.modules.length + 1}: Nuevos Pasos Técnicos`,
      videoUrl: 'https://youtube.com',
    };
    setEditingProgram({
      ...editingProgram,
      modules: [...editingProgram.modules, newMod],
      modulesCount: editingProgram.modules.length + 1,
    });
  };

  // Save Syllabus Changes to Database
  const handleSaveSyllabus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth() || !editingProgram) return;
    setErrorMessage('');

    try {
      await dbService.updateProgram(editingProgram);
      setPrograms((prev) =>
        prev.map((p) => (p.id === editingProgram.id ? editingProgram : p))
      );
      setIsSyllabusModalOpen(false);
      setToastMessage(`💾 Temario de "${editingProgram.name}" guardado exitosamente en la base de datos.`);
    } catch (err: any) {
      setErrorMessage(err.message || 'No se pudo guardar en la base de datos.');
    }
  };

  // Save Student Profile & Privacy Settings to Database
  const handleSaveStudentProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth() || !currentUser?.id) return;
    setErrorMessage('');

    const profileUpdates = {
      name: profileForm.name,
      bio: profileForm.bio,
      phone: profileForm.phone,
      birthdate: profileForm.birthdate,
      danceRole: profileForm.danceRole,
      instagram: profileForm.instagram,
      tiktok: profileForm.tiktok,
      facebook: profileForm.facebook,
      youtube: profileForm.youtube,
      showInRankings: profileForm.showInRankings,
      isPublic: profileForm.showInRankings,
      socialVisibility: profileForm.socialVisibility,
      avatarUrl: profileForm.avatarUrl || undefined,
    };

    try {
      await dbService.updateMember(currentUser.id, profileUpdates);

      setCurrentUser((prev) =>
        prev ? { ...prev, ...profileUpdates, showInRankings: profileForm.showInRankings } : null
      );

      await fetchMembersFromDB();
      setToastMessage('✅ Perfil guardado correctamente en Supabase.');
    } catch (err: any) {
      setErrorMessage(err.message || 'Error al guardar el perfil en la base de datos.');
    }
  };

  // Handle Reservation with Database (Only students can enroll)
  const handleReserve = async (sessionId: string) => {
    if (!requireAuth() || !currentUser?.id) return;
    if (currentUser.role !== 'student') {
      setToastMessage('⚠️ Solo los alumnos pueden inscribirse en las clases.');
      return;
    }
    if (reservingSessionIds[sessionId]) return;
    setReservingSessionIds((prev) => ({ ...prev, [sessionId]: true }));
    try {
      const res = await dbService.reserveSession(
        sessionId,
        currentUser.id,
        currentUser.danceRole || 'both'
      );
      if (res.success) {
        setSessions((prev) =>
          prev.map((s) => {
            if (s.id !== sessionId) return s;
            const list = s.enrolledStudents || [];
            if (res.enrolled === false) {
              const removed = list.find((st) => st.userId === currentUser.id);
              return {
                ...s,
                confirmed: removed?.status === 'waitlist' ? s.confirmed : Math.max(0, s.confirmed - 1),
                waitlist: removed?.status === 'waitlist' ? Math.max(0, s.waitlist - 1) : s.waitlist,
                enrolledStudents: list.filter((st) => st.userId !== currentUser.id),
              };
            }
            const nextStatus = res.isWaitlist ? 'waitlist' : 'confirmed';
            const exists = list.some((st) => st.userId === currentUser.id);
            const nextList = exists
              ? list
              : [
                  ...list,
                  {
                    reservationId: `temp_${Date.now()}`,
                    userId: currentUser.id!,
                    name: currentUser.name,
                    email: currentUser.email,
                    avatarUrl: currentUser.avatarUrl,
                    danceRole: currentUser.danceRole || 'both',
                    status: nextStatus,
                    attendance: 'pending' as const,
                  },
                ];
            return {
              ...s,
              confirmed: res.isWaitlist ? s.confirmed : s.confirmed + 1,
              waitlist: res.isWaitlist ? s.waitlist + 1 : s.waitlist,
              enrolledStudents: nextList,
            };
          })
        );
        setToastMessage(res.message);
        dbService.getSessions().then(setSessions).catch(() => {});
      } else {
        setErrorMessage(res.message);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error al procesar reserva.');
    } finally {
      setReservingSessionIds((prev) => ({ ...prev, [sessionId]: false }));
    }
  };

  // Helper: Active School owned by currentUser (if owner)
  const myOwnedSchool = currentUser?.id
    ? schools.find((s) => s.ownerId === currentUser.id)
    : undefined;

  // Helper: Resolve 1 or 2 selected teachers into { teacherIds, teacherNames }
  const resolveTeachers = (t1: string, t2: string) => {
    const ids = [t1, t2].filter((id, idx, arr) => id && arr.indexOf(id) === idx).slice(0, 2);
    if (ids.length === 0 && currentUser?.role === 'teacher' && currentUser.id) {
      ids.push(currentUser.id);
    }
    const names = ids.map((id) => members.find((m) => m.id === id)?.name || currentUser?.name || 'Profesor');
    return { teacherIds: ids, teacherNames: names };
  };

  const canEditProgram = (prog: ProgramItem) => {
    if (!currentUser) return false;
    if (currentUser.role === 'superadmin') return true;
    if (currentUser.role === 'owner' && myOwnedSchool && prog.schoolId === myOwnedSchool.id) return true;
    if (currentUser.role === 'teacher' && currentUser.id) {
      return (prog.teacherIds || []).includes(currentUser.id);
    }
    return false;
  };

  const canEditSession = (sess: SessionItem) => {
    if (!currentUser) return false;
    if (currentUser.role === 'superadmin') return true;
    if (currentUser.role === 'owner' && myOwnedSchool && sess.schoolId === myOwnedSchool.id) return true;
    if (currentUser.role === 'teacher' && currentUser.id) {
      return (sess.teacherIds || []).includes(currentUser.id) || sess.createdById === currentUser.id;
    }
    return false;
  };

  const canEditSocialEvent = (soc: SocialEventItem) => {
    if (!currentUser) return false;
    if (currentUser.role === 'superadmin') return true;
    if (currentUser.role === 'owner') {
      return (myOwnedSchool && soc.schoolId === myOwnedSchool.id) || soc.ownerId === currentUser.id;
    }
    return false;
  };

  // Create Program in Database
  const handleCreateProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth() || !newProgramName.trim()) return;
    setErrorMessage('');

    try {
      const { teacherIds, teacherNames } = resolveTeachers(newProgramTeacher1, newProgramTeacher2);
      const created = await dbService.createProgram({
        name: newProgramName,
        discipline: newProgramDiscipline,
        level: newProgramLevel,
        teacherIds,
        teacherNames,
        schoolId: myOwnedSchool?.id || '',
        schoolName: myOwnedSchool?.name || '',
      });

      setPrograms((prev) => [created, ...prev]);
      setNewProgramName('');
      setNewProgramTeacher1('');
      setNewProgramTeacher2('');
      setIsModalOpen(false);
      setToastMessage(`🎉 Curso "${created.name}" guardado en Supabase.`);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error al guardar programa en base de datos.');
    }
  };

  const formatDanceRole = (role?: string) => {
    if (role === 'leader') return 'Leader';
    if (role === 'follower') return 'Follower';
    return 'Ambos';
  };

  // Create or Update Session in Database
  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth() || !newSessionName.trim()) return;
    setErrorMessage('');

    const daysText = newSessionDays.length > 0 ? newSessionDays.join(', ') : 'Todos los días';
    const formattedTime = `${daysText} · ${newSessionStartTime} - ${newSessionEndTime}`;
    const myLinkedSchool = currentUser?.id
      ? schools.find((s) => s.linkedTeacherIds.includes(currentUser.id!))
      : undefined;
    const targetSchoolId = newSessionSchoolId || myOwnedSchool?.id || myLinkedSchool?.id || '';
    const targetSchoolName = schools.find((s) => s.id === targetSchoolId)?.name || myOwnedSchool?.name || myLinkedSchool?.name || '';

    try {
      const { teacherIds, teacherNames } = resolveTeachers(newSessionTeacher1, newSessionTeacher2);
      if (editingSessionId) {
        await dbService.updateSession(editingSessionId, {
          name: newSessionName,
          time: formattedTime,
          capacity: Number(newSessionCapacity) || 20,
          teacherIds,
          teacherNames,
          schoolId: targetSchoolId,
          schoolName: targetSchoolName,
          isListPublic: newSessionListPublic,
        });
        const refreshed = await dbService.getSessions();
        setSessions(refreshed);
        setToastMessage(`✏️ Clase "${newSessionName}" actualizada en Supabase.`);
      } else {
        const created = await dbService.createSession({
          name: newSessionName,
          time: formattedTime,
          capacity: Number(newSessionCapacity) || 20,
          teacherIds,
          teacherNames,
          schoolId: targetSchoolId,
          schoolName: targetSchoolName,
          isListPublic: newSessionListPublic,
          creatorId: currentUser?.id || '',
          creatorRole: currentUser?.role || 'student',
        });
        setSessions((prev) => [created, ...prev]);
        setToastMessage(`📅 Clase "${created.name}" programada exitosamente en la BD.`);
      }

      setNewSessionName('');
      setNewSessionTeacher1('');
      setNewSessionTeacher2('');
      setNewSessionSchoolId('');
      setNewSessionListPublic(true);
      setEditingSessionId(null);
      setIsModalOpen(false);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error al programar clase.');
    }
  };

  // Create Quest in Database
  const handleCreateQuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth() || !newQuestTitle.trim()) return;
    setErrorMessage('');

    try {
      let linkedName = '';
      if (newQuestLinkedType === 'program') {
        linkedName = programs.find((p) => p.id === newQuestLinkedId)?.name || '';
      } else if (newQuestLinkedType === 'session') {
        linkedName = sessions.find((s) => s.id === newQuestLinkedId)?.name || '';
      } else if (newQuestLinkedType === 'social_event') {
        linkedName = socialEvents.find((ev) => ev.id === newQuestLinkedId)?.title || '';
      }

      const created = await dbService.createQuest({
        title: newQuestTitle,
        points: Number(newQuestPoints) || 20,
        teacherName: currentUser?.name || 'Profesor',
        teacherId: currentUser?.id,
        program: newProgramDiscipline,
        linkedType: newQuestLinkedType,
        linkedId: newQuestLinkedId,
        linkedName,
        rewardType: newQuestRewardType,
        benefitText: newQuestBenefitText,
        streakTarget: newQuestStreakTarget > 0 ? Number(newQuestStreakTarget) : 0,
        streakScope: newQuestStreakScope,
      });

      setQuests((prev) => [created, ...prev]);
      setNewQuestTitle('');
      setNewQuestLinkedType('none');
      setNewQuestLinkedId('');
      setNewQuestBenefitText('');
      setNewQuestStreakTarget(0);
      setNewQuestStreakScope('any');
      setIsModalOpen(false);
      setToastMessage(`🏆 Reto "${created.title}" guardado en Supabase.`);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error al guardar reto en base de datos.');
    }
  };

  // Create or Update Community Post in Database
  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth() || !newPostContent.trim()) return;
    setErrorMessage('');

    try {
      if (editingPostId) {
        await dbService.updateCommunityPost(editingPostId, newPostContent);
        setCommunityPosts((prev) =>
          prev.map((p) => (p.id === editingPostId ? { ...p, content: newPostContent } : p))
        );
        setToastMessage('✏️ Publicación actualizada en Supabase.');
      } else {
        const created = await dbService.createCommunityPost(newPostContent, {
          name: currentUser?.name || 'Usuario',
          role: currentUser?.role || 'student',
          id: currentUser?.id,
        });
        setCommunityPosts((prev) => [created, ...prev]);
        setToastMessage('💬 Publicación guardada en la base de datos.');
      }

      setNewPostContent('');
      setEditingPostId(null);
      setIsModalOpen(false);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error al publicar en base de datos.');
    }
  };

  // Create or Update Social Event in Database
  // Auto-detect ?checkin=CODE from door QR scan
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get('checkin');
    if (code) {
      setCheckinCodeInput(code.toUpperCase());
      setIsCheckinModalOpen(true);
    }
  }, []);

  const handleQrCheckIn = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!requireAuth() || !currentUser?.id || !checkinCodeInput.trim()) return;
    try {
      const res = await dbService.qrCheckIn({
        code: checkinCodeInput.trim(),
        userId: currentUser.id,
        userName: currentUser.name,
        danceRole: currentUser.danceRole,
      });
      setCurrentUser((prev) => (prev ? { ...prev, rankingPoints: res.totalRankingPoints } : prev));
      setMembers((prev) =>
        prev.map((m) => (m.id === currentUser.id ? { ...m, rankingPoints: res.totalRankingPoints } : m))
      );
      const [refSess, refEv, refQuests] = await Promise.all([
        dbService.getSessions(),
        dbService.getSocialEvents(),
        dbService.getQuests(),
      ]);
      setSessions(refSess);
      setSocialEvents(refEv);
      setQuests(refQuests);
      setIsCheckinModalOpen(false);
      setIsQrCameraActive(false);
      setCheckinCodeInput('');
      const questNote = res.completedQuests?.length ? ` · 🏆 Reto completado: ${res.completedQuests.join(', ')}` : '';
      setToastMessage(
        `✅ Entrada confirmada en "${res.title}"${res.pointsAdded > 0 ? ` (+${res.pointsAdded} Puntos de Ranking)` : ''}${questNote}`
      );
    } catch (err: any) {
      setToastMessage(`❌ ${err.message}`);
    }
  };

  useEffect(() => {
    if (!isCheckinModalOpen || !isQrCameraActive) return;
    let stream: MediaStream | null = null;
    let rafId = 0;
    let cancelled = false;

    const startScanner = async () => {
      setQrScannerError('');
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setQrScannerError('Tu navegador no permite abrir la cámara aquí. Usa el código manual o la cámara nativa del móvil.');
          setIsQrCameraActive(false);
          return;
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (qrVideoRef.current) {
          qrVideoRef.current.srcObject = stream;
          await qrVideoRef.current.play();
        }
        const Detector = (window as any).BarcodeDetector;
        if (!Detector) {
          setQrScannerError('Cámara abierta, pero este navegador no soporta lectura automática de QR. Escribe el código manualmente o usa la cámara nativa.');
          return;
        }
        const detector = new Detector({ formats: ['qr_code'] });
        const scanLoop = async () => {
          if (cancelled || !qrVideoRef.current) return;
          try {
            const barcodes = await detector.detect(qrVideoRef.current);
            if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
              const raw = String(barcodes[0].rawValue);
              let extracted = raw.trim();
              try {
                const u = new URL(raw);
                const paramCode = u.searchParams.get('checkin');
                if (paramCode) extracted = paramCode;
              } catch {
                // raw code directly
              }
              setCheckinCodeInput(extracted.toUpperCase());
              setIsQrCameraActive(false);
              setToastMessage(`📷 QR detectado: ${extracted.toUpperCase()}. Pulsa "Validar Entrada".`);
              return;
            }
          } catch {
            // ignore frame detection errors
          }
          rafId = requestAnimationFrame(scanLoop);
        };
        rafId = requestAnimationFrame(scanLoop);
      } catch {
        setQrScannerError('No se pudo acceder a la cámara. Comprueba los permisos o introduce el código manual.');
        setIsQrCameraActive(false);
      }
    };

    startScanner();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [isCheckinModalOpen, isQrCameraActive]);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth()) return;
    if (newPasswordInput.length < 6) {
      setToastMessage('⚠️ La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (newPasswordInput !== confirmPasswordInput) {
      setToastMessage('⚠️ Las contraseñas no coinciden.');
      return;
    }
    setIsChangingPassword(true);
    try {
      await dbService.changePassword(newPasswordInput);
      setNewPasswordInput('');
      setConfirmPasswordInput('');
      setToastMessage('🔒 Contraseña actualizada correctamente.');
    } catch (err: any) {
      setToastMessage(`❌ ${err.message || 'No se pudo cambiar la contraseña.'}`);
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleCreateSocialEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth() || !newEventTitle.trim()) return;
    setErrorMessage('');

    const formattedEventDate = newEventDay
      ? `${newEventDay} · ${newEventStartTime} - ${newEventEndTime}`
      : newEventDate;

    try {
      if (editingSocialEventId) {
        await dbService.updateSocialEvent(editingSocialEventId, {
          title: newEventTitle,
          date: formattedEventDate,
          location: newEventLocation,
          price: newEventPrice,
          description: newEventDescription,
          flyerUrl: newEventFlyerUrl,
          isListPublic: newEventListPublic,
        });
        setSocialEvents((prev) =>
          prev.map((ev) =>
            ev.id === editingSocialEventId
              ? {
                  ...ev,
                  title: newEventTitle,
                  date: formattedEventDate,
                  location: newEventLocation,
                  price: newEventPrice,
                  description: newEventDescription,
                  flyerUrl: newEventFlyerUrl,
                  isListPublic: newEventListPublic,
                }
              : ev
          )
        );
        setToastMessage(`✏️ Evento "${newEventTitle}" actualizado en Supabase.`);
      } else {
        const created = await dbService.createSocialEvent({
          title: newEventTitle,
          date: formattedEventDate,
          location: newEventLocation,
          price: newEventPrice,
          description: newEventDescription,
          organizer: myOwnedSchool?.name || siteConfig.siteName,
          badge: 'Social SBK',
          userId: currentUser?.id,
          creatorRole: currentUser?.role,
          flyerUrl: newEventFlyerUrl,
          schoolId: myOwnedSchool?.id || '',
          schoolName: myOwnedSchool?.name || '',
          isListPublic: newEventListPublic,
        });
        setSocialEvents((prev) => [created, ...prev]);
        setToastMessage(`🎉 Evento Social "${created.title}" guardado en Supabase.`);
      }

      setNewEventTitle('');
      setNewEventFlyerUrl('');
      setNewEventListPublic(true);
      setEditingSocialEventId(null);
      setIsModalOpen(false);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error al guardar evento social.');
    }
  };

  // Direct User Creation & Invitation in Database
  const handleCreateOrInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth() || !newMemberEmail.trim()) return;
    setErrorMessage('');

    try {
      if (memberCreateMode === 'direct') {
        if (!newMemberName.trim()) {
          setErrorMessage('El nombre del usuario es obligatorio.');
          return;
        }
        if (!newMemberPassword || newMemberPassword.length < 6) {
          setErrorMessage('La contraseña debe tener mínimo 6 caracteres.');
          return;
        }

        const created = await dbService.createMember({
          name: newMemberName,
          email: newMemberEmail,
          password: newMemberPassword,
          role: newMemberRole,
          discipline: newMemberDiscipline,
          danceRole: newMemberDanceRole,
          phone: newMemberPhone,
          bio: newMemberBio,
        });

        setMembers((prev) => [created, ...prev.filter((m) => m.id !== created.id)]);
        setIsModalOpen(false);
        setToastMessage(`👑 Usuario "${created.name}" (${created.role.toUpperCase()}) registrado exitosamente en la BD.`);

        setNewMemberName('');
        setNewMemberEmail('');
        setNewMemberPassword('');
        setNewMemberPhone('');
        setNewMemberBio('');
      } else {
        await dbService.createInvitation(newMemberEmail, newMemberRole);
        await fetchMembersFromDB();
        setIsModalOpen(false);
        setToastMessage(`📩 Invitación enviada y guardada en BD para ${newMemberEmail}.`);
        setNewMemberEmail('');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error al guardar en la base de datos.');
    }
  };

  // Handler to download FULL Supabase DB backup (SuperAdmin only)
  const handleBackupDownload = async () => {
    try {
      setToastMessage('⏳ Generando backup completo de Supabase...');
      const res = await fetch('/api/backup', { cache: 'no-store' });
      if (!res.ok) throw new Error('Error generando backup en servidor');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const downloadAnchor = document.createElement('a');
      downloadAnchor.href = url;
      downloadAnchor.download = `backup_comuny_dance_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      window.URL.revokeObjectURL(url);
      setToastMessage('✅ Copia de seguridad COMPLETA descargada (incluye usuarios y todas las tablas).');
    } catch (e: any) {
      setToastMessage(`⚠️ Error al generar backup: ${e.message}`);
    }
  };

  // Handler to restore FULL Supabase DB backup (SuperAdmin only)
  const handleBackupRestore = async (file: File) => {
    try {
      setToastMessage('⏳ Restaurando base de datos completa...');
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Error restaurando backup');
      setToastMessage('✅ Backup restaurado completamente en Supabase. Recarga para ver todo.');
      window.location.reload();
    } catch (e: any) {
      setErrorMessage(`⚠️ Error restaurando backup: ${e.message}`);
    }
  };

  // Pass the handler to Navbar
  
  const activeStudentsCount = members.filter((m) => m.role === 'student' && m.status.includes('Activo')).length;
  const staffMembersCount = members.filter((m) => m.role !== 'student').length;
  const totalSessionsCapacity = sessions.reduce((acc, s) => acc + s.capacity, 0);
  const totalSessionsConfirmed = sessions.reduce((acc, s) => acc + s.confirmed, 0);
  const occupancyRate = totalSessionsCapacity > 0 ? Math.round((totalSessionsConfirmed / totalSessionsCapacity) * 100) : 0;

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col font-sans">
      <PwaInstallBanner siteName={siteConfig.siteName} />
      <Navbar
        isLoggedIn={!!currentUser}
        currentRole={currentUser?.role || 'guest'}
        orgName={currentUser?.orgName || activeOrgName}
        userName={currentUser?.name || 'Invitado'}
        userEmail={currentUser?.email || 'sin-sesion@comunydance.com'}
        userAvatar={currentUser?.avatarUrl || currentUser?.avatar}
        unreadCount={unreadNotificationsCount}
        activeTab={activeTab}
        isCloudConnected={isCloudConnected}
        onCloudHelpClick={() => setIsCloudModalOpen(true)}
        onTabChange={navigateTo}
        onNotificationsClick={async () => {
          const nextOpen = !isNotificationsOpen;
          setIsNotificationsOpen(nextOpen);
          if (nextOpen && currentUser?.id) {
            const dbNotifs = await dbService.getNotifications(currentUser.id);
            setNotifications(dbNotifs);
          }
        }}
        onLoginClick={() => setIsAuthModalOpen(true)}
        onLogoutClick={handleLogout}
        onMobileMenuToggle={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        onBackupDownload={handleBackupDownload}
        siteName={siteConfig.siteName}
        logoUrl={siteConfig.logoUrl}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      {/* Cloud status modal only – no intrusive banner shown to users */}


      <div className="flex-1 flex">
        {/* Left Management Sidebar - ONLY rendered for logged in users */}
        {currentUser && currentUser.role !== 'guest' && (
          <Sidebar
            currentRole={currentUser.role}
            activeTab={activeTab}
            onTabChange={navigateTo}
            isMobileOpen={isMobileMenuOpen}
            onMobileClose={() => setIsMobileMenuOpen(false)}
            onLoginClick={() => setIsAuthModalOpen(true)}
          />
        )}

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 md:p-8 pb-24 md:pb-12 overflow-y-auto max-w-7xl mx-auto w-full">
          {/* Mobile Divided Management Sub-Navigation (Shows all role tabs including Balances & KPI) */}
          {currentUser && ['superadmin', 'owner', 'admin', 'teacher', 'reception'].includes(currentUser.role) && ['saas_management', 'school_management', 'invitations', 'dashboard', 'attendance'].includes(activeTab) && (
            <div className="md:hidden mb-4 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {(currentUser.role === 'superadmin'
                ? [
                    { id: 'saas_management', label: '👑 SaaS & Web' },
                    { id: 'invitations', label: '⚙️ Usuarios' },
                    { id: 'dashboard', label: '📊 Balances' },
                    { id: 'attendance', label: '📋 Check-In QR' },
                  ]
                : currentUser.role === 'owner'
                ? [
                    { id: 'school_management', label: '🏛️ Mi Escuela' },
                    { id: 'dashboard', label: '📊 Balances' },
                    { id: 'attendance', label: '📋 Check-In QR' },
                  ]
                : currentUser.role === 'admin'
                ? [
                    { id: 'dashboard', label: '📊 Balances' },
                    { id: 'attendance', label: '📋 Check-In QR' },
                  ]
                : currentUser.role === 'teacher'
                ? [
                    { id: 'school_management', label: '🏛️ Escuelas' },
                    { id: 'dashboard', label: '📊 Balances' },
                    { id: 'attendance', label: '📋 Check-In QR' },
                  ]
                : [
                    { id: 'attendance', label: '📋 Check-In QR' },
                    { id: 'dashboard', label: '📊 Balances' },
                  ]
              ).map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => navigateTo(sub.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition border ${
                    activeTab === sub.id
                      ? 'bg-purple-600 text-white border-purple-400 shadow'
                      : 'bg-gray-900 text-gray-300 border-gray-800 hover:text-white'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          )}

          {/* Toast Notification Alert */}
          {toastMessage && (
            <div className="mb-6 p-4 rounded-xl bg-purple-900/40 border border-purple-500/50 text-purple-200 text-sm flex items-center justify-between animate-fade-in shadow-glow-violet">
              <span>{toastMessage}</span>
              <button onClick={() => setToastMessage('')} className="text-gray-400 hover:text-white font-bold ml-2">✕</button>
            </div>
          )}

          {/* Database Error Alert */}
          {errorMessage && (
            <div className="mb-6 p-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-sm flex items-center justify-between animate-fade-in">
              <span>❌ {errorMessage}</span>
              <button onClick={() => setErrorMessage('')} className="text-gray-400 hover:text-white font-bold ml-2">✕</button>
            </div>
          )}

          {/* Guest Mode Dismissible Welcome Banner */}
          {!currentUser && !isGuestBannerDismissed && (
            <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-purple-900/30 to-indigo-900/30 border border-purple-500/30 flex items-center justify-between gap-4 animate-fade-in">
              <div className="flex items-center gap-3">
                <span className="text-xl">🌐</span>
                <div>
                  <h3 className="font-heading font-bold text-white text-sm">Estás navegando en Modo Visitante</h3>
                  <p className="text-xs text-gray-300 mt-0.5">Explora los programas, temarios e integrantes públicos. Inicia sesión o crea tu cuenta para reservar.</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={() => setIsAuthModalOpen(true)} className="btn-primary text-xs py-1.5 px-3">
                  Entrar / Registrarse
                </button>
                <button
                  onClick={() => setIsGuestBannerDismissed(true)}
                  className="p-1.5 text-gray-400 hover:text-white text-base font-bold rounded-lg hover:bg-white/10"
                  aria-label="Cerrar aviso"
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          {/* ─── TAB: MI PERFIL DE ALUMNO & PRIVACIDAD ─── */}
          {activeTab === 'student_profile' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">
                  👤 Mi Perfil & Ficha de Bailarín/a
                </h1>
                <p className="text-gray-400 text-sm mt-1">
                  Gestiona tus datos personales, redes sociales y visibilidad en la comunidad.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Formulario de Perfil */}
                <div className="lg:col-span-2 glass-panel p-6 space-y-5">
                  <div className="flex items-center justify-between border-b border-gray-800 pb-3">
                    <h2 className="font-heading font-bold text-lg text-white">
                      Información Personal, Móvil & Redes
                    </h2>
                    <span className="badge badge-purple text-[11px]">Rol Actual: {currentUser?.role.toUpperCase()}</span>
                  </div>

                  <form onSubmit={handleSaveStudentProfile} className="space-y-4">
                    {/* Selector de Foto / Avatar */}
                    <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-500/20 space-y-3">
                      <label className="block text-xs font-semibold text-purple-300">🖼️ Foto de Perfil / Avatar</label>

                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center font-bold text-white text-2xl shadow-lg overflow-hidden shrink-0 border-2 border-purple-400/40">
                          {profileForm.avatarUrl ? (
                            <img src={profileForm.avatarUrl} alt="Foto de Perfil" className="w-full h-full object-cover" />
                          ) : (
                            <span>{profileForm.avatar}</span>
                          )}
                        </div>

                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-2">
                            <label className="cursor-pointer py-1.5 px-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold transition flex items-center gap-1.5 shadow">
                              <span>📸 Subir Foto</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    setToastMessage('⏳ Optimizando imagen...');
                                    const uploadedUrl = await uploadAvatarFile(file);
                                    if (uploadedUrl) {
                                      setProfileForm((prev) => ({ ...prev, avatarUrl: uploadedUrl }));
                                      setToastMessage('✅ Foto lista. Pulsa "Guardar Perfil" para confirmar.');
                                    }
                                  }
                                }}
                                className="hidden"
                              />
                            </label>
                            {profileForm.avatarUrl && (
                              <button
                                type="button"
                                onClick={() => setProfileForm((prev) => ({ ...prev, avatarUrl: '' }))}
                                className="text-xs text-rose-400 hover:text-rose-300 font-semibold px-2 py-1"
                              >
                                Quitar
                              </button>
                            )}
                          </div>
                          <input
                            type="url"
                            value={profileForm.avatarUrl}
                            onChange={(e) => setProfileForm({ ...profileForm, avatarUrl: e.target.value })}
                            placeholder="O pega URL directa de tu foto..."
                            className="form-input text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-300 mb-1">Nombre Completo</label>
                        <input
                          type="text"
                          value={profileForm.name}
                          onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                          className="form-input"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-300 mb-1">Teléfono Móvil (Privado)</label>
                        <input
                          type="tel"
                          value={profileForm.phone}
                          onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                          placeholder="+34 600 000 000"
                          className="form-input"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-300 mb-1">Rol de Baile Preferido</label>
                        <select
                          value={profileForm.danceRole}
                          onChange={(e) => setProfileForm({ ...profileForm, danceRole: e.target.value })}
                          className="form-input"
                        >
                          <option value="both">Ambos (Leader & Follower)</option>
                          <option value="leader">Líder (Leader)</option>
                          <option value="follower">Seguidor/a (Follower)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-300 mb-1">Fecha de Nacimiento</label>
                        <input
                          type="date"
                          value={profileForm.birthdate}
                          onChange={(e) => setProfileForm({ ...profileForm, birthdate: e.target.value })}
                          className="form-input"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-300 mb-1">Biografía Breve</label>
                      <textarea
                        value={profileForm.bio}
                        onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                        placeholder="Cuéntanos cuánto llevas bailando..."
                        className="form-input h-20 resize-none text-xs"
                      ></textarea>
                    </div>

                    {/* Redes Sociales */}
                    <div className="pt-2 border-t border-gray-800">
                      <label className="block text-xs font-bold text-white mb-2 uppercase tracking-wide">
                        Redes Sociales (Visibles para la Comunidad)
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-gray-400 mb-1">Instagram (@usuario)</label>
                          <input
                            type="text"
                            value={profileForm.instagram}
                            onChange={(e) => setProfileForm({ ...profileForm, instagram: e.target.value })}
                            placeholder="@tu_usuario"
                            className="form-input text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-400 mb-1">TikTok (@usuario)</label>
                          <input
                            type="text"
                            value={profileForm.tiktok}
                            onChange={(e) => setProfileForm({ ...profileForm, tiktok: e.target.value })}
                            placeholder="@tu_usuario"
                            className="form-input text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Privacidad de Redes Sociales (Libres vs Solo Match) */}
                    <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-2">
                      <h4 className="font-bold text-sm text-white">Privacidad de tus Redes Sociales (Instagram / TikTok)</h4>
                      <p className="text-xs text-gray-400">
                        Si eliges <strong>Solo por Match</strong>, nadie verá tus redes hasta que os deis un toque mutuo (🔥 / 👏).
                      </p>
                      <select
                        value={profileForm.socialVisibility}
                        onChange={(e) => setProfileForm({ ...profileForm, socialVisibility: e.target.value as 'public' | 'match_only' })}
                        className="form-input text-xs font-semibold"
                      >
                        <option value="public">🌐 Redes Públicas (Libres para toda la comunidad)</option>
                        <option value="match_only">🔒 Solo por Match (Ocultas hasta toque mutuo 🔥/👏)</option>
                      </select>
                    </div>

                    {/* Privacidad & Visibilidad en Rankings */}
                    <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-sm text-white">Mostrarme en el Directorio Público y Rankings</h4>
                        <p className="text-xs text-gray-400">Si se desactiva, tu perfil no saldrá en "Integrantes" ni en "Rankings".</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={profileForm.showInRankings}
                        onChange={(e) => setProfileForm({ ...profileForm, showInRankings: e.target.checked })}
                        className="w-5 h-5 accent-purple-600 rounded cursor-pointer"
                      />
                    </div>

                    <div className="flex justify-end pt-2">
                      <button type="submit" className="btn-primary text-xs">
                        💾 Guardar Perfil en la Base de Datos
                      </button>
                    </div>
                  </form>
                </div>

                {/* Tarjeta de Resumen */}
                <div className="glass-panel p-6 flex flex-col justify-between space-y-6">
                  <div className="text-center space-y-3">
                    <div
                      onClick={() => profileForm.avatarUrl && setLightboxImage({ url: profileForm.avatarUrl, title: profileForm.name || 'Mi Foto de Perfil' })}
                      title={profileForm.avatarUrl ? 'Clic para ampliar foto' : ''}
                      className={`w-24 h-24 rounded-3xl bg-gradient-to-tr from-purple-600 via-pink-500 to-indigo-600 flex items-center justify-center font-bold text-white text-4xl shadow-xl mx-auto overflow-hidden border-2 border-purple-400/40 ${profileForm.avatarUrl ? 'cursor-pointer hover:scale-105 transition' : ''}`}
                    >
                      {profileForm.avatarUrl ? (
                        <img src={profileForm.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        <span>{profileForm.avatar}</span>
                      )}
                    </div>
                    <div>
                      <h3 className="font-heading font-extrabold text-xl text-white">{profileForm.name || 'Tu Nombre'}</h3>
                      <p className="text-xs text-gray-400">{currentUser?.email}</p>
                    </div>
                    <span className="badge badge-purple uppercase text-xs font-bold tracking-wider">
                      {currentUser?.role}
                    </span>
                  </div>

                  <div className="space-y-3 pt-4 border-t border-gray-800 text-xs">
                    <div className="flex justify-between text-gray-400">
                      <span>Rol de Baile:</span>
                      <strong className="text-purple-300">{formatDanceRole(profileForm.danceRole)}</strong>
                    </div>
                    <div className="flex justify-between text-gray-400">
                      <span>Escuela Activa:</span>
                      <strong className="text-emerald-400">{activeOrgName}</strong>
                    </div>
                    <div className="flex justify-between text-gray-400">
                      <span>Visibilidad:</span>
                      <strong className={profileForm.showInRankings ? 'text-emerald-400' : 'text-gray-500'}>
                        {profileForm.showInRankings ? 'Visible en Directorio' : 'Oculto'}
                      </strong>
                    </div>
                    <div className="flex justify-between text-gray-400">
                      <span>Nivel Técnico:</span>
                      <strong className="text-cyan-300">🎓 {currentUser?.danceLevel || 'Iniciación'}</strong>
                    </div>
                    <div className="flex justify-between text-gray-400">
                      <span>Puntos de Ranking:</span>
                      <strong className="text-purple-300">🏅 {currentUser?.rankingPoints || 0} pts</strong>
                    </div>
                    <div className="flex justify-between text-gray-400">
                      <span>Puntos de Ritmo (Canjes):</span>
                      <strong className="text-amber-400">⚡ {currentUser?.ritmoPoints || 0} pts</strong>
                    </div>
                    <div className="flex justify-between text-gray-400">
                      <span>Matches de Baile:</span>
                      <strong className="text-pink-400">✨ {(currentUser?.matchedUserIds || []).length}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mis Clases Inscritas */}
              {currentUser?.role === 'student' && (
                <div className="glass-panel p-6 space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h2 className="font-heading font-bold text-lg text-white">💃 Mis Clases Inscritas</h2>
                    <button
                      type="button"
                      onClick={() => navigateTo('programs')}
                      className="btn-secondary text-xs py-1 px-3"
                    >
                      Ver todas las clases
                    </button>
                  </div>
                  {(() => {
                    const myClasses = sessions.filter((s) =>
                      (s.enrolledStudents || []).some((st) => st.userId === currentUser.id)
                    );
                    if (myClasses.length === 0) {
                      return (
                        <p className="text-xs text-gray-400">
                          Aún no estás inscrito en ninguna clase. Ve a <strong className="text-white">Cursos / Clases</strong> para apuntarte.
                        </p>
                      );
                    }
                    return (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {myClasses.map((sess) => {
                          const myEntry = (sess.enrolledStudents || []).find((st) => st.userId === currentUser.id);
                          return (
                            <div key={sess.id} className="p-3.5 rounded-xl bg-gray-900 border border-gray-800 flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-white truncate">{sess.name}</p>
                                <p className="text-[11px] text-purple-300">{sess.time}</p>
                                {sess.schoolName && <p className="text-[11px] text-gray-400">🏛️ {sess.schoolName}</p>}
                                <span className={`inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-md ${myEntry?.status === 'waitlist' ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                                  {myEntry?.status === 'waitlist' ? '⏳ En espera' : '✅ Inscrito'}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleReserve(sess.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 text-xs font-semibold shrink-0 transition"
                              >
                                Desinscribirme
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Cambiar Contraseña */}
              <div className="glass-panel p-6 space-y-4">
                <h2 className="font-heading font-bold text-lg text-white">🔒 Seguridad y Contraseña</h2>
                <form onSubmit={handleChangePassword} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1">Nueva Contraseña</label>
                    <input
                      type="password"
                      value={newPasswordInput}
                      onChange={(e) => setNewPasswordInput(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      minLength={6}
                      required
                      className="form-input text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1">Repetir Contraseña</label>
                    <input
                      type="password"
                      value={confirmPasswordInput}
                      onChange={(e) => setConfirmPasswordInput(e.target.value)}
                      placeholder="Repite la nueva contraseña"
                      minLength={6}
                      required
                      className="form-input text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isChangingPassword}
                    className="btn-primary text-xs justify-center py-2.5 disabled:opacity-50"
                  >
                    {isChangingPassword ? 'Guardando...' : 'Actualizar Contraseña'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* ─── TAB: GESTIÓN GLOBAL SAAS (SUPERADMIN) ─── */}
          {activeTab === 'saas_management' && currentUser?.role === 'superadmin' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">
                  👑 Control Global del SaaS (SuperAdmin)
                </h1>
                <p className="text-gray-400 text-sm mt-1">
                  Configura toda la web, gestiona escuelas, activa planes Pro y realiza copias de seguridad completas en Supabase.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <StatCard title="Escuelas Activas" value={schools.length} subtitle="Organizaciones" icon="🏛️" trend="SaaS" trendUp={true} />
                <StatCard title="Usuarios Registrados" value={members.length} subtitle="En Supabase" icon="👥" trend={`${activeStudentsCount} alumnos`} trendUp={true} />
                <StatCard title="Clases Activas" value={sessions.length} subtitle="En calendario" icon="📅" trend="Tiempo real" trendUp={true} />
                <StatCard title="Sociales Activos" value={socialEvents.length} subtitle="Fiestas SBK" icon="🎉" trend="Eventos" trendUp={true} />
              </div>

              {/* 1. Configuración Global de la Web */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    const saved = await dbService.updateSiteConfig(siteConfig);
                    setSiteConfig(saved);
                    setToastMessage('✅ Configuración global de la web guardada en Supabase.');
                  } catch (err: any) {
                    setErrorMessage(err.message);
                  }
                }}
                className="glass-panel p-6 space-y-4"
              >
                <h2 className="font-heading font-bold text-lg text-white">🌐 Configuración Global de la Web</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1">Nombre de la Plataforma</label>
                    <input
                      type="text"
                      value={siteConfig.siteName}
                      onChange={(e) => setSiteConfig({ ...siteConfig, siteName: e.target.value })}
                      className="form-input text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1">Subtítulo / Eslogan</label>
                    <input
                      type="text"
                      value={siteConfig.siteTagline}
                      onChange={(e) => setSiteConfig({ ...siteConfig, siteTagline: e.target.value })}
                      className="form-input text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Título Principal (De Qué Va)</label>
                  <input
                    type="text"
                    value={siteConfig.heroTitle}
                    onChange={(e) => setSiteConfig({ ...siteConfig, heroTitle: e.target.value })}
                    className="form-input text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Descripción Principal</label>
                  <textarea
                    value={siteConfig.heroSubtitle}
                    onChange={(e) => setSiteConfig({ ...siteConfig, heroSubtitle: e.target.value })}
                    className="form-input text-xs h-20 resize-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">🖼️ Logo e Icono de la WebApp</label>
                  <div className="flex flex-wrap items-center gap-3 mb-2">
                    {siteConfig.logoUrl && (
                      <img src={siteConfig.logoUrl} alt="Logo" className="w-10 h-10 rounded-xl object-cover border border-purple-500/40" />
                    )}
                    <label className="cursor-pointer py-1.5 px-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold transition">
                      📸 Subir Logo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const url = await uploadAvatarFile(file);
                            if (url) {
                              setSiteConfig({ ...siteConfig, logoUrl: url });
                              setToastMessage('✅ Logo listo. Pulsa "Guardar Configuración Web".');
                            }
                          }
                        }}
                      />
                    </label>
                    {siteConfig.logoUrl && (
                      <button type="button" onClick={() => setSiteConfig({ ...siteConfig, logoUrl: '' })} className="text-xs text-rose-400">
                        Quitar logo
                      </button>
                    )}
                  </div>
                  <input
                    type="url"
                    placeholder="O pega URL directa del logo (PNG/SVG)"
                    value={siteConfig.logoUrl || ''}
                    onChange={(e) => setSiteConfig({ ...siteConfig, logoUrl: e.target.value })}
                    className="form-input text-xs"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input type="url" placeholder="Instagram URL" value={siteConfig.instagramUrl} onChange={(e) => setSiteConfig({ ...siteConfig, instagramUrl: e.target.value })} className="form-input text-xs" />
                  <input type="url" placeholder="Facebook URL" value={siteConfig.facebookUrl} onChange={(e) => setSiteConfig({ ...siteConfig, facebookUrl: e.target.value })} className="form-input text-xs" />
                  <input type="url" placeholder="TikTok URL" value={siteConfig.tiktokUrl} onChange={(e) => setSiteConfig({ ...siteConfig, tiktokUrl: e.target.value })} className="form-input text-xs" />
                  <input type="url" placeholder="YouTube URL" value={siteConfig.youtubeUrl} onChange={(e) => setSiteConfig({ ...siteConfig, youtubeUrl: e.target.value })} className="form-input text-xs" />
                </div>
                <div className="flex justify-end">
                  <button type="submit" className="btn-primary text-xs">💾 Guardar Configuración Web en Supabase</button>
                </div>
              </form>

              {/* 2. Escuelas & Planes (Gratis vs Pro) */}
              <div className="glass-panel p-6 space-y-5">
                <h2 className="font-heading font-bold text-lg text-white">🏛️ Escuelas & Planes (Gratis vs Pro)</h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!newSchoolName.trim()) return;
                    try {
                      const ownerObj = members.find((m) => m.id === newSchoolOwnerId);
                      const created = await dbService.createSchool({
                        name: newSchoolName,
                        location: newSchoolLocation || 'Ciudad',
                        ownerId: newSchoolOwnerId,
                        ownerName: ownerObj?.name || 'Director',
                        plan: 'free',
                      });
                      setSchools((prev) => [...prev, created]);
                      setNewSchoolName('');
                      setNewSchoolLocation('');
                      setToastMessage(`🏛️ Escuela "${created.name}" creada en Supabase.`);
                    } catch (err: any) {
                      setErrorMessage(err.message);
                    }
                  }}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-gray-900 p-4 rounded-xl border border-gray-800"
                >
                  <input type="text" placeholder="Nombre de la Escuela" value={newSchoolName} onChange={(e) => setNewSchoolName(e.target.value)} className="form-input text-xs" required />
                  <input type="text" placeholder="Ciudad / Dirección" value={newSchoolLocation} onChange={(e) => setNewSchoolLocation(e.target.value)} className="form-input text-xs" />
                  <select value={newSchoolOwnerId} onChange={(e) => setNewSchoolOwnerId(e.target.value)} className="form-input text-xs" required>
                    <option value="">-- Asignar Director (Owner) --</option>
                    {members.filter((m) => m.role === 'owner' || m.role === 'superadmin').map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                  <button type="submit" className="btn-primary text-xs justify-center">+ Crear Escuela</button>
                </form>

                {schools.length === 0 ? (
                  <p className="text-xs text-gray-400">No hay escuelas creadas todavía.</p>
                ) : (
                  <div className="space-y-2.5">
                    {schools.map((sch) => (
                      <div key={sch.id} className="p-3.5 rounded-xl bg-gray-900 border border-gray-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-white text-sm">{sch.name}</h3>
                            <span className={`badge ${sch.plan === 'pro' ? 'badge-cyan' : 'badge-purple'}`}>
                              {sch.plan === 'pro' ? '⭐ PLAN PRO (Ilimitado)' : 'Plan Gratis (15 clases / 2 ev. sem)'}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-400">
                            Director: {sch.ownerName} · 📍 {sch.location} · Profesores vinculados: {sch.linkedTeacherIds.length}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              const nextPlan = sch.plan === 'pro' ? 'free' : 'pro';
                              await dbService.setSchoolPlan(sch.id, nextPlan);
                              setSchools((prev) => prev.map((s) => (s.id === sch.id ? { ...s, plan: nextPlan } : s)));
                              setToastMessage(`Plan de "${sch.name}" cambiado a ${nextPlan.toUpperCase()}.`);
                            }}
                            className="btn-secondary text-xs py-1 px-2.5"
                          >
                            {sch.plan === 'pro' ? 'Pasar a Gratis' : '⚡ Activar Pro'}
                          </button>
                          {!sch.isPrimary && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (!confirm(`¿Eliminar escuela "${sch.name}"?`)) return;
                                await dbService.deleteSchool(sch.id);
                                setSchools((prev) => prev.filter((s) => s.id !== sch.id));
                                setToastMessage('🗑️ Escuela eliminada.');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold"
                            >
                              🗑️
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Planes de Profesores */}
                <div className="pt-4 border-t border-gray-800 space-y-2.5">
                  <h3 className="font-bold text-sm text-purple-300">🕺 Planes de Profesores (Gratis: 10 clases · Pro: Ilimitadas)</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {members.filter((m) => m.role === 'teacher').map((t) => (
                      <div key={t.id} className="p-3 rounded-xl bg-gray-900 border border-gray-800 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-white">{t.name}</p>
                          <p className="text-[10px] text-gray-400">{t.plan === 'pro' ? '⭐ Pro (Ilimitadas)' : 'Plan Gratis (máx 10 clases)'}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const nextPlan = t.plan === 'pro' ? 'free' : 'pro';
                            await dbService.setTeacherPlan(t.id, nextPlan);
                            setMembers((prev) => prev.map((m) => (m.id === t.id ? { ...m, plan: nextPlan } : m)));
                            setToastMessage(`Plan de ${t.name} cambiado a ${nextPlan.toUpperCase()}.`);
                          }}
                          className="btn-secondary text-[11px] py-1 px-2.5"
                        >
                          {t.plan === 'pro' ? 'Pasar a Gratis' : '⚡ Activar Pro'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* 3. Backup Completo & Restauración */}
              <div className="glass-panel p-6 space-y-3">
                <h2 className="font-heading font-bold text-lg text-white">💾 Backup Completo y Restauración (Todo Supabase)</h2>
                <p className="text-xs text-gray-400">
                  Exporta todas las tablas y cuentas de acceso (`auth.users`) en un solo archivo `.json`. Si necesitas mover el proyecto a otro servidor o Supabase nuevo, súbelo aquí para restaurar todo intacto.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button type="button" onClick={handleBackupDownload} className="btn-primary text-xs">
                    📥 Descargar Backup Completo (.json)
                  </button>
                  <label className="btn-secondary text-xs cursor-pointer">
                    📤 Restaurar desde Backup (.json)
                    <input
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f && confirm('¿Restaurar toda la base de datos desde este archivo?')) {
                          handleBackupRestore(f);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* ─── TAB: MI ESCUELA & VINCULACIONES (OWNER & TEACHER) ─── */}
          {activeTab === 'school_management' && (currentUser?.role === 'owner' || currentUser?.role === 'teacher') && (
            <div className="space-y-8 animate-fade-in">
              {currentUser.role === 'owner' ? (
                <>
                  <div>
                    <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">🏛️ Mi Escuela & Profesores Vinculados</h1>
                    <p className="text-gray-400 text-sm mt-1">Gestiona tu escuela, invita profesores por aceptación y revisa tus límites.</p>
                  </div>
                  {!myOwnedSchool ? (
                    <div className="glass-panel p-6 space-y-4">
                      <p className="text-sm text-gray-300">Aún no tienes una escuela creada a tu nombre. Crea tu escuela ahora:</p>
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!newSchoolName.trim()) return;
                          const created = await dbService.createSchool({
                            name: newSchoolName,
                            location: newSchoolLocation || 'Ciudad',
                            ownerId: currentUser.id!,
                            ownerName: currentUser.name,
                            plan: 'free',
                          });
                          setSchools((prev) => [...prev, created]);
                          setNewSchoolName('');
                          setNewSchoolLocation('');
                          setToastMessage(`🏛️ Escuela "${created.name}" creada.`);
                        }}
                        className="flex flex-wrap gap-3"
                      >
                        <input type="text" placeholder="Nombre de tu Escuela" value={newSchoolName} onChange={(e) => setNewSchoolName(e.target.value)} className="form-input text-xs flex-1" required />
                        <input type="text" placeholder="Ciudad / Ubicación" value={newSchoolLocation} onChange={(e) => setNewSchoolLocation(e.target.value)} className="form-input text-xs flex-1" />
                        <button type="submit" className="btn-primary text-xs">+ Registrar Mi Escuela</button>
                      </form>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <StatCard title="Plan Actual" value={myOwnedSchool.plan === 'pro' ? 'PRO' : 'GRATIS'} subtitle={myOwnedSchool.name} icon="⭐" trend={myOwnedSchool.plan === 'pro' ? 'Ilimitado' : '15 clases / 2 ev. sem'} trendUp={true} />
                        <StatCard title="Clases Activas" value={sessions.filter((s) => s.schoolId === myOwnedSchool.id).length} subtitle={myOwnedSchool.plan === 'pro' ? 'Sin límite' : 'Máximo 15'} icon="📅" trend="Escuela" trendUp={true} />
                        <StatCard title="Profesores Vinculados" value={myOwnedSchool.linkedTeacherIds.length} subtitle="Aceptados" icon="🕺" trend="Activos" trendUp={true} />
                      </div>

                      <div className="glass-panel p-6 space-y-4">
                        <h2 className="font-heading font-bold text-lg text-white">🤝 Invitar Profesor a {myOwnedSchool.name}</h2>
                        <div className="flex flex-wrap gap-3">
                          <select value={inviteTeacherId} onChange={(e) => setInviteTeacherId(e.target.value)} className="form-input text-xs flex-1">
                            <option value="">-- Seleccionar Profesor --</option>
                            {members
                              .filter((m) => m.role === 'teacher' && !myOwnedSchool.linkedTeacherIds.includes(m.id))
                              .map((t) => (
                                <option key={t.id} value={t.id}>{t.name} ({t.email})</option>
                              ))}
                          </select>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!inviteTeacherId) return;
                              const t = members.find((m) => m.id === inviteTeacherId);
                              try {
                                await dbService.requestSchoolLink({
                                  schoolId: myOwnedSchool.id,
                                  teacherId: inviteTeacherId,
                                  teacherName: t?.name || 'Profesor',
                                  direction: 'school_to_teacher',
                                });
                                setSchools(await dbService.getSchools());
                                setInviteTeacherId('');
                                setToastMessage('📩 Invitación enviada al profesor. Debe aceptarla.');
                              } catch (err: any) {
                                setErrorMessage(err.message);
                              }
                            }}
                            className="btn-primary text-xs"
                          >
                            Enviar Solicitud de Vinculación
                          </button>
                        </div>

                        {myOwnedSchool.pendingRequests.length > 0 && (
                          <div className="pt-3 border-t border-gray-800 space-y-2">
                            <h3 className="text-xs font-bold text-amber-300">⏳ Solicitudes Pendientes</h3>
                            {myOwnedSchool.pendingRequests.map((req) => (
                              <div key={req.id} className="p-3 rounded-xl bg-gray-900 border border-gray-800 flex items-center justify-between gap-2">
                                <span className="text-xs text-white">
                                  {req.teacherName} — {req.direction === 'teacher_to_school' ? 'Solicita unirse a tu escuela' : 'Esperando respuesta del profesor'}
                                </span>
                                {req.direction === 'teacher_to_school' && (
                                  <div className="flex gap-2">
                                    <button
                                      type="button"
                                      disabled={!!respondingLinkIds[req.id]}
                                      onClick={async () => {
                                        setRespondingLinkIds((prev) => ({ ...prev, [req.id]: true }));
                                        try {
                                          await dbService.respondSchoolLink({ schoolId: myOwnedSchool.id, requestId: req.id, teacherId: req.teacherId, accept: true });
                                          setSchools(await dbService.getSchools());
                                          if (currentUser?.id) setNotifications(await dbService.getNotifications(currentUser.id));
                                          setToastMessage('✅ Profesor vinculado a tu escuela.');
                                        } finally {
                                          setRespondingLinkIds((prev) => ({ ...prev, [req.id]: false }));
                                        }
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-emerald-600 disabled:opacity-50 text-white text-xs font-semibold"
                                    >
                                      {respondingLinkIds[req.id] ? 'Procesando...' : '✅ Aceptar'}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={!!respondingLinkIds[req.id]}
                                      onClick={async () => {
                                        setRespondingLinkIds((prev) => ({ ...prev, [req.id]: true }));
                                        try {
                                          await dbService.respondSchoolLink({ schoolId: myOwnedSchool.id, requestId: req.id, teacherId: req.teacherId, accept: false });
                                          setSchools(await dbService.getSchools());
                                          if (currentUser?.id) setNotifications(await dbService.getNotifications(currentUser.id));
                                        } finally {
                                          setRespondingLinkIds((prev) => ({ ...prev, [req.id]: false }));
                                        }
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-rose-500/20 disabled:opacity-50 text-rose-300 text-xs font-semibold"
                                    >
                                      ❌ Rechazar
                                    </button>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </>
              ) : (
                <>
                  <div>
                    <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">🏛️ Escuelas & Vinculaciones (Profesor)</h1>
                    <p className="text-gray-400 text-sm mt-1">Solicita vincularte a una escuela o acepta invitaciones pendientes.</p>
                  </div>
                  <div className="space-y-3">
                    {schools.map((sch) => {
                      const isLinked = sch.linkedTeacherIds.includes(currentUser.id || '');
                      const pendingReq = sch.pendingRequests.find((r) => r.teacherId === currentUser.id);
                      return (
                        <div key={sch.id} className="glass-panel p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                          <div>
                            <h3 className="font-bold text-white text-base">{sch.name}</h3>
                            <p className="text-xs text-gray-400">Director: {sch.ownerName} · 📍 {sch.location}</p>
                          </div>
                          {isLinked ? (
                            <span className="badge badge-emerald">✅ Vinculado</span>
                          ) : pendingReq?.direction === 'school_to_teacher' ? (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={!!respondingLinkIds[pendingReq.id]}
                                onClick={async () => {
                                  setRespondingLinkIds((prev) => ({ ...prev, [pendingReq.id]: true }));
                                  try {
                                    await dbService.respondSchoolLink({ schoolId: sch.id, requestId: pendingReq.id, teacherId: currentUser.id!, accept: true });
                                    setSchools(await dbService.getSchools());
                                    if (currentUser?.id) setNotifications(await dbService.getNotifications(currentUser.id));
                                    setToastMessage(`✅ Vinculado a ${sch.name}.`);
                                  } finally {
                                    setRespondingLinkIds((prev) => ({ ...prev, [pendingReq.id]: false }));
                                  }
                                }}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 disabled:opacity-50 text-white text-xs font-semibold"
                              >
                                {respondingLinkIds[pendingReq.id] ? 'Procesando...' : '✅ Aceptar Invitación'}
                              </button>
                              <button
                                type="button"
                                disabled={!!respondingLinkIds[pendingReq.id]}
                                onClick={async () => {
                                  setRespondingLinkIds((prev) => ({ ...prev, [pendingReq.id]: true }));
                                  try {
                                    await dbService.respondSchoolLink({ schoolId: sch.id, requestId: pendingReq.id, teacherId: currentUser.id!, accept: false });
                                    setSchools(await dbService.getSchools());
                                    if (currentUser?.id) setNotifications(await dbService.getNotifications(currentUser.id));
                                  } finally {
                                    setRespondingLinkIds((prev) => ({ ...prev, [pendingReq.id]: false }));
                                  }
                                }}
                                className="px-3 py-1.5 rounded-lg bg-rose-500/20 disabled:opacity-50 text-rose-300 text-xs font-semibold"
                              >
                                ❌ Rechazar
                              </button>
                            </div>
                          ) : pendingReq ? (
                            <span className="badge badge-amber">⏳ Solicitud enviada</span>
                          ) : (
                            <button
                              type="button"
                              onClick={async () => {
                                await dbService.requestSchoolLink({
                                  schoolId: sch.id,
                                  teacherId: currentUser.id!,
                                  teacherName: currentUser.name,
                                  direction: 'teacher_to_school',
                                });
                                setSchools(await dbService.getSchools());
                                setToastMessage(`📩 Solicitud enviada a ${sch.name}.`);
                              }}
                              className="btn-primary text-xs"
                            >
                              Solicitar Unirme
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {/* ─── 0. TAB: ABOUT (DE QUÉ VA LA PÁGINA) ─── */}
          {activeTab === 'about' && (
            <div className="space-y-8 animate-fade-in">
              <div className="p-8 rounded-3xl bg-gradient-to-r from-purple-900/40 via-indigo-900/30 to-slate-900 border border-purple-500/30 relative overflow-hidden shadow-2xl">
                <div className="max-w-3xl space-y-4">
                  <span className="badge badge-purple px-3 py-1 text-xs">✨ {siteConfig.siteTagline}</span>
                  <h1 className="font-heading font-black text-3xl sm:text-4xl text-white leading-tight">
                    {siteConfig.heroTitle}
                  </h1>
                  <p className="text-gray-300 text-sm leading-relaxed">
                    {siteConfig.heroSubtitle}
                  </p>
                  {(siteConfig.instagramUrl || siteConfig.facebookUrl || siteConfig.tiktokUrl || siteConfig.youtubeUrl) && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {siteConfig.instagramUrl && <a href={siteConfig.instagramUrl} target="_blank" rel="noreferrer" className="badge badge-purple">📸 Instagram</a>}
                      {siteConfig.facebookUrl && <a href={siteConfig.facebookUrl} target="_blank" rel="noreferrer" className="badge badge-cyan">📘 Facebook</a>}
                      {siteConfig.tiktokUrl && <a href={siteConfig.tiktokUrl} target="_blank" rel="noreferrer" className="badge badge-emerald">🎵 TikTok</a>}
                      {siteConfig.youtubeUrl && <a href={siteConfig.youtubeUrl} target="_blank" rel="noreferrer" className="badge badge-amber">▶ YouTube</a>}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3 pt-2">
                    {!currentUser ? (
                      <button onClick={() => setIsAuthModalOpen(true)} className="btn-primary text-xs py-2 px-4">
                        Crear Cuenta / Iniciar Sesión
                      </button>
                    ) : (
                      <button onClick={() => navigateTo('programs')} className="btn-primary text-xs py-2 px-4">
                        Explorar Clases
                      </button>
                    )}
                    <button onClick={() => navigateTo('members_public')} className="btn-secondary text-xs py-2 px-4">
                      Ver Integrantes
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick Highlight Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => navigateTo('reservations')}
                  className="glass-panel p-5 text-left hover:scale-[1.01] transition cursor-pointer space-y-2"
                >
                  <span className="text-2xl">📅</span>
                  <h3 className="font-heading font-bold text-base text-white">Clases & Horarios</h3>
                  <p className="text-xs text-gray-400">Consulta horarios activos, profesores asignados y reserva tu plaza.</p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('socials')}
                  className="glass-panel p-5 text-left hover:scale-[1.01] transition cursor-pointer space-y-2"
                >
                  <span className="text-2xl">🎉</span>
                  <h3 className="font-heading font-bold text-base text-white">Eventos Sociales SBK</h3>
                  <p className="text-xs text-gray-400">Descubre fiestas con flyer, mira quién asiste y confirma tu plaza.</p>
                </button>
                <button
                  type="button"
                  onClick={() => (currentUser ? setActiveTab('quests') : setIsAuthModalOpen(true))}
                  className="glass-panel p-5 text-left hover:scale-[1.01] transition cursor-pointer space-y-2"
                >
                  <span className="text-2xl">🏆</span>
                  <h3 className="font-heading font-bold text-base text-white">Retos & Puntos de Ritmo</h3>
                  <p className="text-xs text-gray-400">Completa desafíos, suma puntos de ritmo y canjéalos por beneficios.</p>
                </button>
              </div>

              {/* Visible Top 3 Ranking Podium on Home */}
              <div className="glass-panel p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="font-heading font-bold text-lg text-white">🏅 Podio Top del Mes (Asistencia & Actividad)</h2>
                    <p className="text-xs text-gray-400">Asiste a clases y eventos con el QR de entrada para sumar Puntos de Ranking.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => (currentUser ? navigateTo('rankings') : setIsAuthModalOpen(true))}
                    className="btn-secondary text-xs py-1.5 px-3"
                  >
                    🏅 Ver Ranking Completo
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[...members]
                    .filter((m) => m.isPublic)
                    .sort((a, b) => (b.rankingPoints || 0) - (a.rankingPoints || 0))
                    .slice(0, 3)
                    .map((m, idx) => (
                      <div key={m.id} className="p-3.5 rounded-xl bg-gray-900 border border-purple-500/20 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-xl">{idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}</span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">{m.name}</p>
                            <p className="text-[10px] text-cyan-300">🎓 {m.danceLevel || 'Iniciación'}</p>
                          </div>
                        </div>
                        <span className="badge badge-purple text-[11px] shrink-0">🏅 {m.rankingPoints || 0} pts</span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* ─── 1. TAB: CURSOS / CLASES (UNIFICADO) ─── */}
          {activeTab === 'programs' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex bg-gray-900 p-1 rounded-2xl border border-gray-800 w-full sm:w-fit">
                <button
                  type="button"
                  onClick={() => setAcademicsSubTab('classes')}
                  className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-semibold transition ${
                    academicsSubTab === 'classes' ? 'bg-purple-600 text-white shadow' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  📅 Clases & Horarios ({sessions.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAcademicsSubTab('courses')}
                  className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-semibold transition ${
                    academicsSubTab === 'courses' ? 'bg-purple-600 text-white shadow' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  📚 Cursos & Temarios ({programs.length})
                </button>
              </div>

              {academicsSubTab === 'courses' && (
                <div className="space-y-8">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">Cursos & Temarios</h1>
                      <p className="text-gray-400 text-sm mt-1">Estructura pedagógica por niveles, vídeos y módulos guardados en Supabase.</p>
                    </div>
                    {currentUser && (currentUser.role === 'teacher' || currentUser.role === 'owner' || currentUser.role === 'superadmin') && (
                      <button
                        onClick={() => {
                          setModalType('program');
                          setIsModalOpen(true);
                        }}
                        className="btn-primary text-xs"
                      >
                        + Crear Nuevo Curso
                      </button>
                    )}
                  </div>

              {programs.length === 0 ? (
                <div className="glass-panel p-10 text-center space-y-3">
                  <span className="text-4xl">💃</span>
                  <h3 className="font-bold text-white text-lg">No hay programas registrados todavía</h3>
                  <p className="text-xs text-gray-400 max-w-md mx-auto">
                    Los programas y temarios creados en la base de datos aparecerán aquí con sus módulos y vídeos.
                  </p>
                  {currentUser && (currentUser.role === 'teacher' || currentUser.role === 'owner' || currentUser.role === 'superadmin') && (
                    <button
                      onClick={() => {
                        setModalType('program');
                        setIsModalOpen(true);
                      }}
                      className="btn-primary text-xs mt-2"
                    >
                      + Crear Primer Programa
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {programs.map((prog) => (
                    <div key={prog.id} className="glass-panel p-6 flex flex-col justify-between hover:border-purple-500/40 transition">
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="badge badge-purple">{prog.discipline}</span>
                          <span className="badge badge-cyan">{prog.level}</span>
                        </div>
                        <h3 className="font-heading font-bold text-lg text-white mb-1">{prog.name}</h3>
                        {prog.teacherNames && prog.teacherNames.length > 0 && (
                          <p className="text-[11px] text-cyan-300 font-semibold mb-2">
                            👨‍🏫 {prog.teacherNames.join(' & ')}
                          </p>
                        )}
                        <p className="text-xs text-gray-400 mb-4 line-clamp-2 leading-relaxed">{prog.description}</p>
                        <div className="space-y-1.5 pt-3 border-t border-gray-800">
                          <span className="text-[11px] font-semibold text-purple-300 block">
                            📚 {prog.modules.length} Módulos Técnicos:
                          </span>
                          {prog.modules.slice(0, 3).map((m) => (
                            <div key={m.id} className="text-[11px] text-gray-300 flex items-center justify-between">
                              <span className="truncate">{m.title}</span>
                              <span className="text-purple-400 text-[10px]">▶ Vídeo</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="pt-4 mt-4 border-t border-gray-800 flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-xs text-amber-400 font-semibold">+{prog.xpPoints} Pts XP</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingProgram(prog)}
                            className="btn-primary text-xs py-1 px-2.5"
                          >
                            📖 Ver Temario
                          </button>
                          {canEditProgram(prog) && (
                            <>
                              <button
                                onClick={() => handleOpenProgramEditor(prog)}
                                className="btn-secondary text-xs py-1 px-2.5"
                              >
                                ✏️ Editar
                              </button>
                              <button
                                onClick={async () => {
                                  if (!confirm(`¿Eliminar el curso "${prog.name}"?`)) return;
                                  try {
                                    await dbService.deleteProgram(prog.id);
                                    setPrograms((prev) => prev.filter((p) => p.id !== prog.id));
                                    setToastMessage(`🗑️ Curso "${prog.name}" eliminado.`);
                                  } catch (err: any) {
                                    setToastMessage(`❌ ${err.message}`);
                                  }
                                }}
                                className="px-2.5 py-1 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 text-xs font-semibold transition"
                              >
                                🗑️
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
                </div>
              )}
            </div>
          )}

          {/* ─── 2. TAB: DASHBOARD ─── */}
          {activeTab === 'dashboard' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">📊 Balances & Panel de Dirección</h1>
                <p className="text-gray-400 text-sm mt-1">Métricas y balances reales calculados directamente de la base de datos.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                <StatCard title="Alumnos Activos" value={activeStudentsCount} subtitle="En base de datos" icon="👥" trend="Registrados" trendUp={true} />
                <StatCard title="Ocupación de Aforos" value={`${occupancyRate}%`} subtitle={`${totalSessionsConfirmed} de ${totalSessionsCapacity} plazas`} icon="📊" trend="Tiempo Real" trendUp={true} />
                <StatCard title="Equipo & Profesores" value={staffMembersCount} subtitle="Gestión y docentes" icon="🕺" trend="Personal" trendUp={true} />
                <StatCard title="Sesiones Programadas" value={sessions.length} subtitle="En calendario activo" icon="📅" trend="Semanales" trendUp={true} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="glass-panel p-5 space-y-2">
                  <p className="text-xs font-bold text-purple-300 uppercase tracking-wider">💃 Balance de Clases</p>
                  <p className="text-2xl font-extrabold text-white">{totalSessionsConfirmed} <span className="text-xs font-normal text-gray-400">/ {totalSessionsCapacity} plazas</span></p>
                  <p className="text-xs text-gray-400">
                    Lista de espera: <strong className="text-amber-300">{sessions.reduce((acc, s) => acc + (s.waitlist || 0), 0)}</strong> · Escuelas: <strong className="text-cyan-300">{schools.length}</strong>
                  </p>
                </div>
                <div className="glass-panel p-5 space-y-2">
                  <p className="text-xs font-bold text-emerald-300 uppercase tracking-wider">🎉 Balance de Eventos Sociales</p>
                  <p className="text-2xl font-extrabold text-white">{socialEvents.length} <span className="text-xs font-normal text-gray-400">eventos activos</span></p>
                  <p className="text-xs text-gray-400">
                    Total confirmados/probables: <strong className="text-emerald-300">{socialEvents.reduce((acc, ev) => acc + (ev.attendees?.length || 0), 0)}</strong>
                  </p>
                </div>
                <div className="glass-panel p-5 space-y-2">
                  <p className="text-xs font-bold text-amber-300 uppercase tracking-wider">🏆 Balance de Retos & Puntos</p>
                  <p className="text-2xl font-extrabold text-white">{quests.length} <span className="text-xs font-normal text-gray-400">retos publicados</span></p>
                  <p className="text-xs text-gray-400">
                    Puntos de Ritmo en circulación: <strong className="text-amber-300">{members.reduce((acc, m) => acc + (m.ritmoPoints || 0), 0)} pts</strong>
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ─── 3. SUB-SECCIÓN: CLASES & HORARIOS (DENTRO DE CURSOS / CLASES) ─── */}
          {activeTab === 'programs' && academicsSubTab === 'classes' && (
            <div className="space-y-8 animate-fade-in">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">Clases & Horarios</h1>
                  <p className="text-gray-400 text-sm mt-1">Inscríbete y registra tu entrada con el QR de clase para sumar Puntos de Ranking.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => (currentUser ? setIsCheckinModalOpen(true) : setIsAuthModalOpen(true))}
                    className="btn-secondary text-xs"
                  >
                    📲 Fichar Entrada QR
                  </button>
                  <button
                    type="button"
                    onClick={() => (currentUser ? navigateTo('rankings') : setIsAuthModalOpen(true))}
                    className="btn-secondary text-xs"
                  >
                    🏅 Ver Ranking
                  </button>
                  {currentUser && (currentUser.role === 'teacher' || currentUser.role === 'owner' || currentUser.role === 'reception' || currentUser.role === 'superadmin') && (
                    <button
                      onClick={() => {
                        setModalType('session');
                        setIsModalOpen(true);
                      }}
                      className="btn-primary text-xs"
                    >
                      + Programar Nueva Clase
                    </button>
                  )}
                </div>
              </div>

              {sessions.length === 0 ? (
                <div className="glass-panel p-10 text-center space-y-3">
                  <span className="text-4xl">📅</span>
                  <h3 className="font-bold text-white text-lg">No hay clases ni sesiones programadas</h3>
                  <p className="text-xs text-gray-400 max-w-md mx-auto">
                    Programa una clase para abrir reservas de aforo y listas de espera.
                  </p>
                  {currentUser && (currentUser.role === 'teacher' || currentUser.role === 'owner' || currentUser.role === 'reception' || currentUser.role === 'superadmin') && (
                    <button
                      onClick={() => {
                        setModalType('session');
                        setIsModalOpen(true);
                      }}
                      className="btn-primary text-xs mt-2"
                    >
                      + Programar Primera Clase
                    </button>
                  )}
                </div>
              ) : (
                <div className="glass-panel p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <h2 className="font-heading font-bold text-lg text-white">Listado de Sesiones Activas</h2>
                    {schools.length > 0 && (
                      <select
                        value={filterSchoolId}
                        onChange={(e) => setFilterSchoolId(e.target.value)}
                        className="form-input text-xs sm:w-56 py-1.5"
                      >
                        <option value="all">Todas las Escuelas</option>
                        {schools.map((sch) => (
                          <option key={sch.id} value={sch.id}>{sch.name}</option>
                        ))}
                      </select>
                    )}
                  </div>
                  <div className="space-y-4">
                    {sessions
                      .filter((s) => filterSchoolId === 'all' || s.schoolId === filterSchoolId)
                      .map((sess) => {
                      const isExpanded = expandedSessionId === sess.id;
                      const canPassAttendance =
                        currentUser &&
                        (currentUser.role === 'superadmin' ||
                          currentUser.role === 'owner' ||
                          currentUser.role === 'admin' ||
                          currentUser.role === 'reception' ||
                          canEditSession(sess));
                      const enrolled = sess.enrolledStudents || [];
                      const myEnrollment = currentUser?.id
                        ? enrolled.find((stu) => stu.userId === currentUser.id)
                        : undefined;
                      const canSeeList = Boolean(canPassAttendance || sess.isListPublic !== false);
                      return (
                        <div key={sess.id} className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-3">
                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap mb-1">
                                <span className="badge badge-purple">{sess.time}</span>
                                {sess.schoolName && <span className="badge badge-cyan">🏛️ {sess.schoolName}</span>}
                                <span className="text-xs text-gray-400">Aforo: {sess.capacity} plazas</span>
                                {sess.waitlist > 0 && <span className="badge badge-amber">Lista de espera: {sess.waitlist}</span>}
                                {currentUser?.role === 'student' && (
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                    myEnrollment
                                      ? myEnrollment.status === 'waitlist'
                                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                      : 'bg-gray-800 text-gray-400 border border-gray-700'
                                  }`}>
                                    {myEnrollment
                                      ? myEnrollment.status === 'waitlist'
                                        ? '⏳ En espera'
                                        : '✅ Inscrito'
                                      : 'No inscrito'}
                                  </span>
                                )}
                                {sess.isListPublic === false && (
                                  <span className="text-[10px] px-2 py-0.5 rounded-md bg-gray-800 text-gray-400">🔒 Lista privada</span>
                                )}
                              </div>
                              <h3 className="font-bold text-white text-base">{sess.name}</h3>
                              {sess.teacherNames && sess.teacherNames.length > 0 && (
                                <p className="text-[11px] text-cyan-300 font-semibold mt-0.5">
                                  👨‍🏫 {sess.teacherNames.join(' & ')}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs text-gray-300 mr-1">
                                Inscritos: <strong className="text-emerald-400">{sess.confirmed}</strong>
                              </span>

                              {(!currentUser || currentUser.role === 'student') ? (
                                <button
                                  type="button"
                                  disabled={!!reservingSessionIds[sess.id]}
                                  onClick={() => handleReserve(sess.id)}
                                  className={myEnrollment
                                    ? 'px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 disabled:opacity-50 border border-rose-500/30 text-rose-300 text-xs font-semibold transition'
                                    : 'btn-primary text-xs disabled:opacity-50'}
                                >
                                  {reservingSessionIds[sess.id]
                                    ? '⏳ Procesando...'
                                    : myEnrollment
                                    ? 'Desinscribirse'
                                    : 'Inscribirse'}
                                </button>
                              ) : (
                                <span className="text-[11px] px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-gray-400">
                                  Inscripción solo alumnos
                                </span>
                              )}

                              {canPassAttendance && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setQrDoorModal({
                                      title: `QR Entrada: ${sess.name}`,
                                      code: sess.checkinCode || `CL-${sess.id.slice(0, 6).toUpperCase()}`,
                                    })
                                  }
                                  className="btn-secondary text-xs py-1 px-2.5"
                                >
                                  📱 QR Puerta
                                </button>
                              )}

                              {canSeeList && (
                                <button
                                  type="button"
                                  onClick={() => setExpandedSessionId(isExpanded ? null : sess.id)}
                                  className="btn-secondary text-xs py-1 px-2.5"
                                >
                                  📋 Lista ({enrolled.length})
                                </button>
                              )}

                              {canEditSession(sess) && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingSessionId(sess.id);
                                      setNewSessionName(sess.name);
                                      setNewSessionTime(sess.time);
                                      setNewSessionCapacity(sess.capacity);
                                      setNewSessionSchoolId(sess.schoolId || '');
                                      setNewSessionListPublic(sess.isListPublic !== false);
                                      setNewSessionTeacher1(sess.teacherIds?.[0] || '');
                                      setNewSessionTeacher2(sess.teacherIds?.[1] || '');
                                      setModalType('session');
                                      setIsModalOpen(true);
                                    }}
                                    className="btn-secondary text-xs py-1 px-2.5"
                                  >
                                    ✏️
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (!confirm(`¿Eliminar la clase "${sess.name}"?`)) return;
                                      try {
                                        await dbService.deleteSession(sess.id);
                                        setSessions((prev) => prev.filter((s) => s.id !== sess.id));
                                        setToastMessage(`🗑️ Clase "${sess.name}" eliminada.`);
                                      } catch (err: any) {
                                        setToastMessage(`❌ ${err.message}`);
                                      }
                                    }}
                                    className="px-2.5 py-1 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 text-xs font-semibold transition"
                                  >
                                    🗑️
                                  </button>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Enrolled Students & Attendance List */}
                          {isExpanded && canSeeList && (
                            <div className="pt-3 border-t border-gray-800 space-y-2.5">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <p className="text-xs font-semibold text-purple-300">
                                  {canPassAttendance ? '📋 Alumnos inscritos — Tomar Lista:' : '📋 Alumnos inscritos en esta clase:'}
                                </p>
                                {canPassAttendance && (
                                  <div className="flex items-center gap-2">
                                    <label className="text-[11px] text-gray-400 font-semibold">Fecha de clase:</label>
                                    <input
                                      type="date"
                                      value={attendanceDate}
                                      onChange={(e) => setAttendanceDate(e.target.value)}
                                      className="form-input text-xs py-1 px-2 w-auto"
                                    />
                                  </div>
                                )}
                              </div>
                              {enrolled.length === 0 ? (
                                <p className="text-xs text-gray-500 italic">Aún no hay alumnos inscritos en esta clase.</p>
                              ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                  {enrolled.map((stu) => {
                                    const todayIso = new Date().toISOString().split('T')[0];
                                    const dayStatus =
                                      sess.attendanceByDate?.[attendanceDate]?.[stu.userId] ||
                                      (attendanceDate === todayIso ? stu.attendance : 'pending');
                                    return (
                                    <div
                                      key={stu.reservationId}
                                      className="p-3 rounded-xl bg-gray-950 border border-gray-800 flex flex-col gap-2"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <p className="text-xs sm:text-sm font-bold text-white break-words">{stu.name}</p>
                                        <span className="text-[10px] text-gray-400 shrink-0">
                                          {stu.danceRole === 'leader' ? 'Leader' : stu.danceRole === 'follower' ? 'Follower' : 'Ambos'} • {stu.status === 'waitlist' ? 'Espera' : 'Confirmado'}
                                        </span>
                                      </div>
                                      {canPassAttendance && (
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            const res = await dbService.markAttendance(sess.id, stu.userId, 'present', attendanceDate);
                                            setSessions((prev) =>
                                              prev.map((s) =>
                                                s.id === sess.id
                                                  ? {
                                                      ...s,
                                                      attendanceByDate: res.attendanceByDate || s.attendanceByDate,
                                                      enrolledStudents: (s.enrolledStudents || []).map((x) =>
                                                        x.userId === stu.userId && attendanceDate === todayIso ? { ...x, attendance: 'present' } : x
                                                      ),
                                                    }
                                                  : s
                                              )
                                            );
                                            if (res.rewardRes) {
                                              dbService.getQuests().then(setQuests).catch(() => {});
                                              fetchMembersFromDB();
                                            }
                                            const qText = res.rewardRes?.completedQuests?.length
                                              ? ` · 🏆 Reto completado: ${res.rewardRes.completedQuests.join(', ')}`
                                              : '';
                                            const ptsText = res.rewardRes?.pointsAdded > 0 ? ` (+${res.rewardRes.pointsAdded} pts Ranking)` : '';
                                            setToastMessage(`✅ ${stu.name} PRESENTE (${attendanceDate})${ptsText}${qText}.`);
                                          }}
                                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ${
                                            dayStatus === 'present'
                                              ? 'bg-emerald-600 text-white border-emerald-400'
                                              : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                                          }`}
                                        >
                                          ✅ Presente
                                        </button>
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            const res = await dbService.markAttendance(sess.id, stu.userId, 'absent', attendanceDate);
                                            setSessions((prev) =>
                                              prev.map((s) =>
                                                s.id === sess.id
                                                  ? {
                                                      ...s,
                                                      attendanceByDate: res.attendanceByDate || s.attendanceByDate,
                                                      enrolledStudents: (s.enrolledStudents || []).map((x) =>
                                                        x.userId === stu.userId && attendanceDate === todayIso ? { ...x, attendance: 'absent' } : x
                                                      ),
                                                    }
                                                  : s
                                              )
                                            );
                                            setToastMessage(`❌ ${stu.name} marcado como AUSENTE (${attendanceDate}).`);
                                          }}
                                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ${
                                            dayStatus === 'absent'
                                              ? 'bg-rose-600 text-white border-rose-400'
                                              : 'bg-rose-500/10 text-rose-300 border-rose-500/30 hover:bg-rose-500/25'
                                          }`}
                                        >
                                          ❌ Falta
                                        </button>
                                        {currentUser && (currentUser.role === 'teacher' || currentUser.role === 'superadmin') && (
                                          <select
                                            value={members.find((m) => m.id === stu.userId)?.danceLevel || 'Iniciación'}
                                            onChange={async (e) => {
                                              const lvl = e.target.value as any;
                                              await dbService.setStudentDanceLevel({
                                                studentUserId: stu.userId,
                                                danceLevel: lvl,
                                                teacherName: currentUser.name,
                                              });
                                              setMembers((prev) =>
                                                prev.map((m) => (m.id === stu.userId ? { ...m, danceLevel: lvl } : m))
                                              );
                                              setToastMessage(`🎓 Nivel de ${stu.name} actualizado a ${lvl}.`);
                                            }}
                                            title="Subir / cambiar nivel técnico del alumno"
                                            className="form-input text-[10px] py-1 px-1.5 w-28"
                                          >
                                            <option value="Iniciación">Iniciación</option>
                                            <option value="Intermedio">Intermedio</option>
                                            <option value="Avanzado">Avanzado</option>
                                            <option value="Master">Master</option>
                                          </select>
                                        )}
                                      </div>
                                      )}
                                    </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ─── 4. TAB: ASISTENCIA ─── */}
          {activeTab === 'attendance' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">Recepción & Check-In QR</h1>
                <p className="text-gray-400 text-sm mt-1">Pase de lista y registro de asistencia en la base de datos.</p>
              </div>

              <div className="glass-panel p-6 space-y-4">
                <h2 className="font-heading font-bold text-lg text-white">Escáner de Código QR de Alumnos</h2>
                <p className="text-xs text-gray-400">
                  Permite a recepción o al profesor validar la entrada del alumno y guardar el check-in en la BD.
                </p>
                <button
                  onClick={() => {
                    if (requireAuth()) {
                      setIsCheckinModalOpen(true);
                    }
                  }}
                  className="btn-primary text-xs"
                >
                  📲 Fichar Entrada con Código QR
                </button>
              </div>
            </div>
          )}

          {/* ─── 5. TAB: PAGOS ─── */}
          {activeTab === 'payments' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">Pagos & Finanzas</h1>
                <p className="text-gray-400 text-sm mt-1">Control de bonos, suscripciones y estados de cuenta.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="glass-panel p-6 space-y-3">
                  <span className="badge badge-emerald">Bono 10 Clases</span>
                  <h3 className="font-bold text-xl text-white">Salsa & Bachata Pack</h3>
                  <p className="text-3xl font-extrabold text-white">90 €</p>
                  <p className="text-xs text-gray-400">Válido para 10 sesiones en la escuela.</p>
                </div>
              </div>
            </div>
          )}

          {/* ─── 6. TAB: RETOS, PUNTOS DE RITMO & CANJES ─── */}
          {activeTab === 'quests' && (
            <div className="space-y-8 animate-fade-in">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">Retos, Puntos de Ritmo & Canjes</h1>
                  <p className="text-gray-400 text-sm mt-1">
                    Cumple retos en clases, temarios o eventos sociales y canjea tus Puntos de Ritmo por premios reales.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {currentUser && (
                    <span className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold">
                      ⚡ Tu Saldo: {currentUser.ritmoPoints || 0} Puntos de Ritmo
                    </span>
                  )}
                  {currentUser && (currentUser.role === 'teacher' || currentUser.role === 'owner' || currentUser.role === 'superadmin') && (
                    <button
                      onClick={() => {
                        setModalType('quest');
                        setIsModalOpen(true);
                      }}
                      className="btn-primary text-xs"
                    >
                      + Crear Reto
                    </button>
                  )}
                </div>
              </div>

              {quests.length === 0 ? (
                <div className="glass-panel p-10 text-center space-y-3">
                  <span className="text-4xl">🏆</span>
                  <h3 className="font-bold text-white text-lg">No hay retos activos todavía</h3>
                  <p className="text-xs text-gray-400 max-w-md mx-auto">
                    Los profesores y escuelas pueden crear retos vinculados a clases, temarios o eventos sociales.
                  </p>
                </div>
              ) : (
                <div className="glass-panel p-6 space-y-4">
                  {quests.map((q) => {
                    const isSubmittedByMe = currentUser?.id ? (q.submittedByUserIds || []).includes(currentUser.id) : false;
                    const isApprovedForMe = currentUser?.id ? (q.approvedUserIds || []).includes(currentUser.id) : false;
                    return (
                      <div key={q.id} className="p-4 rounded-xl bg-gray-900/80 border border-gray-800 space-y-3">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span className="badge badge-cyan">{q.program}</span>
                              {q.linkedName && <span className="badge badge-purple">🔗 {q.linkedName}</span>}
                              {(q.rewardType === 'points' || q.rewardType === 'both' || !q.rewardType) && (
                                <span className="text-xs text-amber-400 font-semibold">⚡ +{q.points} Puntos de Ritmo</span>
                              )}
                              {q.benefitText && (
                                <span className="badge badge-emerald">🎁 {q.benefitText}</span>
                              )}
                              {q.streakTarget && q.streakTarget > 0 && (
                                <span className="badge badge-amber">
                                  🔥 Racha: {currentUser?.id ? (q.streakProgress?.[currentUser.id]?.length || 0) : 0}/{q.streakTarget}{' '}
                                  ({q.streakScope === 'classes' ? 'Clases' : q.streakScope === 'socials' ? 'Sociales' : 'Clases/Sociales'})
                                </span>
                              )}
                            </div>
                            <h3 className="font-semibold text-white text-base">{q.title}</h3>
                            <p className="text-xs text-gray-400">Publicado por: {q.teacher}</p>
                          </div>

                          <div className="flex items-center gap-2 flex-wrap">
                            {currentUser?.role === 'student' && (
                              isApprovedForMe ? (
                                <span className="badge badge-emerald">✅ Completado y Aprobado</span>
                              ) : isSubmittedByMe ? (
                                <span className="badge badge-amber">⏳ Pendiente de aprobación</span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (!currentUser.id) return;
                                    const updatedSubs = await dbService.submitQuest(q.id, currentUser.id);
                                    setQuests((prev) => prev.map((x) => (x.id === q.id ? { ...x, submittedByUserIds: updatedSubs } : x)));
                                    setToastMessage('📩 ¡Reto enviado para revisión!');
                                  }}
                                  className="btn-primary text-xs"
                                >
                                  ✅ Marcar Completado
                                </button>
                              )
                            )}

                            {currentUser && (currentUser.role === 'teacher' || currentUser.role === 'owner' || currentUser.role === 'superadmin') && (
                              <>
                                {currentUser.role === 'superadmin' && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (!confirm(`¿Eliminar reto "${q.title}"?`)) return;
                                      await dbService.deleteQuest(q.id);
                                      setQuests((prev) => prev.filter((x) => x.id !== q.id));
                                      setToastMessage('🗑️ Reto eliminado.');
                                    }}
                                    className="px-2 py-1 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold"
                                  >
                                    🗑️
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>

                        {/* Entregas pendientes para aprobar por profesor/escuela/superadmin */}
                        {currentUser && (currentUser.role === 'teacher' || currentUser.role === 'owner' || currentUser.role === 'superadmin') && (q.submittedByUserIds || []).length > 0 && (
                          <div className="pt-2 border-t border-gray-800 space-y-1.5">
                            <p className="text-[11px] font-semibold text-purple-300">Alumnos que completaron este reto:</p>
                            <div className="flex flex-wrap gap-2">
                              {(q.submittedByUserIds || []).map((stuId) => {
                                const stu = members.find((m) => m.id === stuId);
                                const alreadyApproved = (q.approvedUserIds || []).includes(stuId);
                                return (
                                  <div key={stuId} className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-gray-950 border border-gray-800 text-xs">
                                    <span className="text-white">{stu?.name || 'Alumno'}</span>
                                    {alreadyApproved ? (
                                      <span className="text-emerald-400 font-bold">✅ Aprobado</span>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          await dbService.approveQuest(q.id, stuId);
                                          setQuests((prev) =>
                                            prev.map((x) =>
                                              x.id === q.id
                                                ? { ...x, approvedUserIds: [...(x.approvedUserIds || []), stuId] }
                                                : x
                                            )
                                          );
                                          setMembers((prev) =>
                                            prev.map((m) =>
                                              m.id === stuId ? { ...m, ritmoPoints: (m.ritmoPoints || 0) + q.points } : m
                                            )
                                          );
                                          setToastMessage(`🎉 ¡Aprobado para ${stu?.name || 'Alumno'} (+${q.points} Puntos de Ritmo)!`);
                                        }}
                                        className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold hover:bg-emerald-500"
                                      >
                                        Aprobar (+{q.points} pts)
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ── CATÁLOGO DE CANJES (PUNTOS DE RITMO) ── */}
              <div className="glass-panel p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="font-heading font-bold text-lg text-white">🎁 Canjear Puntos de Ritmo</h2>
                    <p className="text-xs text-gray-400">Premios y beneficios disponibles configurados por Escuelas y SuperAdmin.</p>
                  </div>
                </div>

                {currentUser && (currentUser.role === 'superadmin' || currentUser.role === 'owner') && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!newRewardTitle.trim()) return;
                      const created = await dbService.createReward({
                        title: newRewardTitle,
                        description: newRewardDesc,
                        costPoints: Number(newRewardCost) || 50,
                        schoolId: myOwnedSchool?.id || '',
                        schoolName: myOwnedSchool?.name || siteConfig.siteName,
                        userId: currentUser.id,
                      });
                      setRewards((prev) => [created, ...prev]);
                      setNewRewardTitle('');
                      setNewRewardDesc('');
                      setToastMessage(`🎁 Premio "${created.title}" añadido al catálogo.`);
                    }}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-2 bg-gray-900 p-3 rounded-xl border border-gray-800"
                  >
                    <input type="text" placeholder="Premio (Ej: 1 Clase Gratis)" value={newRewardTitle} onChange={(e) => setNewRewardTitle(e.target.value)} className="form-input text-xs" required />
                    <input type="text" placeholder="Descripción breve" value={newRewardDesc} onChange={(e) => setNewRewardDesc(e.target.value)} className="form-input text-xs" />
                    <input type="number" min={5} placeholder="Coste en Puntos" value={newRewardCost} onChange={(e) => setNewRewardCost(Number(e.target.value))} className="form-input text-xs" required />
                    <button type="submit" className="btn-primary text-xs justify-center">+ Añadir Premio</button>
                  </form>
                )}

                {rewards.length === 0 ? (
                  <p className="text-xs text-gray-500">No hay premios configurados en el catálogo todavía.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {rewards.map((rw) => (
                      <div key={rw.id} className="p-4 rounded-xl bg-gray-900 border border-gray-800 flex flex-col justify-between space-y-3">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="badge badge-amber">⚡ {rw.costPoints} Puntos</span>
                            <span className="text-[10px] text-gray-400">{rw.schoolName}</span>
                          </div>
                          <h3 className="font-bold text-white text-sm">{rw.title}</h3>
                          {rw.description && <p className="text-xs text-gray-400 mt-1">{rw.description}</p>}
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-800">
                          <button
                            type="button"
                            onClick={async () => {
                              if (!requireAuth() || !currentUser?.id) return;
                              try {
                                const res = await dbService.redeemReward(rw.id, currentUser.id, currentUser.name);
                                setCurrentUser((prev) => (prev ? { ...prev, ritmoPoints: res.remainingPoints } : prev));
                                setMembers((prev) =>
                                  prev.map((m) => (m.id === currentUser.id ? { ...m, ritmoPoints: res.remainingPoints } : m))
                                );
                                setRewards((prev) =>
                                  prev.map((item) => (item.id === rw.id ? { ...item, redeemedBy: res.redeemedBy } : item))
                                );
                                setToastMessage(`🎉 ¡Has canjeado "${rw.title}"! Te quedan ${res.remainingPoints} Puntos de Ritmo.`);
                              } catch (err: any) {
                                setToastMessage(`❌ ${err.message}`);
                              }
                            }}
                            className="btn-primary text-xs py-1 px-3 flex-1 justify-center"
                          >
                            🎁 Canjear
                          </button>
                          {currentUser && (currentUser.role === 'superadmin' || currentUser.role === 'owner') && (
                            <button
                              type="button"
                              onClick={async () => {
                                await dbService.deleteReward(rw.id);
                                setRewards((prev) => prev.filter((x) => x.id !== rw.id));
                              }}
                              className="px-2 py-1 rounded-lg bg-rose-500/15 text-rose-300 text-xs"
                            >
                              🗑️
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ─── 7. TAB: COMUNIDAD UNIFICADA (MURO, INTEGRANTES, CUMPLEAÑOS, RANKINGS) ─── */}
          {activeTab === 'community' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex bg-gray-900 p-1 rounded-2xl border border-gray-800 overflow-x-auto no-scrollbar w-full sm:w-fit">
                <button
                  type="button"
                  onClick={() => setCommunitySubTab('feed')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition shrink-0 ${
                    communitySubTab === 'feed' ? 'bg-purple-600 text-white shadow' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  💬 Muro Social
                </button>
                <button
                  type="button"
                  onClick={() => setCommunitySubTab('members')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition shrink-0 ${
                    communitySubTab === 'members' ? 'bg-purple-600 text-white shadow' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  👥 Integrantes ({members.filter((m) => m.isPublic).length})
                </button>
                {currentUser && (
                  <>
                    <button
                      type="button"
                      onClick={() => setCommunitySubTab('birthdays')}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition shrink-0 ${
                        communitySubTab === 'birthdays' ? 'bg-purple-600 text-white shadow' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      🎂 Cumpleaños
                    </button>
                    <button
                      type="button"
                      onClick={() => setCommunitySubTab('rankings')}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition shrink-0 ${
                        communitySubTab === 'rankings' ? 'bg-purple-600 text-white shadow' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      🏅 Rankings
                    </button>
                  </>
                )}
              </div>

              {communitySubTab === 'feed' && (
                <div className="space-y-8">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">Comunidad & Muro Social</h1>
                  <p className="text-gray-400 text-sm mt-1">Interacción entre alumnos y profesores con almacenamiento en Supabase.</p>
                </div>
                <button
                  onClick={() => {
                    if (requireAuth()) {
                      setModalType('post');
                      setIsModalOpen(true);
                    }
                  }}
                  className="btn-primary text-xs"
                >
                  + Publicar
                </button>
              </div>

              {communityPosts.length === 0 ? (
                <div className="glass-panel p-10 text-center space-y-3">
                  <span className="text-4xl">💬</span>
                  <h3 className="font-bold text-white text-lg">El muro de la comunidad está vacío</h3>
                  <p className="text-xs text-gray-400 max-w-md mx-auto">
                    ¡Sé el primero en compartir un mensaje, felicitar a tus compañeros o avisar sobre eventos!
                  </p>
                  <button
                    onClick={() => {
                      if (requireAuth()) {
                        setModalType('post');
                        setIsModalOpen(true);
                      }
                    }}
                    className="btn-primary text-xs mt-2"
                  >
                    + Crear Primera Publicación
                  </button>
                </div>
              ) : (
                <div className="glass-panel p-6 space-y-4">
                  {communityPosts.map((post) => (
                    <div key={post.id} className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-purple-600 text-white font-bold flex items-center justify-center text-xs overflow-hidden shrink-0">
                            {post.avatarUrl ? (
                              <img src={post.avatarUrl} alt={post.user} className="w-full h-full object-cover" />
                            ) : (
                              post.user.charAt(0)
                            )}
                          </div>
                          <span className="font-semibold text-white text-sm">{post.user}</span>
                          <span className="badge badge-purple">{post.role}</span>
                        </div>
                        <span className="text-xs text-gray-500">{post.time}</span>
                      </div>
                      <p className="text-sm text-gray-300 leading-relaxed">{post.content}</p>
                      <div className="pt-2 flex items-center justify-between gap-2 border-t border-gray-800/70">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!requireAuth()) return;
                            const updatedLikes = await dbService.reactToPost(post.id);
                            if (updatedLikes !== null) {
                              setCommunityPosts((prev) =>
                                prev.map((p) => (p.id === post.id ? { ...p, likes: updatedLikes } : p))
                              );
                              setToastMessage('🔥 ¡Reacción enviada!');
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-purple-500/10 hover:bg-purple-500/25 border border-purple-500/30 text-xs font-semibold text-purple-200 transition"
                        >
                          <span>🔥 👏</span>
                          <span>{post.likes || 0}</span>
                        </button>

                        {currentUser?.role === 'superadmin' && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPostId(post.id);
                                setNewPostContent(post.content);
                                setModalType('post');
                                setIsModalOpen(true);
                              }}
                              className="btn-secondary text-[11px] py-1 px-2"
                            >
                              ✏️
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!confirm('¿Eliminar esta publicación?')) return;
                                await dbService.deleteCommunityPost(post.id);
                                setCommunityPosts((prev) => prev.filter((p) => p.id !== post.id));
                                setToastMessage('🗑️ Publicación eliminada.');
                              }}
                              className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 text-[11px] font-semibold transition"
                            >
                              🗑️
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
                </div>
              )}
            </div>
          )}

          {/* ─── 8. TAB: MIEMBROS & EQUIPOS (SOLO SUPERADMIN) ─── */}
          {activeTab === 'invitations' && currentUser?.role === 'superadmin' && (
            <div className="space-y-8 animate-fade-in">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">Miembros & Equipo de la Escuela</h1>
                  <p className="text-gray-400 text-sm mt-1">Gestión de usuarios y asignación de roles en la base de datos.</p>
                </div>
                <button
                  onClick={() => {
                    if (requireAuth()) {
                      setModalType('member');
                      setIsModalOpen(true);
                    }
                  }}
                  className="btn-primary text-xs"
                >
                  + Crear / Invitar Miembro
                </button>
              </div>

              {members.length === 0 ? (
                <div className="glass-panel p-10 text-center space-y-3">
                  <span className="text-4xl">👥</span>
                  <h3 className="font-bold text-white text-lg">No hay miembros registrados todavía</h3>
                  <p className="text-xs text-gray-400 max-w-md mx-auto">
                    Crea usuarios directamente en la base de datos o envíales una invitación formal.
                  </p>
                  <button
                    onClick={() => {
                      if (requireAuth()) {
                        setModalType('member');
                        setIsModalOpen(true);
                      }
                    }}
                    className="btn-primary text-xs mt-2"
                  >
                    + Crear Primer Usuario en BD
                  </button>
                </div>
              ) : (
                <div className="glass-panel p-6">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-gray-800 text-gray-400">
                          <th className="pb-3 font-semibold">Nombre</th>
                          <th className="pb-3 font-semibold">Email</th>
                          <th className="pb-3 font-semibold">Rol Asignado</th>
                          <th className="pb-3 font-semibold">Estado</th>
                          <th className="pb-3 font-semibold text-right">Acciones de Control</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-800">
                        {members.map((m) => (
                          <tr key={m.id} className="hover:bg-white/5 transition">
                            <td className="py-3 font-semibold text-white flex items-center gap-2">
                              <span className="text-xl">{m.avatar || '👤'}</span>
                              <span>{m.name}</span>
                            </td>
                            <td className="py-3 text-gray-300">{m.email}</td>
                            <td className="py-3">
                              <select
                                value={m.role}
                                onChange={async (e) => {
                                  const newRole = e.target.value;
                                  try {
                                    await dbService.updateMemberRole(m.id, newRole);
                                    setMembers((prev) =>
                                      prev.map((item) => (item.id === m.id ? { ...item, role: newRole } : item))
                                    );
                                    setToastMessage(`👑 Rol de ${m.name} actualizado con éxito a ${newRole.toUpperCase()}.`);
                                  } catch (err: any) {
                                    setErrorMessage(err.message || 'Error al actualizar el rol.');
                                  }
                                }}
                                className="form-input text-xs py-1 px-2 font-semibold border-purple-500/30 cursor-pointer"
                              >
                                {currentUser?.role === 'superadmin' && <option value="superadmin">👑 SUPERADMIN</option>}
                                <option value="owner">🏛️ DIRECTOR</option>
                                <option value="admin">⚙️ ADMINISTRADOR</option>
                                <option value="teacher">🕺 PROFESOR</option>
                                <option value="reception">📋 RECEPCIÓN</option>
                                <option value="student">💃 ALUMNO</option>
                              </select>
                            </td>
                            <td className="py-3">
                              <button
                                onClick={async () => {
                                  const isCurrentlyActive = m.status.includes('Activo');
                                  const newActive = !isCurrentlyActive;
                                  await dbService.updateMemberStatus(m.id, newActive);
                                  setMembers((prev) =>
                                    prev.map((item) =>
                                      item.id === m.id ? { ...item, status: newActive ? 'Activo' : 'Inactivo' } : item
                                    )
                                  );
                                  setToastMessage(`Estado de ${m.name} actualizado a ${newActive ? 'Activo' : 'Inactivo'} en la BD.`);
                                }}
                                className={`badge cursor-pointer transition hover:scale-105 ${
                                  m.status.includes('Activo') ? 'badge-emerald' : 'badge-amber'
                                }`}
                              >
                                {m.status} 🔄
                              </button>
                            </td>
                            <td className="py-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {currentUser?.role === 'superadmin' && (
                                  <button
                                    onClick={() => handleOpenEditMemberModal(m)}
                                    className="px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-[11px] font-bold hover:bg-indigo-500/30 transition flex items-center gap-1 cursor-pointer"
                                    title="Editar datos del usuario (Solo SuperAdmin)"
                                  >
                                    ✏️ Editar
                                  </button>
                                )}
                                <button
                                  onClick={() => {
                                    setSecurityConfirmModal({
                                      isOpen: true,
                                      title: `⚠️ ELIMINAR CUENTA DE ${m.name.toUpperCase()}`,
                                      message: `Acción destructiva e irreversible. Esta cuenta será completamente eliminada de la base de datos. Para confirmar la eliminación, escribe la palabra "ELIMINAR" abajo:`,
                                      requiredWord: 'ELIMINAR',
                                      typedWord: '',
                                      actionType: 'delete',
                                      targetMemberId: m.id,
                                    });
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] font-bold hover:bg-rose-500/30 transition cursor-pointer"
                                >
                                  🗑️ Eliminar
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ─── 9. TAB: DIRECTORIO INTEGRANTES (PÚBLICO Y FILTRABLE) ─── */}
          {activeTab === 'community' && communitySubTab === 'members' && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">Integrantes de la Comunidad</h1>
                <p className="text-gray-400 text-sm mt-1">Directorio de profesores, alumnos y equipo con filtros en tiempo real.</p>
              </div>

              {/* Filters & Search Header */}
              <div className="glass-panel p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-slate-950/80">
                <div className="flex-1">
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="🔍 Buscar integrante por nombre, correo o disciplina..."
                    className="form-input text-xs"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-gray-400">Rol:</span>
                    <select
                      value={memberRoleFilter}
                      onChange={(e) => setMemberRoleFilter(e.target.value)}
                      className="form-input text-xs py-1 px-2.5 w-32"
                    >
                      <option value="all">Todos</option>
                      <option value="owner">Dirección</option>
                      <option value="teacher">Profesores</option>
                      <option value="reception">Recepción</option>
                      <option value="student">Alumnos</option>
                    </select>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer bg-white/5 px-3 py-1.5 rounded-lg border border-white/10 hover:bg-white/10">
                    <input
                      type="checkbox"
                      checked={onlyVisibleMembers}
                      onChange={(e) => setOnlyVisibleMembers(e.target.checked)}
                      className="rounded accent-purple-600"
                    />
                    <span>Solo visibles en directorio</span>
                  </label>
                </div>
              </div>

              {/* Members Grid Cards */}
              {members.filter((m) => {
                const matchSearch =
                  memberSearch === '' ||
                  m.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
                  m.email.toLowerCase().includes(memberSearch.toLowerCase()) ||
                  m.discipline.toLowerCase().includes(memberSearch.toLowerCase());
                const matchRole = memberRoleFilter === 'all' || m.role === memberRoleFilter;
                const matchVis = !onlyVisibleMembers || m.isPublic;
                return matchSearch && matchRole && matchVis;
              }).length === 0 ? (
                <div className="glass-panel p-10 text-center text-xs text-gray-400">
                  No se encontraron integrantes que coincidan con la búsqueda o filtros.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {members
                    .filter((m) => {
                      const matchSearch =
                        memberSearch === '' ||
                        m.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
                        m.email.toLowerCase().includes(memberSearch.toLowerCase()) ||
                        m.discipline.toLowerCase().includes(memberSearch.toLowerCase());
                      const matchRole = memberRoleFilter === 'all' || m.role === memberRoleFilter;
                      const matchVis = !onlyVisibleMembers || m.isPublic;
                      return matchSearch && matchRole && matchVis;
                    })
                    .map((m) => (
                      <div key={m.id} className="glass-panel p-5 flex flex-col justify-between hover:border-purple-500/40 transition">
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <div
                              onClick={() => m.avatarUrl && setLightboxImage({ url: m.avatarUrl, title: m.name })}
                              title={m.avatarUrl ? 'Clic para ampliar foto' : ''}
                              className={`w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600/40 to-indigo-600/40 border border-purple-500/30 flex items-center justify-center overflow-hidden shrink-0 ${m.avatarUrl ? 'cursor-pointer hover:scale-105 transition' : ''}`}
                            >
                              {m.avatarUrl ? (
                                <img src={m.avatarUrl} alt={m.name} className="w-full h-full object-cover" />
                              ) : (
                                <span className="text-2xl">{m.avatar || '👤'}</span>
                              )}
                            </div>
                            <span
                              className={`badge ${
                                m.role === 'superadmin'
                                  ? 'badge-purple font-bold'
                                  : m.role === 'owner'
                                  ? 'badge-purple font-bold'
                                  : m.role === 'teacher'
                                  ? 'badge-cyan font-bold'
                                  : m.role === 'reception'
                                  ? 'badge-amber font-bold'
                                  : 'badge-emerald'
                              }`}
                            >
                              {m.role.toUpperCase()}
                            </span>
                          </div>
                          <h3 className="font-heading font-bold text-lg text-white mb-0.5">{m.name}</h3>
                          <div className="flex items-center gap-1.5 flex-wrap mb-2">
                            <span className="text-xs text-purple-300 font-semibold">💃 {m.discipline}</span>
                            <span className="text-[10px] bg-white/5 border border-white/10 px-2 py-0.5 rounded-md text-gray-300">
                              {formatDanceRole(m.danceRole)}
                            </span>
                            <span className="text-[10px] bg-purple-500/15 border border-purple-500/30 px-2 py-0.5 rounded-md text-purple-300 font-semibold">
                              🎓 {m.danceLevel || 'Iniciación'}
                            </span>
                            <span className="text-[10px] bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-md text-amber-300 font-semibold">
                              🏅 {m.rankingPoints || 0} pts
                            </span>
                          </div>

                          {m.bio && <p className="text-xs text-gray-400 mb-3 line-clamp-2 leading-relaxed">{m.bio}</p>}

                          {/* Social Links (Respects public vs match_only privacy) */}
                          {(() => {
                            const isSelf = currentUser?.id === m.id;
                            const isMatched =
                              isSelf ||
                              (currentUser?.matchedUserIds || []).includes(m.id) ||
                              (m.matchedUserIds || []).includes(currentUser?.id || '');
                            const canViewSocials = m.socialVisibility !== 'match_only' || isMatched;

                            if (!canViewSocials) {
                              return (
                                <div className="mb-3 p-2.5 rounded-xl bg-purple-950/30 border border-purple-500/30 text-[11px] text-purple-200 leading-snug">
                                  🔒 <strong>Redes privadas:</strong> Envía un toque (🔥 / 👏); si te lo devuelve hacéis <strong>Match</strong> y veréis vuestras redes.
                                </div>
                              );
                            }

                            return (
                              <div className="flex items-center gap-2 flex-wrap mb-3">
                                {isMatched && !isSelf && m.socialVisibility === 'match_only' && (
                                  <span className="badge badge-emerald text-[10px]">✨ MATCH</span>
                                )}
                                {m.instagram && (
                                  <a
                                    href={`https://instagram.com/${m.instagram.replace('@', '')}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-2 py-1 rounded-lg bg-pink-500/15 border border-pink-500/30 text-pink-300 text-[10px] font-semibold hover:bg-pink-500/25 transition"
                                  >
                                    📸 {m.instagram}
                                  </a>
                                )}
                                {m.tiktok && (
                                  <a
                                    href={`https://tiktok.com/@${m.tiktok.replace('@', '')}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-2 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[10px] font-semibold hover:bg-cyan-500/25 transition"
                                  >
                                    🎵 {m.tiktok}
                                  </a>
                                )}
                              </div>
                            );
                          })()}

                          <div className="flex items-center gap-2 text-[11px] text-gray-400 bg-gray-950 p-2 rounded-xl border border-gray-800">
                            <span>Visibilidad:</span>
                            <span className={`font-semibold ${m.isPublic ? 'text-emerald-400' : 'text-gray-500'}`}>
                              {m.isPublic ? '🌐 Visible en Directorio' : '🔒 Privado'}
                            </span>
                          </div>
                        </div>

                        <div className="pt-4 mt-4 border-t border-gray-800 flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5">
                            {m.id === currentUser?.id ? (
                              <span className="text-[11px] text-purple-300 font-semibold px-2 py-1 rounded-lg bg-purple-500/10 border border-purple-500/20">
                                ✨ Tu perfil (🔥 {m.fires || 0} · 👏 {m.claps || 0})
                              </span>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (!requireAuth()) return;
                                    const res = await dbService.nudgeMember(m.id, 'fire', {
                                      id: currentUser?.id,
                                      name: currentUser?.name,
                                    });
                                    if (res) {
                                      setMembers((prev) =>
                                        prev.map((x) => (x.id === m.id ? { ...x, fires: res.fires, claps: res.claps } : x))
                                      );
                                      setToastMessage(`🔥 ¡Enviaste fuego a ${m.name}!`);
                                    }
                                  }}
                                  title="Enviar fuego"
                                  className="px-2 py-1 rounded-lg bg-orange-500/15 hover:bg-orange-500/30 border border-orange-500/30 text-orange-300 text-[11px] font-semibold transition"
                                >
                                  🔥 {m.fires || 0}
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (!requireAuth()) return;
                                    const res = await dbService.nudgeMember(m.id, 'clap', {
                                      id: currentUser?.id,
                                      name: currentUser?.name,
                                    });
                                    if (res) {
                                      setMembers((prev) =>
                                        prev.map((x) => (x.id === m.id ? { ...x, fires: res.fires, claps: res.claps } : x))
                                      );
                                      setToastMessage(`👏 ¡Aplaudiste a ${m.name}!`);
                                    }
                                  }}
                                  title="Enviar aplauso"
                                  className="px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/30 text-amber-300 text-[11px] font-semibold transition"
                                >
                                  👏 {m.claps || 0}
                                </button>
                              </>
                            )}
                          </div>
                          <button
                            onClick={() => setSelectedMemberProfile(m)}
                            className="btn-secondary text-xs py-1 px-2.5"
                          >
                            👁️ Ver Perfil
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {/* ─── 10. TAB: EVENTOS SOCIALES & FIESTAS SBK ─── */}
          {activeTab === 'socials' && (
            <div className="space-y-8 animate-fade-in">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">Eventos Sociales & Fiestas SBK</h1>
                  <p className="text-gray-400 text-sm mt-1">Noches de baile social, talleres especiales y sesiones de práctica.</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {currentUser && (
                    <button
                      type="button"
                      onClick={() => setIsCheckinModalOpen(true)}
                      className="btn-secondary text-xs border-emerald-500/40 text-emerald-300"
                    >
                      📲 Fichar QR
                    </button>
                  )}
                  {currentUser && (currentUser.role === 'owner' || currentUser.role === 'admin' || currentUser.role === 'superadmin') && (
                    <button
                      onClick={() => {
                        setModalType('social_event');
                        setIsModalOpen(true);
                      }}
                      className="btn-primary text-xs"
                    >
                      + Programar Nuevo Social
                    </button>
                  )}
                </div>
              </div>

              {socialEvents.length === 0 ? (
                <div className="glass-panel p-10 text-center space-y-3">
                  <span className="text-4xl">🎉</span>
                  <h3 className="font-bold text-white text-lg">No hay eventos sociales programados</h3>
                  <p className="text-xs text-gray-400 max-w-md mx-auto">
                    Programa noches de baile social SBK para que los alumnos y la comunidad se reúnan a bailar.
                  </p>
                  {currentUser && (currentUser.role === 'owner' || currentUser.role === 'admin' || currentUser.role === 'superadmin') && (
                    <button
                      onClick={() => {
                        setModalType('social_event');
                        setIsModalOpen(true);
                      }}
                      className="btn-primary text-xs mt-2"
                    >
                      + Programar Primer Social
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {socialEvents.map((soc) => {
                    const attendees = soc.attendees || [];
                    const myRsvp = currentUser?.id ? attendees.find((a) => a.userId === currentUser.id) : undefined;
                    const myRsvpStatus = myRsvp ? (myRsvp.rsvpStatus || 'going') : 'not_going';
                    const isEventExpanded = expandedEventId === soc.id;
                    const canSeeSocialList = Boolean(canEditSocialEvent(soc) || soc.isListPublic !== false);
                    const goingCount = attendees.filter((a) => (a.rsvpStatus || 'going') === 'going').length;
                    const maybeCount = attendees.filter((a) => a.rsvpStatus === 'maybe').length;
                    const leadersCount = attendees.filter((a) => a.danceRole === 'leader').length;
                    const followersCount = attendees.filter((a) => a.danceRole === 'follower').length;

                    return (
                      <div key={soc.id} className="glass-panel p-6 flex flex-col justify-between hover:border-purple-500/40 transition space-y-3">
                        <div>
                          {soc.flyerUrl && (
                            <div
                              onClick={() => setLightboxImage({ url: soc.flyerUrl!, title: soc.title })}
                              title="Clic para ampliar flyer"
                              className="relative mb-3 rounded-2xl overflow-hidden border border-purple-500/30 aspect-[9/16] max-h-[420px] w-full bg-gray-900 shadow-lg cursor-pointer group"
                            >
                              <img src={soc.flyerUrl} alt={`Flyer ${soc.title}`} className="w-full h-full object-cover group-hover:scale-[1.02] transition" />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                              <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-lg bg-black/60 text-white text-[10px] font-semibold opacity-80 group-hover:opacity-100">
                                🔍 Ampliar
                              </span>
                              <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
                                <span className="badge badge-purple text-[11px]">{soc.badge}</span>
                                <span className="badge badge-emerald text-[11px]">{soc.price}</span>
                              </div>
                            </div>
                          )}
                          {!soc.flyerUrl && (
                            <div className="flex items-center justify-between mb-3">
                              <span className="badge badge-purple">{soc.badge}</span>
                              <span className="badge badge-emerald">{soc.price}</span>
                            </div>
                          )}
                          <h3 className="font-heading font-bold text-xl text-white mb-1">{soc.title}</h3>
                          <p className="text-xs font-semibold text-purple-300 mb-1">🗓️ {soc.date}</p>
                          <p className="text-xs text-gray-400 mb-2">📍 {soc.location}</p>
                          <p className="text-[11px] text-cyan-300 mb-2">
                            👥 Asisten: <strong>{goingCount}</strong>{maybeCount > 0 ? ` · 🤔 Probables: ${maybeCount}` : ''} ({leadersCount} Leaders · {followersCount} Followers)
                            {soc.isListPublic === false && <span className="ml-2 text-gray-400">🔒 Lista privada</span>}
                          </p>
                          <p className="text-xs text-gray-300 bg-gray-950 p-3 rounded-xl border border-gray-800 leading-relaxed mb-3">
                            {soc.description}
                          </p>

                          {isEventExpanded && canSeeSocialList && (
                            <div className="mb-3 p-3 rounded-xl bg-gray-950 border border-gray-800 space-y-2 max-h-48 overflow-y-auto">
                              <p className="text-[11px] font-bold text-purple-300">👥 Personas apuntadas:</p>
                              {attendees.length === 0 ? (
                                <p className="text-[11px] text-gray-500 italic">Sé el primero en apuntarte.</p>
                              ) : (
                                attendees.map((att) => (
                                  <div key={att.userId} className="flex items-center justify-between gap-2 text-xs">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span className="text-white truncate">{att.name}</span>
                                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${att.rsvpStatus === 'maybe' ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                                        {att.rsvpStatus === 'maybe' ? '🤔 Probable' : '✅ Asistirá'}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                      <span className="text-[10px] text-gray-400">{att.danceRole === 'leader' ? 'Leader' : att.danceRole === 'follower' ? 'Follower' : 'Ambos'}</span>
                                      {canEditSocialEvent(soc) && (
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            const next = att.attendance === 'present' ? 'absent' : 'present';
                                            const res = await dbService.markSocialAttendance(soc.id, att.userId, next);
                                            setSocialEvents((prev) => prev.map((e) => (e.id === soc.id ? { ...e, attendees: res.attendees } : e)));
                                            if (next === 'present' && res.rewardRes) {
                                              dbService.getQuests().then(setQuests).catch(() => {});
                                              fetchMembersFromDB();
                                              const qText = res.rewardRes.completedQuests?.length
                                                ? ` · 🏆 Reto completado: ${res.rewardRes.completedQuests.join(', ')}`
                                                : '';
                                              const ptsText = res.rewardRes.pointsAdded > 0 ? ` (+${res.rewardRes.pointsAdded} pts Ranking)` : '';
                                              setToastMessage(`✅ ${att.name} marcado PRESENTE en "${soc.title}"${ptsText}${qText}.`);
                                            }
                                          }}
                                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                            att.attendance === 'present' ? 'bg-emerald-600 text-white' : 'bg-gray-800 text-gray-300'
                                          }`}
                                        >
                                          {att.attendance === 'present' ? '✅ Vino' : 'Marcar'}
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                          )}
                        </div>

                        <div className="pt-4 border-t border-gray-800 flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[11px] text-gray-400">Org: {soc.organizer}</span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {canSeeSocialList && (
                              <button
                                type="button"
                                onClick={() => setExpandedEventId(isEventExpanded ? null : soc.id)}
                                className="btn-secondary text-[11px] py-1 px-2"
                              >
                                👥 Quién va ({attendees.length})
                              </button>
                            )}
                            {canEditSocialEvent(soc) && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setQrDoorModal({
                                      title: `QR Puerta: ${soc.title} (${soc.date})`,
                                      code: soc.checkinCode || `EV-${soc.id.slice(0, 6).toUpperCase()}`,
                                    })
                                  }
                                  className="btn-secondary text-xs py-1 px-2 border-emerald-500/40 text-emerald-300"
                                  title="Mostrar QR de entrada en puerta"
                                >
                                  📱 QR Puerta
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingSocialEventId(soc.id);
                                    setNewEventTitle(soc.title);
                                    setNewEventDate(soc.date);
                                    if (soc.date.includes(' · ')) {
                                      const [dayPart, timePart] = soc.date.split(' · ');
                                      if (/^\d{4}-\d{2}-\d{2}$/.test(dayPart.trim())) {
                                        setNewEventDay(dayPart.trim());
                                      }
                                      if (timePart && timePart.includes(' - ')) {
                                        const [sT, eT] = timePart.split(' - ');
                                        if (sT) setNewEventStartTime(sT.trim());
                                        if (eT) setNewEventEndTime(eT.trim());
                                      }
                                    }
                                    setNewEventLocation(soc.location);
                                    setNewEventPrice(soc.price);
                                    setNewEventDescription(soc.description);
                                    setNewEventFlyerUrl(soc.flyerUrl || '');
                                    setNewEventListPublic(soc.isListPublic !== false);
                                    setModalType('social_event');
                                    setIsModalOpen(true);
                                  }}
                                  className="btn-secondary text-xs py-1 px-2"
                                >
                                  ✏️
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (!confirm(`¿Eliminar el evento "${soc.title}"?`)) return;
                                    await dbService.deleteSocialEvent(soc.id);
                                    setSocialEvents((prev) => prev.filter((e) => e.id !== soc.id));
                                    setToastMessage(`🗑️ Evento "${soc.title}" eliminado.`);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 text-xs font-semibold transition"
                                >
                                  🗑️
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                if (!requireAuth() || !currentUser?.id) return;
                                const res = await dbService.rsvpSocialEvent({
                                  eventId: soc.id,
                                  userId: currentUser.id,
                                  name: currentUser.name,
                                  avatarUrl: currentUser.avatarUrl,
                                  danceRole: currentUser.danceRole,
                                  rsvpStatus: 'going',
                                });
                                setSocialEvents((prev) =>
                                  prev.map((e) => (e.id === soc.id ? { ...e, attendees: res.attendees } : e))
                                );
                                setToastMessage(`✅ Confirmado: Asistirás a "${soc.title}".`);
                              }}
                              className={`text-xs py-1 px-2.5 rounded-xl font-semibold transition border ${
                                myRsvpStatus === 'going'
                                  ? 'bg-emerald-600 text-white border-emerald-400'
                                  : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                              }`}
                            >
                              ✅ Asistiré
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!requireAuth() || !currentUser?.id) return;
                                const res = await dbService.rsvpSocialEvent({
                                  eventId: soc.id,
                                  userId: currentUser.id,
                                  name: currentUser.name,
                                  avatarUrl: currentUser.avatarUrl,
                                  danceRole: currentUser.danceRole,
                                  rsvpStatus: 'maybe',
                                });
                                setSocialEvents((prev) =>
                                  prev.map((e) => (e.id === soc.id ? { ...e, attendees: res.attendees } : e))
                                );
                                setToastMessage(`🤔 Marcado como "Es probable" en "${soc.title}".`);
                              }}
                              className={`text-xs py-1 px-2.5 rounded-xl font-semibold transition border ${
                                myRsvpStatus === 'maybe'
                                  ? 'bg-amber-600 text-white border-amber-400'
                                  : 'bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/25'
                              }`}
                            >
                              🤔 Es probable
                            </button>
                            {myRsvpStatus !== 'not_going' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!requireAuth() || !currentUser?.id) return;
                                  const res = await dbService.rsvpSocialEvent({
                                    eventId: soc.id,
                                    userId: currentUser.id,
                                    name: currentUser.name,
                                    avatarUrl: currentUser.avatarUrl,
                                    danceRole: currentUser.danceRole,
                                    rsvpStatus: 'not_going',
                                  });
                                  setSocialEvents((prev) =>
                                    prev.map((e) => (e.id === soc.id ? { ...e, attendees: res.attendees } : e))
                                  );
                                  setToastMessage(`Has cancelado tu asistencia a "${soc.title}".`);
                                }}
                                className="text-xs py-1 px-2 rounded-xl font-semibold bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 transition"
                              >
                                ❌ No iré
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ─── 11. SUB-SECCIÓN: RANKINGS (DENTRO DE COMUNIDAD) ─── */}
          {activeTab === 'community' && communitySubTab === 'rankings' && currentUser && (
            <div className="space-y-8 animate-fade-in">
              <div>
                <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">🏅 Rankings de la Comunidad</h1>
                <p className="text-gray-400 text-sm mt-1">Clasificación por Asistencia QR (Ranking), Puntos de Ritmo y Toques recibidos.</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="glass-panel p-6 space-y-3 border border-amber-500/30">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-heading font-bold text-lg text-amber-300">🏅 Ranking de Asistencia & QR</h2>
                    <span className="text-[10px] text-emerald-300 font-semibold">Clases & Sociales</span>
                  </div>
                  {[...members]
                    .filter((m) => m.isPublic)
                    .sort((a, b) => (b.rankingPoints || 0) - (a.rankingPoints || 0))
                    .slice(0, 10)
                    .map((m, idx) => (
                      <div key={m.id} className="p-3 rounded-xl bg-gray-900 border border-gray-800 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-black text-amber-400 w-5 shrink-0">#{idx + 1}</span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-white truncate">{m.name}</p>
                            <p className="text-[10px] text-purple-300">🎓 {m.danceLevel || 'Iniciación'}</p>
                          </div>
                        </div>
                        <span className="badge badge-amber shrink-0">🏅 {m.rankingPoints || 0} pts</span>
                      </div>
                    ))}
                </div>

                <div className="glass-panel p-6 space-y-3">
                  <h2 className="font-heading font-bold text-lg text-purple-300">⚡ Top Puntos de Ritmo</h2>
                  {[...members]
                    .filter((m) => m.isPublic)
                    .sort((a, b) => (b.ritmoPoints || 0) - (a.ritmoPoints || 0))
                    .slice(0, 10)
                    .map((m, idx) => (
                      <div key={m.id} className="p-3 rounded-xl bg-gray-900 border border-gray-800 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="font-black text-purple-400 w-5">#{idx + 1}</span>
                          <span className="text-sm font-semibold text-white">{m.name}</span>
                        </div>
                        <span className="badge badge-purple">⚡ {m.ritmoPoints || 0} pts</span>
                      </div>
                    ))}
                </div>

                <div className="glass-panel p-6 space-y-3">
                  <h2 className="font-heading font-bold text-lg text-orange-300">🔥 Top Toques (🔥 + 👏)</h2>
                  {[...members]
                    .filter((m) => m.isPublic)
                    .sort((a, b) => ((b.fires || 0) + (b.claps || 0)) - ((a.fires || 0) + (a.claps || 0)))
                    .slice(0, 10)
                    .map((m, idx) => (
                      <div key={m.id} className="p-3 rounded-xl bg-gray-900 border border-gray-800 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="font-black text-orange-400 w-5">#{idx + 1}</span>
                          <span className="text-sm font-semibold text-white">{m.name}</span>
                        </div>
                        <span className="badge badge-purple">🔥 {m.fires || 0} · 👏 {m.claps || 0}</span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* ─── 12. SUB-SECCIÓN: CUMPLEAÑOS (DENTRO DE COMUNIDAD) ─── */}
          {activeTab === 'community' && communitySubTab === 'birthdays' && currentUser && (() => {
            const monthNames = [
              'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
              'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
            ];
            const formatBirthdayNoYear = (raw?: string) => {
              if (!raw) return '';
              const parts = raw.split('-');
              if (parts.length < 3) return raw.slice(5);
              const mIdx = Number(parts[1]) - 1;
              const dayNum = Number(parts[2]);
              return `${dayNum} de ${monthNames[mIdx] || parts[1]}`;
            };

            const allBirthdays = members.filter((m) => m.birthdate && m.isPublic);
            const filteredBirthdays = allBirthdays
              .filter((m) => {
                const matchesSearch =
                  !birthdaySearch.trim() ||
                  m.name.toLowerCase().includes(birthdaySearch.toLowerCase()) ||
                  (m.discipline || '').toLowerCase().includes(birthdaySearch.toLowerCase());
                const mMonth = (m.birthdate || '').slice(5, 7);
                const currentMonthStr = String(new Date().getMonth() + 1).padStart(2, '0');
                const matchesMonth =
                  birthdayMonthFilter === 'all'
                    ? true
                    : birthdayMonthFilter === 'this_month'
                    ? mMonth === currentMonthStr
                    : mMonth === birthdayMonthFilter;
                return matchesSearch && matchesMonth;
              })
              .sort((a, b) => (a.birthdate || '').slice(5).localeCompare((b.birthdate || '').slice(5)));

            const calYear = new Date().getFullYear();
            const daysInCalMonth = new Date(calYear, birthdayCalendarMonth + 1, 0).getDate();
            const firstWeekday = (new Date(calYear, birthdayCalendarMonth, 1).getDay() + 6) % 7; // Mon=0..Sun=6
            const calMonthStr = String(birthdayCalendarMonth + 1).padStart(2, '0');
            const calMonthBirthdays = allBirthdays.filter((m) => {
              const matchesSearch =
                !birthdaySearch.trim() ||
                m.name.toLowerCase().includes(birthdaySearch.toLowerCase()) ||
                (m.discipline || '').toLowerCase().includes(birthdaySearch.toLowerCase());
              return matchesSearch && (m.birthdate || '').slice(5, 7) === calMonthStr;
            });

            return (
              <div className="space-y-6 animate-fade-in">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-white">🎂 Cumpleaños de la Comunidad</h1>
                    <p className="text-gray-400 text-sm mt-1">Consulta las fechas (sin año) en calendario o lista y envía tu felicitación.</p>
                  </div>
                  <div className="flex items-center gap-1.5 bg-gray-900 p-1 rounded-xl border border-gray-800">
                    <button
                      type="button"
                      onClick={() => setBirthdayView('calendar')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                        birthdayView === 'calendar' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      📅 Calendario
                    </button>
                    <button
                      type="button"
                      onClick={() => setBirthdayView('list')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                        birthdayView === 'list' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      📋 Lista
                    </button>
                  </div>
                </div>

                {/* Filtros de Cumpleaños */}
                <div className="glass-panel p-4 flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={birthdaySearch}
                    onChange={(e) => setBirthdaySearch(e.target.value)}
                    placeholder="🔍 Buscar por nombre o disciplina..."
                    className="form-input text-xs flex-1"
                  />
                  {birthdayView === 'list' && (
                    <select
                      value={birthdayMonthFilter}
                      onChange={(e) => setBirthdayMonthFilter(e.target.value)}
                      className="form-input text-xs sm:w-52"
                    >
                      <option value="all">Todos los meses</option>
                      <option value="this_month">🎂 Este mes ({monthNames[new Date().getMonth()]})</option>
                      {monthNames.map((mn, idx) => (
                        <option key={mn} value={String(idx + 1).padStart(2, '0')}>
                          {mn}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {birthdayView === 'calendar' ? (
                  <div className="glass-panel p-4 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setBirthdayCalendarMonth((prev) => (prev + 11) % 12)}
                        className="btn-secondary text-xs py-1 px-3"
                      >
                        ◀ Anterior
                      </button>
                      <h2 className="font-heading font-bold text-lg text-white">
                        📅 {monthNames[birthdayCalendarMonth]}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setBirthdayCalendarMonth((prev) => (prev + 1) % 12)}
                        className="btn-secondary text-xs py-1 px-3"
                      >
                        Siguiente ▶
                      </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-gray-400">
                      {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => (
                        <div key={d} className="py-1">{d}</div>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1.5">
                      {Array.from({ length: firstWeekday }).map((_, i) => (
                        <div key={`empty_${i}`} className="min-h-[68px] rounded-xl bg-gray-950/40 border border-gray-800/40" />
                      ))}
                      {Array.from({ length: daysInCalMonth }).map((_, idx) => {
                        const day = idx + 1;
                        const dayStr = String(day).padStart(2, '0');
                        const dayMembers = calMonthBirthdays.filter((m) => (m.birthdate || '').slice(8, 10) === dayStr);
                        const isToday =
                          new Date().getMonth() === birthdayCalendarMonth && new Date().getDate() === day;
                        return (
                          <div
                            key={day}
                            className={`min-h-[68px] p-1.5 rounded-xl border flex flex-col gap-1 ${
                              dayMembers.length > 0
                                ? 'bg-pink-500/10 border-pink-500/40'
                                : isToday
                                ? 'bg-purple-500/10 border-purple-500/40'
                                : 'bg-gray-900/70 border-gray-800'
                            }`}
                          >
                            <span className={`text-[11px] font-bold ${dayMembers.length > 0 ? 'text-pink-300' : 'text-gray-400'}`}>
                              {day} {dayMembers.length > 0 ? '🎂' : ''}
                            </span>
                            {dayMembers.map((dm) => (
                              <div key={dm.id} className="text-[10px] leading-tight bg-gray-950/90 border border-pink-500/20 rounded-md px-1 py-0.5 flex items-center justify-between gap-1">
                                <span className="text-white truncate">{dm.name.split(' ')[0]}</span>
                                {dm.id !== currentUser.id && (
                                  <button
                                    type="button"
                                    title={`Felicitar a ${dm.name}`}
                                    onClick={async () => {
                                      await dbService.nudgeMember(dm.id, 'clap', { id: currentUser.id, name: currentUser.name });
                                      setToastMessage(`🎂👏 ¡Felicitación enviada a ${dm.name}!`);
                                    }}
                                    className="text-pink-300 hover:scale-110 transition shrink-0"
                                  >
                                    👏
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="glass-panel p-6 space-y-3">
                    {filteredBirthdays.length === 0 ? (
                      <p className="text-xs text-gray-500">No hay cumpleaños que coincidan con los filtros seleccionados.</p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {filteredBirthdays.map((m) => (
                          <div key={m.id} className="p-3 rounded-xl bg-gray-900 border border-gray-800 flex items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-white">{m.name}</p>
                              <p className="text-xs text-pink-300">🎈 {formatBirthdayNoYear(m.birthdate)}</p>
                            </div>
                            {m.id !== currentUser.id && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await dbService.nudgeMember(m.id, 'clap', { id: currentUser.id, name: currentUser.name });
                                  setToastMessage(`🎂👏 ¡Felicitación enviada a ${m.name}!`);
                                }}
                                className="btn-secondary text-xs py-1 px-2.5"
                              >
                                🎂 Felicitar 👏
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}
        </main>
      </div>

      {/* Notifications Modal Popup */}
      <NotificationsModal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        notifications={notifications}
        onMarkAllAsRead={async () => {
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
          if (currentUser?.id) {
            await dbService.markNotificationsRead(currentUser.id);
          }
        }}
        onReturnToque={async (n) => {
          if (!n.fromUserId || !currentUser?.id) return;
          const emojiType = n.emojiType === 'clap' ? 'clap' : 'fire';
          const res = await dbService.nudgeMember(n.fromUserId, emojiType, {
            id: currentUser.id,
            name: currentUser.name,
          });
          if (res?.isNewMatch) {
            setCurrentUser((prev) =>
              prev ? { ...prev, matchedUserIds: [...(prev.matchedUserIds || []), n.fromUserId!] } : prev
            );
            setToastMessage(`✨ ¡MATCH DE RITMO con ${n.fromUserName || 'tu compañero'}! Ya podéis ver vuestras redes.`);
          } else {
            setToastMessage(`↩️ ¡Devolviste el toque ${emojiType === 'clap' ? '👏' : '🔥'} a ${n.fromUserName || 'tu compañero'}!`);
          }
        }}
        onRespondLinkRequest={async (n, accept) => {
          if (!n.schoolId || !n.teacherId) return;
          setNotifications((prev) =>
            prev.map((item) =>
              item.id === n.id || (item.type === 'link_request' && item.schoolId === n.schoolId && item.teacherId === n.teacherId)
                ? { ...item, read: true }
                : item
            )
          );
          await dbService.respondSchoolLink({
            schoolId: n.schoolId,
            requestId: n.requestId,
            teacherId: n.teacherId,
            accept,
          });
          setSchools(await dbService.getSchools());
          if (currentUser?.id) {
            setNotifications(await dbService.getNotifications(currentUser.id));
          }
          setToastMessage(accept ? `✅ Vinculación con ${n.schoolName || 'la escuela'} aceptada.` : '❌ Solicitud rechazada.');
        }}
      />

      {/* Auth Modal (Login / Register / Social OAuth) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      {/* Program & Syllabus Editor Modal */}
      {editingProgram && (
        <Modal
          isOpen={isSyllabusModalOpen}
          onClose={() => setIsSyllabusModalOpen(false)}
          title={`✏️ Editar Temario: ${editingProgram.name}`}
        >
          <form onSubmit={handleSaveSyllabus} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Nombre del Programa</label>
              <input
                type="text"
                value={editingProgram.name}
                onChange={(e) => setEditingProgram({ ...editingProgram, name: e.target.value })}
                className="form-input"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Disciplina</label>
                <input
                  type="text"
                  value={editingProgram.discipline}
                  onChange={(e) => setEditingProgram({ ...editingProgram, discipline: e.target.value })}
                  className="form-input"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Nivel</label>
                <input
                  type="text"
                  value={editingProgram.level}
                  onChange={(e) => setEditingProgram({ ...editingProgram, level: e.target.value })}
                  className="form-input"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Descripción del Temario</label>
              <textarea
                value={editingProgram.description || ''}
                onChange={(e) => setEditingProgram({ ...editingProgram, description: e.target.value })}
                className="form-input h-20 resize-none text-xs"
              ></textarea>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Puntos de Ritmo</label>
                <input
                  type="number"
                  value={editingProgram.xpPoints}
                  onChange={(e) => setEditingProgram({ ...editingProgram, xpPoints: Number(e.target.value) })}
                  className="form-input text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Profesor 1</label>
                <select
                  value={editingProgram.teacherIds?.[0] || ''}
                  onChange={(e) => {
                    const t1 = e.target.value;
                    const t2 = editingProgram.teacherIds?.[1] || '';
                    const { teacherIds, teacherNames } = resolveTeachers(t1, t2);
                    setEditingProgram({ ...editingProgram, teacherIds, teacherNames });
                  }}
                  className="form-input text-xs"
                >
                  <option value="">-- Ninguno --</option>
                  {members.filter((m) => m.role === 'teacher').map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Profesor 2</label>
                <select
                  value={editingProgram.teacherIds?.[1] || ''}
                  onChange={(e) => {
                    const t1 = editingProgram.teacherIds?.[0] || '';
                    const t2 = e.target.value;
                    const { teacherIds, teacherNames } = resolveTeachers(t1, t2);
                    setEditingProgram({ ...editingProgram, teacherIds, teacherNames });
                  }}
                  className="form-input text-xs"
                >
                  <option value="">-- Ninguno --</option>
                  {members.filter((m) => m.role === 'teacher').map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Modules & Videos List Editor */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-white uppercase tracking-wider">Módulos & Vídeos ({editingProgram.modules.length}):</label>
                <button
                  type="button"
                  onClick={handleAddModule}
                  className="text-xs text-purple-400 hover:text-purple-300 font-semibold"
                >
                  + Añadir Módulo
                </button>
              </div>

              {editingProgram.modules.map((m, idx) => (
                <div key={m.id} className="p-3 rounded-xl bg-gray-950 border border-gray-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-purple-300">Módulo #{idx + 1}</span>
                    <div className="flex items-center gap-2">
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const arr = [...editingProgram.modules];
                            [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                            setEditingProgram({ ...editingProgram, modules: arr });
                          }}
                          className="text-xs text-gray-400 hover:text-white"
                        >
                          ⬆️
                        </button>
                      )}
                      {idx < editingProgram.modules.length - 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const arr = [...editingProgram.modules];
                            [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
                            setEditingProgram({ ...editingProgram, modules: arr });
                          }}
                          className="text-xs text-gray-400 hover:text-white"
                        >
                          ⬇️
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const updated = editingProgram.modules.filter((item) => item.id !== m.id);
                          setEditingProgram({ ...editingProgram, modules: updated, modulesCount: updated.length });
                        }}
                        className="text-xs text-rose-400 hover:text-rose-300 font-semibold"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={m.title}
                      onChange={(e) => {
                        const updated = editingProgram.modules.map((item) =>
                          item.id === m.id ? { ...item, title: e.target.value } : item
                        );
                        setEditingProgram({ ...editingProgram, modules: updated });
                      }}
                      placeholder="Título del Módulo"
                      className="form-input text-xs col-span-2"
                    />
                    <input
                      type="text"
                      value={m.duration || ''}
                      onChange={(e) => {
                        const updated = editingProgram.modules.map((item) =>
                          item.id === m.id ? { ...item, duration: e.target.value } : item
                        );
                        setEditingProgram({ ...editingProgram, modules: updated });
                      }}
                      placeholder="Duración (15 min)"
                      className="form-input text-xs"
                    />
                  </div>

                  <input
                    type="text"
                    value={m.videoUrl}
                    onChange={(e) => {
                      const updated = editingProgram.modules.map((item) =>
                        item.id === m.id ? { ...item, videoUrl: e.target.value } : item
                      );
                      setEditingProgram({ ...editingProgram, modules: updated });
                    }}
                    placeholder="URL del Vídeo (YouTube, Vimeo...)"
                    className="form-input text-xs"
                  />

                  <input
                    type="text"
                    value={m.notes || ''}
                    onChange={(e) => {
                      const updated = editingProgram.modules.map((item) =>
                        item.id === m.id ? { ...item, notes: e.target.value } : item
                      );
                      setEditingProgram({ ...editingProgram, modules: updated });
                    }}
                    placeholder="Notas de pasos / material extra (Opcional)"
                    className="form-input text-xs"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-800">
              <button type="button" onClick={() => setIsSyllabusModalOpen(false)} className="btn-secondary text-xs">Cancelar</button>
              <button type="submit" className="btn-primary text-xs">💾 Guardar Cambios en la BD</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Dynamic Creation Modals */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={
        modalType === 'program' ? 'Crear Nuevo Programa' :
        modalType === 'session' ? 'Programar Nueva Clase' :
        modalType === 'quest' ? 'Crear Reto Pedagógico' :
        modalType === 'post' ? 'Nueva Publicación en Comunidad' :
        modalType === 'social_event' ? 'Programar Evento Social SBK' :
        modalType === 'member' ? 'Gestión de Miembros en la BD' : 'Crear Elemento'
      }>
        {/* MODAL 1: PROGRAMA */}
        {modalType === 'program' && (
          <form onSubmit={handleCreateProgram} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Nombre del Programa</label>
              <input
                type="text"
                value={newProgramName}
                onChange={(e) => setNewProgramName(e.target.value)}
                placeholder="Ej: Salsa Cubana y Rueda de Casino"
                className="form-input"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Disciplina</label>
                <select
                  value={newProgramDiscipline}
                  onChange={(e) => setNewProgramDiscipline(e.target.value)}
                  className="form-input"
                >
                  <option value="Salsa">Salsa</option>
                  <option value="Bachata">Bachata</option>
                  <option value="Kizomba">Kizomba</option>
                  <option value="Lady Style">Lady Style</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Nivel</label>
                <select
                  value={newProgramLevel}
                  onChange={(e) => setNewProgramLevel(e.target.value)}
                  className="form-input"
                >
                  <option value="Iniciación">Iniciación</option>
                  <option value="Intermedio">Intermedio</option>
                  <option value="Avanzado">Avanzado</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Profesor 1</label>
                <select
                  value={newProgramTeacher1}
                  onChange={(e) => setNewProgramTeacher1(e.target.value)}
                  className="form-input text-xs"
                >
                  <option value="">-- Seleccionar Profesor --</option>
                  {members.filter((m) => m.role === 'teacher').map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Profesor 2 (Opcional)</label>
                <select
                  value={newProgramTeacher2}
                  onChange={(e) => setNewProgramTeacher2(e.target.value)}
                  className="form-input text-xs"
                >
                  <option value="">-- Ninguno --</option>
                  {members.filter((m) => m.role === 'teacher').map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary text-xs">Cancelar</button>
              <button type="submit" className="btn-primary text-xs">Guardar Programa en BD</button>
            </div>
          </form>
        )}

        {/* MODAL 2: SESIÓN / CLASE */}
        {modalType === 'session' && (
          <form onSubmit={handleCreateSession} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Nombre de la Clase</label>
              <input
                type="text"
                value={newSessionName}
                onChange={(e) => setNewSessionName(e.target.value)}
                placeholder="Ej: Bachata Sensual Nivel 1"
                className="form-input"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">Días de la Semana</label>
              <div className="flex flex-wrap gap-1.5">
                {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((day) => {
                  const active = newSessionDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() =>
                        setNewSessionDays((prev) =>
                          prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                        active
                          ? 'bg-purple-600 text-white border-purple-400'
                          : 'bg-gray-900 text-gray-400 border-gray-800 hover:text-white'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Hora Inicio</label>
                <input
                  type="time"
                  value={newSessionStartTime}
                  onChange={(e) => setNewSessionStartTime(e.target.value)}
                  className="form-input text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Hora Fin</label>
                <input
                  type="time"
                  value={newSessionEndTime}
                  onChange={(e) => setNewSessionEndTime(e.target.value)}
                  className="form-input text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Aforo (Plazas)</label>
                <input
                  type="number"
                  value={newSessionCapacity}
                  onChange={(e) => setNewSessionCapacity(Number(e.target.value))}
                  min={1}
                  className="form-input text-xs"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Escuela (Opcional)</label>
              <select
                value={newSessionSchoolId || myOwnedSchool?.id || ''}
                onChange={(e) => setNewSessionSchoolId(e.target.value)}
                className="form-input text-xs"
                disabled={currentUser?.role === 'owner' && Boolean(myOwnedSchool)}
              >
                <option value="">-- Clase Independiente / General --</option>
                {schools.map((sch) => (
                  <option key={sch.id} value={sch.id}>{sch.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Profesor 1</label>
                <select
                  value={newSessionTeacher1}
                  onChange={(e) => setNewSessionTeacher1(e.target.value)}
                  className="form-input text-xs"
                >
                  <option value="">-- Seleccionar Profesor --</option>
                  {(() => {
                    const sch = schools.find((s) => s.id === (newSessionSchoolId || myOwnedSchool?.id));
                    const teachers = members.filter((m) => m.role === 'teacher');
                    const prioritized = sch && sch.linkedTeacherIds.length > 0
                      ? teachers.filter((t) => sch.linkedTeacherIds.includes(t.id))
                      : teachers;
                    return prioritized.map((t) => <option key={t.id} value={t.id}>{t.name}</option>);
                  })()}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Profesor 2 (Opcional)</label>
                <select
                  value={newSessionTeacher2}
                  onChange={(e) => setNewSessionTeacher2(e.target.value)}
                  className="form-input text-xs"
                >
                  <option value="">-- Ninguno --</option>
                  {(() => {
                    const sch = schools.find((s) => s.id === (newSessionSchoolId || myOwnedSchool?.id));
                    const teachers = members.filter((m) => m.role === 'teacher');
                    const prioritized = sch && sch.linkedTeacherIds.length > 0
                      ? teachers.filter((t) => sch.linkedTeacherIds.includes(t.id))
                      : teachers;
                    return prioritized.map((t) => <option key={t.id} value={t.id}>{t.name}</option>);
                  })()}
                </select>
              </div>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-gray-900 border border-gray-800">
              <input
                id="session-list-public"
                type="checkbox"
                checked={newSessionListPublic}
                onChange={(e) => setNewSessionListPublic(e.target.checked)}
                className="rounded border-gray-700 bg-gray-950 text-purple-600 focus:ring-purple-500"
              />
              <label htmlFor="session-list-public" className="text-xs text-gray-300 cursor-pointer">
                Lista de inscritos pública (los alumnos pueden ver los nombres de quién va)
              </label>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => { setIsModalOpen(false); setEditingSessionId(null); }} className="btn-secondary text-xs">Cancelar</button>
              <button type="submit" className="btn-primary text-xs">{editingSessionId ? 'Guardar Cambios' : 'Programar Clase en BD'}</button>
            </div>
          </form>
        )}

        {/* MODAL 3: RETO / QUEST */}
        {modalType === 'quest' && (
          <form onSubmit={handleCreateQuest} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Título del Reto</label>
              <input
                type="text"
                value={newQuestTitle}
                onChange={(e) => setNewQuestTitle(e.target.value)}
                placeholder="Ej: Asistir al Social del Viernes o completar Paso Base"
                className="form-input"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Vincular a:</label>
                <select
                  value={newQuestLinkedType}
                  onChange={(e) => {
                    setNewQuestLinkedType(e.target.value as any);
                    setNewQuestLinkedId('');
                  }}
                  className="form-input text-xs"
                >
                  <option value="none">Reto General</option>
                  <option value="session">Una Clase</option>
                  <option value="program">Un Curso / Temario</option>
                  <option value="social_event">Un Evento Social</option>
                </select>
              </div>

              {newQuestLinkedType !== 'none' && (
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Elemento vinculado:</label>
                  <select
                    value={newQuestLinkedId}
                    onChange={(e) => setNewQuestLinkedId(e.target.value)}
                    className="form-input text-xs"
                    required
                  >
                    <option value="">-- Seleccionar --</option>
                    {newQuestLinkedType === 'session' && sessions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    {newQuestLinkedType === 'program' && programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    {newQuestLinkedType === 'social_event' && socialEvents.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Tipo de Recompensa</label>
                <select
                  value={newQuestRewardType}
                  onChange={(e) => setNewQuestRewardType(e.target.value as any)}
                  className="form-input text-xs"
                >
                  <option value="points">⚡ Puntos de Ritmo</option>
                  <option value="benefit">🎁 Beneficio Directo</option>
                  <option value="both">⚡ + 🎁 Puntos y Beneficio</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Puntos de Ritmo</label>
                <input
                  type="number"
                  value={newQuestPoints}
                  onChange={(e) => setNewQuestPoints(Number(e.target.value))}
                  className="form-input text-xs"
                  required
                />
              </div>
            </div>

            {(newQuestRewardType === 'benefit' || newQuestRewardType === 'both') && (
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Beneficio Directo</label>
                <input
                  type="text"
                  value={newQuestBenefitText}
                  onChange={(e) => setNewQuestBenefitText(e.target.value)}
                  placeholder="Ej: 1 clase gratis o 20% dto. en el Social"
                  className="form-input text-xs"
                  required
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-amber-950/20 border border-amber-500/20">
              <div>
                <label className="block text-xs font-semibold text-amber-300 mb-1">🔥 Racha de Asistencia (Opcional)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={newQuestStreakTarget}
                  onChange={(e) => setNewQuestStreakTarget(Number(e.target.value))}
                  placeholder="0 = sin racha, ej: 5"
                  className="form-input text-xs"
                />
                <span className="text-[10px] text-gray-400">0 = reto normal · Ej: 5 asistencias sin falta</span>
              </div>
              {newQuestStreakTarget > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-amber-300 mb-1">¿Dónde cuenta la racha?</label>
                  <select
                    value={newQuestStreakScope}
                    onChange={(e) => setNewQuestStreakScope(e.target.value as any)}
                    className="form-input text-xs"
                  >
                    <option value="any">Clases o Eventos Sociales</option>
                    <option value="classes">Solo Clases</option>
                    <option value="socials">Solo Eventos Sociales</option>
                  </select>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary text-xs">Cancelar</button>
              <button type="submit" className="btn-primary text-xs">Guardar Reto en BD</button>
            </div>
          </form>
        )}

        {/* MODAL 4: PUBLICACIÓN EN COMUNIDAD */}
        {modalType === 'post' && (
          <form onSubmit={handleCreatePost} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Mensaje para la Comunidad</label>
              <textarea
                value={newPostContent}
                onChange={(e) => setNewPostContent(e.target.value)}
                placeholder="Escribe tu mensaje o aviso para la escuela..."
                className="form-input h-28 resize-none"
                required
              ></textarea>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary text-xs">Cancelar</button>
              <button type="submit" className="btn-primary text-xs">Publicar en BD</button>
            </div>
          </form>
        )}

        {/* MODAL 5: EVENTO SOCIAL */}
        {modalType === 'social_event' && (
          <form onSubmit={handleCreateSocialEvent} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Título del Evento Social</label>
              <input
                type="text"
                value={newEventTitle}
                onChange={(e) => setNewEventTitle(e.target.value)}
                placeholder="Ej: Noche SBK & Taller de Bachata"
                className="form-input"
                required
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Día del Evento</label>
                <input
                  type="date"
                  value={newEventDay}
                  onChange={(e) => setNewEventDay(e.target.value)}
                  className="form-input text-xs"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Inicio</label>
                  <input
                    type="time"
                    value={newEventStartTime}
                    onChange={(e) => setNewEventStartTime(e.target.value)}
                    className="form-input text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Fin</label>
                  <input
                    type="time"
                    value={newEventEndTime}
                    onChange={(e) => setNewEventEndTime(e.target.value)}
                    className="form-input text-xs"
                    required
                  />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Precio / Entrada</label>
                <input
                  type="text"
                  value={newEventPrice}
                  onChange={(e) => setNewEventPrice(e.target.value)}
                  placeholder="Ej: 10 € (Incluye consumición)"
                  className="form-input text-xs"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Ubicación</label>
              <input
                type="text"
                value={newEventLocation}
                onChange={(e) => setNewEventLocation(e.target.value)}
                placeholder="Ej: Sala Social Comuny Dance"
                className="form-input text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Flyer / Cartel del Evento (Imagen o URL)</label>
              <div className="flex items-center gap-2 mb-2">
                <label className="cursor-pointer py-1.5 px-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold transition">
                  🖼️ Subir Flyer
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setToastMessage('⏳ Subiendo flyer...');
                        const url = await uploadAvatarFile(file);
                        if (url) {
                          setNewEventFlyerUrl(url);
                          setToastMessage('✅ Flyer listo.');
                        }
                      }
                    }}
                  />
                </label>
                {newEventFlyerUrl && (
                  <button type="button" onClick={() => setNewEventFlyerUrl('')} className="text-xs text-rose-400">Quitar</button>
                )}
              </div>
              <input
                type="url"
                value={newEventFlyerUrl}
                onChange={(e) => setNewEventFlyerUrl(e.target.value)}
                placeholder="O pega la URL directa del flyer..."
                className="form-input text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Descripción</label>
              <textarea
                value={newEventDescription}
                onChange={(e) => setNewEventDescription(e.target.value)}
                placeholder="Detalles de la fiesta, DJ, talleres previos..."
                className="form-input h-20 resize-none text-xs"
              ></textarea>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-gray-900 border border-gray-800">
              <input
                id="event-list-public"
                type="checkbox"
                checked={newEventListPublic}
                onChange={(e) => setNewEventListPublic(e.target.checked)}
                className="rounded border-gray-700 bg-gray-950 text-purple-600 focus:ring-purple-500"
              />
              <label htmlFor="event-list-public" className="text-xs text-gray-300 cursor-pointer">
                Lista de asistentes pública (visible para la comunidad)
              </label>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary text-xs">Cancelar</button>
              <button type="submit" className="btn-primary text-xs">Guardar Social en BD</button>
            </div>
          </form>
        )}

        {/* MODAL 6: MIEMBROS (DIRECTO + INVITACIÓN) */}
        {modalType === 'member' && (
          <div className="space-y-4">
            {/* Tabs for Member Modal */}
            <div className="flex bg-gray-900 p-1 rounded-xl border border-gray-800">
              <button
                type="button"
                onClick={() => setMemberCreateMode('direct')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition ${
                  memberCreateMode === 'direct' ? 'bg-purple-600 text-white shadow' : 'text-gray-400 hover:text-white'
                }`}
              >
                Crear Usuario Directamente en BD
              </button>
              <button
                type="button"
                onClick={() => setMemberCreateMode('invite')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition ${
                  memberCreateMode === 'invite' ? 'bg-purple-600 text-white shadow' : 'text-gray-400 hover:text-white'
                }`}
              >
                Enviar Invitación
              </button>
            </div>

            <form onSubmit={handleCreateOrInviteMember} className="space-y-4">
              {memberCreateMode === 'direct' && (
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Nombre Completo</label>
                  <input
                    type="text"
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="Ej: Marcos Profesor"
                    className="form-input"
                    required
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Correo Electrónico</label>
                <input
                  type="email"
                  value={newMemberEmail}
                  onChange={(e) => setNewMemberEmail(e.target.value)}
                  placeholder="usuario@email.com"
                  className="form-input"
                  required
                />
              </div>

              {memberCreateMode === 'direct' && (
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Contraseña Inicial</label>
                  <input
                    type="password"
                    value={newMemberPassword}
                    onChange={(e) => setNewMemberPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="form-input"
                    required
                    minLength={6}
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Rol a Asignar</label>
                  <select
                    value={newMemberRole}
                    onChange={(e) => setNewMemberRole(e.target.value)}
                    className="form-input text-xs"
                  >
                    {currentUser?.role === 'superadmin' && <option value="superadmin">👑 SuperAdmin Global</option>}
                    <option value="owner">🏛️ Director / Owner</option>
                    <option value="teacher">🕺 Profesor</option>
                    <option value="reception">📋 Recepción</option>
                    <option value="student">💃 Alumno</option>
                  </select>
                </div>

                {memberCreateMode === 'direct' ? (
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1">Disciplina Principal</label>
                    <input
                      type="text"
                      value={newMemberDiscipline}
                      onChange={(e) => setNewMemberDiscipline(e.target.value)}
                      placeholder="Ej: Salsa Cubana"
                      className="form-input text-xs"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1">Escuela</label>
                    <input
                      type="text"
                      value={activeOrgName}
                      disabled
                      className="form-input text-xs bg-gray-900 opacity-70"
                    />
                  </div>
                )}
              </div>

              {memberCreateMode === 'direct' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-300 mb-1">Rol de Baile</label>
                      <select
                        value={newMemberDanceRole}
                        onChange={(e) => setNewMemberDanceRole(e.target.value)}
                        className="form-input text-xs"
                      >
                        <option value="both">Ambos (Leader & Follower)</option>
                        <option value="leader">Líder (Leader)</option>
                        <option value="follower">Seguidor/a (Follower)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-300 mb-1">Teléfono (Opcional)</label>
                      <input
                        type="tel"
                        value={newMemberPhone}
                        onChange={(e) => setNewMemberPhone(e.target.value)}
                        placeholder="+34 600 000 000"
                        className="form-input text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1">Biografía Breve (Opcional)</label>
                    <textarea
                      value={newMemberBio}
                      onChange={(e) => setNewMemberBio(e.target.value)}
                      placeholder="Experiencia de baile o funciones en la escuela..."
                      className="form-input h-16 resize-none text-xs"
                    ></textarea>
                  </div>
                </>
              )}

            <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary text-xs">Cancelar</button>
                <button type="submit" className="btn-primary text-xs">
                  {memberCreateMode === 'direct' ? '💾 Guardar Usuario en la BD' : '📩 Guardar Invitación en BD'}
                </button>
              </div>
            </form>
          </div>
        )}
      </Modal>

      {/* ─── MODAL: PERFIL COMPLETO DE MIEMBRO ─── */}
      {selectedMemberProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="glass-panel w-full max-w-lg p-0 bg-slate-950 border-purple-500/30 shadow-2xl relative rounded-2xl overflow-hidden">
            {/* Header Gradient Banner */}
            <div className="h-28 bg-gradient-to-br from-purple-600 via-pink-500 to-cyan-500 relative">
              <button
                onClick={() => setSelectedMemberProfile(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/40 backdrop-blur text-white flex items-center justify-center hover:bg-black/60 transition text-sm font-bold"
              >
                ✕
              </button>
              <div className="absolute -bottom-8 left-6">
                <div className="w-20 h-20 rounded-2xl bg-slate-950 border-4 border-slate-950 flex items-center justify-center text-4xl shadow-xl overflow-hidden">
                  {selectedMemberProfile.avatarUrl ? (
                    <img src={selectedMemberProfile.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span>{selectedMemberProfile.avatar || '👤'}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Content Body */}
            <div className="pt-12 px-6 pb-6 space-y-5">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-heading font-extrabold text-xl text-white">{selectedMemberProfile.name}</h2>
                  <p className="text-xs text-gray-400 mt-0.5">{selectedMemberProfile.email}</p>
                </div>
                <span
                  className={`badge font-bold text-xs ${
                    selectedMemberProfile.role === 'superadmin' ? 'badge-purple' :
                    selectedMemberProfile.role === 'owner' ? 'badge-purple' :
                    selectedMemberProfile.role === 'teacher' ? 'badge-cyan' :
                    selectedMemberProfile.role === 'reception' ? 'badge-amber' : 'badge-emerald'
                  }`}
                >
                  {selectedMemberProfile.role.toUpperCase()}
                </span>
              </div>

              {selectedMemberProfile.bio && (
                <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                  <p className="text-sm text-gray-300 leading-relaxed italic">"{selectedMemberProfile.bio}"</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-900 rounded-xl p-3 border border-gray-800">
                  <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block mb-1">Disciplina</span>
                  <span className="text-sm text-purple-300 font-semibold">💃 {selectedMemberProfile.discipline}</span>
                </div>
                <div className="bg-gray-900 rounded-xl p-3 border border-gray-800">
                  <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block mb-1">Rol de Baile</span>
                  <span className="text-sm text-cyan-300 font-semibold">🎭 {formatDanceRole(selectedMemberProfile.danceRole)}</span>
                </div>
                <div className="bg-gray-900 rounded-xl p-3 border border-gray-800">
                  <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block mb-1">Estado</span>
                  <span className={`text-sm font-semibold ${selectedMemberProfile.status === 'Activo' ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {selectedMemberProfile.status === 'Activo' ? '🟢' : '🟡'} {selectedMemberProfile.status}
                  </span>
                </div>
                <div className="bg-gray-900 rounded-xl p-3 border border-gray-800">
                  <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block mb-1">Visibilidad</span>
                  <span className={`text-sm font-semibold ${selectedMemberProfile.isPublic ? 'text-emerald-400' : 'text-gray-500'}`}>
                    {selectedMemberProfile.isPublic ? '🌐 Público' : '🔒 Privado'}
                  </span>
                </div>
                <div className="bg-gray-900 rounded-xl p-3 border border-purple-500/30">
                  <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block mb-1">Nivel Técnico (Profesor)</span>
                  {currentUser && (currentUser.role === 'teacher' || currentUser.role === 'superadmin') ? (
                    <select
                      value={selectedMemberProfile.danceLevel || 'Iniciación'}
                      onChange={async (e) => {
                        const newLvl = e.target.value as 'Iniciación' | 'Intermedio' | 'Avanzado' | 'Master';
                        try {
                          await dbService.setStudentDanceLevel({
                            studentUserId: selectedMemberProfile.id,
                            danceLevel: newLvl,
                            teacherName: currentUser.name,
                          });
                          setSelectedMemberProfile({ ...selectedMemberProfile, danceLevel: newLvl });
                          setMembers((prev) =>
                            prev.map((m) => (m.id === selectedMemberProfile.id ? { ...m, danceLevel: newLvl } : m))
                          );
                          setToastMessage(`🎓 Nivel de ${selectedMemberProfile.name} actualizado a ${newLvl}.`);
                        } catch (err: any) {
                          setErrorMessage(err.message || 'Error al actualizar el nivel técnico.');
                        }
                      }}
                      className="form-input text-xs py-1 px-2 font-semibold border-purple-500/40"
                    >
                      <option value="Iniciación">Iniciación</option>
                      <option value="Intermedio">Intermedio</option>
                      <option value="Avanzado">Avanzado</option>
                      <option value="Master">Master</option>
                    </select>
                  ) : (
                    <span className="text-sm text-purple-300 font-bold">🎓 {selectedMemberProfile.danceLevel || 'Iniciación'}</span>
                  )}
                </div>
                <div className="bg-gray-900 rounded-xl p-3 border border-amber-500/30">
                  <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block mb-1">Puntos de Ranking</span>
                  <span className="text-sm text-amber-300 font-bold">🏅 {selectedMemberProfile.rankingPoints || 0} pts</span>
                </div>
              </div>

              {/* Social Links */}
              <div className="space-y-2">
                <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Redes Sociales</span>
                <div className="flex flex-wrap gap-2">
                  {selectedMemberProfile.instagram && (
                    <a
                      href={`https://instagram.com/${selectedMemberProfile.instagram.replace('@', '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-pink-500/15 border border-pink-500/30 text-pink-300 text-xs font-semibold hover:bg-pink-500/25 transition"
                    >
                      📸 Instagram: {selectedMemberProfile.instagram}
                    </a>
                  )}
                  {selectedMemberProfile.tiktok && (
                    <a
                      href={`https://tiktok.com/@${selectedMemberProfile.tiktok.replace('@', '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs font-semibold hover:bg-cyan-500/25 transition"
                    >
                      🎵 TikTok: {selectedMemberProfile.tiktok}
                    </a>
                  )}
                  {!selectedMemberProfile.instagram && !selectedMemberProfile.tiktok && (
                    <span className="text-xs text-gray-500 italic">No ha compartido redes sociales.</span>
                  )}
                </div>
              </div>

              <button
                onClick={() => setSelectedMemberProfile(null)}
                className="btn-secondary w-full justify-center text-sm py-2.5"
              >
                Cerrar Perfil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL: CONFIRMACIÓN DE SEGURIDAD (Captcha Textual) ─── */}
      {securityConfirmModal.isOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
          <div className="glass-panel w-full max-w-md p-6 sm:p-8 bg-slate-950 border-rose-500/40 shadow-2xl relative rounded-2xl">
            <button
              onClick={() => setSecurityConfirmModal({ ...securityConfirmModal, isOpen: false, typedWord: '' })}
              className="absolute top-4 right-4 text-gray-400 hover:text-white transition text-xl font-bold w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10"
            >
              ✕
            </button>

            <div className="text-center mb-5">
              <div className="w-16 h-16 rounded-2xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-3xl mx-auto mb-3">
                {securityConfirmModal.actionType === 'delete' ? '⚠️' : '🔒'}
              </div>
              <h2 className="font-heading font-extrabold text-lg text-white">{securityConfirmModal.title}</h2>
            </div>

            <p className="text-sm text-gray-300 leading-relaxed mb-4 text-center">{securityConfirmModal.message}</p>

            <div className="mb-4">
              <div className="flex items-center justify-center gap-2 mb-2">
                <span className="text-xs text-gray-400">Escribe:</span>
                <span className="px-3 py-1 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 font-mono font-bold text-sm tracking-widest select-none">
                  {securityConfirmModal.requiredWord}
                </span>
              </div>
              <input
                type="text"
                value={securityConfirmModal.typedWord}
                onChange={(e) => setSecurityConfirmModal({ ...securityConfirmModal, typedWord: e.target.value })}
                placeholder={`Escribe "${securityConfirmModal.requiredWord}" para confirmar...`}
                className="form-input text-center font-mono font-bold tracking-wider text-sm"
                autoFocus
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setSecurityConfirmModal({ ...securityConfirmModal, isOpen: false, typedWord: '' })}
                className="btn-secondary flex-1 justify-center text-sm py-2.5"
              >
                Cancelar
              </button>
              <button
                onClick={handleExecuteConfirmAction}
                disabled={securityConfirmModal.typedWord.trim().toUpperCase() !== securityConfirmModal.requiredWord}
                className={`flex-1 py-2.5 rounded-xl font-bold text-sm transition ${
                  securityConfirmModal.typedWord.trim().toUpperCase() === securityConfirmModal.requiredWord
                    ? 'bg-gradient-to-r from-rose-600 to-red-600 text-white shadow-lg shadow-rose-500/30 hover:from-rose-500 hover:to-red-500 cursor-pointer'
                    : 'bg-gray-800 text-gray-500 border border-gray-700 cursor-not-allowed'
                }`}
              >
                {securityConfirmModal.actionType === 'delete' ? '🗑️ Confirmar Eliminación' : '✅ Aplicar Cambio de Rol'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cloud Status / Cross-Device Sync Guidance Modal */}
      <Modal
        isOpen={isCloudModalOpen}
        onClose={() => setIsCloudModalOpen(false)}
        title="☁️ Estado de Conexión y Sincronización en la Nube"
      >
        <div className="space-y-4 text-sm text-gray-300">
          <div className={`p-4 rounded-xl border flex items-center gap-3 ${
            isCloudConnected 
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' 
              : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
          }`}>
            <span className="text-3xl">{isCloudConnected ? '🟢' : '🟡'}</span>
            <div>
              <div className="font-bold text-white text-base">
                {isCloudConnected ? 'Conectado a Supabase en la Nube' : 'Modo Almacenamiento Local (Dispositivo)'}
              </div>
              <div className="text-xs mt-0.5">
                {isCloudConnected
                  ? 'Sincronización multi-dispositivo activa. Cualquier cambio se verá de inmediato en todos los ordenadores y móviles.'
                  : 'Supabase en la nube no responde (posiblemente pausado por inactividad). La aplicación funciona en modo seguro guardando los datos en este navegador.'}
              </div>
            </div>
          </div>

          <div className="bg-slate-900/60 p-3.5 rounded-xl border border-white/5 space-y-1.5">
            <h4 className="font-bold text-white text-xs flex items-center gap-1.5">
              <span>❓</span> ¿Por qué veo un usuario en el ordenador y no en el móvil?
            </h4>
            <p className="text-xs text-gray-300 leading-relaxed">
              En las cuentas gratuitas de Supabase, los proyectos se <strong>pausan automáticamente tras 7 días de inactividad</strong>. Al pausarse, la base de datos central deja de responder por internet. Para que no pierdas tu trabajo, la aplicación guarda automáticamente cada usuario en el navegador local de ese dispositivo.
            </p>
          </div>

          <div className="bg-gradient-to-br from-indigo-950/40 to-purple-950/40 p-4 rounded-xl border border-indigo-500/30 space-y-2.5">
            <div className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
              <span>🛠️</span> Pasos para activar la sincronización entre todos los dispositivos:
            </div>
            <ol className="text-xs text-gray-200 list-decimal list-inside space-y-2 pl-1">
              <li>
                Entra a <a href="https://supabase.com/dashboard" target="_blank" rel="noopener noreferrer" className="text-sky-400 underline font-semibold">supabase.com/dashboard</a> con tu cuenta.
              </li>
              <li>
                Si tu proyecto dice <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono font-bold">PAUSED</span>, pulsa el botón verde <span className="text-emerald-400 font-bold">"Restore Project"</span> (tardará 1 minuto en reactivarse).
              </li>
              <li>
                Si has creado un proyecto nuevo de Supabase, copia su <strong>Project URL</strong> y <strong>Anon Key</strong> en el archivo <code className="bg-black/40 px-1 py-0.5 rounded text-purple-300">.env.local</code>.
              </li>
              <li>
                Haz clic en el botón de abajo <strong>"Comprobar Conexión Ahora"</strong>.
              </li>
            </ol>
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              onClick={() => setIsCloudModalOpen(false)}
              className="btn-secondary flex-1 justify-center text-xs py-2.5"
            >
              Cerrar
            </button>
            <button
              onClick={handleCheckCloudConnection}
              disabled={isCheckingCloud}
              className="btn-primary flex-1 justify-center text-xs py-2.5 flex items-center gap-2"
            >
              {isCheckingCloud ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                  Comprobando...
                </>
              ) : (
                '🔄 Comprobar Conexión Ahora'
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* SuperAdmin Edit Member Modal */}
      {currentUser?.role === 'superadmin' && isEditMemberModalOpen && (
        <Modal
          isOpen={isEditMemberModalOpen}
          onClose={() => setIsEditMemberModalOpen(false)}
          title={`✏️ Editar Usuario: ${editMemberName}`}
        >
          <form onSubmit={handleSaveEditMember} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Nombre Completo</label>
                <input
                  type="text"
                  value={editMemberName}
                  onChange={(e) => setEditMemberName(e.target.value)}
                  className="form-input text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Correo Electrónico</label>
                <input
                  type="email"
                  value={editMemberEmail}
                  onChange={(e) => setEditMemberEmail(e.target.value)}
                  className="form-input text-xs"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Rol en la Plataforma</label>
                <select
                  value={editMemberRole}
                  onChange={(e) => setEditMemberRole(e.target.value)}
                  className="form-input text-xs font-semibold"
                >
                  <option value="superadmin">👑 SUPERADMIN</option>
                  <option value="owner">🏛️ DIRECTOR</option>
                  <option value="admin">⚙️ ADMINISTRADOR</option>
                  <option value="teacher">🕺 PROFESOR</option>
                  <option value="reception">📋 RECEPCIÓN</option>
                  <option value="student">💃 ALUMNO</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Estado de la Cuenta</label>
                <select
                  value={editMemberStatus}
                  onChange={(e) => setEditMemberStatus(e.target.value)}
                  className="form-input text-xs font-semibold"
                >
                  <option value="Activo">🟢 Activo</option>
                  <option value="Inactivo">🔴 Inactivo</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Disciplina Principal</label>
                <input
                  type="text"
                  value={editMemberDiscipline}
                  onChange={(e) => setEditMemberDiscipline(e.target.value)}
                  placeholder="Ej: Salsa & Bachata"
                  className="form-input text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Rol de Baile</label>
                <select
                  value={editMemberDanceRole}
                  onChange={(e) => setEditMemberDanceRole(e.target.value as any)}
                  className="form-input text-xs"
                >
                  <option value="both">Ambos (Leader & Follower)</option>
                  <option value="leader">Líder (Leader)</option>
                  <option value="follower">Seguidor/a (Follower)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Teléfono (Opcional)</label>
                <input
                  type="tel"
                  value={editMemberPhone}
                  onChange={(e) => setEditMemberPhone(e.target.value)}
                  placeholder="+34 600 000 000"
                  className="form-input text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Nueva Contraseña (Opcional)</label>
                <input
                  type="password"
                  value={editMemberPassword}
                  onChange={(e) => setEditMemberPassword(e.target.value)}
                  placeholder="Dejar en blanco para no cambiarla"
                  className="form-input text-xs"
                  minLength={6}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Biografía / Notas</label>
              <textarea
                value={editMemberBio}
                onChange={(e) => setEditMemberBio(e.target.value)}
                placeholder="Breve descripción o notas internas del usuario..."
                className="form-input text-xs h-16 resize-none"
              />
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsEditMemberModalOpen(false)}
                className="btn-secondary flex-1 justify-center text-xs py-2.5 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn-primary flex-1 justify-center text-xs py-2.5 cursor-pointer"
              >
                💾 Guardar Cambios en BD
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Mobile Native-Style Bottom Navigation Bar (Perfil primero, sin menú superior ni hamburguesa) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-md border-t border-gray-800 px-1.5 py-1.5 flex items-center justify-around">
        {[
          { id: 'student_profile', icon: '👤', label: currentUser ? 'Perfil' : 'Entrar' },
          { id: 'programs', icon: '💃', label: 'Clases' },
          { id: 'community', icon: '💬', label: 'Comunidad' },
          { id: 'socials', icon: '🎉', label: 'Eventos' },
          { id: 'quests', icon: '🏆', label: 'Retos' },
          ...(currentUser && ['teacher', 'owner', 'admin', 'reception', 'superadmin'].includes(currentUser.role)
            ? [
                {
                  id:
                    currentUser.role === 'superadmin'
                      ? 'saas_management'
                      : currentUser.role === 'reception'
                      ? 'attendance'
                      : currentUser.role === 'admin'
                      ? 'dashboard'
                      : 'school_management',
                  icon: '⚙️',
                  label: 'Gestión',
                },
              ]
            : []),
        ].map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if ((item.id === 'student_profile' || item.id === 'quests') && !currentUser) {
                  setIsAuthModalOpen(true);
                } else {
                  navigateTo(item.id);
                }
              }}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl text-[10px] font-semibold transition ${
                isActive ? 'text-purple-400 bg-purple-500/15' : 'text-gray-400 hover:text-white'
              }`}
            >
              <span className="text-base leading-none">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modal: QR de Puerta para Clase o Evento */}
      <Modal
        isOpen={!!qrDoorModal}
        onClose={() => setQrDoorModal(null)}
        title={qrDoorModal?.title || 'QR de Entrada'}
      >
        {qrDoorModal && (
          <div className="space-y-4 text-center">
            <div className="inline-block p-4 rounded-2xl bg-white shadow-xl">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(
                  `${typeof window !== 'undefined' ? window.location.origin : ''}?checkin=${qrDoorModal.code}`
                )}`}
                alt={`QR ${qrDoorModal.code}`}
                className="w-56 h-56 mx-auto"
              />
            </div>
            <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
              <p className="text-[11px] text-gray-400 mb-1">Código manual de entrada:</p>
              <p className="font-mono text-2xl font-black tracking-widest text-emerald-400">{qrDoorModal.code}</p>
            </div>
            <p className="text-xs text-gray-400">
              Los alumnos pueden escanear este QR con la cámara del móvil o introducir el código en{' '}
              <strong className="text-white">📲 Fichar Entrada QR</strong> para sumar puntos de ranking y completar retos de asistencia.
            </p>
            <button type="button" onClick={() => setQrDoorModal(null)} className="btn-primary w-full justify-center text-xs">
              Cerrar
            </button>
          </div>
        )}
      </Modal>

      {/* Modal: Alumno Fichar Entrada QR */}
      <Modal
        isOpen={isCheckinModalOpen}
        onClose={() => {
          setIsQrCameraActive(false);
          setIsCheckinModalOpen(false);
        }}
        title="📲 Fichar Entrada con Código QR"
      >
        <form
          onSubmit={(e) => {
            handleQrCheckIn(e);
          }}
          className="space-y-4"
        >
          <p className="text-xs text-gray-400">
            Escanea el QR con la cámara del móvil o introduce el código de la puerta (ej:{' '}
            <code className="text-emerald-300">CL-XXXXXX</code> o <code className="text-emerald-300">EV-XXXXXX</code>) para sumar puntos de ranking y avanzar en tus retos.
          </p>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                setQrScannerError('');
                setIsQrCameraActive((prev) => !prev);
              }}
              className="btn-secondary w-full justify-center text-xs border-purple-500/40 text-purple-300"
            >
              {isQrCameraActive ? '⏹️ Cerrar Cámara' : '📷 Escanear QR con Cámara del Móvil'}
            </button>
            {isQrCameraActive && (
              <div className="rounded-xl overflow-hidden border border-purple-500/40 bg-black">
                <video ref={qrVideoRef} playsInline muted className="w-full max-h-56 object-cover" />
              </div>
            )}
            {qrScannerError && <p className="text-[11px] text-amber-300">{qrScannerError}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">Código de Entrada</label>
            <input
              type="text"
              value={checkinCodeInput}
              onChange={(e) => setCheckinCodeInput(e.target.value.toUpperCase())}
              placeholder="Ej: CL-A1B2C3"
              className="form-input font-mono text-center text-base tracking-widest uppercase"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setIsQrCameraActive(false);
                setIsCheckinModalOpen(false);
              }}
              className="btn-secondary text-xs"
            >
              Cancelar
            </button>
            <button type="submit" className="btn-primary text-xs">
              ✅ Validar Entrada
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Visor de Temario del Curso */}
      <Modal
        isOpen={!!viewingProgram}
        onClose={() => setViewingProgram(null)}
        title={`📖 ${viewingProgram?.name || 'Temario del Curso'}`}
      >
        {viewingProgram && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="badge badge-purple">{viewingProgram.level}</span>
              <span className="badge badge-cyan">{viewingProgram.discipline}</span>
              <span className="badge badge-amber">⚡ +{viewingProgram.xpPoints} XP</span>
              <span className="text-xs text-gray-400">
                Profes: {(viewingProgram.teacherNames || []).join(', ') || 'Por asignar'}
              </span>
            </div>
            {viewingProgram.description && (
              <p className="text-xs text-gray-300 bg-gray-950 p-3 rounded-xl border border-gray-800 leading-relaxed">
                {viewingProgram.description}
              </p>
            )}
            <div className="space-y-2.5 max-h-[52vh] overflow-y-auto pr-1">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Módulos y Contenido</h3>
              {(viewingProgram.modules || []).length === 0 ? (
                <p className="text-xs text-gray-500 italic">Este curso aún no tiene módulos detallados.</p>
              ) : (
                (viewingProgram.modules || []).map((mod, idx) => (
                  <div key={mod.id || idx} className="p-3 rounded-xl bg-gray-900 border border-gray-800 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">
                        {idx + 1}. {mod.title}
                      </span>
                      {mod.duration && <span className="text-[10px] text-cyan-300 font-semibold">{mod.duration}</span>}
                    </div>
                    {mod.notes && <p className="text-[11px] text-gray-400 leading-relaxed">{mod.notes}</p>}
                    {mod.videoUrl && (
                      <a
                        href={mod.videoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-purple-300 hover:text-purple-200 underline"
                      >
                        🎬 Ver vídeo de referencia
                      </a>
                    )}
                  </div>
                ))
              )}
            </div>
            <div className="flex justify-end pt-2">
              <button type="button" onClick={() => setViewingProgram(null)} className="btn-primary text-xs">
                Cerrar Temario
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Full-Screen Image Lightbox Modal (Flyers & Profile Photos) */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-fade-in"
        >
          <div className="w-full max-w-2xl flex items-center justify-between mb-3">
            <span className="text-white font-heading font-bold text-sm truncate pr-4">{lightboxImage.title}</span>
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition"
            >
              ✕ Cerrar
            </button>
          </div>
          <img
            src={lightboxImage.url}
            alt={lightboxImage.title}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[82vh] max-w-full rounded-2xl object-contain shadow-2xl border border-white/10"
          />
        </div>
      )}
    </div>
  );
}
