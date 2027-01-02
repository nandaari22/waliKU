import { AppState, AppearanceSettings } from '../types/models';

export const DEFAULT_DRIVE_FOLDER_ID = '1lm0Pc65K9NaCuDXegn-gHFEzAHId2Fn3';
export const DRIVE_BRIDGE_STORAGE_KEY = 'waliku_drive_bridge_config_v1';
export const DRIVE_BRIDGE_LOGS_KEY = 'waliku_drive_bridge_logs_v1';
export const DRIVE_BRIDGE_EVENT = 'waliku:drive-bridge-updated';

export type WeekdayCode = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const WEEKDAY_OPTIONS: Array<{
  day: WeekdayCode;
  short: string;
  label: string;
}> = [
  { day: 1, short: 'Sen', label: 'Senin' },
  { day: 2, short: 'Sel', label: 'Selasa' },
  { day: 3, short: 'Rab', label: 'Rabu' },
  { day: 4, short: 'Kam', label: 'Kamis' },
  { day: 5, short: 'Jum', label: 'Jumat' },
  { day: 6, short: 'Sab', label: 'Sabtu' },
  { day: 0, short: 'Min', label: 'Minggu' },
];

export const TIMER_DURATION_PRESETS: Array<{
  minutes: number;
  label: string;
}> = [
  { minutes: 5, label: '5 Menit' },
  { minutes: 15, label: '15 Menit' },
  { minutes: 30, label: '30 Menit' },
  { minutes: 60, label: '1 Jam' },
  { minutes: 180, label: '3 Jam' },
  { minutes: 360, label: '6 Jam' },
  { minutes: 720, label: '12 Jam' },
  { minutes: 1440, label: '24 Jam' },
];

export interface BackupPayload {
  app: 'WaliKu';
  version: number;
  exportedAt: string;
  data?: AppState;
  appearance?: AppearanceSettings;
}

export interface DriveBridgeConfig {
  enabled: boolean;
  bridgeUrl: string;
  folderId: string;
  secretToken: string;
  selectedDays: WeekdayCode[];
  intervalMinutes: number;
  includeData: boolean;
  includeAppearance: boolean;
  nextRunAt: string | null;
  lastBackupAt: string | null;
  lastBackupStatus: 'idle' | 'success' | 'error';
  lastBackupMessage: string;
  lastBackupFileName: string | null;
  lastBackupFileUrl: string | null;
}

export interface DriveBackupLogEntry {
  id: string;
  timestamp: string;
  trigger: 'manual' | 'scheduled' | 'test';
  status: 'success' | 'error';
  fileName?: string;
  fileUrl?: string;
  folderId: string;
  message: string;
}

export interface DriveFolderFileItem {
  id: string;
  name: string;
  url: string;
  size: number;
  updatedAt: string;
}

export interface DriveSendResult {
  ok: boolean;
  fileId?: string;
  fileName?: string;
  fileUrl?: string;
  folderName?: string;
  savedAt?: string;
  error?: string;
}

export function createDefaultDriveBridgeConfig(): DriveBridgeConfig {
  return {
    enabled: false,
    bridgeUrl: '',
    folderId: DEFAULT_DRIVE_FOLDER_ID,
    secretToken: '',
    selectedDays: [1, 2, 3, 4, 5, 6],
    intervalMinutes: 60,
    includeData: true,
    includeAppearance: true,
    nextRunAt: null,
    lastBackupAt: null,
    lastBackupStatus: 'idle',
    lastBackupMessage: '',
    lastBackupFileName: null,
    lastBackupFileUrl: null,
  };
}

function sanitizeDays(raw: unknown): WeekdayCode[] {
  if (!Array.isArray(raw)) return [1, 2, 3, 4, 5, 6];
  const valid = new Set<WeekdayCode>();
  raw.forEach((item) => {
    if (typeof item === 'number' && Number.isInteger(item) && item >= 0 && item <= 6) {
      valid.add(item as WeekdayCode);
    }
  });
  return Array.from(valid);
}

