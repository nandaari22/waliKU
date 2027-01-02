import { AbsensiRecord, Kelas, Siswa } from '../types/models';
import { getDocumentBlob } from './documentStore';

export const DEFAULT_PROOF_DRIVE_FOLDER_ID = '1UEAf8UHivKLynduD5D2kNi9ivhLZiKic';
export const PROOF_DRIVE_BRIDGE_STORAGE_KEY = 'waliku_proof_drive_bridge_v1';
export const PROOF_DRIVE_BRIDGE_LOGS_KEY = 'waliku_proof_drive_logs_v1';
export const PROOF_DRIVE_BRIDGE_EVENT = 'waliku:proof-drive-bridge-updated';

export interface ProofDriveBridgeConfig {
  bridgeUrl: string;
  folderId: string;
  secretToken: string;
  autoUploadOnSave: boolean;
  lastSentAt: string | null;
  lastStatus: 'idle' | 'success' | 'error';
  lastMessage: string;
}

export interface ProofDriveLogEntry {
  id: string;
  timestamp: string;
  status: 'success' | 'error';
  absensiId?: string;
  siswaNama?: string;
  fileName?: string;
  fileUrl?: string;
  folderId: string;
  message: string;
}

export interface ProofDriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  url: string;
  updatedAt: string;
}

export interface ProofDriveUploadResult {
  ok: boolean;
  fileId?: string;
  fileName?: string;
  fileUrl?: string;
  folderName?: string;
  savedAt?: string;
  error?: string;
}

export function createDefaultProofDriveConfig(): ProofDriveBridgeConfig {
  return {
    bridgeUrl: '',
    folderId: DEFAULT_PROOF_DRIVE_FOLDER_ID,
    secretToken: '',
    autoUploadOnSave: true,
    lastSentAt: null,
    lastStatus: 'idle',
    lastMessage: '',
  };
}

export function loadProofDriveConfig(): ProofDriveBridgeConfig {
  const fallback = createDefaultProofDriveConfig();
  try {
    const raw = localStorage.getItem(PROOF_DRIVE_BRIDGE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ProofDriveBridgeConfig>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    return {
      bridgeUrl: typeof parsed.bridgeUrl === 'string' ? parsed.bridgeUrl.trim() : '',
      folderId:
        typeof parsed.folderId === 'string' && parsed.folderId.trim()
          ? parsed.folderId.trim()
          : DEFAULT_PROOF_DRIVE_FOLDER_ID,
      secretToken: typeof parsed.secretToken === 'string' ? parsed.secretToken : '',
      autoUploadOnSave: parsed.autoUploadOnSave !== false,
      lastSentAt: typeof parsed.lastSentAt === 'string' ? parsed.lastSentAt : null,
      lastStatus:
        parsed.lastStatus === 'success' || parsed.lastStatus === 'error'
          ? parsed.lastStatus
          : 'idle',
      lastMessage: typeof parsed.lastMessage === 'string' ? parsed.lastMessage : '',
    };
  } catch {
    return fallback;
  }
}

export function saveProofDriveConfig(config: ProofDriveBridgeConfig): void {
  try {
    localStorage.setItem(PROOF_DRIVE_BRIDGE_STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent(PROOF_DRIVE_BRIDGE_EVENT));
  } catch (err) {
    console.error('Gagal menyimpan konfigurasi Drive Bridge Bukti:', err);
  }
}

export function loadProofDriveLogs(): ProofDriveLogEntry[] {
  try {
    const raw = localStorage.getItem(PROOF_DRIVE_BRIDGE_LOGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendProofDriveLog(entry: ProofDriveLogEntry): ProofDriveLogEntry[] {
  const next = [entry, ...loadProofDriveLogs()].slice(0, 20);
  try {
    localStorage.setItem(PROOF_DRIVE_BRIDGE_LOGS_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(PROOF_DRIVE_BRIDGE_EVENT));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function clearProofDriveLogs(): void {
  try {
    localStorage.removeItem(PROOF_DRIVE_BRIDGE_LOGS_KEY);
    window.dispatchEvent(new CustomEvent(PROOF_DRIVE_BRIDGE_EVENT));
  } catch {
    // ignore
  }
}

export function extractProofFolderId(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch?.[1]) return folderMatch[1];
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch?.[1]) return idParamMatch[1];
  return trimmed;
}

export function validateProofFolderId(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = extractProofFolderId(raw);
  if (!normalized) {
    return {
      valid: false,
      normalized: '',
      error: 'ID Folder Google Drive bukti tidak boleh kosong.',
    };
  }
  if (!/^[a-zA-Z0-9_-]{8,128}$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Format ID Folder Google Drive bukti tidak valid.',
    };
  }
  return { valid: true, normalized };
}

export function validateProofBridgeUrl(rawUrl: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalized: '',
      error: 'Masukkan URL Bridge Google Apps Script khusus bukti terlebih dahulu.',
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

async function parseAppsScriptJson(res: Response): Promise<Record<string, unknown>> {
  const rawText = await res.text();
  const trimmed = rawText.trim();
  if (trimmed.startsWith('<')) {
    throw new Error(
      'Apps Script mengembalikan halaman HTML, bukan JSON. Pastikan Deploy Web App disetel "Who has access: Anyone".'
    );
  }
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    throw new Error(`Respon Bridge tidak valid (HTTP ${res.status}).`);
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Gagal mengonversi file bukti ke format base64.'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas bukti untuk dikirim.'));
    reader.readAsDataURL(blob);
  });
}

