import type { SessionState, UserAccount, UserRole } from '../types/greenhouse';
import { constantTimeEqual, generateRandomHex, hashPassword } from './crypto';
import { isValidEmail, sanitizePlainText, validatePasswordStrength } from './validation';

const USERS_KEY = 'agrieye_users_v1';
const SESSION_KEY = 'agrieye_session_v1';
const RATE_LIMIT_KEY = 'agrieye_login_attempts_v1';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 60_000;

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

const memoryLocalFallback = createMemoryStorage();
const memorySessionFallback = createMemoryStorage();

function getLocalStore(): StorageLike {
  try {
    if (typeof globalThis.localStorage !== 'undefined') return globalThis.localStorage;
  } catch {
    // Fallback when storage is restricted
  }
  return memoryLocalFallback;
}

function getSessionStore(): StorageLike {
  try {
    if (typeof globalThis.sessionStorage !== 'undefined') return globalThis.sessionStorage;
  } catch {
    // Fallback when storage is restricted
  }
  return memorySessionFallback;
}

interface LoginAttemptState {
  failedCount: number;
  lockedUntil: number;
}

function getAttemptState(): LoginAttemptState {
  try {
    const raw = getLocalStore().getItem(RATE_LIMIT_KEY);
    if (!raw) return { failedCount: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as LoginAttemptState;
    return {
      failedCount: Number(parsed.failedCount) || 0,
      lockedUntil: Number(parsed.lockedUntil) || 0,
    };
  } catch {
    return { failedCount: 0, lockedUntil: 0 };
  }
}

function saveAttemptState(state: LoginAttemptState): void {
  getLocalStore().setItem(RATE_LIMIT_KEY, JSON.stringify(state));
}

export function getLockoutRemainingSeconds(): number {
  const state = getAttemptState();
  const remaining = state.lockedUntil - Date.now();
  return remaining > 0 ? Math.ceil(remaining / 1000) : 0;
}

async function seedDefaultUsers(): Promise<UserAccount[]> {
  const farmerSalt = generateRandomHex(16);
  const helperSalt = generateRandomHex(16);

  const [farmerHash, helperHash] = await Promise.all([
    hashPassword('Greenhouse!2026', farmerSalt),
    hashPassword('HelperView!2026', helperSalt),
  ]);

  const defaults: UserAccount[] = [
    {
      id: 'usr-farmer-1',
      name: 'Nimal Perera',
      email: 'farmer@agrieye.lk',
      role: 'owner',
      greenhouseName: 'Poly-Tunnel House A',
      passwordHash: farmerHash,
      salt: farmerSalt,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'usr-helper-1',
      name: 'Kasun Silva',
      email: 'helper@agrieye.lk',
      role: 'viewer',
      greenhouseName: 'Poly-Tunnel House A',
      passwordHash: helperHash,
      salt: helperSalt,
      createdAt: new Date().toISOString(),
    },
  ];

  getLocalStore().setItem(USERS_KEY, JSON.stringify(defaults));
  return defaults;
}

async function getUsers(): Promise<UserAccount[]> {
  const raw = getLocalStore().getItem(USERS_KEY);
  if (!raw) {
    return seedDefaultUsers();
  }
  try {
    const parsed = JSON.parse(raw) as UserAccount[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return seedDefaultUsers();
    }
    return parsed;
  } catch {
    return seedDefaultUsers();
  }
}

function toPublicUser(user: UserAccount): Omit<UserAccount, 'passwordHash' | 'salt'> {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    greenhouseName: user.greenhouseName,
    createdAt: user.createdAt,
  };
}

export async function loginWithEmailPassword(
  email: string,
  password: string,
  sessionTimeoutMinutes = 30
): Promise<{ ok: true; session: SessionState } | { ok: false; error: string; lockoutSeconds?: number }> {
  const lockoutSeconds = getLockoutRemainingSeconds();
  if (lockoutSeconds > 0) {
    return {
      ok: false,
      error: `Too many failed attempts. Please wait ${lockoutSeconds}s before trying again.`,
      lockoutSeconds,
    };
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!isValidEmail(normalizedEmail) || !password) {
    return { ok: false, error: 'Please enter a valid email address and password.' };
  }

  const users = await getUsers();
  const user = users.find((u) => u.email.toLowerCase() === normalizedEmail);

  // Constant-effort verification even if user does not exist to prevent timing side-channels
  const saltToUse = user ? user.salt : generateRandomHex(16);
  const candidateHash = await hashPassword(password, saltToUse);

  if (!user || !constantTimeEqual(candidateHash, user.passwordHash)) {
    const prev = getAttemptState();
    const nextCount = prev.failedCount + 1;
    if (nextCount >= MAX_FAILED_ATTEMPTS) {
      saveAttemptState({ failedCount: 0, lockedUntil: Date.now() + LOCKOUT_DURATION_MS });
      return {
        ok: false,
        error: 'Too many failed sign-in attempts. Account login paused for 60 seconds.',
        lockoutSeconds: 60,
      };
    }
    saveAttemptState({ failedCount: nextCount, lockedUntil: 0 });
    return {
      ok: false,
      error: `Invalid email or password. (${MAX_FAILED_ATTEMPTS - nextCount} attempts remaining)`,
    };
  }

  // Successful login resets rate limit
  saveAttemptState({ failedCount: 0, lockedUntil: 0 });

  const now = Date.now();
  const session: SessionState = {
    user: toPublicUser(user),
    token: generateRandomHex(24),
    csrfToken: generateRandomHex(16),
    lastActivityAt: now,
    expiresAt: now + sessionTimeoutMinutes * 60_000,
  };

  getSessionStore().setItem(SESSION_KEY, JSON.stringify(session));
  return { ok: true, session };
}