export function loadDriveBridgeConfig(): DriveBridgeConfig {
  const fallback = createDefaultDriveBridgeConfig();
  try {
    const raw = localStorage.getItem(DRIVE_BRIDGE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<DriveBridgeConfig>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const intervalMinutes =
      typeof parsed.intervalMinutes === 'number' &&
      Number.isFinite(parsed.intervalMinutes) &&
      parsed.intervalMinutes >= 1 &&
      parsed.intervalMinutes <= 10080
        ? Math.round(parsed.intervalMinutes)
        : fallback.intervalMinutes;

    const folderId =
      typeof parsed.folderId === 'string' && parsed.folderId.trim()
        ? parsed.folderId.trim()
        : DEFAULT_DRIVE_FOLDER_ID;

    return {
      enabled: Boolean(parsed.enabled),
      bridgeUrl: typeof parsed.bridgeUrl === 'string' ? parsed.bridgeUrl.trim() : '',
      folderId,
      secretToken: typeof parsed.secretToken === 'string' ? parsed.secretToken : '',
      selectedDays: sanitizeDays(parsed.selectedDays),
      intervalMinutes,
      includeData: parsed.includeData !== false,
      includeAppearance: parsed.includeAppearance !== false,
      nextRunAt: typeof parsed.nextRunAt === 'string' ? parsed.nextRunAt : null,
      lastBackupAt: typeof parsed.lastBackupAt === 'string' ? parsed.lastBackupAt : null,
      lastBackupStatus:
        parsed.lastBackupStatus === 'success' || parsed.lastBackupStatus === 'error'
          ? parsed.lastBackupStatus
          : 'idle',
      lastBackupMessage:
        typeof parsed.lastBackupMessage === 'string' ? parsed.lastBackupMessage : '',
      lastBackupFileName:
        typeof parsed.lastBackupFileName === 'string' ? parsed.lastBackupFileName : null,
      lastBackupFileUrl:
        typeof parsed.lastBackupFileUrl === 'string' ? parsed.lastBackupFileUrl : null,
    };
  } catch {
    return fallback;
  }
}

export function saveDriveBridgeConfig(config: DriveBridgeConfig): void {
  try {
    localStorage.setItem(DRIVE_BRIDGE_STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent(DRIVE_BRIDGE_EVENT));
  } catch (err) {
    console.error('Gagal menyimpan konfigurasi Drive Bridge:', err);
  }
}

export function loadDriveBridgeLogs(): DriveBackupLogEntry[] {
  try {
    const raw = localStorage.getItem(DRIVE_BRIDGE_LOGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendDriveBridgeLog(entry: DriveBackupLogEntry): DriveBackupLogEntry[] {
  const next = [entry, ...loadDriveBridgeLogs()].slice(0, 15);
  try {
    localStorage.setItem(DRIVE_BRIDGE_LOGS_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(DRIVE_BRIDGE_EVENT));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function clearDriveBridgeLogs(): void {
  try {
    localStorage.removeItem(DRIVE_BRIDGE_LOGS_KEY);
    window.dispatchEvent(new CustomEvent(DRIVE_BRIDGE_EVENT));
  } catch {
    // ignore
  }
}

export function extractDriveFolderId(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch?.[1]) return folderMatch[1];
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch?.[1]) return idParamMatch[1];
  return trimmed;
}

export function validateDriveFolderId(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = extractDriveFolderId(raw);
  if (!normalized) {
    return { valid: false, normalized: '', error: 'ID Folder Google Drive tidak boleh kosong.' };
  }
  if (!/^[a-zA-Z0-9_-]{8,128}$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Format ID Folder Google Drive tidak valid.',
    };
  }
  return { valid: true, normalized };
}

export function validateBridgeUrl(rawUrl: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalized: '',
      error: 'Masukkan URL Web App Google Apps Script terlebih dahulu.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Format URL Bridge tidak valid. Contoh: https://script.google.com/macros/s/.../exec',
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      valid: false,
      normalized: trimmed,
      error: 'URL Bridge harus menggunakan protokol HTTPS.',
    };
  }

  const hostOk =
    parsed.hostname === 'script.google.com' ||
    parsed.hostname === 'script.googleusercontent.com';
  if (!hostOk) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'URL harus berasal dari domain script.google.com hasil Deploy Web App Apps Script.',
    };
  }

  return { valid: true, normalized: parsed.toString() };
}

export function buildBackupPayload(
  state: AppState,
  appearance: AppearanceSettings,
  includeData: boolean,
  includeAppearance: boolean
): { payload: BackupPayload; fileName: string; exportedAt: string } {
  const now = new Date();
  const exportedAt = now.toISOString();
  const pad = (n: number) => String(n).padStart(2, '0');
  const dateStamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const timeStamp = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;

  const payload: BackupPayload = {
    app: 'WaliKu',
    version: 1,
    exportedAt,
    ...(includeData ? { data: state } : {}),
    ...(includeAppearance ? { appearance } : {}),
  };

  return {
    payload,
    fileName: `waliku-backup-${dateStamp}-${timeStamp}.json`,
    exportedAt,
  };
}