function buildOrganizedProofFileName(
  originalFileName: string,
  tanggal: string,
  status: string,
  siswaNama?: string
): string {
  const cleanStudent = (siswaNama || 'siswa')
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 32);
  const cleanOrig = originalFileName
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '-');
  const datePart = tanggal || new Date().toISOString().slice(0, 10);
  const statusPart = status || 'Bukti';
  return `${datePart}_${statusPart}_${cleanStudent}_${cleanOrig}`;
}

export async function testProofDriveConnection(
  bridgeUrl: string,
  folderId: string,
  secretToken: string
): Promise<{ ok: boolean; folderName?: string; message: string }> {
  const urlCheck = validateProofBridgeUrl(bridgeUrl);
  if (!urlCheck.valid) {
    return { ok: false, message: urlCheck.error || 'URL Bridge tidak valid.' };
  }
  const folderCheck = validateProofFolderId(folderId);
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
    const data = await parseAppsScriptJson(res);
    if (!data.ok) {
      return {
        ok: false,
        message:
          typeof data.error === 'string'
            ? data.error
            : 'Bridge merespons gagal saat memeriksa folder Google Drive bukti.',
      };
    }
    const folderName =
      typeof data.folderName === 'string' ? data.folderName : folderCheck.normalized;
    return {
      ok: true,
      folderName,
      message: `Terhubung ke folder bukti "${folderName}".`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal menghubungi URL Bridge bukti.';
    return {
      ok: false,
      message:
        msg === 'Failed to fetch'
          ? 'Gagal terhubung ke URL Bridge bukti. Pastikan URL valid dan Deploy Web App disetel "Who has access: Anyone".'
          : msg,
    };
  }
}

export async function listProofDriveFiles(
  bridgeUrl: string,
  folderId: string,
  secretToken: string
): Promise<{ ok: boolean; files: ProofDriveFileItem[]; error?: string }> {
  const urlCheck = validateProofBridgeUrl(bridgeUrl);
  if (!urlCheck.valid) {
    return { ok: false, files: [], error: urlCheck.error };
  }
  const folderCheck = validateProofFolderId(folderId);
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
    const data = await parseAppsScriptJson(res);
    if (!data.ok) {
      return {
        ok: false,
        files: [],
        error:
          typeof data.error === 'string'
            ? data.error
            : 'Gagal memuat daftar bukti di Google Drive.',
      };
    }
    const files = Array.isArray(data.files) ? (data.files as ProofDriveFileItem[]) : [];
    return { ok: true, files };
  } catch (err) {
    return {
      ok: false,
      files: [],
      error: err instanceof Error ? err.message : 'Gagal memuat daftar bukti dari Drive.',
    };
  }
}

