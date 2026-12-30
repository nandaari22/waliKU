export type UserRole = 'admin' | 'siswa';

export interface AuthSession {
  role: UserRole;
  displayName: string;
  username?: string;
  siswaId?: string;
  kelasId?: string;
}

interface StoredCredential {
  salt: string;
  hash: string;
  updatedAt: string;
}

interface AdminCredential extends StoredCredential {
  username: string;
}

const ADMIN_CRED_KEY = 'waliku_auth_admin_v1';
const STUDENT_CRED_KEY = 'waliku_auth_students_v1';

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function randomSaltHex(): string {
  const buf = new Uint8Array(16);
  crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

async function hashPassword(password: string, salt: string): Promise<string> {
  // Multi-round salted SHA-256 for browser-local password verification
  let current = `${salt}:${password}`;
  for (let i = 0; i < 64; i++) {
    current = await sha256Hex(`${current}:${salt}:${i}`);
  }
  return current;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

function loadAdminCredential(): AdminCredential | null {
  try {
    const raw = localStorage.getItem(ADMIN_CRED_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AdminCredential>;
    if (
      typeof parsed.username === 'string' &&
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string'
    ) {
      return {
        username: normalizeUsername(parsed.username),
        salt: parsed.salt,
        hash: parsed.hash,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function loadStudentCredentials(): Record<string, StoredCredential> {
  try {
    const raw = localStorage.getItem(STUDENT_CRED_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<StoredCredential>>;
    const result: Record<string, StoredCredential> = {};
    Object.entries(parsed).forEach(([siswaId, cred]) => {
      if (cred && typeof cred.salt === 'string' && typeof cred.hash === 'string') {
        result[siswaId] = {
          salt: cred.salt,
          hash: cred.hash,
          updatedAt: typeof cred.updatedAt === 'string' ? cred.updatedAt : '',
        };
      }
    });
    return result;
  } catch {
    return {};
  }
}

function saveStudentCredentials(map: Record<string, StoredCredential>): void {
  localStorage.setItem(STUDENT_CRED_KEY, JSON.stringify(map));
}

export function hasAdminAccount(): boolean {
  return loadAdminCredential() !== null;
}

export function getAdminUsername(): string | null {
  return loadAdminCredential()?.username ?? null;
}

export async function setupAdminAccount(
  username: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  if (hasAdminAccount()) {
    return { ok: false, error: 'Akun admin sudah diaktifkan sebelumnya.' };
  }
  const cleanUser = normalizeUsername(username);
  if (cleanUser.length < 3) {
    return { ok: false, error: 'Username admin minimal 3 karakter.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password minimal 6 karakter.' };
  }
  const salt = randomSaltHex();
  const hash = await hashPassword(password, salt);
  const payload: AdminCredential = {
    username: cleanUser,
    salt,
    hash,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(ADMIN_CRED_KEY, JSON.stringify(payload));
  return { ok: true };
}

export async function verifyAdminLogin(
  username: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  const cred = loadAdminCredential();
  if (!cred) {
    return { ok: false, error: 'Akun admin belum diaktifkan.' };
  }
  const cleanUser = normalizeUsername(username);
  const computed = await hashPassword(password, cred.salt);
  if (cleanUser !== cred.username || !constantTimeEqual(computed, cred.hash)) {
    return { ok: false, error: 'Username atau password admin tidak sesuai.' };
  }
  return { ok: true };
}

export async function changeAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  const cred = loadAdminCredential();
  if (!cred) {
    return { ok: false, error: 'Akun admin belum diaktifkan.' };
  }
  if (newPassword.length < 6) {
    return { ok: false, error: 'Password baru minimal 6 karakter.' };
  }
  const computed = await hashPassword(currentPassword, cred.salt);
  if (!constantTimeEqual(computed, cred.hash)) {
    return { ok: false, error: 'Password saat ini tidak sesuai.' };
  }
  const nextSalt = randomSaltHex();
  const nextHash = await hashPassword(newPassword, nextSalt);
  const payload: AdminCredential = {
    username: cred.username,
    salt: nextSalt,
    hash: nextHash,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(ADMIN_CRED_KEY, JSON.stringify(payload));
  return { ok: true };
}

export function hasStudentPassword(siswaId: string): boolean {
  const all = loadStudentCredentials();
  return Boolean(all[siswaId]);
}

export async function setupStudentPassword(
  siswaId: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  if (password.length < 6) {
    return { ok: false, error: 'Password minimal 6 karakter.' };
  }
  const all = loadStudentCredentials();
  const salt = randomSaltHex();
  const hash = await hashPassword(password, salt);
  all[siswaId] = {
    salt,
    hash,
    updatedAt: new Date().toISOString(),
  };
  saveStudentCredentials(all);
  return { ok: true };
}

export async function verifyStudentLogin(
  siswaId: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  const all = loadStudentCredentials();
  const cred = all[siswaId];
  if (!cred) {
    return { ok: false, error: 'Akun siswa belum diaktifkan.' };
  }
  const computed = await hashPassword(password, cred.salt);
  if (!constantTimeEqual(computed, cred.hash)) {
    return { ok: false, error: 'NIS atau password siswa tidak sesuai.' };
  }
  return { ok: true };
}

export async function changeStudentPassword(
  siswaId: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  const all = loadStudentCredentials();
  const cred = all[siswaId];
  if (!cred) {
    return { ok: false, error: 'Akun siswa belum diaktifkan.' };
  }
  if (newPassword.length < 6) {
    return { ok: false, error: 'Password baru minimal 6 karakter.' };
  }
  const computed = await hashPassword(currentPassword, cred.salt);
  if (!constantTimeEqual(computed, cred.hash)) {
    return { ok: false, error: 'Password saat ini tidak sesuai.' };
  }
  const nextSalt = randomSaltHex();
  const nextHash = await hashPassword(newPassword, nextSalt);
  all[siswaId] = {
    salt: nextSalt,
    hash: nextHash,
    updatedAt: new Date().toISOString(),
  };
  saveStudentCredentials(all);
  return { ok: true };
}

export function getActivatedStudentIds(): Set<string> {
  return new Set(Object.keys(loadStudentCredentials()));
}

export function resetStudentPassword(siswaId: string): boolean {
  const all = loadStudentCredentials();
  if (!all[siswaId]) return false;
  delete all[siswaId];
  saveStudentCredentials(all);
  return true;
}

export async function activateStudentsBatch(
  siswaIds: string[],
  password: string
): Promise<{ ok: boolean; count: number; error?: string }> {
  if (siswaIds.length === 0) {
    return { ok: false, count: 0, error: 'Pilih minimal satu siswa terlebih dahulu.' };
  }
  if (password.length < 6) {
    return { ok: false, count: 0, error: 'Password minimal 6 karakter.' };
  }
  const all = loadStudentCredentials();
  const now = new Date().toISOString();
  for (const id of siswaIds) {
    const salt = randomSaltHex();
    const hash = await hashPassword(password, salt);
    all[id] = {
      salt,
      hash,
      updatedAt: now,
    };
  }
  saveStudentCredentials(all);
  return { ok: true, count: siswaIds.length };
}
