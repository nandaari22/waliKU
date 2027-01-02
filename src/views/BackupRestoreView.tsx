import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Upload,
  DatabaseBackup,
  CheckCircle2,
  AlertCircle,
  FileJson,
  School,
  Users,
  Wallet,
  ClipboardX,
  Palette,
  X,
  CloudUpload,
  Clock,
  Calendar,
  Code2,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  Power,
  Send,
  FolderOpen,
  History,
  Trash2,
  KeyRound,
} from 'lucide-react';
import { AppState, AppearanceSettings } from '../types/models';
import { formatTanggal } from '../lib/format';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ProofDriveBridgePanel } from '../components/ProofDriveBridgePanel';
import {
  BackupPayload,
  DEFAULT_DRIVE_FOLDER_ID,
  DriveBackupLogEntry,
  DriveBridgeConfig,
  DriveFolderFileItem,
  TIMER_DURATION_PRESETS,
  WEEKDAY_OPTIONS,
  WeekdayCode,
  buildBackupPayload,
  computeNextScheduledRun,
  downloadDriveBackupFile,
  extractDriveFolderId,
  formatCountdown,
  formatDurationLabel,
  generateAppsScriptBridgeCode,
  listDriveFolderBackups,
  testDriveBridgeConnection,
  validateBridgeUrl,
  validateDriveFolderId,
} from '../lib/driveBridge';
import {
  ProofDriveBridgeConfig,
  ProofDriveLogEntry,
} from '../lib/proofDriveBridge';

interface BackupRestoreViewProps {
  state: AppState;
  appearance: AppearanceSettings;
  onRestoreState: (nextState: AppState) => void;
  onRestoreAppearance: (nextAppearance: AppearanceSettings) => void;
  onNotify: (text: string, tone?: 'success' | 'error') => void;
  driveConfig: DriveBridgeConfig;
  driveLogs: DriveBackupLogEntry[];
  isSendingDrive: boolean;
  onUpdateDriveConfig: (next: DriveBridgeConfig) => void;
  onSendDriveBackupNow: (overrideConfig?: DriveBridgeConfig) => Promise<boolean>;
  onClearDriveLogs: () => void;
  proofDriveConfig: ProofDriveBridgeConfig;
  proofDriveLogs: ProofDriveLogEntry[];
  isSyncingAllProofs: boolean;
  onUpdateProofDriveConfig: (next: ProofDriveBridgeConfig) => void;
  onSyncAllPendingProofs: (overrideConfig?: ProofDriveBridgeConfig) => Promise<void>;
  onClearProofDriveLogs: () => void;
}

type DriveRightTab = 'script' | 'files' | 'history';
type DriveBridgeModeTab = 'backup-json' | 'bukti-absensi';

const LAST_BACKUP_KEY = 'waliku_last_backup_at';
const MAX_BACKUP_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

function loadLastBackupAt(): string | null {
  try {
    return localStorage.getItem(LAST_BACKUP_KEY);
  } catch {
    return null;
  }
}

function saveLastBackupAt(iso: string): void {
  try {
    localStorage.setItem(LAST_BACKUP_KEY, iso);
  } catch {
    // Ignore storage quota errors
  }
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidAppState(raw: unknown): raw is AppState {
  if (!isObjectRecord(raw)) return false;
  if (!Array.isArray(raw.kelasList) || raw.kelasList.length === 0) return false;
  if (!Array.isArray(raw.siswaList)) return false;
  if (!Array.isArray(raw.transaksiKasList)) return false;
  if (!Array.isArray(raw.absensiList)) return false;
  if (typeof raw.activeKelasId !== 'string') return false;

  const validKelas = raw.kelasList.every(
    (k) => isObjectRecord(k) && typeof k.id === 'string' && typeof k.namaKelas === 'string'
  );
  if (!validKelas) return false;

  const validSiswa = raw.siswaList.every(
    (s) =>
      isObjectRecord(s) &&
      typeof s.id === 'string' &&
      typeof s.kelasId === 'string' &&
      typeof s.nama === 'string'
  );
  if (!validSiswa) return false;

  return true;
}

function parseBackupFileContent(rawText: string): { payload?: BackupPayload; error?: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { error: 'File JSON tidak valid atau rusak. Pastikan memilih file backup WaliKu.' };
  }

  if (!isObjectRecord(parsed)) {
    return { error: 'Struktur file backup tidak dikenali.' };
  }

  if (parsed.app === 'WaliKu' || 'data' in parsed || 'appearance' in parsed) {
    const dataRaw = parsed.data;
    const appearanceRaw = parsed.appearance;
    if (dataRaw === undefined && appearanceRaw === undefined) {
      return { error: 'File backup tidak berisi data aplikasi maupun pengaturan tampilan.' };
    }
    if (dataRaw !== undefined && !isValidAppState(dataRaw)) {
      return {
        error: 'Data kelas atau siswa di dalam file backup tidak lengkap atau tidak sesuai format.',
      };
    }
    if (appearanceRaw !== undefined && !isObjectRecord(appearanceRaw)) {
      return { error: 'Data pengaturan tampilan di dalam file backup tidak valid.' };
    }
    return {
      payload: {
        app: 'WaliKu',
        version: typeof parsed.version === 'number' ? parsed.version : 1,
        exportedAt:
          typeof parsed.exportedAt === 'string'
            ? parsed.exportedAt
            : new Date().toISOString(),
        data: dataRaw as AppState | undefined,
        appearance: appearanceRaw as AppearanceSettings | undefined,
      },
    };
  }

  if (isValidAppState(parsed)) {
    return {
      payload: {
        app: 'WaliKu',
        version: 1,
        exportedAt: new Date().toISOString(),
        data: parsed,
      },
    };
  }

  return { error: 'File ini bukan cadangan WaliKu yang valid.' };
}

function formatShortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${formatTanggal(iso.slice(0, 10))} · ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function BackupRestoreView({
  state,
  appearance,
  onRestoreState,
  onRestoreAppearance,
  onNotify,
  driveConfig,
  driveLogs,
  isSendingDrive,
  onUpdateDriveConfig,
  onSendDriveBackupNow,
  onClearDriveLogs,
  proofDriveConfig,
  proofDriveLogs,
  isSyncingAllProofs,
  onUpdateProofDriveConfig,
  onSyncAllPendingProofs,
  onClearProofDriveLogs,
}: BackupRestoreViewProps) {
  const [driveModeTab, setDriveModeTab] = useState<DriveBridgeModeTab>('backup-json');
  const [includeData, setIncludeData] = useState(true);
  const [includeAppearance, setIncludeAppearance] = useState(true);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(() => loadLastBackupAt());

  const [dragActive, setDragActive] = useState(false);
  const [stagedFileName, setStagedFileName] = useState<string | null>(null);
  const [stagedPayload, setStagedPayload] = useState<BackupPayload | null>(null);
  const [restoreDataFlag, setRestoreDataFlag] = useState(true);
  const [restoreAppearanceFlag, setRestoreAppearanceFlag] = useState(true);
  const [restoreError, setRestoreError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Google Drive Bridge draft state
  const [draftBridgeUrl, setDraftBridgeUrl] = useState(driveConfig.bridgeUrl);
  const [draftFolderId, setDraftFolderId] = useState(driveConfig.folderId);
  const [draftSecret, setDraftSecret] = useState(driveConfig.secretToken);
  const [draftDays, setDraftDays] = useState<WeekdayCode[]>(driveConfig.selectedDays);
  const [draftInterval, setDraftInterval] = useState<number>(driveConfig.intervalMinutes);
  const [draftIncludeData, setDraftIncludeData] = useState<boolean>(driveConfig.includeData);
  const [draftIncludeAppearance, setDraftIncludeAppearance] = useState<boolean>(
    driveConfig.includeAppearance
  );

  const [driveRightTab, setDriveRightTab] = useState<DriveRightTab>('script');
  const [testingBridge, setTestingBridge] = useState(false);
  const [bridgeTestResult, setBridgeTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [nowTickMs, setNowTickMs] = useState(() => Date.now());
  const [driveFiles, setDriveFiles] = useState<DriveFolderFileItem[]>([]);
  const [loadingDriveFiles, setLoadingDriveFiles] = useState(false);
  const [driveFilesError, setDriveFilesError] = useState('');
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Live 1s clock for countdown badge
  useEffect(() => {
    const id = window.setInterval(() => setNowTickMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const stats = useMemo(
    () => [
      { label: 'Kelas Diampu', value: state.kelasList.length, icon: School, color: 'text-[#2563EB]' },
      { label: 'Total Siswa', value: state.siswaList.length, icon: Users, color: 'text-[#0891B2]' },
      {
        label: 'Transaksi Kas',
        value: state.transaksiKasList.length,
        icon: Wallet,
        color: 'text-[#059669]',
      },
      {
        label: 'Catatan Absensi',
        value: state.absensiList.length,
        icon: ClipboardX,
        color: 'text-[#D97706]',
      },
    ],
    [state]
  );

  const generatedBridgeCode = useMemo(
    () => generateAppsScriptBridgeCode(draftFolderId, draftSecret),
    [draftFolderId, draftSecret]
  );

  const cleanFolderId = useMemo(
    () => extractDriveFolderId(draftFolderId) || DEFAULT_DRIVE_FOLDER_ID,
    [draftFolderId]
  );

  const hasUnsavedDriveChanges = useMemo(() => {
    const daysA = [...driveConfig.selectedDays].sort().join(',');
    const daysB = [...draftDays].sort().join(',');
    return (
      draftBridgeUrl.trim() !== driveConfig.bridgeUrl.trim() ||
      cleanFolderId !== driveConfig.folderId.trim() ||
      draftSecret !== driveConfig.secretToken ||
      daysA !== daysB ||
      draftInterval !== driveConfig.intervalMinutes ||
      draftIncludeData !== driveConfig.includeData ||
      draftIncludeAppearance !== driveConfig.includeAppearance
    );
  }, [
    driveConfig,
    draftBridgeUrl,
    cleanFolderId,
    draftSecret,
    draftDays,
    draftInterval,
    draftIncludeData,
    draftIncludeAppearance,
  ]);

  const countdownText = useMemo(() => {
    if (!driveConfig.enabled || !driveConfig.nextRunAt) return null;
    const targetMs = new Date(driveConfig.nextRunAt).getTime();
    if (!Number.isFinite(targetMs)) return null;
    return formatCountdown(Math.max(0, targetMs - nowTickMs));
  }, [driveConfig.enabled, driveConfig.nextRunAt, nowTickMs]);

  const todayAllowed = useMemo(() => {
    const day = new Date(nowTickMs).getDay() as WeekdayCode;
    return driveConfig.selectedDays.includes(day);
  }, [driveConfig.selectedDays, nowTickMs]);

  const handleDownloadBackup = () => {
    if (!includeData && !includeAppearance) {
      onNotify('Pilih minimal satu jenis data untuk di-backup.', 'error');
      return;
    }

    const { payload, fileName, exportedAt } = buildBackupPayload(
      state,
      appearance,
      includeData,
      includeAppearance
    );

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    saveLastBackupAt(exportedAt);
    setLastBackupAt(exportedAt);
    onNotify('File backup berhasil diunduh.');
  };

  const handleSelectFile = (file: File | null | undefined) => {
    if (!file) return;
    setRestoreError('');
    setStagedPayload(null);
    setStagedFileName(null);

    if (!file.name.toLowerCase().endsWith('.json') && file.type !== 'application/json') {
      setRestoreError('Pilih file berekstensi .json hasil backup WaliKu.');
      return;
    }
    if (file.size > MAX_BACKUP_FILE_BYTES) {
      setRestoreError('Ukuran file terlalu besar (maksimal 10 MB).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseBackupFileContent(text);
      if (result.error || !result.payload) {
        setRestoreError(result.error || 'Gagal membaca file backup.');
        return;
      }
      setStagedFileName(file.name);
      setStagedPayload(result.payload);
      setRestoreDataFlag(Boolean(result.payload.data));
      setRestoreAppearanceFlag(Boolean(result.payload.appearance));
    };
    reader.onerror = () => {
      setRestoreError('Gagal membaca file dari perangkat Anda.');
    };
    reader.readAsText(file);
  };

  const clearStaged = () => {
    setStagedFileName(null);
    setStagedPayload(null);
    setRestoreError('');
  };

  const handleConfirmRestore = () => {
    if (!stagedPayload) return;

    const restoredParts: string[] = [];
    if (restoreDataFlag && stagedPayload.data) {
      const safeData: AppState = {
        activeKelasId:
          stagedPayload.data.kelasList.some((k) => k.id === stagedPayload.data?.activeKelasId)
            ? stagedPayload.data.activeKelasId
            : stagedPayload.data.kelasList[0].id,
        kelasList: stagedPayload.data.kelasList,
        mapelList: Array.isArray(stagedPayload.data.mapelList)
          ? stagedPayload.data.mapelList
          : [],
        siswaList: stagedPayload.data.siswaList,
        nilaiList: Array.isArray(stagedPayload.data.nilaiList)
          ? stagedPayload.data.nilaiList
          : [],
        pembayaranKasList: Array.isArray(stagedPayload.data.pembayaranKasList)
          ? stagedPayload.data.pembayaranKasList
          : [],
        transaksiKasList: stagedPayload.data.transaksiKasList,
        absensiList: stagedPayload.data.absensiList,
      };
      onRestoreState(safeData);
      restoredParts.push('data aplikasi');
    }

    if (restoreAppearanceFlag && stagedPayload.appearance) {
      onRestoreAppearance({
        ...appearance,
        ...stagedPayload.appearance,
      });
      restoredParts.push('pengaturan tampilan');
    }

    clearStaged();
    if (restoredParts.length > 0) {
      onNotify(`Berhasil memulihkan ${restoredParts.join(' dan ')} dari file backup.`);
    }
  };

  const toggleDay = (day: WeekdayCode) => {
    setDraftDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const buildValidatedDraftConfig = (nextEnabled: boolean): DriveBridgeConfig | null => {
    const urlCheck = validateBridgeUrl(draftBridgeUrl);
    if (!urlCheck.valid) {
      onNotify(urlCheck.error || 'URL Bridge Google Apps Script tidak valid.', 'error');
      return null;
    }
    const folderCheck = validateDriveFolderId(draftFolderId);
    if (!folderCheck.valid) {
      onNotify(folderCheck.error || 'ID Folder Google Drive tidak valid.', 'error');
      return null;
    }
    if (draftDays.length === 0) {
      onNotify('Pilih minimal satu hari untuk jadwal backup.', 'error');
      return null;
    }
    if (!draftIncludeData && !draftIncludeAppearance) {
      onNotify('Pilih minimal satu isi cadangan yang akan dikirim.', 'error');
      return null;
    }

    const safeInterval = Math.max(1, Math.min(10080, Math.round(draftInterval || 60)));
    setDraftBridgeUrl(urlCheck.normalized);
    setDraftFolderId(folderCheck.normalized);
    setDraftInterval(safeInterval);

    return {
      ...driveConfig,
      enabled: nextEnabled,
      bridgeUrl: urlCheck.normalized,
      folderId: folderCheck.normalized,
      secretToken: draftSecret,
      selectedDays: [...draftDays],
      intervalMinutes: safeInterval,
      includeData: draftIncludeData,
      includeAppearance: draftIncludeAppearance,
      nextRunAt: nextEnabled
        ? computeNextScheduledRun(draftDays, safeInterval, Date.now())
        : null,
    };
  };

  const handleSaveOrToggleSchedule = (enableSchedule: boolean) => {
    if (!enableSchedule) {
      const next: DriveBridgeConfig = {
        ...driveConfig,
        enabled: false,
        bridgeUrl: draftBridgeUrl.trim(),
        folderId: cleanFolderId,
        secretToken: draftSecret,
        selectedDays: [...draftDays],
        intervalMinutes: Math.max(1, Math.min(10080, Math.round(draftInterval || 60))),
        includeData: draftIncludeData,
        includeAppearance: draftIncludeAppearance,
        nextRunAt: null,
      };
      onUpdateDriveConfig(next);
      onNotify('Backup otomatis terjadwal ke Google Drive dinonaktifkan.');
      return;
    }

    const validated = buildValidatedDraftConfig(true);
    if (!validated) return;
    onUpdateDriveConfig(validated);
    onNotify(
      `Backup otomatis aktif setiap ${formatDurationLabel(validated.intervalMinutes)} pada hari terpilih.`
    );
  };

  const handleSaveDraftOnly = () => {
    const validated = buildValidatedDraftConfig(driveConfig.enabled);
    if (!validated) return;
    onUpdateDriveConfig(validated);
    onNotify('Pengaturan Bridge & jadwal backup Google Drive disimpan.');
  };

  const handleTestBridge = async () => {
    setTestingBridge(true);
    setBridgeTestResult(null);
    const result = await testDriveBridgeConnection(draftBridgeUrl, draftFolderId, draftSecret);
    setBridgeTestResult({ ok: result.ok, message: result.message });
    setTestingBridge(false);
    if (result.ok) {
      onNotify(result.message, 'success');
    } else {
      onNotify(result.message, 'error');
    }
  };

  const handleSendNowToDrive = async () => {
    const urlCheck = validateBridgeUrl(draftBridgeUrl);
    if (!urlCheck.valid) {
      onNotify(urlCheck.error || 'URL Bridge Google Apps Script tidak valid.', 'error');
      return;
    }
    const folderCheck = validateDriveFolderId(draftFolderId);
    if (!folderCheck.valid) {
      onNotify(folderCheck.error || 'ID Folder Google Drive tidak valid.', 'error');
      return;
    }
    if (!draftIncludeData && !draftIncludeAppearance) {
      onNotify('Pilih minimal satu isi cadangan yang akan dikirim.', 'error');
      return;
    }

    const safeInterval = Math.max(1, Math.min(10080, Math.round(draftInterval || 60)));
    const mergedCfg: DriveBridgeConfig = {
      ...driveConfig,
      bridgeUrl: urlCheck.normalized,
      folderId: folderCheck.normalized,
      secretToken: draftSecret,
      selectedDays: [...draftDays],
      intervalMinutes: safeInterval,
      includeData: draftIncludeData,
      includeAppearance: draftIncludeAppearance,
    };
    onUpdateDriveConfig(mergedCfg);
    const ok = await onSendDriveBackupNow(mergedCfg);
    if (ok && driveRightTab === 'files') {
      void handleLoadDriveFiles(mergedCfg);
    }
  };

  const handleCopyBridgeCode = async () => {
    try {
      await navigator.clipboard.writeText(generatedBridgeCode);
      setCopiedCode(true);
      onNotify('Kode Google Apps Script (Code.gs) disalin ke clipboard.');
      window.setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      onNotify('Gagal menyalin otomatis. Pilih teks kode lalu salin manual.', 'error');
    }
  };

  const handleLoadDriveFiles = async (cfgOverride?: DriveBridgeConfig) => {
    const url = cfgOverride?.bridgeUrl ?? draftBridgeUrl;
    const folder = cfgOverride?.folderId ?? draftFolderId;
    const token = cfgOverride?.secretToken ?? draftSecret;

    setLoadingDriveFiles(true);
    setDriveFilesError('');
    const res = await listDriveFolderBackups(url, folder, token);
    setLoadingDriveFiles(false);
    if (!res.ok) {
      setDriveFilesError(res.error || 'Gagal memuat file dari Google Drive.');
      return;
    }
    setDriveFiles(res.files);
  };

  const handleStageRestoreFromDrive = async (file: DriveFolderFileItem) => {
    setDownloadingFileId(file.id);
    const res = await downloadDriveBackupFile(
      draftBridgeUrl,
      draftFolderId,
      file.id,
      draftSecret
    );
    setDownloadingFileId(null);
    if (!res.ok || !res.content) {
      onNotify(res.error || 'Gagal mengunduh file backup dari Drive.', 'error');
      return;
    }
    const parsed = parseBackupFileContent(res.content);
    if (parsed.error || !parsed.payload) {
      onNotify(parsed.error || 'Format file backup di Drive tidak valid.', 'error');
      return;
    }

    setStagedFileName(res.fileName || file.name);
    setStagedPayload(parsed.payload);
    setRestoreDataFlag(Boolean(parsed.payload.data));
    setRestoreAppearanceFlag(Boolean(parsed.payload.appearance));
    setRestoreError('');
    setConfirmOpen(true);
  };

  const canRestoreNow =
    Boolean(stagedPayload) &&
    ((restoreDataFlag && Boolean(stagedPayload?.data)) ||
      (restoreAppearanceFlag && Boolean(stagedPayload?.appearance)));

  return (
    <div className="space-y-6">
      {/* Data Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="theme-kpi-card card-lift bg-white border border-[#E2E8F0] rounded-2xl p-3.5 sm:p-5 shadow-xs"
          >
            <div className={`flex items-center justify-between gap-2 ${color}`}>
              <p className="text-xs font-semibold text-[#64748B]">{label}</p>
              <Icon className="w-4 h-4 shrink-0" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
              {value}
            </p>
          </div>
        ))}
      </section>

      {/* GOOGLE DRIVE BRIDGE SECTION SWITCHER */}
      <div className="space-y-4">
        <div
          className="flex items-center p-1 bg-white border border-[#E2E8F0] shadow-xs rounded-xl gap-1 overflow-x-auto no-scrollbar max-w-full self-start"
          role="tablist"
          aria-label="Pilih mode Google Drive Bridge"
        >
          <button
            type="button"
            role="tab"
            aria-selected={driveModeTab === 'backup-json'}
            onClick={() => setDriveModeTab('backup-json')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              driveModeTab === 'backup-json'
                ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
            }`}
          >
            <DatabaseBackup className="w-4 h-4" />
            Backup Otomatis Data (.json)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={driveModeTab === 'bukti-absensi'}
            onClick={() => setDriveModeTab('bukti-absensi')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              driveModeTab === 'bukti-absensi'
                ? 'bg-[#0F766E] text-white shadow-xs'
                : 'text-[#475569] hover:text-[#0F766E] hover:bg-[#F0FDFA]'
            }`}
          >
            <CloudUpload className="w-4 h-4" />
            Bridge Bukti Surat / Foto Absensi
          </button>
        </div>

        {driveModeTab === 'bukti-absensi' ? (
          <ProofDriveBridgePanel
            absensiList={state.absensiList}
            config={proofDriveConfig}
            logs={proofDriveLogs}
            isSyncingAll={isSyncingAllProofs}
            onUpdateConfig={onUpdateProofDriveConfig}
            onSyncAllPending={onSyncAllPendingProofs}
            onClearLogs={onClearProofDriveLogs}
            onNotify={onNotify}
          />
        ) : (
      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-sm space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-[#F1F5F9]">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
              <CloudUpload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
                Backup Otomatis ke Google Drive (Terjadwal)
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
                Kirim file cadangan otomatis ke folder Google Drive tujuan sesuai pilihan hari &amp; durasi timer melalui URL Bridge Google Apps Script.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] flex items-center gap-2.5">
              <Clock
                className={`w-4 h-4 shrink-0 ${
                  driveConfig.enabled ? 'text-[#059669]' : 'text-[#94A3B8]'
                }`}
              />
              <div className="text-xs">
                <p className="font-semibold text-[#0F172A]">
                  {driveConfig.enabled
                    ? todayAllowed
                      ? 'Timer Terjadwal Aktif'
                      : 'Aktif (Dijeda Hari Ini)'
                    : 'Timer Nonaktif'}
                </p>
                <p className="text-[11px] text-[#64748B] font-mono tabular-nums">
                  {driveConfig.enabled && countdownText
                    ? `Kirim berikutnya: ${countdownText}`
                    : `Interval: ${formatDurationLabel(draftInterval)}`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleSaveOrToggleSchedule(!driveConfig.enabled)}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 transition-colors ${
                driveConfig.enabled
                  ? 'btn-rose'
                  : 'btn-primary'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              {driveConfig.enabled ? 'Matikan Timer' : 'Aktifkan Timer'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: BRIDGE URL, FOLDER ID, DAYS & TIMER */}
          <div className="lg:col-span-7 space-y-5">
            {/* Folder ID & URL Bridge */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="drive-folder-id"
                    className="text-xs font-semibold text-[#334155]"
                  >
                    ID Folder Google Drive Tujuan
                  </label>
                  <div className="flex items-center gap-3">
                    {cleanFolderId !== DEFAULT_DRIVE_FOLDER_ID && (
                      <button
                        type="button"
                        onClick={() => setDraftFolderId(DEFAULT_DRIVE_FOLDER_ID)}
                        className="text-[11px] font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
                      >
                        Gunakan ID Default
                      </button>
                    )}
                    <a
                      href={`https://drive.google.com/drive/folders/${encodeURIComponent(cleanFolderId)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:underline whitespace-nowrap"
                    >
                      <FolderOpen className="w-3 h-3" />
                      Buka Folder Drive
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                </div>
                <input
                  id="drive-folder-id"
                  type="text"
                  value={draftFolderId}
                  onChange={(e) => setDraftFolderId(e.target.value)}
                  placeholder={DEFAULT_DRIVE_FOLDER_ID}
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/30 focus:border-[var(--accent-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="apps-script-bridge-url"
                  className="block text-xs font-semibold text-[#334155] mb-1.5"
                >
                  URL Bridge Google Apps Script (Web App `/exec`)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="apps-script-bridge-url"
                    type="url"
                    value={draftBridgeUrl}
                    onChange={(e) => {
                      setDraftBridgeUrl(e.target.value);
                      setBridgeTestResult(null);
                    }}
                    placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                    className="flex-1 min-w-0 px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/30 focus:border-[var(--accent-primary)]"
                  />
                  <button
                    type="button"
                    disabled={testingBridge || !draftBridgeUrl.trim()}
                    onClick={handleTestBridge}
                    className="btn-secondary inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#334155] bg-white border border-[#CBD5E1] rounded-xl disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${testingBridge ? 'animate-spin' : ''}`} />
                    {testingBridge ? 'Menguji...' : 'Tes Koneksi'}
                  </button>
                </div>
                {bridgeTestResult && (
                  <div
                    className={`mt-2 flex items-start gap-2 px-3 py-2 rounded-xl border text-xs ${
                      bridgeTestResult.ok
                        ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                        : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                    }`}
                  >
                    {bridgeTestResult.ok ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <span>{bridgeTestResult.message}</span>
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="bridge-secret-token"
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#334155] mb-1.5"
                >
                  <KeyRound className="w-3.5 h-3.5 text-[#64748B]" />
                  Token Keamanan Bridge (Opsional)
                </label>
                <input
                  id="bridge-secret-token"
                  type="text"
                  value={draftSecret}
                  onChange={(e) => setDraftSecret(e.target.value)}
                  placeholder="Kosongkan jika tidak memakai token, atau isi kode rahasia yang sama dengan skrip"
                  className="w-full px-3.5 py-2 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/30 focus:border-[var(--accent-primary)]"
                />
              </div>
            </div>

            {/* Pilihan Hari */}
            <div className="p-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]/70 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#0F172A] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  Pilihan Hari Backup ({draftDays.length}/7 hari aktif)
                </p>
                <div className="flex items-center gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setDraftDays([1, 2, 3, 4, 5, 6, 0])}
                    className="font-semibold text-[var(--accent-primary)] hover:underline whitespace-nowrap"
                  >
                    Setiap Hari
                  </button>
                  <span className="text-[#CBD5E1]">·</span>
                  <button
                    type="button"
                    onClick={() => setDraftDays([1, 2, 3, 4, 5, 6])}
                    className="font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
                  >
                    Sen–Sab
                  </button>
                  <span className="text-[#CBD5E1]">·</span>
                  <button
                    type="button"
                    onClick={() => setDraftDays([1, 2, 3, 4, 5])}
                    className="font-semibold text-[#475569] hover:underline whitespace-nowrap"
                  >
                    Sen–Jum
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {WEEKDAY_OPTIONS.map(({ day, short, label }) => {
                  const selected = draftDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      title={label}
                      onClick={() => toggleDay(day)}
                      className={`py-2 px-1 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                        selected
                          ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)] shadow-xs'
                          : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F1F5F9]'
                      }`}
                    >
                      {short}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Durasi Timer */}
            <div className="p-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]/70 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#0F172A] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#2563EB]" />
                  Durasi Timer Pengiriman Otomatis
                </p>
                <span className="text-xs font-mono font-semibold text-[#0F172A] tabular-nums">
                  Setiap {formatDurationLabel(draftInterval)}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {TIMER_DURATION_PRESETS.map((preset) => {
                  const active = draftInterval === preset.minutes;
                  return (
                    <button
                      key={preset.minutes}
                      type="button"
                      onClick={() => setDraftInterval(preset.minutes)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#93C5FD]'
                          : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F1F5F9]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <label
                  htmlFor="custom-timer-minutes"
                  className="text-xs font-medium text-[#475569]"
                >
                  Atau isi durasi kustom:
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="custom-timer-minutes"
                    type="number"
                    min={1}
                    max={10080}
                    value={draftInterval}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val)) {
                        setDraftInterval(Math.max(1, Math.min(10080, Math.round(val))));
                      }
                    }}
                    className="w-24 px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
                  />
                  <span className="text-xs text-[#64748B]">menit</span>
                </div>
              </div>
            </div>

            {/* Isi Cadangan Drive */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/70 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftIncludeData}
                  onChange={(e) => setDraftIncludeData(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#0d9488] shrink-0"
                />
                <span className="text-xs font-semibold text-[#0F172A]">
                  Sertakan Data Utama Kelas
                </span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/70 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftIncludeAppearance}
                  onChange={(e) => setDraftIncludeAppearance(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#0d9488] shrink-0"
                />
                <span className="text-xs font-semibold text-[#0F172A]">
                  Sertakan Pengaturan Tampilan
                </span>
              </label>
            </div>

            {/* Last Status & Actions */}
            {driveConfig.lastBackupMessage && (
              <div
                className={`flex items-start justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-xs ${
                  driveConfig.lastBackupStatus === 'error'
                    ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                    : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                }`}
              >
                <div className="flex items-start gap-2 min-w-0">
                  {driveConfig.lastBackupStatus === 'error' ? (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold">{driveConfig.lastBackupMessage}</p>
                    {driveConfig.lastBackupAt && (
                      <p className="text-[11px] opacity-85 mt-0.5">
                        {formatShortTime(driveConfig.lastBackupAt)}
                      </p>
                    )}
                  </div>
                </div>
                {driveConfig.lastBackupFileUrl && (
                  <a
                    href={driveConfig.lastBackupFileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold underline whitespace-nowrap shrink-0"
                  >
                    Lihat File
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={isSendingDrive || !draftBridgeUrl.trim()}
                onClick={handleSendNowToDrive}
                className="btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Send className="w-4 h-4" />
                {isSendingDrive ? 'Mengirim ke Drive...' : 'Kirim Backup Sekarang ke Drive'}
              </button>

              {hasUnsavedDriveChanges && (
                <button
                  type="button"
                  onClick={handleSaveDraftOnly}
                  className="btn-indigo inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
                >
                  <Check className="w-4 h-4" />
                  Simpan Pengaturan Jadwal
                </button>
              )}
            </div>
          </div>

          {/* RIGHT: CODE.GS BRIDGE GENERATOR, DRIVE FILES & HISTORY */}
          <div className="lg:col-span-5 border border-[#E2E8F0] rounded-2xl bg-[#F8FAFC] overflow-hidden flex flex-col">
            <div className="flex items-center border-b border-[#E2E8F0] bg-white px-2 pt-2 gap-1">
              <button
                type="button"
                onClick={() => setDriveRightTab('script')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-t-xl border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  driveRightTab === 'script'
                    ? 'border-[var(--accent-primary)] text-[var(--accent-primary)] bg-[#F8FAFC]'
                    : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                Buat URL Bridge
              </button>
              <button
                type="button"
                onClick={() => {
                  setDriveRightTab('files');
                  if (draftBridgeUrl.trim() && driveFiles.length === 0) {
                    void handleLoadDriveFiles();
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-t-xl border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  driveRightTab === 'files'
                    ? 'border-[var(--accent-primary)] text-[var(--accent-primary)] bg-[#F8FAFC]'
                    : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5" />
                File di Drive
              </button>
              <button
                type="button"
                onClick={() => setDriveRightTab('history')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-t-xl border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  driveRightTab === 'history'
                    ? 'border-[var(--accent-primary)] text-[var(--accent-primary)] bg-[#F8FAFC]'
                    : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                Riwayat ({driveLogs.length})
              </button>
            </div>

            {driveRightTab === 'script' && (
              <div className="p-4 space-y-3">
                <div className="space-y-1.5 text-xs text-[#334155] leading-relaxed">
                  <p className="font-bold text-[#0F172A]">
                    Panduan Singkat Membuat URL Bridge (Google Apps Script):
                  </p>
                  <ol className="list-decimal list-inside space-y-1 text-[#475569]">
                    <li>
                      Buka Google Apps Script lalu buat <strong>New Project</strong>.
                    </li>
                    <li>
                      Salin kode <code className="font-mono text-[#0F172A]">Code.gs</code> di bawah, tempel menggantikan isi editor, lalu simpan.
                    </li>
                    <li>
                      Pilih fungsi <code className="font-mono text-[#0F172A]">ujiIzinDrive</code> lalu klik <strong>Run</strong> untuk menyetujui akses folder Drive.
                    </li>
                    <li>
                      Klik <strong>Deploy → New deployment → Web app</strong> (<em>Execute as: Me</em>, <em>Who has access: Anyone</em>), lalu salin URL <code className="font-mono text-[#0F172A]">/exec</code> ke kolom di kiri.
                    </li>
                  </ol>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyBridgeCode}
                    className="btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    {copiedCode ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedCode ? 'Kode Tersalin!' : 'Salin Kode Code.gs'}
                  </button>

                  <a
                    href="https://script.google.com/home/start"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#334155] bg-white border border-[#CBD5E1] rounded-xl whitespace-nowrap shrink-0"
                  >
                    Buka script.google.com
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="rounded-xl bg-[#0F172A] text-[#E2E8F0] p-3 border border-[#1E293B]">
                  <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#1E293B] text-[11px] text-[#94A3B8]">
                    <span className="font-mono font-semibold text-[#38BDF8]">Code.gs</span>
                    <span className="font-mono truncate">Folder: {cleanFolderId}</span>
                  </div>
                  <pre className="text-[11px] leading-relaxed font-mono overflow-x-auto max-h-64 overflow-y-auto whitespace-pre">
                    {generatedBridgeCode}
                  </pre>
                </div>
              </div>
            )}

            {driveRightTab === 'files' && (
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#0F172A]">
                    Cadangan di Folder Google Drive
                  </p>
                  <button
                    type="button"
                    disabled={loadingDriveFiles || !draftBridgeUrl.trim()}
                    onClick={() => handleLoadDriveFiles()}
                    className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#334155] bg-white border border-[#CBD5E1] rounded-xl disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${loadingDriveFiles ? 'animate-spin' : ''}`}
                    />
                    Muat Ulang
                  </button>
                </div>

                {driveFilesError && (
                  <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{driveFilesError}</span>
                  </div>
                )}

                {!draftBridgeUrl.trim() ? (
                  <p className="text-xs text-[#64748B] py-6 text-center">
                    Isi URL Bridge Google Apps Script terlebih dahulu untuk melihat daftar file backup di Google Drive.
                  </p>
                ) : loadingDriveFiles ? (
                  <p className="text-xs text-[#64748B] py-6 text-center">
                    Memuat daftar file dari Google Drive...
                  </p>
                ) : driveFiles.length === 0 ? (
                  <p className="text-xs text-[#64748B] py-6 text-center">
                    Belum ada file cadangan (.json) ditemukan di folder tujuan, atau klik Muat Ulang.
                  </p>
                ) : (
                  <ul className="space-y-2 max-h-80 overflow-y-auto pr-0.5">
                    {driveFiles.map((file) => (
                      <li
                        key={file.id}
                        className="p-3 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#0F172A] truncate">
                            {file.name}
                          </p>
                          <p className="text-[11px] text-[#64748B] mt-0.5 font-mono tabular-nums">
                            {formatShortTime(file.updatedAt)} · {Math.max(1, Math.round(file.size / 1024))} KB
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={file.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Buka di Google Drive"
                            className="p-1.5 text-[#64748B] hover:text-[#2563EB] rounded-lg border border-[#E2E8F0]"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            disabled={downloadingFileId === file.id}
                            onClick={() => handleStageRestoreFromDrive(file)}
                            className="btn-indigo px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap shrink-0 disabled:opacity-50"
                          >
                            {downloadingFileId === file.id ? 'Memuat...' : 'Pulihkan'}
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {driveRightTab === 'history' && (
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#0F172A]">
                    Log Pengiriman ke Google Drive
                  </p>
                  {driveLogs.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearDriveLogs}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C] hover:underline whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Bersihkan
                    </button>
                  )}
                </div>

                {driveLogs.length === 0 ? (
                  <p className="text-xs text-[#64748B] py-6 text-center">
                    Belum ada riwayat pengiriman backup ke Google Drive.
                  </p>
                ) : (
                  <ul className="space-y-2 max-h-80 overflow-y-auto pr-0.5">
                    {driveLogs.map((log) => (
                      <li
                        key={log.id}
                        className="p-3 rounded-xl bg-white border border-[#E2E8F0] space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[11px] font-bold ${
                              log.status === 'success' ? 'text-[#059669]' : 'text-[#B91C1C]'
                            }`}
                          >
                            {log.trigger === 'scheduled' ? 'Terjadwal' : 'Manual'} ·{' '}
                            {log.status === 'success' ? 'Terkirim' : 'Gagal'}
                          </span>
                          <span className="text-[11px] text-[#64748B] font-mono tabular-nums">
                            {formatShortTime(log.timestamp)}
                          </span>
                        </div>
                        <p className="text-xs text-[#334155]">{log.message}</p>
                        {log.fileUrl && (
                          <a
                            href={log.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] hover:underline"
                          >
                            Buka di Google Drive
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* LOCAL BACKUP PANEL */}
        <section className="bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                <DatabaseBackup className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">Backup Lokal (.json)</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Simpan salinan cadangan ke file JSON di perangkat Anda agar aman dari kehilangan data
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#475569]">Pilih Isi Cadangan</p>

              <label className="flex items-start gap-3 p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/70 hover:bg-[#F8FAFC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeData}
                  onChange={(e) => setIncludeData(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded accent-[#0d9488] shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F172A]">
                    Data Utama Kelas
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {state.kelasList.length} kelas · {state.siswaList.length} siswa ·{' '}
                    {state.transaksiKasList.length} transaksi kas · {state.absensiList.length}{' '}
                    absensi
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/70 hover:bg-[#F8FAFC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeAppearance}
                  onChange={(e) => setIncludeAppearance(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded accent-[#0d9488] shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F172A] flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-[#7C3AED]" />
                    Pengaturan Tampilan
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Tema warna, animasi, grafik statistik, warna tabel, dan kustomisasi sub menu
                  </p>
                </div>
              </label>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#F1F5F9]">
            <p className="text-xs text-[#64748B]">
              Backup lokal terakhir:{' '}
              <span className="font-medium text-[#0F172A]">
                {lastBackupAt
                  ? `${formatTanggal(lastBackupAt.slice(0, 10))} (${lastBackupAt.slice(11, 16)})`
                  : 'Belum pernah'}
              </span>
            </p>
            <button
              type="button"
              disabled={!includeData && !includeAppearance}
              onClick={handleDownloadBackup}
              className="btn-primary w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Unduh File Backup (.json)
            </button>
          </div>
        </section>

        {/* RESTORE PANEL */}
        <section className="bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">Restore Data</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Pulihkan data aplikasi dan tampilan dari file cadangan (.json) lokal atau dari Google Drive
                </p>
              </div>
            </div>

            {!stagedPayload ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleSelectFile(e.dataTransfer.files?.[0]);
                }}
                className={`rounded-2xl border-2 border-dashed p-7 text-center transition-colors ${
                  dragActive
                    ? 'border-[#2563EB] bg-[#EFF6FF]'
                    : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#93C5FD]'
                }`}
              >
                <FileJson className="w-8 h-8 text-[#2563EB] mx-auto mb-2.5" />
                <p className="text-sm font-semibold text-[#0F172A]">
                  Tarik &amp; lepas file backup (.json) ke sini
                </p>
                <p className="text-xs text-[#64748B] mt-1 mb-4">
                  Maksimal 10 MB · Hanya file backup resmi WaliKu
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-indigo inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Pilih File JSON
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => {
                    handleSelectFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </div>
            ) : (
              <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF]/60 p-4 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <CheckCircle2 className="w-4 h-4 text-[#059669] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#0F172A] truncate">
                        {stagedFileName}
                      </p>
                      <p className="text-xs text-[#475569]">
                        Tanggal backup: {formatTanggal(stagedPayload.exportedAt.slice(0, 10))}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={clearStaged}
                    aria-label="Hapus file pilihan"
                    className="btn-icon p-1 text-[#64748B] hover:text-[#B91C1C] rounded-lg"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2">
                  {stagedPayload.data && (
                    <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-[#DBEAFE] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={restoreDataFlag}
                        onChange={(e) => setRestoreDataFlag(e.target.checked)}
                        className="mt-0.5 w-4 h-4 rounded accent-[#2563EB] shrink-0"
                      />
                      <div className="text-xs">
                        <p className="font-semibold text-[#0F172A]">Pulihkan Data Utama</p>
                        <p className="text-[#64748B] mt-0.5 font-mono tabular-nums">
                          {stagedPayload.data.kelasList.length} kelas ·{' '}
                          {stagedPayload.data.siswaList.length} siswa ·{' '}
                          {stagedPayload.data.transaksiKasList.length} kas ·{' '}
                          {stagedPayload.data.absensiList.length} absensi
                        </p>
                      </div>
                    </label>
                  )}

                  {stagedPayload.appearance && (
                    <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-[#DBEAFE] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={restoreAppearanceFlag}
                        onChange={(e) => setRestoreAppearanceFlag(e.target.checked)}
                        className="mt-0.5 w-4 h-4 rounded accent-[#2563EB] shrink-0"
                      />
                      <div className="text-xs">
                        <p className="font-semibold text-[#0F172A]">
                          Pulihkan Pengaturan Tampilan
                        </p>
                        <p className="text-[#64748B] mt-0.5">
                          Tema warna, animasi, statistik, warna tabel &amp; sub menu
                        </p>
                      </div>
                    </label>
                  )}
                </div>
              </div>
            )}

            {restoreError && (
              <div className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{restoreError}</span>
              </div>
            )}
          </div>

          <div className="space-y-3 pt-2 border-t border-[#F1F5F9]">
            <p className="text-xs text-[#64748B]">
              Foto siswa, dokumen bukti, dan gambar background custom tetap tersimpan di penyimpanan media browser.
            </p>
            <button
              type="button"
              disabled={!canRestoreNow}
              onClick={() => setConfirmOpen(true)}
              className="btn-indigo w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold disabled:opacity-50 whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              Pulihkan Data Sekarang
            </button>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmRestore}
        title="Pulihkan Data dari File Backup?"
        message="Data yang dipilih saat ini akan diganti dengan isi dari file backup. Pastikan Anda sudah membuat cadangan terbaru bila diperlukan."
        confirmLabel="Ya, Pulihkan Data"
      />
    </div>
  );
}
