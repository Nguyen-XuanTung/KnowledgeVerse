import { kvDb, selectAccountDatabase } from './db.ts';

const PROFILE_SIGNAL_KEY = 'kv_profile_session_v3';
const OFFLINE_PROFILE_KEY = 'kv_verified_tab_v3';
const AUTH_LOCK = 'knowledgeverse:auth';
const SESSION_CHANGED = 'Phiên đăng nhập đã thay đổi. Hãy mở lại thư viện.';

interface CloudUser {
  id: string;
  username: string;
  displayName: string;
}
interface CloudSession {
  cloudConfigured: boolean;
  authenticated: boolean;
  user?: CloudUser;
  csrfToken?: string;
  offline?: boolean;
}
export type AuthenticatedSession = CloudSession & { user: CloudUser; csrfToken: string };

function validUser(user: CloudUser | undefined): user is CloudUser {
  return Boolean(user && typeof user.id === 'string' && /^[\w-]{1,80}$/.test(user.id) &&
    typeof user.username === 'string' && user.username && typeof user.displayName === 'string');
}

function validSession(state: CloudSession): state is AuthenticatedSession {
  return state.cloudConfigured === true && state.authenticated === true && validUser(state.user) &&
    typeof state.csrfToken === 'string' && Boolean(state.csrfToken);
}

function profileSignal(): string | null | undefined {
  try { return localStorage.getItem(PROFILE_SIGNAL_KEY); } catch { return undefined; }
}

function publishProfile(signal: string | null): void {
  if (signal === null) localStorage.removeItem(PROFILE_SIGNAL_KEY);
  else localStorage.setItem(PROFILE_SIGNAL_KEY, signal);
  if (profileSignal() !== signal) throw new Error('Trình duyệt không cho lưu trạng thái tài khoản.');
}

function legacyCloudUsed(): boolean {
  try { return ['1', 'linked'].includes(localStorage.getItem('kv_cloud_active') ?? ''); } catch { return false; }
}

function rememberForOffline(signal: string, user: CloudUser): void {
  try { sessionStorage.setItem(OFFLINE_PROFILE_KEY, JSON.stringify({ signal, user })); } catch { /* optional */ }
}

function previouslyVerified(signal: string): CloudUser | undefined {
  try {
    const cached = JSON.parse(sessionStorage.getItem(OFFLINE_PROFILE_KEY) ?? 'null') as
      { signal: string; user: CloudUser } | null;
    if (cached?.signal === signal && validUser(cached.user)) return cached.user;
  } catch { /* guest if session storage cannot be verified */ }
}

export async function fetchCloudSession(): Promise<CloudSession> {
  try {
    const resp = await fetch('/api/v1/auth/session', {
      credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(3500),
    });
    if (!resp.ok || !resp.headers.get('content-type')?.includes('application/json')) {
      return { cloudConfigured: false, authenticated: false };
    }
    const session = await resp.json() as CloudSession;
    return session && typeof session.cloudConfigured === 'boolean' ? session : { cloudConfigured: false, authenticated: false };
  } catch {
    return { cloudConfigured: false, authenticated: false, offline: true };
  }
}

let documentSignal: string | null | undefined;
let activeUser: CloudUser | undefined;
let initialized = false;
let invalidated = false;
let readOnly = false;
let initialization: Promise<void> | undefined;

export function getProfileUser(): CloudUser | undefined {
  return invalidated ? undefined : activeUser;
}

export function isReadOnlyProfile(): boolean {
  return readOnly;
}

export function initializeReadingProfile(): Promise<void> {
  initialization ??= (async () => {
    let signal = profileSignal();
    let user: CloudUser | undefined;
    if (signal?.startsWith('session:') || (signal === null && legacyCloudUsed())) {
      const session = await fetchCloudSession();
      if (profileSignal() !== signal) throw new Error(SESSION_CHANGED);
      if (validSession(session)) {
        if (!signal) {
          signal = `session:${crypto.randomUUID()}`;
          publishProfile(signal);
        }
        user = session.user;
        rememberForOffline(signal, user);
      } else if (signal && session.offline) {
        user = previouslyVerified(signal);
      }
    }
    if (user) {
      try {
        await selectAccountDatabase(user.id);
      } catch {
        // Do not fall back to another person's stored profile if opening fails.
        kvDb.close({ disableAutoOpen: true });
        readOnly = true;
        user = undefined;
      }
    }
    if (profileSignal() !== signal) throw new Error(SESSION_CHANGED);
    activeUser = user;
    documentSignal = signal;
    initialized = true;
  })();
  return initialization;
}

