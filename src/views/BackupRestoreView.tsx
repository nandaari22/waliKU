import React, { useMemo, useRef, useState } from 'react';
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
} from 'lucide-react';
import { AppState, AppearanceSettings } from '../types/models';
import { formatTanggal } from '../lib/format';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface BackupRestoreViewProps {
  state: AppState;
  appearance: AppearanceSettings;
  onRestoreState: (nextState: AppState) => void;
  onRestoreAppearance: (nextAppearance: AppearanceSettings) => void;
  onNotify: (text: string, tone?: 'success' | 'error') => void;
}

interface BackupPayload {
  app: 'WaliKu';
  version: number;
  exportedAt: string;
  data?: AppState;
  appearance?: AppearanceSettings;
}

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

  // Support both wrapped WaliKu backup payload and raw AppState backup export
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

export function BackupRestoreView({
  state,
  appearance,
  onRestoreState,
  onRestoreAppearance,
  onNotify,
}: BackupRestoreViewProps) {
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

  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleDownloadBackup = () => {
    if (!includeData && !includeAppearance) {
      onNotify('Pilih minimal satu jenis data untuk di-backup.', 'error');
      return;
    }

    const now = new Date();
    const exportedAt = now.toISOString();
    const dateStamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;

    const payload: BackupPayload = {
      app: 'WaliKu',
      version: 1,
      exportedAt,
      ...(includeData ? { data: state } : {}),
      ...(includeAppearance ? { appearance } : {}),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `waliku-backup-${dateStamp}.json`;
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

  const canRestoreNow =
    Boolean(stagedPayload) &&
    ((restoreDataFlag && Boolean(stagedPayload?.data)) ||
      (restoreAppearanceFlag && Boolean(stagedPayload?.appearance)));

  return (
    <div className="space-y-6">
      {/* Data Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="theme-kpi-card card-lift bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 shadow-xs"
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* BACKUP PANEL */}
        <section className="bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                <DatabaseBackup className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">Backup Data</h2>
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
              Backup terakhir:{' '}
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
                  Pulihkan data aplikasi dan tampilan dari file cadangan (.json) sebelumnya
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