export async function uploadAbsensiProofToDrive(params: {
  config: ProofDriveBridgeConfig;
  record: AbsensiRecord;
  siswa?: Siswa;
  kelas?: Kelas;
  fileBlob?: Blob | null;
}): Promise<ProofDriveUploadResult> {
  const { config, record, siswa, kelas } = params;
  if (!record.buktiDokumen) {
    return { ok: false, error: 'Catatan absensi ini tidak memiliki berkas bukti.' };
  }

  const urlCheck = validateProofBridgeUrl(config.bridgeUrl);
  if (!urlCheck.valid) {
    return { ok: false, error: urlCheck.error };
  }
  const folderCheck = validateProofFolderId(config.folderId);
  if (!folderCheck.valid) {
    return { ok: false, error: folderCheck.error };
  }

  const blob = params.fileBlob ?? (await getDocumentBlob(record.buktiDokumen.id));
  if (!blob) {
    return {
      ok: false,
      error: 'Berkas bukti tidak ditemukan di penyimpanan browser lokal.',
    };
  }

  const base64Data = await blobToBase64(blob);
  const organizedName = buildOrganizedProofFileName(
    record.buktiDokumen.fileName,
    record.tanggal,
    record.status,
    siswa?.nama
  );

  try {
    const res = await fetch(urlCheck.normalized, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action: 'upload_proof',
        folderId: folderCheck.normalized,
        token: config.secretToken.trim() || undefined,
        fileName: organizedName,
        originalFileName: record.buktiDokumen.fileName,
        mimeType: record.buktiDokumen.mimeType || blob.type || 'application/octet-stream',
        base64Data,
        metadata: {
          absensiId: record.id,
          tanggal: record.tanggal,
          status: record.status,
          keterangan: record.keterangan,
          siswaNama: siswa?.nama || '',
          siswaNis: siswa?.nis || '',
          kelasNama: kelas?.namaKelas || '',
        },
      }),
    });

    const data = await parseAppsScriptJson(res);
    if (!data.ok) {
      return {
        ok: false,
        fileName: organizedName,
        error:
          typeof data.error === 'string'
            ? data.error
            : 'Google Apps Script gagal menyimpan file bukti ke Drive.',
      };
    }

    return {
      ok: true,
      fileId: typeof data.fileId === 'string' ? data.fileId : undefined,
      fileName: typeof data.fileName === 'string' ? data.fileName : organizedName,
      fileUrl: typeof data.fileUrl === 'string' ? data.fileUrl : undefined,
      folderName: typeof data.folderName === 'string' ? data.folderName : undefined,
      savedAt: typeof data.savedAt === 'string' ? data.savedAt : new Date().toISOString(),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal mengirim file bukti ke Drive.';
    return {
      ok: false,
      fileName: organizedName,
      error:
        msg === 'Failed to fetch'
          ? 'Gagal terhubung ke URL Bridge bukti. Pastikan URL Deploy Web App Apps Script valid dan disetel "Who has access: Anyone".'
          : msg,
    };
  }
}