export function computeNextScheduledRun(
  selectedDays: WeekdayCode[],
  intervalMinutes: number,
  fromMs = Date.now()
): string | null {
  if (selectedDays.length === 0) return null;
  const safeInterval = Math.max(1, Math.round(intervalMinutes));
  const candidate = new Date(fromMs + safeInterval * 60_000);
  const candidateDay = candidate.getDay() as WeekdayCode;

  if (selectedDays.includes(candidateDay)) {
    return candidate.toISOString();
  }

  // Advance to 00:01 on the nearest allowed weekday
  for (let offset = 1; offset <= 7; offset += 1) {
    const nextDate = new Date(candidate);
    nextDate.setDate(candidate.getDate() + offset);
    nextDate.setHours(0, 1, 0, 0);
    if (selectedDays.includes(nextDate.getDay() as WeekdayCode)) {
      return nextDate.toISOString();
    }
  }
  return null;
}

export function formatDurationLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} menit`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem > 0 ? `${hours} jam ${rem} menit` : `${hours} jam`;
}

export function formatCountdown(msRemaining: number): string {
  if (msRemaining <= 0) return '00:00:00';
  const totalSeconds = Math.floor(msRemaining / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

async function parseAppsScriptResponse(res: Response): Promise<Record<string, unknown>> {
  const rawText = await res.text();
  const trimmed = rawText.trim();
  if (trimmed.startsWith('<')) {
    throw new Error(
      'Apps Script mengembalikan halaman HTML, bukan JSON. Pastikan pengaturan Deploy Web App disetel ke "Who has access: Anyone".'
    );
  }
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    throw new Error(`Respon dari Bridge tidak valid (HTTP ${res.status}).`);
  }
}

export async function testDriveBridgeConnection(
  bridgeUrl: string,
  folderId: string,
  secretToken: string
): Promise<{ ok: boolean; folderName?: string; message: string }> {
  const urlCheck = validateBridgeUrl(bridgeUrl);
  if (!urlCheck.valid) {
    return { ok: false, message: urlCheck.error || 'URL Bridge tidak valid.' };
  }
  const folderCheck = validateDriveFolderId(folderId);
  if (!folderCheck.valid) {
    return { ok: false, message: folderCheck.error || 'ID Folder tidak valid.' };
  }

  try {
    const target = new URL(urlCheck.normalized);
    target.searchParams.set('action', 'ping');
    target.searchParams.set('folderId', folderCheck.normalized);
    if (secretToken.trim()) {
      target.searchParams.set('token', secretToken.trim());
    }

    const res = await fetch(target.toString(), {
      method: 'GET',
      redirect: 'follow',
    });
    const data = await parseAppsScriptResponse(res);
    if (!data.ok) {
      return {
        ok: false,
        message:
          typeof data.error === 'string'
            ? data.error
            : 'Bridge merespons gagal saat memeriksa folder Google Drive.',
      };
    }
    const folderName =
      typeof data.folderName === 'string' ? data.folderName : folderCheck.normalized;
    return {
      ok: true,
      folderName,
      message: `Terhubung ke folder Google Drive "${folderName}".`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal menghubungi URL Bridge.';
    return {
      ok: false,
      message:
        msg === 'Failed to fetch'
          ? 'Gagal terhubung ke URL Bridge. Pastikan URL benar dan Deploy Web App Apps Script sudah disetel "Who has access: Anyone".'
          : msg,
    };
  }
}

export async function listDriveFolderBackups(
  bridgeUrl: string,
  folderId: string,
  secretToken: string
): Promise<{ ok: boolean; files: DriveFolderFileItem[]; error?: string }> {
  const urlCheck = validateBridgeUrl(bridgeUrl);
  if (!urlCheck.valid) {
    return { ok: false, files: [], error: urlCheck.error };
  }
  const folderCheck = validateDriveFolderId(folderId);
  if (!folderCheck.valid) {
    return { ok: false, files: [], error: folderCheck.error };
  }

  try {
    const target = new URL(urlCheck.normalized);
    target.searchParams.set('action', 'list');
    target.searchParams.set('folderId', folderCheck.normalized);
    if (secretToken.trim()) {
      target.searchParams.set('token', secretToken.trim());
    }

    const res = await fetch(target.toString(), {
      method: 'GET',
      redirect: 'follow',
    });
    const data = await parseAppsScriptResponse(res);
    if (!data.ok) {
      return {
        ok: false,
        files: [],
        error:
          typeof data.error === 'string'
            ? data.error
            : 'Gagal memuat daftar backup dari Google Drive.',
      };
    }
    const files = Array.isArray(data.files) ? (data.files as DriveFolderFileItem[]) : [];
    return { ok: true, files };
  } catch (err) {
    return {
      ok: false,
      files: [],
      error: err instanceof Error ? err.message : 'Gagal memuat daftar file Drive.',
    };
  }
}

export async function downloadDriveBackupFile(
  bridgeUrl: string,
  folderId: string,
  fileId: string,
  secretToken: string
): Promise<{ ok: boolean; content?: string; fileName?: string; error?: string }> {
  const urlCheck = validateBridgeUrl(bridgeUrl);
  if (!urlCheck.valid) {
    return { ok: false, error: urlCheck.error };
  }
  const folderCheck = validateDriveFolderId(folderId);
  if (!folderCheck.valid) {
    return { ok: false, error: folderCheck.error };
  }

  try {
    const target = new URL(urlCheck.normalized);
    target.searchParams.set('action', 'download');
    target.searchParams.set('folderId', folderCheck.normalized);
    target.searchParams.set('fileId', fileId);
    if (secretToken.trim()) {
      target.searchParams.set('token', secretToken.trim());
    }

    const res = await fetch(target.toString(), {
      method: 'GET',
      redirect: 'follow',
    });
    const data = await parseAppsScriptResponse(res);
    if (!data.ok || typeof data.content !== 'string') {
      return {
        ok: false,
        error:
          typeof data.error === 'string'
            ? data.error
            : 'Gagal mengunduh isi file backup dari Google Drive.',
      };
    }
    return {
      ok: true,
      content: data.content,
      fileName: typeof data.fileName === 'string' ? data.fileName : 'waliku-drive-backup.json',
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal mengunduh file dari Google Drive.',
    };
  }
}

export async function sendBackupToDriveBridge(params: {
  bridgeUrl: string;
  folderId: string;
  secretToken: string;
  state: AppState;
  appearance: AppearanceSettings;
  includeData: boolean;
  includeAppearance: boolean;
}): Promise<DriveSendResult> {
  const urlCheck = validateBridgeUrl(params.bridgeUrl);
  if (!urlCheck.valid) {
    return { ok: false, error: urlCheck.error };
  }
  const folderCheck = validateDriveFolderId(params.folderId);
  if (!folderCheck.valid) {
    return { ok: false, error: folderCheck.error };
  }
  if (!params.includeData && !params.includeAppearance) {
    return { ok: false, error: 'Pilih minimal satu jenis data cadangan untuk dikirim.' };
  }

  const { payload, fileName } = buildBackupPayload(
    params.state,
    params.appearance,
    params.includeData,
    params.includeAppearance
  );

  try {
    // Use text/plain;charset=utf-8 to perform a CORS simple POST without OPTIONS preflight
    const res = await fetch(urlCheck.normalized, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action: 'backup',
        folderId: folderCheck.normalized,
        fileName,
        token: params.secretToken.trim() || undefined,
        payload,
      }),
    });

    const data = await parseAppsScriptResponse(res);
    if (!data.ok) {
      return {
        ok: false,
        fileName,
        error:
          typeof data.error === 'string'
            ? data.error
            : 'Google Apps Script menolak penyimpanan file backup.',
      };
    }

    return {
      ok: true,
      fileId: typeof data.fileId === 'string' ? data.fileId : undefined,
      fileName: typeof data.fileName === 'string' ? data.fileName : fileName,
      fileUrl: typeof data.fileUrl === 'string' ? data.fileUrl : undefined,
      folderName: typeof data.folderName === 'string' ? data.folderName : undefined,
      savedAt: typeof data.savedAt === 'string' ? data.savedAt : new Date().toISOString(),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal mengirim backup ke Google Drive.';
    return {
      ok: false,
      fileName,
      error:
        msg === 'Failed to fetch'
          ? 'Gagal terhubung ke URL Bridge. Pastikan URL Deploy Web App Apps Script valid dan disetel "Who has access: Anyone".'
          : msg,
    };
  }
}

export function generateAppsScriptBridgeCode(
  folderId: string,
  secretToken: string
): string {
  const safeFolder = (extractDriveFolderId(folderId) || DEFAULT_DRIVE_FOLDER_ID).replace(
    /['"\\]/g,
    ''
  );
  const safeToken = secretToken.trim().replace(/['"\\]/g, '');

  return `/**
 * WaliKu - Google Apps Script URL Bridge untuk Backup Otomatis ke Google Drive
 * Folder Tujuan Default: ${safeFolder}
 *
 * Cara Deploy Web App:
 * 1. Simpan skrip ini di https://script.google.com
 * 2. Jalankan fungsi ujiIzinDrive() satu kali untuk memberi izin akses Drive Anda
 * 3. Klik Deploy -> New deployment -> Pilih tipe "Web app"
 * 4. Execute as: "Me" | Who has access: "Anyone"
 * 5. Salin Web app URL (/exec) lalu tempel di menu Backup & Restore -> WaliKu
 */

