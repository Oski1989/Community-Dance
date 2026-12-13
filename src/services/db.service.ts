import { supabase } from '@/lib/supabase/client';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  isPublic: boolean;
  discipline: string;
  danceRole?: string;
  instagram?: string;
  tiktok?: string;
  facebook?: string;
  youtube?: string;
  bio?: string;
  phone?: string;
  birthdate?: string;
  avatar?: string;
  avatarUrl?: string;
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

export interface SiteConfig {
  siteName: string;
  siteTagline: string;
  heroTitle: string;
  heroSubtitle: string;
  logoUrl?: string;
  instagramUrl: string;
  facebookUrl: string;
  tiktokUrl: string;
  youtubeUrl: string;
}

export interface SchoolLinkRequest {
  id: string;
  teacherId: string;
  teacherName: string;
  direction: 'school_to_teacher' | 'teacher_to_school';
  status: 'pending';
  createdAt?: string;
}

export interface SchoolItem {
  id: string;
  name: string;
  slug: string;
  isPrimary?: boolean;
  ownerId: string;
  ownerName: string;
  location: string;
  plan: 'free' | 'pro';
  linkedTeacherIds: string[];
  pendingRequests: SchoolLinkRequest[];
}

export interface RewardItem {
  id: string;
  title: string;
  description: string;
  costPoints: number;
  schoolId?: string;
  schoolName?: string;
  redeemedBy?: Array<{ userId: string; userName: string; redeemedAt: string }>;
}

export interface ProgramItem {
  id: string;
  name: string;
  discipline: string;
  level: string;
  description?: string;
  modulesCount: number;
  xpPoints: number;
  modules: Array<{ id: string; title: string; videoUrl: string; duration?: string; notes?: string }>;
  teacherIds?: string[];
  teacherNames?: string[];
  schoolId?: string;
  schoolName?: string;
}

export interface EnrolledStudent {
  reservationId: string;
  userId: string;
  name: string;
  email: string;
  avatarUrl?: string;
  danceRole: string;
  status: string;
  attendance: 'present' | 'absent' | 'pending';
}

export interface SessionItem {
  id: string;
  groupId?: string;
  name: string;
  time: string;
  confirmed: number;
  capacity: number;
  leaders: number;
  followers: number;
  waitlist: number;
  teacherIds?: string[];
  teacherNames?: string[];
  schoolId?: string;
  schoolName?: string;
  createdById?: string;
  isListPublic?: boolean;
  attendanceByDate?: Record<string, Record<string, 'present' | 'absent'>>;
  checkinCode?: string;
  enrolledStudents?: EnrolledStudent[];
}

export interface QuestItem {
  id: string;
  title: string;
  program: string;
  points: number;
  status: 'in_progress' | 'submitted' | 'approved';
  teacher: string;
  teacherId?: string;
  linkedType?: 'none' | 'program' | 'session' | 'social_event';
  linkedId?: string;
  linkedName?: string;
  rewardType?: 'points' | 'benefit' | 'both';
  benefitText?: string;
  streakTarget?: number;
  streakScope?: 'classes' | 'socials' | 'any';
  streakProgress?: Record<string, string[]>;
  submittedByUserIds?: string[];
  approvedUserIds?: string[];
}

export interface CommunityPostItem {
  id: string;
  user: string;
  avatarUrl?: string;
  role: string;
  time: string;
  content: string;
  likes: number;
}

export interface SocialAttendee {
  userId: string;
  name: string;
  avatarUrl?: string;
  danceRole?: string;
  rsvpStatus?: 'going' | 'maybe';
  attendance?: 'present' | 'absent' | 'pending';
}

export interface SocialEventItem {
  id: string;
  title: string;
  date: string;
  location: string;
  description: string;
  price: string;
  organizer: string;
  badge: string;
  capacity?: number;
  flyerUrl?: string;
  schoolId?: string;
  schoolName?: string;
  ownerId?: string;
  createdAt?: string;
  isListPublic?: boolean;
  attendanceByDate?: Record<string, Record<string, 'present' | 'absent'>>;
  checkinCode?: string;
  attendees?: SocialAttendee[];
}

const STORAGE_KEYS = {
  ORGANIZATION: 'comuny_db_organization',
  MEMBERS: 'comuny_db_members',
  PROGRAMS: 'comuny_db_programs',
  SESSIONS: 'comuny_db_sessions',
  QUESTS: 'comuny_db_quests',
  COMMUNITY_POSTS: 'comuny_db_community_posts',
  SOCIAL_EVENTS: 'comuny_db_social_events',
  NOTIFICATIONS: 'comuny_db_notifications',
  DELETED_MEMBERS: 'comuny_db_deleted_members',
  PENDING_WRITES: 'comuny_db_pending_writes',
};

// Default bootstrap superadmin account
const BOOTSTRAP_SUPERADMIN: UserProfile = {
  id: 'ee1c44a2-b0eb-49f7-bf1c-af16512cad0f',
  name: 'SuperAdmin Global',
  email: 'superadmin@comunydance.com',
  password: 'PlazaDance2026!',
  role: 'superadmin',
  status: 'Activo',
  isPublic: true,
  discipline: 'Dirección & SaaS',
  danceRole: 'both',
  avatar: '👑',
  bio: 'SuperAdministrador Global de Comuny Dance',
};

// Default seed accounts — one per privilege level matching Supabase records
const SEED_ACCOUNTS: UserProfile[] = [
  {
    id: '054bebc0-219d-4337-9a8d-6300eeff24f0',
    name: 'Director General',
    email: 'director@comunydance.com',
    password: 'Director2026!',
    role: 'owner',
    status: 'Activo',
    isPublic: true,
    discipline: 'Dirección & Gestión',
    danceRole: 'both',
    avatar: '🏛️',
    bio: 'Director general de plataforma y gestión',
  },
  {
    id: '4cfebfa1-4cb6-4535-8a75-dbc8e3c17b30',
    name: 'Administrador',
    email: 'admin@comunydance.com',
    password: 'Admin2026!',
    role: 'admin',
    status: 'Activo',
    isPublic: true,
    discipline: 'Administración',
    danceRole: 'both',
    avatar: '⚙️',
    bio: 'Administrador del sistema Comuny Dance',
  },
  {
    id: '9ca23ccf-2672-433a-b78d-0ca4dc331198',
    name: 'Profesor SBK',
    email: 'profesor@comunydance.com',
    password: 'Profesor2026!',
    role: 'teacher',
    status: 'Activo',
    isPublic: true,
    discipline: 'Salsa & Bachata',
    danceRole: 'leader',
    avatar: '🕺',
    bio: 'Profesor de ritmos latinos y formación',
  },
  {
    id: 'ed783884-cbf0-40cd-a80f-550330923c67',
    name: 'Recepción & Soporte',
    email: 'recepcion@comunydance.com',
    password: 'Recepcion2026!',
    role: 'reception',
    status: 'Activo',
    isPublic: true,
    discipline: 'Gestión & Recepción',
    danceRole: 'both',
    avatar: '📋',
    bio: 'Atención a la comunidad y soporte',
  },
  {
    id: '7440c279-bc49-4047-ba6e-cc54ae22942e',
    name: 'Bailarín / Alumno',
    email: 'alumno@comunydance.com',
    password: 'Alumno2026!',
    role: 'student',
    status: 'Activo',
    isPublic: true,
    discipline: 'Salsa & Bachata',
    danceRole: 'both',
    avatar: '💃',
    bio: 'Miembro de la comunidad Comuny Dance',
  },
];