export function generateProofAppsScriptBridgeCode(
  folderId: string,
  secretToken: string
): string {
  const safeFolder = (
    extractProofFolderId(folderId) || DEFAULT_PROOF_DRIVE_FOLDER_ID
  ).replace(/['"\\]/g, '');
  const safeToken = secretToken.trim().replace(/['"\\]/g, '');

  return `/**
 * WaliKu - Google Apps Script URL Bridge Khusus Bukti Surat / Foto Absensi
 * Folder Google Drive Bukti Tujuan: ${safeFolder}
 *
 * Cara Deploy Web App:
 * 1. Buka https://script.google.com lalu buat New Project (terpisah atau khusus bukti)
 * 2. Tempel seluruh kode ini ke Code.gs dan simpan
 * 3. Jalankan fungsi ujiIzinDriveBukti() satu kali untuk memberi izin akses Drive
 * 4. Klik Deploy -> New deployment -> Tipe "Web app"
 * 5. Execute as: "Me" | Who has access: "Anyone"
 * 6. Salin Web app URL (/exec) ke pengaturan Bridge Bukti di WaliKu
 */

const PROOF_FOLDER_ID = '${safeFolder}';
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

function resolveProofFolder_(rawFolderId) {
  const targetId = String(rawFolderId || PROOF_FOLDER_ID).trim() || PROOF_FOLDER_ID;
  return DriveApp.getFolderById(targetId);
}

function listProofFiles_(folder) {
  const files = [];
  const iterator = folder.getFiles();
  while (iterator.hasNext()) {
    const file = iterator.next();
    if (file.isTrashed()) continue;
    files.push({
      id: file.getId(),
      name: file.getName(),
      mimeType: file.getMimeType(),
      size: file.getSize(),
      url: file.getUrl(),
      updatedAt: file.getLastUpdated().toISOString()
    });
  }
  files.sort(function (a, b) {
    return a.updatedAt < b.updatedAt ? 1 : -1;
  });
  return files.slice(0, 30);
}

function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    if (!validateToken_(params.token)) {
      return jsonResponse_({ ok: false, error: 'Token keamanan Bridge bukti tidak cocok.' });
    }

    const action = String(params.action || 'ping');
    const folder = resolveProofFolder_(params.folderId);

    if (action === 'list') {
      return jsonResponse_({
        ok: true,
        folderId: folder.getId(),
        folderName: folder.getName(),
        files: listProofFiles_(folder)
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
      return jsonResponse_({ ok: false, error: 'Token keamanan Bridge bukti tidak cocok.' });
    }

    const folder = resolveProofFolder_(body.folderId);
    const action = String(body.action || 'upload_proof');

    if (action === 'list') {
      return jsonResponse_({
        ok: true,
        folderId: folder.getId(),
        folderName: folder.getName(),
        files: listProofFiles_(folder)
      });
    }

    if (!body.base64Data || typeof body.base64Data !== 'string') {
      return jsonResponse_({ ok: false, error: 'Data berkas bukti (base64) tidak ditemukan.' });
    }

    const mimeType = String(body.mimeType || 'application/octet-stream').trim();
    const safeFileName = String(body.fileName || ('bukti-absensi-' + Date.now()))
      .replace(/[^a-zA-Z0-9._-]/g, '-');

    const bytes = Utilities.base64Decode(body.base64Data);
    const blob = Utilities.newBlob(bytes, mimeType, safeFileName);
    const createdFile = folder.createFile(blob);

    if (body.metadata && typeof body.metadata === 'object') {
      const m = body.metadata;
      const summary = [
        'Siswa: ' + (m.siswaNama || '-') + ' (NIS ' + (m.siswaNis || '-') + ')',
        'Kelas: ' + (m.kelasNama || '-'),
        'Tanggal: ' + (m.tanggal || '-'),
        'Status: ' + (m.status || '-'),
        'Keterangan: ' + (m.keterangan || '-')
      ].join(' | ');
      createdFile.setDescription(summary);
    }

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
 * Jalankan fungsi ini 1x di editor Apps Script untuk menguji akses ke folder bukti Drive
 */
function ujiIzinDriveBukti() {
  const folder = resolveProofFolder_(PROOF_FOLDER_ID);
  Logger.log('Folder Bukti terhubung: ' + folder.getName() + ' (' + folder.getId() + ')');
}
`;
}