const DEFAULT_FOLDER_ID = '${safeFolder}';
const BRIDGE_SECRET = '${safeToken}';

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function validateToken_(token) {
  if (!BRIDGE_SECRET) return true;
  return String(token || '').trim() === BRIDGE_SECRET;
}

function resolveFolder_(rawFolderId) {
  const targetId = String(rawFolderId || DEFAULT_FOLDER_ID).trim() || DEFAULT_FOLDER_ID;
  return DriveApp.getFolderById(targetId);
}

function listBackupFiles_(folder) {
  const files = [];
  const iterator = folder.getFiles();
  while (iterator.hasNext()) {
    const file = iterator.next();
    if (file.isTrashed()) continue;
    if (!String(file.getName()).toLowerCase().endsWith('.json')) continue;
    files.push({
      id: file.getId(),
      name: file.getName(),
      url: file.getUrl(),
      size: file.getSize(),
      updatedAt: file.getLastUpdated().toISOString()
    });
  }
  files.sort(function (a, b) {
    return a.updatedAt < b.updatedAt ? 1 : -1;
  });
  return files.slice(0, 15);
}

function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    if (!validateToken_(params.token)) {
      return jsonResponse_({ ok: false, error: 'Token keamanan tidak cocok.' });
    }

    const action = String(params.action || 'ping');
    const folder = resolveFolder_(params.folderId);

    if (action === 'list') {
      return jsonResponse_({
        ok: true,
        folderId: folder.getId(),
        folderName: folder.getName(),
        files: listBackupFiles_(folder)
      });
    }

    if (action === 'download') {
      const fileId = String(params.fileId || '').trim();
      if (!fileId) {
        return jsonResponse_({ ok: false, error: 'ID file tidak ditemukan.' });
      }
      const file = DriveApp.getFileById(fileId);
      const parents = file.getParents();
      let isInTargetFolder = false;
      while (parents.hasNext()) {
        if (parents.next().getId() === folder.getId()) {
          isInTargetFolder = true;
          break;
        }
      }
      if (!isInTargetFolder) {
        return jsonResponse_({ ok: false, error: 'File tidak berada di folder tujuan.' });
      }
      return jsonResponse_({
        ok: true,
        fileId: file.getId(),
        fileName: file.getName(),
        content: file.getBlob().getDataAsString('UTF-8')
      });
    }

    return jsonResponse_({
      ok: true,
      status: 'ready',
      folderId: folder.getId(),
      folderName: folder.getName(),
      checkedAt: new Date().toISOString()
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ ok: false, error: 'Data POST kosong.' });
    }

    const body = JSON.parse(e.postData.contents);
    if (!validateToken_(body.token)) {
      return jsonResponse_({ ok: false, error: 'Token keamanan tidak cocok.' });
    }

    const folder = resolveFolder_(body.folderId);
    const action = String(body.action || 'backup');

    if (action === 'list') {
      return jsonResponse_({
        ok: true,
        folderId: folder.getId(),
        folderName: folder.getName(),
        files: listBackupFiles_(folder)
      });
    }

    if (!body.payload || typeof body.payload !== 'object') {
      return jsonResponse_({ ok: false, error: 'Payload backup WaliKu tidak valid.' });
    }

    const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Jakarta', 'yyyy-MM-dd-HHmmss');
    const safeName = String(body.fileName || ('waliku-backup-' + stamp + '.json'))
      .replace(/[^a-zA-Z0-9._-]/g, '-');
    const jsonContent = JSON.stringify(body.payload, null, 2);
    const blob = Utilities.newBlob(jsonContent, 'application/json', safeName);
    const createdFile = folder.createFile(blob);

    return jsonResponse_({
      ok: true,
      fileId: createdFile.getId(),
      fileName: createdFile.getName(),
      fileUrl: createdFile.getUrl(),
      folderId: folder.getId(),
      folderName: folder.getName(),
      savedAt: new Date().toISOString()
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

/**
 * Jalankan fungsi ini 1x di editor Apps Script untuk menguji akses ke folder tujuan
 */
function ujiIzinDrive() {
  const folder = resolveFolder_(DEFAULT_FOLDER_ID);
  Logger.log('Folder terhubung: ' + folder.getName() + ' (' + folder.getId() + ')');
}
`;
}