export async function registerFarmerAccount(input: {
  name: string;
  email: string;
  password: string;
  greenhouseName: string;
  role?: UserRole;
  sessionTimeoutMinutes?: number;
}): Promise<{ ok: true; session: SessionState } | { ok: false; error: string }> {
  const cleanName = sanitizePlainText(input.name, 60);
  const cleanGreenhouse = sanitizePlainText(input.greenhouseName, 60);
  const normalizedEmail = input.email.trim().toLowerCase();

  if (cleanName.length < 2) {
    return { ok: false, error: 'Please enter your full name (at least 2 characters).' };
  }
  if (!isValidEmail(normalizedEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (cleanGreenhouse.length < 2) {
    return { ok: false, error: 'Please enter your greenhouse name.' };
  }

  const passwordCheck = validatePasswordStrength(input.password);
  if (!passwordCheck.valid) {
    return { ok: false, error: passwordCheck.errors[0] };
  }

  const users = await getUsers();
  if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    return { ok: false, error: 'An account with this email already exists.' };
  }

  const salt = generateRandomHex(16);
  const passwordHash = await hashPassword(input.password, salt);

  const newUser: UserAccount = {
    id: `usr-${generateRandomHex(6)}`,
    name: cleanName,
    email: normalizedEmail,
    role: input.role ?? 'owner',
    greenhouseName: cleanGreenhouse,
    passwordHash,
    salt,
    createdAt: new Date().toISOString(),
  };

  const updated = [...users, newUser];
  getLocalStore().setItem(USERS_KEY, JSON.stringify(updated));

  const now = Date.now();
  const timeoutMins = input.sessionTimeoutMinutes ?? 30;
  const session: SessionState = {
    user: toPublicUser(newUser),
    token: generateRandomHex(24),
    csrfToken: generateRandomHex(16),
    lastActivityAt: now,
    expiresAt: now + timeoutMins * 60_000,
  };
  getSessionStore().setItem(SESSION_KEY, JSON.stringify(session));
  return { ok: true, session };
}

export async function changeUserPassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const passwordCheck = validatePasswordStrength(newPassword);
  if (!passwordCheck.valid) {
    return { ok: false, error: passwordCheck.errors.join(' ') };
  }

  const users = await getUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) {
    return { ok: false, error: 'User account not found.' };
  }

  const currentHash = await hashPassword(currentPassword, users[idx].salt);
  if (!constantTimeEqual(currentHash, users[idx].passwordHash)) {
    return { ok: false, error: 'Current password is incorrect.' };
  }

  const newSalt = generateRandomHex(16);
  const newHash = await hashPassword(newPassword, newSalt);
  users[idx] = { ...users[idx], salt: newSalt, passwordHash: newHash };
  getLocalStore().setItem(USERS_KEY, JSON.stringify(users));
  return { ok: true };
}

export function getActiveSession(): SessionState | null {
  try {
    const raw = getSessionStore().getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as SessionState;
    if (!session.token || !session.csrfToken || Date.now() > session.expiresAt) {
      getSessionStore().removeItem(SESSION_KEY);
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function refreshSessionActivity(sessionTimeoutMinutes: number): SessionState | null {
  const current = getActiveSession();
  if (!current) return null;
  const now = Date.now();
  const updated: SessionState = {
    ...current,
    lastActivityAt: now,
    expiresAt: now + sessionTimeoutMinutes * 60_000,
  };
  getSessionStore().setItem(SESSION_KEY, JSON.stringify(updated));
  return updated;
}

export function logoutSession(): void {
  getSessionStore().removeItem(SESSION_KEY);
}
