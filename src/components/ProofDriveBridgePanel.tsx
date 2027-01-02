import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  CloudUpload,
  Code2,
  Copy,
  ExternalLink,
  FolderOpen,
  History,
  KeyRound,
  RefreshCw,
  Send,
  Trash2,
} from 'lucide-react';
import { AbsensiRecord } from '../types/models';
import { formatTanggal } from '../lib/format';
import {
  DEFAULT_PROOF_DRIVE_FOLDER_ID,
  ProofDriveBridgeConfig,
  ProofDriveFileItem,
  ProofDriveLogEntry,
  extractProofFolderId,
  generateProofAppsScriptBridgeCode,
  listProofDriveFiles,
  testProofDriveConnection,
  validateProofBridgeUrl,
  validateProofFolderId,
} from '../lib/proofDriveBridge';

interface ProofDriveBridgePanelProps {
  absensiList: AbsensiRecord[];
  config: ProofDriveBridgeConfig;
  logs: ProofDriveLogEntry[];
  isSyncingAll: boolean;
  onUpdateConfig: (next: ProofDriveBridgeConfig) => void;
  onSyncAllPending: (overrideConfig?: ProofDriveBridgeConfig) => Promise<void>;
  onClearLogs: () => void;
  onNotify: (text: string, tone?: 'success' | 'error') => void;
}

type ProofRightTab = 'script' | 'files' | 'history';

function formatShortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${formatTanggal(iso.slice(0, 10))} · ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function ProofDriveBridgePanel({
  absensiList,
  config,
  logs,
  isSyncingAll,
  onUpdateConfig,
  onSyncAllPending,
  onClearLogs,
  onNotify,
}: ProofDriveBridgePanelProps) {
  const [draftUrl, setDraftUrl] = useState(config.bridgeUrl);
  const [draftFolderId, setDraftFolderId] = useState(config.folderId);
  const [draftSecret, setDraftSecret] = useState(config.secretToken);
  const [draftAutoUpload, setDraftAutoUpload] = useState(config.autoUploadOnSave);

  const [rightTab, setRightTab] = useState<ProofRightTab>('script');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const [driveFiles, setDriveFiles] = useState<ProofDriveFileItem[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [filesError, setFilesError] = useState('');

  const cleanFolderId = useMemo(
    () => extractProofFolderId(draftFolderId) || DEFAULT_PROOF_DRIVE_FOLDER_ID,
    [draftFolderId]
  );

  const generatedCode = useMemo(
    () => generateProofAppsScriptBridgeCode(draftFolderId, draftSecret),
    [draftFolderId, draftSecret]
  );

  const proofCounts = useMemo(() => {
    const withProof = absensiList.filter((a) => Boolean(a.buktiDokumen));
    const synced = withProof.filter((a) => Boolean(a.buktiDokumen?.driveFileId));
    return {
      total: withProof.length,
      synced: synced.length,
      pending: withProof.length - synced.length,
    };
  }, [absensiList]);

  const hasUnsavedChanges = useMemo(
    () =>
      draftUrl.trim() !== config.bridgeUrl.trim() ||
      cleanFolderId !== config.folderId.trim() ||
      draftSecret !== config.secretToken ||
      draftAutoUpload !== config.autoUploadOnSave,
    [draftUrl, cleanFolderId, draftSecret, draftAutoUpload, config]
  );

  const buildValidatedConfig = (): ProofDriveBridgeConfig | null => {
    const urlCheck = validateProofBridgeUrl(draftUrl);
    if (!urlCheck.valid) {
      onNotify(urlCheck.error || 'URL Bridge bukti tidak valid.', 'error');
      return null;
    }
    const folderCheck = validateProofFolderId(draftFolderId);
    if (!folderCheck.valid) {
      onNotify(folderCheck.error || 'ID Folder Google Drive bukti tidak valid.', 'error');
      return null;
    }

    setDraftUrl(urlCheck.normalized);
    setDraftFolderId(folderCheck.normalized);

    return {
      ...config,
      bridgeUrl: urlCheck.normalized,
      folderId: folderCheck.normalized,
      secretToken: draftSecret,
      autoUploadOnSave: draftAutoUpload,
    };
  };

  const handleSaveConfig = () => {
    const validated = buildValidatedConfig();
    if (!validated) return;
    onUpdateConfig(validated);
    onNotify('Pengaturan URL Bridge bukti absensi berhasil disimpan.');
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await testProofDriveConnection(draftUrl, draftFolderId, draftSecret);
    setTestResult({ ok: res.ok, message: res.message });
    setTesting(false);
    onNotify(res.message, res.ok ? 'success' : 'error');
  };

  const handleSyncAll = async () => {
    const validated = buildValidatedConfig();
    if (!validated) return;
    onUpdateConfig(validated);
    await onSyncAllPending(validated);
    if (rightTab === 'files') {
      void handleLoadFiles(validated);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(generatedCode);
      setCopiedCode(true);
      onNotify('Kode Code.gs khusus bukti absensi disalin ke clipboard.');
      window.setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      onNotify('Gagal menyalin otomatis. Pilih teks kode lalu salin manual.', 'error');
    }
  };

  const handleLoadFiles = async (cfgOverride?: ProofDriveBridgeConfig) => {
    const url = cfgOverride?.bridgeUrl ?? draftUrl;
    const folder = cfgOverride?.folderId ?? draftFolderId;
    const token = cfgOverride?.secretToken ?? draftSecret;

    setLoadingFiles(true);
    setFilesError('');
    const res = await listProofDriveFiles(url, folder, token);
    setLoadingFiles(false);
    if (!res.ok) {
      setFilesError(res.error || 'Gagal memuat file bukti dari Google Drive.');
      return;
    }
    setDriveFiles(res.files);
  };

  return (
    <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-sm space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-[#F1F5F9]">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#CCFBF1] text-[#0F766E] flex items-center justify-center shrink-0">
            <CloudUpload className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
              Pengiriman Bukti Surat / Foto Absensi ke Google Drive
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
              Hubungkan URL Bridge Google Apps Script khusus bukti agar foto surat dokter atau surat izin otomatis tersimpan ke folder Google Drive.
            </p>
          </div>
        </div>

        <div className="px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] flex items-center gap-4 text-xs shrink-0">
          <div>
            <p className="text-[#64748B]">Terkirim ke Drive</p>
            <p className="font-mono font-bold text-[#059669] tabular-nums">
              {proofCounts.synced} / {proofCounts.total}
            </p>
          </div>
          <div className="h-7 w-px bg-[#E2E8F0]" aria-hidden="true" />
          <div>
            <p className="text-[#64748B]">Belum Terkirim</p>
            <p className="font-mono font-bold text-[#D97706] tabular-nums">
              {proofCounts.pending}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT CONFIG */}
        <div className="lg:col-span-7 space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="proof-drive-folder-id"
                className="text-xs font-semibold text-[#334155]"
              >
                ID Folder Google Drive Bukti Surat / Foto
              </label>
              <div className="flex items-center gap-3">
                {cleanFolderId !== DEFAULT_PROOF_DRIVE_FOLDER_ID && (
                  <button
                    type="button"
                    onClick={() => setDraftFolderId(DEFAULT_PROOF_DRIVE_FOLDER_ID)}
                    className="text-[11px] font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
                  >
                    Gunakan ID Default
                  </button>
                )}
                <a
                  href={`https://drive.google.com/drive/folders/${encodeURIComponent(cleanFolderId)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F766E] hover:underline whitespace-nowrap"
                >
                  <FolderOpen className="w-3 h-3" />
                  Buka Folder Bukti
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
            </div>
            <input
              id="proof-drive-folder-id"
              type="text"
              value={draftFolderId}
              onChange={(e) => setDraftFolderId(e.target.value)}
              placeholder={DEFAULT_PROOF_DRIVE_FOLDER_ID}
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/30 focus:border-[var(--accent-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="proof-bridge-url"
              className="block text-xs font-semibold text-[#334155] mb-1.5"
            >
              URL Bridge Google Apps Script Khusus Bukti (`/exec`)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="proof-bridge-url"
                type="url"
                value={draftUrl}
                onChange={(e) => {
                  setDraftUrl(e.target.value);
                  setTestResult(null);
                }}
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                className="flex-1 min-w-0 px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/30 focus:border-[var(--accent-primary)]"
              />
              <button
                type="button"
                disabled={testing || !draftUrl.trim()}
                onClick={handleTest}
                className="btn-secondary inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#334155] bg-white border border-[#CBD5E1] rounded-xl disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
                {testing ? 'Menguji...' : 'Tes Koneksi'}
              </button>
            </div>
            {testResult && (
              <div
                className={`mt-2 flex items-start gap-2 px-3 py-2 rounded-xl border text-xs ${
                  testResult.ok
                    ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{testResult.message}</span>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="proof-bridge-secret"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#334155] mb-1.5"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#64748B]" />
              Token Keamanan Bridge (Opsional)
            </label>
            <input
              id="proof-bridge-secret"
              type="text"
              value={draftSecret}
              onChange={(e) => setDraftSecret(e.target.value)}
              placeholder="Kosongkan jika tidak memakai token, atau samakan dengan BRIDGE_SECRET di skrip"
              className="w-full px-3.5 py-2 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/30 focus:border-[var(--accent-primary)]"
            />
          </div>

          <label className="flex items-start gap-3 p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/70 cursor-pointer">
            <input
              type="checkbox"
              checked={draftAutoUpload}
              onChange={(e) => setDraftAutoUpload(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded accent-[#0d9488] shrink-0"
            />
            <div className="text-xs">
              <p className="font-semibold text-[#0F172A]">
                Otomatis kirim ke Google Drive saat unggah bukti absensi
              </p>
              <p className="text-[#64748B] mt-0.5">
                Setiap surat keterangan dokter / foto izin yang disimpan di menu Absensi akan langsung diunggah ke folder Google Drive tujuan.
              </p>
            </div>
          </label>

          {config.lastMessage && (
            <div
              className={`flex items-start gap-2 px-3.5 py-2.5 rounded-xl border text-xs ${
                config.lastStatus === 'error'
                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                  : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
              }`}
            >
              {config.lastStatus === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-semibold">{config.lastMessage}</p>
                {config.lastSentAt && (
                  <p className="text-[11px] opacity-85 mt-0.5">
                    {formatShortTime(config.lastSentAt)}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              disabled={!draftUrl.trim() && !hasUnsavedChanges}
              onClick={handleSaveConfig}
              className="btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Check className="w-4 h-4" />
              Simpan Pengaturan Bridge Bukti
            </button>

            <button
              type="button"
              disabled={isSyncingAll || !draftUrl.trim() || proofCounts.pending === 0}
              onClick={handleSyncAll}
              className="btn-indigo inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" />
              {isSyncingAll
                ? 'Mengirim Bukti...'
                : `Kirim Semua Bukti Belum Terkirim (${proofCounts.pending})`}
            </button>
          </div>
        </div>

        {/* RIGHT: SCRIPT GENERATOR, FILES, HISTORY */}
        <div className="lg:col-span-5 border border-[#E2E8F0] rounded-2xl bg-[#F8FAFC] overflow-hidden flex flex-col">
          <div className="flex items-center border-b border-[#E2E8F0] bg-white px-2 pt-2 gap-1">
            <button
              type="button"
              onClick={() => setRightTab('script')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-t-xl border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                rightTab === 'script'
                  ? 'border-[var(--accent-primary)] text-[var(--accent-primary)] bg-[#F8FAFC]'
                  : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              Kode Bridge Bukti
            </button>
            <button
              type="button"
              onClick={() => {
                setRightTab('files');
                if (draftUrl.trim() && driveFiles.length === 0) {
                  void handleLoadFiles();
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-t-xl border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                rightTab === 'files'
                  ? 'border-[var(--accent-primary)] text-[var(--accent-primary)] bg-[#F8FAFC]'
                  : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              File di Drive
            </button>
            <button
              type="button"
              onClick={() => setRightTab('history')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-t-xl border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                rightTab === 'history'
                  ? 'border-[var(--accent-primary)] text-[var(--accent-primary)] bg-[#F8FAFC]'
                  : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              Riwayat ({logs.length})
            </button>
          </div>

          {rightTab === 'script' && (
            <div className="p-4 space-y-3">
              <div className="space-y-1.5 text-xs text-[#334155] leading-relaxed">
                <p className="font-bold text-[#0F172A]">
                  Cara Deploy URL Bridge Khusus Bukti Surat / Foto:
                </p>
                <ol className="list-decimal list-inside space-y-1 text-[#475569]">
                  <li>
                    Buka Google Apps Script dan buat <strong>New Project</strong> baru khusus untuk bukti absensi.
                  </li>
                  <li>
                    Salin kode <code className="font-mono text-[#0F172A]">Code.gs</code> di bawah lalu tempel ke editor dan simpan.
                  </li>
                  <li>
                    Jalankan fungsi <code className="font-mono text-[#0F172A]">ujiIzinDriveBukti</code> 1x untuk menyetujui izin akses Drive.
                  </li>
                  <li>
                    Klik <strong>Deploy → New deployment → Web app</strong> (<em>Execute as: Me</em>, <em>Who has access: Anyone</em>), lalu tempel URL <code className="font-mono text-[#0F172A]">/exec</code> di kolom kiri.
                  </li>
                </ol>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyCode}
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
                  <span className="font-mono font-semibold text-[#2DD4BF]">Code.gs (Khusus Bukti)</span>
                  <span className="font-mono truncate">Folder: {cleanFolderId}</span>
                </div>
                <pre className="text-[11px] leading-relaxed font-mono overflow-x-auto max-h-64 overflow-y-auto whitespace-pre">
                  {generatedCode}
                </pre>
              </div>
            </div>
          )}

          {rightTab === 'files' && (
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#0F172A]">
                  Bukti Tersimpan di Google Drive
                </p>
                <button
                  type="button"
                  disabled={loadingFiles || !draftUrl.trim()}
                  onClick={() => handleLoadFiles()}
                  className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#334155] bg-white border border-[#CBD5E1] rounded-xl disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingFiles ? 'animate-spin' : ''}`} />
                  Muat Ulang
                </button>
              </div>

              {filesError && (
                <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{filesError}</span>
                </div>
              )}

              {!draftUrl.trim() ? (
                <p className="text-xs text-[#64748B] py-6 text-center">
                  Isi URL Bridge khusus bukti terlebih dahulu untuk melihat daftar surat &amp; foto yang ada di Google Drive.
                </p>
              ) : loadingFiles ? (
                <p className="text-xs text-[#64748B] py-6 text-center">
                  Memuat daftar file bukti dari Google Drive...
                </p>
              ) : driveFiles.length === 0 ? (
                <p className="text-xs text-[#64748B] py-6 text-center">
                  Belum ada file bukti ditemukan di folder tujuan, atau klik Muat Ulang.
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
                      <a
                        href={file.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg whitespace-nowrap shrink-0"
                      >
                        Buka
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {rightTab === 'history' && (
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#0F172A]">
                  Log Pengiriman Bukti Absensi
                </p>
                {logs.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearLogs}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C] hover:underline whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Bersihkan
                  </button>
                )}
              </div>

              {logs.length === 0 ? (
                <p className="text-xs text-[#64748B] py-6 text-center">
                  Belum ada riwayat pengiriman bukti absensi ke Google Drive.
                </p>
              ) : (
                <ul className="space-y-2 max-h-80 overflow-y-auto pr-0.5">
                  {logs.map((log) => (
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
                          {log.siswaNama ? `${log.siswaNama} · ` : ''}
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
  );
}