export function assertCurrentProfile(ownerId: string | undefined): void {
  if (invalidated || !initialized || documentSignal !== profileSignal() ||
      activeUser?.id !== ownerId || kvDb.accountId !== ownerId) throw new Error(SESSION_CHANGED);
}

export async function requireCurrentSession(): Promise<AuthenticatedSession> {
  const ownerId = kvDb.accountId;
  if (!ownerId) throw new Error(SESSION_CHANGED);
  assertCurrentProfile(ownerId);
  const state = await fetchCloudSession();
  if (!validSession(state) || state.user.id !== ownerId) throw new Error(SESSION_CHANGED);
  assertCurrentProfile(ownerId);
  return state;
}

export function watchReadingProfile(onHide: () => void): () => void {
  const check = () => {
    if (!initialized || (documentSignal === profileSignal() && !invalidated)) return;
    invalidated = true;
    onHide();
    if (!profileSignal()?.startsWith('transition:')) window.location.reload();
  };
  const storage = (event: StorageEvent) => {
    if (event.key === PROFILE_SIGNAL_KEY || event.key === null) check();
  };
  window.addEventListener('storage', storage);
  window.addEventListener('pageshow', check);
  document.addEventListener('visibilitychange', check);
  return () => {
    window.removeEventListener('storage', storage);
    window.removeEventListener('pageshow', check);
    document.removeEventListener('visibilitychange', check);
  };
}

// The cookie is origin-wide. Serialize changes and hide other tabs before
// sending a request that may switch the identity attached to that cookie.
async function changeAccount(
  endpoint: string, next: 'session' | 'guest', options: Pick<RequestInit, 'headers' | 'body'>,
): Promise<void> {
  if (profileSignal() === undefined || !navigator.locks) {
    throw new Error('Trình duyệt không hỗ trợ chuyển tài khoản an toàn. Bạn vẫn có thể đọc ở hồ sơ khách.');
  }
  await navigator.locks.request(AUTH_LOCK, { ifAvailable: true }, async lock => {
    if (!lock || documentSignal !== profileSignal()) throw new Error(SESSION_CHANGED);
    publishProfile(`transition:${crypto.randomUUID()}`);
    let response: Response;
    try {
      response = await fetch(endpoint, {
        ...options, method: 'POST', credentials: 'same-origin', signal: AbortSignal.timeout(15_000),
      });
    } catch {
      // A connection failure can hide a successful server-side mutation.
      publishProfile(`session:${crypto.randomUUID()}`);
      window.location.reload();
      return;
    }
    if (!response.ok) {
      publishProfile(documentSignal ?? null);
      throw new Error('Yêu cầu tài khoản không thành công. Hãy kiểm tra thông tin và thử lại.');
    }
    publishProfile(`${next}:${crypto.randomUUID()}`);
    window.location.reload();
  });
}

export async function loginReadingProfile(
  mode: 'login' | 'register', username: string, password: string,
): Promise<void> {
  if (readOnly) throw new Error('Trình duyệt chưa cho mở hồ sơ. Bạn có thể tiếp tục đọc mà không lưu.');
  if (kvDb.accountId) throw new Error('Hãy đăng xuất trước khi mở tài khoản khác.');
  await changeAccount(`/api/v1/auth/${mode}`, 'session', {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
}

export async function logoutReadingProfile(): Promise<void> {
  const session = await requireCurrentSession();
  await changeAccount('/api/v1/auth/logout', 'guest', {
    headers: { 'X-CSRF-Token': session.csrfToken },
  });
}

export async function recheckAccountProfile(): Promise<void> {
  const user = activeUser;
  if (!user || invalidated || navigator.onLine === false) return;
  const state = await fetchCloudSession();
  if (state.offline || (validSession(state) && state.user.id === user.id)) return;
  // The cookie changed outside this document or expired. Never show the old DB
  // in the new account, even if a browser migration is interrupted.
  if (documentSignal === profileSignal()) publishProfile(`session:${crypto.randomUUID()}`);
  invalidated = true;
  window.location.reload();
}