// Default organization
const DEFAULT_ORGANIZATION = {
  id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  name: 'Comuny Dance',
  slug: 'comuny-dance',
  description: 'Plataforma Global y Comunidad de Baile',
};

// Circuit-breaker for network DNS resolution to avoid blocking on offline/paused Supabase projects
let isSupabaseOnline = true;
let lastCheckTime = 0;

function markSupabaseOffline() {
  isSupabaseOnline = false;
  lastCheckTime = Date.now();
}

function markSupabaseOnline() {
  isSupabaseOnline = true;
}

async function safeDbCall<T = any>(callFn: () => any, ms: number = 5000): Promise<T | null> {
  // If recently marked offline, don't stall on Windows DNS getaddrinfo
  if (!isSupabaseOnline && Date.now() - lastCheckTime < 20000) {
    return null;
  }

  let timer: any;
  const timeoutPromise = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      markSupabaseOffline();
      resolve(null);
    }, ms);
  });

  try {
    const res = await Promise.race([Promise.resolve(callFn()), timeoutPromise]);
    clearTimeout(timer);
    if (res !== null) markSupabaseOnline();
    return res;
  } catch (err: any) {
    clearTimeout(timer);
    if (err?.code === 'ENOTFOUND' || err?.message?.includes('fetch failed')) {
      markSupabaseOffline();
    }
    return null;
  }
}

// ─── Pending Write Queue ─────────────────────────────────────────────────────
// When Supabase is offline, write operations are queued here and replayed on reconnect.
interface PendingWrite {
  id: string;
  table: string;
  op: 'upsert' | 'update' | 'delete';
  payload: any;
  filter?: { column: string; value: string };
  timestamp: number;
}

function queuePendingWrite(write: Omit<PendingWrite, 'id' | 'timestamp'>) {
  const pending = loadStorage<PendingWrite[]>(STORAGE_KEYS.PENDING_WRITES, []);
  pending.push({ ...write, id: `pw_${Date.now()}`, timestamp: Date.now() });
  saveStorage(STORAGE_KEYS.PENDING_WRITES, pending);
}

async function flushPendingWrites(): Promise<number> {
  const pending = loadStorage<PendingWrite[]>(STORAGE_KEYS.PENDING_WRITES, []);
  if (pending.length === 0) return 0;

  let synced = 0;
  const remaining: PendingWrite[] = [];

  for (const pw of pending) {
    let success = false;
    try {
      if (pw.op === 'upsert') {
        const res: any = await safeDbCall(() => supabase.from(pw.table).upsert(pw.payload), 3000);
        success = res !== null && !res.error;
      } else if (pw.op === 'update' && pw.filter) {
        const res: any = await safeDbCall(() =>
          supabase.from(pw.table).update(pw.payload).eq(pw.filter!.column, pw.filter!.value), 3000);
        success = res !== null && !res.error;
      } else if (pw.op === 'delete' && pw.filter) {
        const res: any = await safeDbCall(() =>
          supabase.from(pw.table).delete().eq(pw.filter!.column, pw.filter!.value), 3000);
        success = res !== null && !res.error;
      }
    } catch {
      // keep in queue
    }

    if (success) {
      synced++;
    } else {
      remaining.push(pw);
    }
  }

  saveStorage(STORAGE_KEYS.PENDING_WRITES, remaining);
  return synced;
}

// In-memory fallback if localStorage is unavailable
const memoryStorage = new Map<string, any>();

function loadStorage<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') {
    return memoryStorage.has(key) ? memoryStorage.get(key) : defaultValue;
  }
  try {
    const item = window.localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (e) {
    return memoryStorage.has(key) ? memoryStorage.get(key) : defaultValue;
  }
}

function saveStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') {
    memoryStorage.set(key, value);
    return;
  }
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    memoryStorage.set(key, value);
  } catch (e) {
    memoryStorage.set(key, value);
  }
}

class DatabaseService {
  isCloudActive(): boolean {
    return isSupabaseOnline;
  }

  async checkCloudConnection(): Promise<boolean> {
    try {
      const res: any = await safeDbCall(() => supabase.from('organizations').select('id').limit(1), 700);
      return res !== null && !res.error;
    } catch {
      return false;
    }
  }

  /**
   * Flush all pending offline writes back to Supabase (call when cloud is re-detected online)
   */
  async syncPendingWrites(): Promise<number> {
    return flushPendingWrites();
  }

  /** How many pending writes are queued */
  getPendingWritesCount(): number {
    return loadStorage<any[]>(STORAGE_KEYS.PENDING_WRITES, []).length;
  }

  /**
   * Get or initialize the primary active organization
   */
  async getPrimaryOrganization(): Promise<{ id: string; name: string; slug: string }> {
    try {
      const res: any = await safeDbCall(() =>
        supabase.from('organizations').select('id, name, slug').limit(1)
      );

      if (res && !res.error && res.data && res.data.length > 0) {
        saveStorage(STORAGE_KEYS.ORGANIZATION, res.data[0]);
        return res.data[0];
      }

      // Try creating in Supabase if empty
      const createRes: any = await safeDbCall(() =>
        supabase.from('organizations').insert({
          name: DEFAULT_ORGANIZATION.name,
          slug: DEFAULT_ORGANIZATION.slug,
          description: DEFAULT_ORGANIZATION.description,
        }).select('id, name, slug').single()
      );

      if (createRes && !createRes.error && createRes.data) {
        saveStorage(STORAGE_KEYS.ORGANIZATION, createRes.data);
        return createRes.data;
      }
    } catch (err) {
      // Offline / network notice
    }

    return loadStorage(STORAGE_KEYS.ORGANIZATION, DEFAULT_ORGANIZATION);
  }

  /**
   * Fetch all registered members from DB (Profiles + Org Members)
   */
  async getMembers(): Promise<UserProfile[]> {
    const deletedIds = loadStorage<string[]>(STORAGE_KEYS.DELETED_MEMBERS, []);

    // 1. In browser environment: fetch directly from our backend API route which has full Supabase admin access
    if (typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/members', { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.members)) {
            const valid = json.members.filter((m: any) => !deletedIds.includes(m.id));
            saveStorage(STORAGE_KEYS.MEMBERS, valid);
            return valid;
          }
        }
      } catch (apiErr) {
        // Fallback to direct client call below
      }
    }

    // 2. Direct Supabase query (for SSR, testing, or API route fallback)
    let remoteMembers: UserProfile[] = [];
    try {
      const profRes: any = await safeDbCall(() => supabase.from('profiles').select('*'), 4000);
      const orgMemRes: any = await safeDbCall(() => supabase.from('organization_members').select('*'), 4000);

      const dbProfiles = profRes?.data;
      const dbOrgMembers = orgMemRes?.data;

      if (dbProfiles && dbProfiles.length > 0) {
        const orgMap = new Map<string, string>();
        if (dbOrgMembers) {
          dbOrgMembers.forEach((om: any) => {
            orgMap.set(om.user_id, om.role);
          });
        }

        remoteMembers = dbProfiles.map((p: any) => {
          let meta: any = {};
          if (p.nickname && p.nickname.startsWith('{') && p.nickname.endsWith('}')) {
            try { meta = JSON.parse(p.nickname); } catch { }
          }

          const orgRole = orgMap.get(p.id);
          let role = 'student';
          if (p.system_role === 'superadmin' || p.global_role === 'superadmin') {
            role = 'superadmin';
          } else if (orgRole) {
            role = orgRole;
          }

          const email = p.email || `${(p.full_name || 'usuario').toLowerCase().replace(/\s+/g, '')}@comunydance.com`;

          return {
            id: p.id,
            name: p.full_name || 'Usuario',
            email,
            role,
            status: 'Activo',
            isPublic: meta.isPublic ?? true,
            discipline: meta.discipline || (role === 'teacher' ? 'Profesor SBK' : 'Salsa & Bachata'),
            danceRole: meta.danceRole || p.dance_role || 'both',
            instagram: meta.instagram || '',
            tiktok: meta.tiktok || '',
            facebook: meta.facebook || '',
            youtube: meta.youtube || '',
            bio: meta.bio || '',
            avatar: role === 'superadmin' ? '👑' : role === 'teacher' ? '🕺' : role === 'reception' ? '👩‍💼' : '💃',
            avatarUrl: p.avatar_url || '',
            password: meta.password || undefined,
          };
        });
      }
    } catch (err) {
      // Offline / network notice
    }

    // ── SUPABASE IS SOURCE OF TRUTH (Browser) / MERGE WITH MEMORY STORE (Tests) ──
    if (remoteMembers.length > 0) {
      const supabaseMembers = remoteMembers.filter((m) => !deletedIds.includes(m.id));
      if (typeof window !== 'undefined') {
        saveStorage(STORAGE_KEYS.MEMBERS, supabaseMembers);
        return supabaseMembers;
      }
      // Node/Test environment: keep in-memory test records alongside remote records
      const remoteIds = new Set(remoteMembers.map((m) => m.id));
      const stored = loadStorage<UserProfile[]>(STORAGE_KEYS.MEMBERS, []);
      const localOnlyMembers = stored.filter(
        (m) => !remoteIds.has(m.id) && !deletedIds.includes(m.id)
      );
      const finalMembers = [...supabaseMembers, ...localOnlyMembers];
      saveStorage(STORAGE_KEYS.MEMBERS, finalMembers);
      return finalMembers;
    }

    // ── OFFLINE FALLBACK ──────────────────────────────────────────────────────
    const defaultAccounts = [BOOTSTRAP_SUPERADMIN, ...SEED_ACCOUNTS].filter((m) => !deletedIds.includes(m.id));
    const stored = loadStorage<UserProfile[] | null>(STORAGE_KEYS.MEMBERS, null);
    const localMembers: UserProfile[] = stored !== null ? stored : defaultAccounts;
    return localMembers.filter((m) => !deletedIds.includes(m.id));
  }

  /**
   * Create a user in the database (with all forms / roles)
   */
  async createMember(params: {
    name: string;
    email: string;
    password?: string;
    role: string;
    discipline?: string;
    danceRole?: string;
    phone?: string;
    bio?: string;
    avatar?: string;
  }): Promise<UserProfile> {
    const cleanEmail = params.email.trim().toLowerCase();
    const cleanName = params.name.trim();
    const role = params.role || 'student';

    // ✅ ONLY use the server API route — it creates real Supabase Auth accounts
    // so users can log in from any device (mobile, tablet, another computer).
    // Never fall back to a local UUID because that would NOT create an auth account.
    if (typeof window !== 'undefined') {
      const res = await fetch('/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const json = await res.json();
      if (res.ok && json.success && json.member) {
        const currentList = loadStorage<UserProfile[]>(STORAGE_KEYS.MEMBERS, []);
        const updatedList = [json.member, ...currentList.filter((m) => m.id !== json.member.id)];
        saveStorage(STORAGE_KEYS.MEMBERS, updatedList);
        return json.member;
      }
      // Surface the real error to the UI instead of silently falling back
      throw new Error(json.error || `Error al crear usuario (HTTP ${res.status}). Comprueba la conexión con Supabase.`);
    }

    // Server-side only fallback (SSR / test runner) — uses direct Supabase admin
    const org = await this.getPrimaryOrganization();
    const isSuper = role === 'superadmin';

    const meta = {
      bio: params.bio || '',
      danceRole: params.danceRole || 'both',
      discipline: params.discipline || (role === 'teacher' ? 'Profesor SBK' : 'Salsa & Bachata'),
      isPublic: true,
      password: params.password,
    };

    // On server: insert via service-role to get a placeholder (tests only)
    const generatedId = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : '00000000-0000-0000-0000-' + Date.now().toString().padStart(12, '0');

    await safeDbCall(() =>
      supabase.from('profiles').upsert({
        id: generatedId,
        email: cleanEmail,
        full_name: cleanName,
        system_role: isSuper ? 'superadmin' : 'user',
        nickname: JSON.stringify(meta),
        phone: params.phone || null,
        updated_at: new Date().toISOString(),
      })
    );

    await safeDbCall(() =>
      supabase.from('organization_members').upsert(
        {
          organization_id: org.id,
          user_id: generatedId,
          role: isSuper ? 'owner' : (role as any),
        },
        { onConflict: 'organization_id,user_id' }
      )
    );

    const newMember: UserProfile = {
      id: generatedId,
      name: cleanName,
      email: cleanEmail,
      password: params.password,
      role: role,
      status: 'Activo',
      isPublic: true,
      discipline: meta.discipline,
      danceRole: meta.danceRole,
      bio: meta.bio,
      phone: params.phone || '',
      avatar: params.avatar || (role === 'superadmin' ? '👑' : role === 'teacher' ? '🕺' : role === 'reception' ? '👩‍💼' : '💃'),
    };

    const currentList = await this.getMembers();
    const updatedList = [newMember, ...currentList.filter((m) => m.email !== cleanEmail)];
    saveStorage(STORAGE_KEYS.MEMBERS, updatedList);

    return newMember;
  }

  /**
   * Update full member profile in the database (name, email, role, status, password, phone, discipline, danceRole, bio, isPublic)
   */
  async updateMember(
    userId: string,
    updates: Partial<{
      name: string;
      email: string;
      role: string;
      status: string;
      password?: string;
      discipline?: string;
      danceRole?: string;
      phone?: string;
      birthdate?: string;
      bio?: string;
      instagram?: string;
      tiktok?: string;
      facebook?: string;
      youtube?: string;
      isPublic?: boolean;
      avatarUrl?: string;
      socialVisibility?: 'public' | 'match_only';
      matchedUserIds?: string[];
      ritmoPoints?: number;
      plan?: 'free' | 'pro';
    }>
  ): Promise<UserProfile> {
    // 1. Browser: call server API route for reliable Supabase persistence (no silent local fallback)
    if (typeof window !== 'undefined') {
      const res = await fetch('/api/members', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, updates }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        const current = loadStorage<UserProfile[]>(STORAGE_KEYS.MEMBERS, []);
        const updated = current.map((m) => (m.id === userId ? { ...m, ...updates } : m));
        saveStorage(STORAGE_KEYS.MEMBERS, updated);
        const found = updated.find((m) => m.id === userId);
        return found || ({ id: userId, name: updates.name || 'Usuario', email: updates.email || '', role: updates.role || 'student', status: 'Activo', isPublic: updates.isPublic ?? true, discipline: updates.discipline || 'Salsa & Bachata', ...updates } as UserProfile);
      }
      throw new Error(json.error || `Error al actualizar el perfil en Supabase (HTTP ${res.status}).`);
    }

    // 2. Direct Supabase / fallback update
    const org = await this.getPrimaryOrganization();
    const isSuper = updates.role === 'superadmin';

    const metaUpdates: any = {};
    if (updates.bio !== undefined) metaUpdates.bio = updates.bio;
    if (updates.danceRole !== undefined) metaUpdates.danceRole = updates.danceRole;
    if (updates.discipline !== undefined) metaUpdates.discipline = updates.discipline;
    if (updates.isPublic !== undefined) metaUpdates.isPublic = updates.isPublic;
    if (updates.password !== undefined) metaUpdates.password = updates.password;

    const profilePayload: any = { id: userId, updated_at: new Date().toISOString() };
    if (updates.name !== undefined) profilePayload.full_name = updates.name;
    if (updates.phone !== undefined) profilePayload.phone = updates.phone;
    if (updates.avatarUrl !== undefined) profilePayload.avatar_url = updates.avatarUrl;
    if (Object.keys(metaUpdates).length > 0) profilePayload.nickname = JSON.stringify(metaUpdates);
    if (updates.role !== undefined) {
      profilePayload.system_role = isSuper ? 'superadmin' : 'user';
    }

    await safeDbCall(() => supabase.from('profiles').upsert(profilePayload));

    if (updates.role !== undefined) {
      const orgPayload = {
        organization_id: org.id,
        user_id: userId,
        role: isSuper ? 'owner' : (updates.role as any),
      };
      await safeDbCall(() =>
        supabase.from('organization_members').upsert(orgPayload, { onConflict: 'organization_id,user_id' })
      );
    }

    // 3. Update local storage
    const current = await this.getMembers();
    let updatedMember: UserProfile | null = null;
    const updated = current.map((m) => {
      if (m.id === userId) {
        updatedMember = {
          ...m,
          ...updates,
          name: updates.name !== undefined && updates.name.trim() !== '' ? updates.name.trim() : m.name,
          email: updates.email !== undefined && updates.email.trim() !== '' ? updates.email.trim().toLowerCase() : m.email,
          role: updates.role !== undefined ? updates.role : m.role,
          status: updates.status !== undefined ? updates.status : m.status,
          discipline: updates.discipline !== undefined ? updates.discipline : m.discipline,
          danceRole: updates.danceRole !== undefined ? updates.danceRole : m.danceRole,
          phone: updates.phone !== undefined ? updates.phone : m.phone,
          bio: updates.bio !== undefined ? updates.bio : m.bio,
          isPublic: updates.isPublic !== undefined ? updates.isPublic : m.isPublic,
          avatarUrl: updates.avatarUrl !== undefined ? updates.avatarUrl : m.avatarUrl,
          password: updates.password && updates.password.trim() !== '' ? updates.password : m.password,
        };
        return updatedMember;
      }
      return m;
    });

    saveStorage(STORAGE_KEYS.MEMBERS, updated);
    if (!updatedMember) {
      throw new Error('Usuario no encontrado');
    }
    return updatedMember;
  }

  /**
   * Update member role in the database
   */
  async updateMemberRole(userId: string, newRole: string): Promise<void> {
    await this.updateMember(userId, { role: newRole });
  }

  /**
   * Toggle member active status in the database
   */
  async updateMemberStatus(userId: string, isActive: boolean): Promise<void> {
    await this.updateMember(userId, { status: isActive ? 'Activo' : 'Inactivo' });
  }

  /**
   * Delete member from the database (persisting deletion so it never resurrects)
   */
  async deleteMember(userId: string): Promise<void> {
    // 1. Browser: call server API route for reliable Supabase deletion
    if (typeof window !== 'undefined') {
      try {
        await fetch(`/api/members?userId=${encodeURIComponent(userId)}`, {
          method: 'DELETE',
        });
      } catch (apiErr) {
        // Fallback below
      }
    }

    // 2. Direct Supabase call
    await safeDbCall(() => supabase.from('organization_members').delete().eq('user_id', userId));
    await safeDbCall(() => supabase.from('profiles').delete().eq('id', userId));

    // Persist deleted ID in DELETED_MEMBERS storage
    const deletedIds = loadStorage<string[]>(STORAGE_KEYS.DELETED_MEMBERS, []);
    if (!deletedIds.includes(userId)) {
      deletedIds.push(userId);
      saveStorage(STORAGE_KEYS.DELETED_MEMBERS, deletedIds);
    }

    const current = loadStorage<UserProfile[]>(STORAGE_KEYS.MEMBERS, []);
    const updated = current.filter((m) => m.id !== userId);
    saveStorage(STORAGE_KEYS.MEMBERS, updated);
  }

  /**
   * Send / record organization invitation in DB
   */
  async createInvitation(email: string, role: string): Promise<void> {
    const org = await this.getPrimaryOrganization();
    const token = `inv_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

    try {
      await safeDbCall(() =>
        supabase.from('organization_invitations').insert({
          organization_id: org.id,
          email: email.trim().toLowerCase(),
          role: role as any,
          token,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        })
      );
    } catch (err) {
      // Offline / network notice
    }

    // Automatically register as invited member in DB
    await this.createMember({
      name: email.split('@')[0],
      email,
      role,
      discipline: 'Por Asignar',
    });
  }

  /**
   * Programs Management
   */
  async getPrograms(): Promise<ProgramItem[]> {
    if (typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/data?type=programs', { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.programs)) {
            saveStorage(STORAGE_KEYS.PROGRAMS, json.programs);
            return json.programs;
          }
        }
      } catch {
        // Fallback below
      }
    }

    try {
      const res: any = await safeDbCall(() => supabase.from('programs').select('*'));
      if (res && !res.error && res.data && res.data.length > 0) {
        const mapped: ProgramItem[] = res.data.map((p: any) => ({
          id: p.id,
          name: p.name,
          discipline: p.discipline || 'Salsa',
          level: 'Todos los Niveles',
          description: p.description || '',
          modulesCount: 1,
          xpPoints: 100,
          modules: [
            { id: `m_${p.id}_1`, title: 'Módulo 1: Fundamentos y Pasos', videoUrl: 'https://youtube.com' },
          ],
        }));
        saveStorage(STORAGE_KEYS.PROGRAMS, mapped);
        return mapped;
      }
    } catch (err) {
      // Offline / network notice
    }

    return loadStorage<ProgramItem[]>(STORAGE_KEYS.PROGRAMS, []);
  }

  async createProgram(params: {
    name: string;
    discipline: string;
    level: string;
    description?: string;
    xpPoints?: number;
    teacherIds?: string[];
    teacherNames?: string[];
    schoolId?: string;
    schoolName?: string;
  }): Promise<ProgramItem> {
    if (typeof window !== 'undefined') {
      const res = await fetch('/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entity: 'program', payload: params }),
      });
      const json = await res.json();
      if (res.ok && json.success && json.item) {
        const current = loadStorage<ProgramItem[]>(STORAGE_KEYS.PROGRAMS, []);
        saveStorage(STORAGE_KEYS.PROGRAMS, [json.item, ...current]);
        return json.item;
      }
      throw new Error(json.error || 'Error al guardar el curso en la base de datos.');
    }

    const org = await this.getPrimaryOrganization();
    let newId = `prog_${Date.now()}`;

    try {
      const res: any = await safeDbCall(() =>
        supabase
          .from('programs')
          .insert({
            organization_id: org.id,
            name: params.name,
            discipline: params.discipline,
            description: params.description || `Programa de ${params.discipline} nivel ${params.level}`,
          })
          .select()
          .single()
      );

      if (res && !res.error && res.data) {
        newId = res.data.id;
      }
    } catch (err) {
      // Offline / network notice
    }

    const newProg: ProgramItem = {
      id: newId,
      name: params.name,
      discipline: params.discipline,
      level: params.level,
      description: params.description || `Nivel ${params.level}`,
      modulesCount: 1,
      xpPoints: 100,
      modules: [
        { id: `mod_${Date.now()}`, title: 'Módulo 1: Fundamentos Básicos', videoUrl: 'https://youtube.com' },
      ],
    };

    const current = await this.getPrograms();
    const updated = [newProg, ...current];
    saveStorage(STORAGE_KEYS.PROGRAMS, updated);
    return newProg;
  }

  async updateProgram(program: ProgramItem): Promise<void> {
    if (typeof window !== 'undefined') {
      const res = await fetch('/api/data', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entity: 'program', id: program.id, payload: program }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Error al actualizar el curso en la base de datos.');
      }
    } else {
      try {
        await safeDbCall(() =>
          supabase
            .from('programs')
            .update({
              name: program.name,
              discipline: program.discipline,
              description: program.description,
            })
            .eq('id', program.id)
        );
      } catch (err) {
        // Offline / network notice
      }
    }

    const current = loadStorage<ProgramItem[]>(STORAGE_KEYS.PROGRAMS, []);
    const updated = current.map((p) => (p.id === program.id ? program : p));
    saveStorage(STORAGE_KEYS.PROGRAMS, updated);
  }

  async deleteProgram(programId: string): Promise<void> {
    if (typeof window !== 'undefined') {
      const res = await fetch(`/api/data?entity=program&id=${encodeURIComponent(programId)}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Error al eliminar curso.');
    }
    const current = loadStorage<ProgramItem[]>(STORAGE_KEYS.PROGRAMS, []);
    saveStorage(STORAGE_KEYS.PROGRAMS, current.filter((p) => p.id !== programId));
  }

  /**
   * Sessions & Attendance
   */
  async getSessions(): Promise<SessionItem[]> {
    if (typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/data?type=sessions', { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.sessions)) {
            saveStorage(STORAGE_KEYS.SESSIONS, json.sessions);
            return json.sessions;
          }
        }
      } catch {
        // Fallback below
      }
    }

    try {
      const res: any = await safeDbCall(() => supabase.from('sessions').select('*'));
      if (res && !res.error && res.data && res.data.length > 0) {
        const mapped: SessionItem[] = res.data.map((s: any) => ({
          id: s.id,
          name: s.name || 'Clase SBK',
          time: s.start_time ? new Date(s.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Horario programado',
          confirmed: 0,
          capacity: s.capacity_total || 20,
          leaders: 0,
          followers: 0,
          waitlist: 0,
        }));
        saveStorage(STORAGE_KEYS.SESSIONS, mapped);
        return mapped;
      }
    } catch (err) {
      // Offline / network notice
    }

    return loadStorage<SessionItem[]>(STORAGE_KEYS.SESSIONS, []);
  }

  async createSession(params: {
    name: string;
    time: string;
    capacity: number;
    teacherIds?: string[];
    teacherNames?: string[];
    schoolId?: string;
    schoolName?: string;
    isListPublic?: boolean;
    creatorId?: string;
    creatorRole?: string;
  }): Promise<SessionItem> {
    if (typeof window !== 'undefined') {
      const res = await fetch('/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entity: 'session', payload: params }),
      });
      const json = await res.json();
      if (res.ok && json.success && json.item) {
        const current = loadStorage<SessionItem[]>(STORAGE_KEYS.SESSIONS, []);
        saveStorage(STORAGE_KEYS.SESSIONS, [json.item, ...current]);
        return json.item;
      }
      throw new Error(json.error || 'Error al crear la sesión en la base de datos.');
    }

    const org = await this.getPrimaryOrganization();
    let newId = `sess_${Date.now()}`;

    try {
      const res: any = await safeDbCall(() =>
        supabase
          .from('sessions')
          .insert({
            organization_id: org.id,
            capacity_total: params.capacity,
          })
          .select()
          .single()
      );

      if (res && !res.error && res.data) {
        newId = res.data.id;
      }
    } catch (err) {
      // Offline / network notice
    }

    const newSession: SessionItem = {
      id: newId,
      name: params.name,
      time: params.time,
      confirmed: 0,
      capacity: params.capacity,
      leaders: 0,
      followers: 0,
      waitlist: 0,
    };

    const current = await this.getSessions();
    const updated = [newSession, ...current];
    saveStorage(STORAGE_KEYS.SESSIONS, updated);
    return newSession;
  }

  async updateSession(
    sessionId: string,
    payload: {
      name: string;
      time: string;
      capacity: number;
      teacherIds?: string[];
      teacherNames?: string[];
      schoolId?: string;
      schoolName?: string;
      isListPublic?: boolean;
    }
  ): Promise<void> {
    if (typeof window !== 'undefined') {
      const res = await fetch('/api/data', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entity: 'session', id: sessionId, payload }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Error al actualizar clase.');
    }
  }

  async deleteSession(sessionId: string): Promise<void> {
    if (typeof window !== 'undefined') {
      const res = await fetch(`/api/data?entity=session&id=${encodeURIComponent(sessionId)}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Error al eliminar clase.');
    }
    const current = loadStorage<SessionItem[]>(STORAGE_KEYS.SESSIONS, []);
    saveStorage(STORAGE_KEYS.SESSIONS, current.filter((s) => s.id !== sessionId));
  }

  async markAttendance(
    sessionId: string,
    studentUserId: string,
    status: 'present' | 'absent',
    date?: string
  ): Promise<{ attendance?: any; attendanceByDate?: any; rewardRes?: any }> {
    if (typeof window !== 'undefined') {
      const res = await fetch('/api/data', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entity: 'attendance', id: sessionId, payload: { studentUserId, status, date } }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Error al guardar asistencia.');
      return { attendance: json.attendance, attendanceByDate: json.attendanceByDate, rewardRes: json.rewardRes };
    }
    return {};
  }

  async reserveSession(sessionId: string, userId: string, danceRole: string = 'both'): Promise<{ success: boolean; enrolled?: boolean; isWaitlist: boolean; message: string }> {
    if (typeof window !== 'undefined') {
      const res = await fetch('/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entity: 'reservation', payload: { sessionId, userId, danceRole } }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        return { success: true, enrolled: json.enrolled, isWaitlist: Boolean(json.isWaitlist), message: json.message };
      }
      return { success: false, isWaitlist: false, message: json.error || 'Error al reservar plaza.' };
    }

    const sessions = await this.getSessions();
    const target = sessions.find((s) => s.id === sessionId);
    if (!target) return { success: false, isWaitlist: false, message: 'Sesión no encontrada.' };

    const org = await this.getPrimaryOrganization();
    const isFull = target.confirmed >= target.capacity;
    const isWaitlist = isFull;

    try {
      await safeDbCall(() =>
        supabase.from('reservations').insert({
          organization_id: org.id,
          session_id: sessionId,
          user_id: userId,
          dance_role_used: danceRole === 'leader' ? 'leader' : danceRole === 'follower' ? 'follower' : 'unspecified',
          status: isWaitlist ? 'waitlist' : 'confirmed',
        })
      );
    } catch (err) {
      // Offline / network notice
    }

    const updatedSessions = sessions.map((s) => {
      if (s.id !== sessionId) return s;
      return isWaitlist ? { ...s, waitlist: s.waitlist + 1 } : { ...s, confirmed: s.confirmed + 1 };
    });
    saveStorage(STORAGE_KEYS.SESSIONS, updatedSessions);

    return {
      success: true,
      isWaitlist,
      message: isWaitlist ? 'Añadido a lista de espera.' : 'Reserva confirmada en la base de datos.',
    };
  }

  /**
   * Quests & Challenges
   */
  async getQuests(): Promise<QuestItem[]> {
    if (typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/data?type=quests', { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.quests)) {
            saveStorage(STORAGE_KEYS.QUESTS, json.quests);
            return json.quests;
          }
        }
      } catch {
        // Fallback below
      }
    }

    try {
      const res: any = await safeDbCall(() => supabase.from('quests').select('*'));
      if (res && !res.error && res.data && res.data.length > 0) {
        const mapped: QuestItem[] = res.data.map((q: any) => ({
          id: q.id,
          title: q.title,
          program: q.description || 'General',
          points: q.points_reward || 20,
          status: q.is_active === false ? 'approved' : 'submitted',
          teacher: 'Profesor',
        }));
        saveStorage(STORAGE_KEYS.QUESTS, mapped);
        return mapped;
      }
    } catch (err) {
      // Offline / network notice
    }

    return loadStorage<QuestItem[]>(STORAGE_KEYS.QUESTS, []);
  }

  async createQuest(params: {
    title: string;
    points: number;
    teacherName: string;
    teacherId?: string;
    program?: string;
    linkedType?: 'none' | 'program' | 'session' | 'social_event';
    linkedId?: string;
    linkedName?: string;
    rewardType?: 'points' | 'benefit' | 'both';
    benefitText?: string;
    streakTarget?: number;
    streakScope?: 'classes' | 'socials' | 'any';
  }): Promise<QuestItem> {
    if (typeof window !== 'undefined') {
      const res = await fetch('/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entity: 'quest', payload: params }),
      });
      const json = await res.json();
      if (res.ok && json.success && json.item) {
        const current = loadStorage<QuestItem[]>(STORAGE_KEYS.QUESTS, []);
        saveStorage(STORAGE_KEYS.QUESTS, [json.item, ...current]);
        return json.item;
      }
      throw new Error(json.error || 'Error al crear el reto en la base de datos.');
    }

    const org = await this.getPrimaryOrganization();
    let newId = `quest_${Date.now()}`;

    try {
      const res: any = await safeDbCall(() =>
        supabase
          .from('quests')
          .insert({
            organization_id: org.id,
            created_by_teacher_id: params.teacherId || org.id,
            title: params.title,
            description: params.program || 'General',
            points_reward: params.points,
          })
          .select()
          .single()
      );

      if (res && !res.error && res.data) newId = res.data.id;
    } catch (err) {
      // Offline / network notice
    }

    const newQuest: QuestItem = {
      id: newId,
      title: params.title,
      program: params.program || 'General',
      points: params.points,
      status: 'submitted',
      teacher: params.teacherName || 'Profesor',
    };

    const current = await this.getQuests();
    const updated = [newQuest, ...current];
    saveStorage(STORAGE_KEYS.QUESTS, updated);
    return newQuest;
  }

  async approveQuest(questId: string, studentUserId?: string): Promise<void> {
    if (typeof window !== 'undefined') {
      await fetch('/api/data', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entity: 'approve_quest', id: questId, payload: { studentUserId } }),
      });
    }
    const current = loadStorage<QuestItem[]>(STORAGE_KEYS.QUESTS, []);
    const updated = current.map((q) => (q.id === questId ? { ...q, status: 'approved' as const } : q));
    saveStorage(STORAGE_KEYS.QUESTS, updated);
  }

  async submitQuest(questId: string, studentUserId: string): Promise<string[]> {
    if (typeof window === 'undefined') return [];
    const res = await fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'submit_quest', payload: { questId, studentUserId } }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || 'Error enviando reto.');
    return json.submittedByUserIds || [];
  }

  async deleteQuest(questId: string): Promise<void> {
    if (typeof window !== 'undefined') {
      const res = await fetch(`/api/data?entity=quest&id=${encodeURIComponent(questId)}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Error eliminando reto.');
    }
  }

  /**
   * Community Posts
   */
  async getCommunityPosts(): Promise<CommunityPostItem[]> {
    if (typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/data?type=community_posts', { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.communityPosts)) {
            saveStorage(STORAGE_KEYS.COMMUNITY_POSTS, json.communityPosts);
            return json.communityPosts;
          }
        }
      } catch {
        // Fallback below
      }
    }

    try {
      const res: any = await safeDbCall(() =>
        supabase.from('community_posts').select('*').order('created_at', { ascending: false })
      );
      if (res && !res.error && res.data && res.data.length > 0) {
        const mapped: CommunityPostItem[] = res.data.map((p: any) => ({
          id: p.id,
          user: 'Miembro Comuny Dance',
          role: 'MIEMBRO',
          time: new Date(p.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          content: p.content,
          likes: p.likes_count || 0,
        }));
        saveStorage(STORAGE_KEYS.COMMUNITY_POSTS, mapped);
        return mapped;
      }
    } catch (err) {
      // Offline / network notice
    }

    return loadStorage<CommunityPostItem[]>(STORAGE_KEYS.COMMUNITY_POSTS, []);
  }

  async createCommunityPost(content: string, user: { name: string; role: string; id?: string }): Promise<CommunityPostItem> {
    if (typeof window !== 'undefined') {
      const res = await fetch('/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entity: 'community_post',
          payload: { content, userId: user.id, userName: user.name, userRole: user.role },
        }),
      });
      const json = await res.json();
      if (res.ok && json.success && json.item) {
        const current = loadStorage<CommunityPostItem[]>(STORAGE_KEYS.COMMUNITY_POSTS, []);
        saveStorage(STORAGE_KEYS.COMMUNITY_POSTS, [json.item, ...current]);
        return json.item;
      }
      throw new Error(json.error || 'Error al publicar en el muro.');
    }

    const org = await this.getPrimaryOrganization();
    let newId = `post_${Date.now()}`;

    try {
      const res: any = await safeDbCall(() =>
        supabase
          .from('community_posts')
          .insert({
            organization_id: org.id,
            user_id: user.id || org.id,
            content,
          })
          .select()
          .single()
      );

      if (res && !res.error && res.data) newId = res.data.id;
    } catch (err) {
      // Offline / network notice
    }

    const newPost: CommunityPostItem = {
      id: newId,
      user: user.name,
      role: user.role.toUpperCase(),
      time: 'Justo ahora',
      content,
      likes: 0,
    };

    const current = await this.getCommunityPosts();
    const updated = [newPost, ...current];
    saveStorage(STORAGE_KEYS.COMMUNITY_POSTS, updated);
    return newPost;
  }

  /**
   * Social Events SBK (persisted in Supabase via /api/data)
   */
  async getSocialEvents(): Promise<SocialEventItem[]> {
    if (typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/data?type=social_events', { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.socialEvents)) {
            saveStorage(STORAGE_KEYS.SOCIAL_EVENTS, json.socialEvents);
            return json.socialEvents;
          }
        }
      } catch {
        // Fallback below
      }
    }

    return loadStorage<SocialEventItem[]>(STORAGE_KEYS.SOCIAL_EVENTS, []);
  }

  async createSocialEvent(params: {
    title: string;
    date: string;
    location: string;
    description: string;
    price: string;
    organizer: string;
    badge: string;
    capacity?: number;
    userId?: string;
    creatorRole?: string;
    flyerUrl?: string;
    schoolId?: string;
    schoolName?: string;
    isListPublic?: boolean;
  }): Promise<SocialEventItem> {
    if (typeof window !== 'undefined') {
      const res = await fetch('/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entity: 'social_event', payload: params }),
      });
      const json = await res.json();
      if (res.ok && json.success && json.item) {
        const current = loadStorage<SocialEventItem[]>(STORAGE_KEYS.SOCIAL_EVENTS, []);
        saveStorage(STORAGE_KEYS.SOCIAL_EVENTS, [json.item, ...current]);
        return json.item;
      }
      throw new Error(json.error || 'Error al guardar el evento social en Supabase.');
    }

    const newEvent: SocialEventItem = {
      id: `soc_${Date.now()}`,
      ...params,
    };

    const current = await this.getSocialEvents();
    const updated = [newEvent, ...current];
    saveStorage(STORAGE_KEYS.SOCIAL_EVENTS, updated);
    return newEvent;
  }

  async reactToPost(postId: string): Promise<number | null> {
    if (typeof window === 'undefined') return null;
    const res = await fetch('/api/data', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'react_post', id: postId }),
    });
    const json = await res.json();
    if (res.ok && json.success) {
      return json.likes;
    }
    return null;
  }

  async nudgeMember(
    targetUserId: string,
    emojiType: 'fire' | 'clap',
    fromUser?: { id?: string; name?: string }
  ): Promise<{ fires: number; claps: number; isNewMatch?: boolean } | null> {
    if (typeof window === 'undefined') return null;
    const res = await fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entity: 'nudge_member',
        payload: {
          targetUserId,
          emojiType,
          fromUserId: fromUser?.id || '',
          fromUserName: fromUser?.name || 'Un compañero',
        },
      }),
    });
    const json = await res.json();
    if (res.ok && json.success) {
      return { fires: json.fires, claps: json.claps, isNewMatch: json.isNewMatch };
    }
    return null;
  }

  async getSiteConfig(): Promise<SiteConfig | null> {
    if (typeof window === 'undefined') return null;
    const res = await fetch('/api/data?type=site_config', { cache: 'no-store' });
    const json = await res.json();
    return json.success ? json.siteConfig : null;
  }

  async updateSiteConfig(config: SiteConfig): Promise<SiteConfig> {
    const res = await fetch('/api/data', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'site_config', payload: config }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || 'Error guardando configuración web.');
    return json.siteConfig;
  }

  async getSchools(): Promise<SchoolItem[]> {
    if (typeof window === 'undefined') return [];
    const res = await fetch('/api/data?type=schools', { cache: 'no-store' });
    const json = await res.json();
    return json.success && Array.isArray(json.schools) ? json.schools : [];
  }

  async createSchool(params: { name: string; location: string; ownerId: string; ownerName: string; plan?: 'free' | 'pro' }): Promise<SchoolItem> {
    const res = await fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'school', payload: params }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || 'Error creando escuela.');
    return json.item;
  }

  async deleteSchool(schoolId: string): Promise<void> {
    const res = await fetch(`/api/data?entity=school&id=${encodeURIComponent(schoolId)}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || 'Error eliminando escuela.');
  }

  async setSchoolPlan(schoolId: string, plan: 'free' | 'pro'): Promise<void> {
    const res = await fetch('/api/data', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'school_plan', id: schoolId, payload: { plan } }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || 'Error actualizando plan de escuela.');
  }

  async setTeacherPlan(teacherId: string, plan: 'free' | 'pro'): Promise<void> {
    const res = await fetch('/api/data', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'teacher_plan', id: teacherId, payload: { plan } }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || 'Error actualizando plan de profesor.');
  }

  async requestSchoolLink(params: {
    schoolId: string;
    teacherId: string;
    teacherName: string;
    direction: 'school_to_teacher' | 'teacher_to_school';
  }): Promise<void> {
    const res = await fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'school_link_request', payload: params }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || 'Error enviando solicitud de vinculación.');
  }

  async respondSchoolLink(params: { schoolId: string; requestId?: string; teacherId: string; accept: boolean }): Promise<void> {
    const res = await fetch('/api/data', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'respond_link_request', payload: params }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || 'Error respondiendo solicitud.');
  }

  async rsvpSocialEvent(params: {
    eventId: string;
    userId: string;
    name: string;
    avatarUrl?: string;
    danceRole?: string;
    rsvpStatus?: 'going' | 'maybe' | 'not_going';
  }): Promise<{ joined: boolean; rsvpStatus: 'going' | 'maybe' | 'not_going'; attendees: SocialAttendee[] }> {
    const res = await fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'rsvp_social', payload: params }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || 'Error confirmando asistencia al social.');
    return { joined: json.joined, rsvpStatus: json.rsvpStatus || 'going', attendees: json.attendees || [] };
  }

  async changePassword(newPassword: string): Promise<void> {
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: { newPassword } }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error || 'Error al actualizar la contraseña.');
    }
  }

  async markSocialAttendance(
    eventId: string,
    studentUserId: string,
    status: 'present' | 'absent'
  ): Promise<{ attendees: SocialAttendee[]; rewardRes?: any }> {
    const res = await fetch('/api/data', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'social_attendance', id: eventId, payload: { studentUserId, status } }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || 'Error guardando asistencia del evento.');
    return { attendees: json.attendees || [], rewardRes: json.rewardRes };
  }

  async getRewards(): Promise<RewardItem[]> {
    if (typeof window === 'undefined') return [];
    const res = await fetch('/api/data?type=rewards', { cache: 'no-store' });
    const json = await res.json();
    return json.success && Array.isArray(json.rewards) ? json.rewards : [];
  }

  async createReward(params: { title: string; description: string; costPoints: number; schoolId?: string; schoolName?: string; userId?: string }): Promise<RewardItem> {
    const res = await fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'reward', payload: params }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || 'Error creando premio.');
    return json.item;
  }

  async redeemReward(rewardId: string, userId: string, userName: string): Promise<{ remainingPoints: number; redeemedBy: any[] }> {
    const res = await fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'redeem_reward', payload: { rewardId, userId, userName } }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || 'Error canjeando premio.');
    return { remainingPoints: json.remainingPoints, redeemedBy: json.redeemedBy || [] };
  }

  async deleteReward(rewardId: string): Promise<void> {
    const res = await fetch(`/api/data?entity=reward&id=${encodeURIComponent(rewardId)}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || 'Error eliminando premio.');
  }

  async qrCheckIn(params: {
    code: string;
    userId: string;
    userName: string;
    danceRole?: string;
  }): Promise<{ kind: string; title: string; pointsAdded: number; totalRankingPoints: number; completedQuests: string[] }> {
    const res = await fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'qr_checkin', payload: params }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || 'Código QR no válido.');
    return json;
  }

  async setStudentDanceLevel(params: {
    studentUserId: string;
    danceLevel: 'Iniciación' | 'Intermedio' | 'Avanzado' | 'Master';
    teacherName: string;
  }): Promise<void> {
    const res = await fetch('/api/data', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'set_dance_level', payload: params }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || 'Error actualizando nivel del alumno.');
  }

  async updateSocialEvent(id: string, payload: Partial<SocialEventItem>): Promise<void> {
    if (typeof window === 'undefined') return;
    const res = await fetch('/api/data', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'social_event', id, payload }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || 'Error al editar evento social.');
  }

  async deleteSocialEvent(id: string): Promise<void> {
    if (typeof window === 'undefined') return;
    const res = await fetch(`/api/data?entity=social_event&id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || 'Error al eliminar evento social.');
    const current = loadStorage<SocialEventItem[]>(STORAGE_KEYS.SOCIAL_EVENTS, []);
    saveStorage(STORAGE_KEYS.SOCIAL_EVENTS, current.filter((e) => e.id !== id));
  }

  async updateCommunityPost(id: string, content: string): Promise<void> {
    if (typeof window === 'undefined') return;
    const res = await fetch('/api/data', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'community_post', id, payload: { content } }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || 'Error al editar publicación.');
  }

  async deleteCommunityPost(id: string): Promise<void> {
    if (typeof window === 'undefined') return;
    const res = await fetch(`/api/data?entity=community_post&id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.error || 'Error al eliminar publicación.');
    const current = loadStorage<CommunityPostItem[]>(STORAGE_KEYS.COMMUNITY_POSTS, []);
    saveStorage(STORAGE_KEYS.COMMUNITY_POSTS, current.filter((p) => p.id !== id));
  }

  async getNotifications(userId: string): Promise<any[]> {
    if (typeof window === 'undefined' || !userId) return [];
    try {
      const res = await fetch(`/api/data?type=notifications&userId=${encodeURIComponent(userId)}`, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        return Array.isArray(json.notifications) ? json.notifications : [];
      }
    } catch { }
    return [];
  }

  async markNotificationsRead(userId: string): Promise<void> {
    if (typeof window === 'undefined' || !userId) return;
    await fetch('/api/data', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'mark_notifications_read', id: userId }),
    });
  }
}

export const dbService = new DatabaseService();

