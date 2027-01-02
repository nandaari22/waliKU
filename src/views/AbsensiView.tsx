import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Search,
  Paperclip,
  Upload,
  FileText,
  X,
  Pencil,
  Trash2,
  Download,
  Printer,
  Thermometer,
  CalendarClock,
  AlertTriangle,
  FileCheck2,
  CloudUpload,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import {
  AbsensiRecord,
  AppearanceSettings,
  AttendanceStatus,
  BuktiDokumenMeta,
  Kelas,
  Siswa,
} from '../types/models';
import { DEFAULT_APPEARANCE } from '../lib/appearance';
import {
  ACCEPTED_DOCUMENT_TYPES,
  MAX_DOCUMENT_SIZE_BYTES,
  deleteDocumentBlob,
  saveDocumentBlob,
} from '../lib/documentStore';
import {
  downloadCsv,
  formatBulanTahun,
  formatFileSize,
  formatTanggal,
  generateId,
  getCurrentMonthKey,
  getTodayISO,
  shiftMonthKey,
} from '../lib/format';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ProofDriveBridgePanel } from '../components/ProofDriveBridgePanel';
import {
  ProofDriveBridgeConfig,
  ProofDriveLogEntry,
  validateProofBridgeUrl,
} from '../lib/proofDriveBridge';

interface AbsensiViewProps {
  kelas: Kelas;
  siswaList: Siswa[];
  absensiList: AbsensiRecord[];
  allAbsensiList?: AbsensiRecord[];
  onSaveAbsensi: (
    record: AbsensiRecord,
    isNew: boolean,
    uploadedFile?: File | null,
    sendProofToDrive?: boolean
  ) => void;
  onDeleteAbsensi: (id: string) => void;
  onPreviewDocument: (record: AbsensiRecord) => void;
  onNotify: (text: string, tone?: 'success' | 'error') => void;
  appearance?: AppearanceSettings;
  canDelete?: boolean;
  canConfigureProofBridge?: boolean;
  proofDriveConfig?: ProofDriveBridgeConfig;
  proofDriveLogs?: ProofDriveLogEntry[];
  sendingProofIds?: Record<string, boolean>;
  isSyncingAllProofs?: boolean;
  onUpdateProofDriveConfig?: (next: ProofDriveBridgeConfig) => void;
  onSendProofToDrive?: (record: AbsensiRecord) => Promise<boolean>;
  onSyncAllPendingProofs?: (overrideConfig?: ProofDriveBridgeConfig) => Promise<void>;
  onClearProofDriveLogs?: () => void;
}

type AbsensiTab = 'harian' | 'rekap' | 'drive-bukti';

const STATUS_OPTIONS: AttendanceStatus[] = ['Sakit', 'Izin', 'Alpha'];

function getStatusTextClass(status: AttendanceStatus): string {
  if (status === 'Sakit') return 'text-[#B45309]';
  if (status === 'Izin') return 'text-[#1D4ED8]';
  return 'text-[#B91C1C]';
}

export function AbsensiView({
  kelas,
  siswaList,
  absensiList,
  allAbsensiList,
  onSaveAbsensi,
  onDeleteAbsensi,
  onPreviewDocument,
  onNotify,
  appearance,
  canDelete = true,
  canConfigureProofBridge = false,
  proofDriveConfig,
  proofDriveLogs = [],
  sendingProofIds = {},
  isSyncingAllProofs = false,
  onUpdateProofDriveConfig,
  onSendProofToDrive,
  onSyncAllPendingProofs,
  onClearProofDriveLogs,
}: AbsensiViewProps) {
  const cols =
    appearance?.visibleColumns?.absensi ?? DEFAULT_APPEARANCE.visibleColumns.absensi;
  const [activeTab, setActiveTab] = useState<AbsensiTab>('harian');
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthKey());
  const [statusFilter, setStatusFilter] = useState<'ALL' | AttendanceStatus>('ALL');
  const [docFilter, setDocFilter] = useState<'ALL' | 'WITH_DOC' | 'NO_DOC'>('ALL');
  const [search, setSearch] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AbsensiRecord | null>(null);
  const [formSiswaId, setFormSiswaId] = useState('');
  const [formTanggal, setFormTanggal] = useState(getTodayISO());
  const [formStatus, setFormStatus] = useState<AttendanceStatus>('Sakit');
  const [formKeterangan, setFormKeterangan] = useState('');
  const [existingDocMeta, setExistingDocMeta] = useState<BuktiDokumenMeta | undefined>(undefined);
  const [removeExistingDoc, setRemoveExistingDoc] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [sendToDriveOnSave, setSendToDriveOnSave] = useState(true);
  const [dragActive, setDragActive] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AbsensiRecord | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const isProofBridgeConfigured = Boolean(
    proofDriveConfig && validateProofBridgeUrl(proofDriveConfig.bridgeUrl).valid
  );

  const activeStudents = useMemo(
    () =>
      siswaList
        .filter((s) => s.status === 'Aktif')
        .sort((a, b) => a.nama.localeCompare(b.nama, 'id')),
    [siswaList]
  );

  const studentMap = useMemo(() => {
    const map = new Map<string, Siswa>();
    siswaList.forEach((s) => map.set(s.id, s));
    return map;
  }, [siswaList]);

  const monthRecords = useMemo(
    () =>
      absensiList
        .filter((a) => a.tanggal.startsWith(selectedMonth))
        .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.createdAt.localeCompare(a.createdAt)),
    [absensiList, selectedMonth]
  );

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monthRecords.filter((a) => {
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      if (docFilter === 'WITH_DOC' && !a.buktiDokumen) return false;
      if (docFilter === 'NO_DOC' && a.buktiDokumen) return false;
      if (!q) return true;
      const siswa = studentMap.get(a.siswaId);
      return (
        (siswa?.nama.toLowerCase().includes(q) ?? false) ||
        (siswa?.nis.toLowerCase().includes(q) ?? false) ||
        a.keterangan.toLowerCase().includes(q)
      );
    });
  }, [monthRecords, statusFilter, docFilter, search, studentMap]);

  const monthStats = useMemo(() => {
    const sakit = monthRecords.filter((a) => a.status === 'Sakit').length;
    const izin = monthRecords.filter((a) => a.status === 'Izin').length;
    const alpha = monthRecords.filter((a) => a.status === 'Alpha').length;
    const withDoc = monthRecords.filter((a) => Boolean(a.buktiDokumen)).length;
    return { total: monthRecords.length, sakit, izin, alpha, withDoc };
  }, [monthRecords]);

  // Monthly student summary table
  const recapByStudent = useMemo(() => {
    return activeStudents.map((s) => {
      const records = monthRecords.filter((a) => a.siswaId === s.id);
      const sakit = records.filter((a) => a.status === 'Sakit').length;
      const izin = records.filter((a) => a.status === 'Izin').length;
      const alpha = records.filter((a) => a.status === 'Alpha').length;
      const bukti = records.filter((a) => Boolean(a.buktiDokumen)).length;
      return {
        siswa: s,
        sakit,
        izin,
        alpha,
        total: sakit + izin + alpha,
        bukti,
      };
    });
  }, [activeStudents, monthRecords]);

  const openAddModal = () => {
    setEditingRecord(null);
    setFormSiswaId(activeStudents[0]?.id ?? '');
    const today = getTodayISO();
    setFormTanggal(today.startsWith(selectedMonth) ? today : `${selectedMonth}-01`);
    setFormStatus('Sakit');
    setFormKeterangan('');
    setExistingDocMeta(undefined);
    setRemoveExistingDoc(false);
    setSelectedFile(null);
    setSendToDriveOnSave(proofDriveConfig?.autoUploadOnSave !== false);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (record: AbsensiRecord) => {
    setEditingRecord(record);
    setFormSiswaId(record.siswaId);
    setFormTanggal(record.tanggal);
    setFormStatus(record.status);
    setFormKeterangan(record.keterangan);
    setExistingDocMeta(record.buktiDokumen);
    setRemoveExistingDoc(false);
    setSelectedFile(null);
    setSendToDriveOnSave(
      Boolean(
        proofDriveConfig?.autoUploadOnSave !== false &&
          !record.buktiDokumen?.driveFileId
      )
    );
    setFormError('');
    setModalOpen(true);
  };

  const validateAndPickFile = (file: File | null | undefined) => {
    if (!file) return;
    setFormError('');
    if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
      setFormError('Ukuran dokumen maksimal 5 MB.');
      return;
    }
    const isAllowedMime =
      ACCEPTED_DOCUMENT_TYPES.includes(file.type) ||
      /\.(jpe?g|png|webp|pdf|docx?)$/i.test(file.name);
    if (!isAllowedMime) {
      setFormError('Format yang didukung: JPG, PNG, WEBP, PDF, DOC, atau DOCX.');
      return;
    }
    setSelectedFile(file);
    setRemoveExistingDoc(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    validateAndPickFile(e.dataTransfer.files?.[0]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formSiswaId) {
      setFormError('Pilih siswa terlebih dahulu.');
      return;
    }
    if (!formTanggal) {
      setFormError('Tanggal wajib diisi.');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      let docMeta: BuktiDokumenMeta | undefined =
        removeExistingDoc ? undefined : existingDocMeta;

      if (selectedFile) {
        const docId = generateId('doc');
        await saveDocumentBlob(docId, selectedFile);
        if (editingRecord?.buktiDokumen) {
          await deleteDocumentBlob(editingRecord.buktiDokumen.id).catch(() => {});
        }
        docMeta = {
          id: docId,
          fileName: selectedFile.name,
          mimeType: selectedFile.type || 'application/octet-stream',
          size: selectedFile.size,
          uploadedAt: new Date().toISOString(),
        };
      } else if (removeExistingDoc && editingRecord?.buktiDokumen) {
        await deleteDocumentBlob(editingRecord.buktiDokumen.id).catch(() => {});
      }

      const nowIso = new Date().toISOString();
      const record: AbsensiRecord = {
        id: editingRecord ? editingRecord.id : generateId('abs'),
        kelasId: kelas.id,
        siswaId: formSiswaId,
        tanggal: formTanggal,
        status: formStatus,
        keterangan: formKeterangan.trim(),
        buktiDokumen: docMeta,
        createdAt: editingRecord ? editingRecord.createdAt : nowIso,
        updatedAt: nowIso,
      };

      const shouldSendToDrive =
        Boolean(docMeta) &&
        isProofBridgeConfigured &&
        sendToDriveOnSave &&
        (Boolean(selectedFile) || !docMeta?.driveFileId);

      onSaveAbsensi(record, !editingRecord, selectedFile, shouldSendToDrive);
      setModalOpen(false);
      // Jump view to the record's month so user immediately sees the saved item
      const recMonth = formTanggal.slice(0, 7);
      if (recMonth && recMonth !== selectedMonth) {
        setSelectedMonth(recMonth);
      }
    } catch {
      onNotify('Gagal menyimpan bukti dokumen ke penyimpanan browser.', 'error');
      setFormError('Gagal menyimpan dokumen bukti. Pastikan ruang penyimpanan browser mencukupi.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.buktiDokumen) {
      await deleteDocumentBlob(deleteTarget.buktiDokumen.id).catch(() => {});
    }
    onDeleteAbsensi(deleteTarget.id);
  };

  const handleExportCsv = () => {
    if (activeTab === 'harian') {
      downloadCsv(
        `absensi-harian-${kelas.namaKelas.replace(/\s+/g, '-').toLowerCase()}-${selectedMonth}.csv`,
        ['Tanggal', 'NIS', 'Nama Siswa', 'Status', 'Keterangan', 'Bukti Dokumen'],
        filteredRecords.map((a) => {
          const s = studentMap.get(a.siswaId);
          return [
            a.tanggal,
            s?.nis ?? '',
            s?.nama ?? '',
            a.status,
            a.keterangan,
            a.buktiDokumen?.fileName ?? 'Belum ada bukti',
          ];
        })
      );
    } else {
      downloadCsv(
        `rekap-absensi-${kelas.namaKelas.replace(/\s+/g, '-').toLowerCase()}-${selectedMonth}.csv`,
        ['NIS', 'Nama Siswa', 'Sakit', 'Izin', 'Alpha', 'Total Tidak Hadir', 'Jumlah Bukti'],
        recapByStudent.map((r) => [
          r.siswa.nis,
          r.siswa.nama,
          r.sakit,
          r.izin,
          r.alpha,
          r.total,
          r.bukti,
        ])
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar: Tabs + Month Switcher + Primary Action */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 no-print">
        <div
          className="flex items-center p-1 bg-white border border-[#E2E8F0] shadow-xs rounded-xl gap-0.5 overflow-x-auto no-scrollbar max-w-full self-start"
          role="tablist"
          aria-label="Tampilan absensi"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'harian'}
            onClick={() => setActiveTab('harian')}
            className={`px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 min-h-[40px] ${
              activeTab === 'harian'
                ? 'bg-gradient-to-r from-[#F59E0B] to-[#D97706] text-white shadow-sm shadow-[#D97706]/25'
                : 'text-[#475569] hover:text-[#B45309] hover:bg-[#FFFBEB]'
            }`}
          >
            Catat Harian
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'rekap'}
            onClick={() => setActiveTab('rekap')}
            className={`px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 min-h-[40px] ${
              activeTab === 'rekap'
                ? 'bg-gradient-to-r from-[#3B82F6] to-[#2563EB] text-white shadow-sm shadow-[#2563EB]/25'
                : 'text-[#475569] hover:text-[#1D4ED8] hover:bg-[#EFF6FF]'
            }`}
          >
            Rekap Bulanan
          </button>
          {canConfigureProofBridge && proofDriveConfig && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'drive-bukti'}
              onClick={() => setActiveTab('drive-bukti')}
              className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 min-h-[40px] ${
                activeTab === 'drive-bukti'
                  ? 'bg-gradient-to-r from-[#0D9488] to-[#0F766E] text-white shadow-sm shadow-[#0D9488]/25'
                  : 'text-[#475569] hover:text-[#0F766E] hover:bg-[#F0FDFA]'
              }`}
            >
              <CloudUpload className="w-3.5 h-3.5" />
              Bridge Drive Bukti
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <div className="flex-1 sm:flex-initial inline-flex items-center justify-between bg-white border border-[#CBD5E1] rounded-xl shadow-xs">
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => shiftMonthKey(m, -1))}
              aria-label="Bulan sebelumnya"
              className="btn-icon p-2.5 min-w-[42px] min-h-[42px] flex items-center justify-center text-[#475569] hover:text-[#D97706] hover:bg-[#FFFBEB] rounded-l-xl"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 sm:px-3 text-xs sm:text-sm font-semibold text-[#0F172A] sm:min-w-[136px] text-center whitespace-nowrap">
              {formatBulanTahun(selectedMonth)}
            </span>
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => shiftMonthKey(m, 1))}
              aria-label="Bulan berikutnya"
              className="btn-icon p-2.5 min-w-[42px] min-h-[42px] flex items-center justify-center text-[#475569] hover:text-[#D97706] hover:bg-[#FFFBEB] rounded-r-xl"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="btn-secondary inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] text-sm font-medium text-[#1D4ED8] bg-white border border-[#BFDBFE] hover:bg-[#EFF6FF] rounded-xl whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            CSV
          </button>

          {activeTab === 'rekap' ? (
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-indigo w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] text-sm font-semibold rounded-xl whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" />
              Cetak Rekap
            </button>
          ) : (
            <button
              type="button"
              onClick={openAddModal}
              disabled={activeStudents.length === 0}
              className="btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] text-sm font-semibold disabled:opacity-50 rounded-xl whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Catat Sakit / Izin / Alpha
            </button>
          )}
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 no-print">
        <div className="card-lift bg-gradient-to-br from-[#FFFBEB] to-white border border-[#FDE68A] rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#B45309]">Sakit</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#92400E] tabular-nums">
              {monthStats.sakit}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-white flex items-center justify-center shadow-sm shrink-0">
            <Thermometer className="w-4 h-4" />
          </div>
        </div>
        <div className="card-lift bg-gradient-to-br from-[#EFF6FF] to-white border border-[#BFDBFE] rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#1D4ED8]">Izin</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#1E40AF] tabular-nums">
              {monthStats.izin}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#3B82F6] to-[#2563EB] text-white flex items-center justify-center shadow-sm shrink-0">
            <CalendarClock className="w-4 h-4" />
          </div>
        </div>
        <div className="card-lift bg-gradient-to-br from-[#FFF1F2] to-white border border-[#FECDD3] rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#BE123C]">Alpha</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#9F1239] tabular-nums">
              {monthStats.alpha}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#F43F5E] to-[#E11D48] text-white flex items-center justify-center shadow-sm shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
        </div>
        <div className="card-lift bg-gradient-to-br from-[#F0FDFA] to-white border border-[#99F6E4] rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#0F766E]">Bukti Terlampir</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
              {monthStats.withDoc}
              <span className="text-sm font-normal text-[#64748B]"> / {monthStats.total}</span>
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#14B8A6] to-[#0D9488] text-white flex items-center justify-center shadow-sm shrink-0">
            <FileCheck2 className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* TAB 1: CATAT HARIAN (ONLY Sakit / Izin / Alpha) */}
      {activeTab === 'harian' && (
        <div className="view-enter bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-sm">
          <div className="p-3.5 sm:p-4 border-b border-[#E2E8F0] bg-gradient-to-r from-[#FFFBEB]/60 via-white to-[#EFF6FF]/40 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3">
            <div className="relative w-full sm:flex-1 sm:min-w-[220px]">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama siswa, NIS, atau keterangan..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:bg-white"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
              <div className="flex items-center p-1 bg-[#F1F5F9] rounded-lg overflow-x-auto no-scrollbar max-w-full">
                {(['ALL', ...STATUS_OPTIONS] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      statusFilter === st
                        ? 'bg-white text-[#0F172A] shadow-sm'
                        : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    {st === 'ALL' ? 'Semua' : st}
                  </button>
                ))}
              </div>

              <select
                value={docFilter}
                onChange={(e) => setDocFilter(e.target.value as 'ALL' | 'WITH_DOC' | 'NO_DOC')}
                aria-label="Filter bukti dokumen"
                className="w-full sm:w-auto px-3 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-lg text-[#334155]"
              >
                <option value="ALL">Semua Bukti</option>
                <option value="WITH_DOC">Ada Bukti</option>
                <option value="NO_DOC">Belum Ada Bukti</option>
              </select>
            </div>
          </div>

          {filteredRecords.length === 0 ? (
            <div className="py-14 px-6 text-center">
              <p className="text-sm font-medium text-[#0F172A]">
                Tidak ada catatan Sakit, Izin, atau Alpha pada {formatBulanTahun(selectedMonth)}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Halaman ini hanya mencatat ketidakhadiran siswa (Sakit, Izin, dan Alpha) beserta bukti dokumen pendukung.
              </p>
              {activeStudents.length > 0 && (
                <button
                  type="button"
                  onClick={openAddModal}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F5C4D] hover:bg-[#0B463B] rounded-lg"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Catatan
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Mobile Card List (Catat Harian) */}
              <div className="md:hidden divide-y divide-[#F1F5F9]">
                {filteredRecords.map((record) => {
                  const siswa = studentMap.get(record.siswaId);
                  return (
                    <div key={record.id} className="p-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#0F172A] truncate">
                            {siswa?.nama ?? 'Siswa tidak ditemukan'}
                          </p>
                          <p className="text-xs text-[#64748B] font-mono tabular-nums mt-0.5">
                            {siswa?.nis ?? '—'}
                            {cols.tanggal ? ` · ${formatTanggal(record.tanggal)}` : ''}
                          </p>
                        </div>
                        {cols.status && (
                          <span className={`text-xs font-bold shrink-0 px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] ${getStatusTextClass(record.status)}`}>
                            {record.status}
                          </span>
                        )}
                      </div>

                      {cols.keterangan && record.keterangan && (
                        <p className="text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2.5 py-2 leading-relaxed">
                          {record.keterangan}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        {cols.bukti ? (
                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            {record.buktiDokumen ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onPreviewDocument(record)}
                                  className="btn-secondary inline-flex items-center gap-1.5 max-w-[165px] px-2.5 py-1.5 min-h-[38px] text-xs font-semibold text-[#0F766E] bg-[#CCFBF1]/70 border border-[#99F6E4] rounded-lg"
                                >
                                  <Paperclip className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate">{record.buktiDokumen.fileName}</span>
                                </button>
                                {record.buktiDokumen.driveFileId ? (
                                  record.buktiDokumen.driveFileUrl ? (
                                    <a
                                      href={record.buktiDokumen.driveFileUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[38px] text-xs font-semibold text-[#059669] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg whitespace-nowrap shrink-0"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      Drive
                                    </a>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[38px] text-xs font-semibold text-[#059669] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg whitespace-nowrap shrink-0">
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      Drive
                                    </span>
                                  )
                                ) : (
                                  onSendProofToDrive && (
                                    <button
                                      type="button"
                                      disabled={Boolean(sendingProofIds[record.id])}
                                      onClick={() => {
                                        if (!isProofBridgeConfigured && canConfigureProofBridge) {
                                          setActiveTab('drive-bukti');
                                          onNotify('Atur URL Bridge Apps Script khusus bukti terlebih dahulu.', 'error');
                                          return;
                                        }
                                        void onSendProofToDrive(record);
                                      }}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[38px] text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
                                    >
                                      <CloudUpload className="w-3.5 h-3.5" />
                                      {sendingProofIds[record.id] ? 'Mengirim...' : 'Kirim Drive'}
                                    </button>
                                  )
                                )}
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openEditModal(record)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[38px] text-xs font-semibold text-[#0F766E] bg-[#F0FDFA] border border-[#99F6E4] rounded-lg whitespace-nowrap"
                              >
                                + Unggah bukti
                              </button>
                            )}
                          </div>
                        ) : <span />}

                        {cols.aksi && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditModal(record)}
                              aria-label="Edit absensi"
                              className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] text-[#D97706] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(record)}
                                aria-label="Hapus absensi"
                                className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] text-[#E11D48] bg-[#FFF1F2] border border-[#FECDD3] rounded-lg"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="app-table w-full text-sm">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-left text-xs font-medium text-[#64748B]">
                  <tr>
                    {cols.tanggal && <th className="px-4 py-3 w-36">Tanggal</th>}
                    <th className="px-4 py-3">Siswa</th>
                    {cols.status && <th className="px-4 py-3 w-24">Status</th>}
                    {cols.keterangan && <th className="px-4 py-3">Keterangan / Alasan</th>}
                    {cols.bukti && <th className="px-4 py-3 w-48">Bukti Dokumen</th>}
                    {cols.aksi && <th className="px-4 py-3 text-right w-24">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {filteredRecords.map((record) => {
                    const siswa = studentMap.get(record.siswaId);
                    return (
                      <tr key={record.id} className="hover:bg-[#F8FAFC] transition-colors">
                        {cols.tanggal && (
                          <td className="px-4 py-3 text-xs font-medium text-[#334155] tabular-nums whitespace-nowrap">
                            {formatTanggal(record.tanggal)}
                          </td>
                        )}
                        <td className="px-4 py-3">
                          <p className="font-medium text-[#0F172A]">
                            {siswa?.nama ?? 'Siswa tidak ditemukan'}
                          </p>
                          <p className="font-mono text-[11px] text-[#64748B] tabular-nums">
                            {siswa?.nis ?? '—'}
                          </p>
                        </td>
                        {cols.status && (
                          <td className="px-4 py-3">
                            <span className={`text-xs font-semibold ${getStatusTextClass(record.status)}`}>
                              {record.status}
                            </span>
                          </td>
                        )}
                        {cols.keterangan && (
                          <td className="px-4 py-3 text-sm text-[#475569] max-w-[300px]">
                            {record.keterangan || <span className="text-[#94A3B8]">—</span>}
                          </td>
                        )}
                        {cols.bukti && (
                          <td className="px-4 py-3">
                            {record.buktiDokumen ? (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onPreviewDocument(record)}
                                  className="btn-secondary inline-flex items-center gap-1.5 max-w-[170px] px-2.5 py-1.5 text-xs font-semibold text-[#0F766E] bg-[#CCFBF1]/70 border border-[#99F6E4] hover:bg-[#99F6E4]/70 rounded-lg"
                                  title={record.buktiDokumen.fileName}
                                >
                                  <Paperclip className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate">{record.buktiDokumen.fileName}</span>
                                </button>
                                {record.buktiDokumen.driveFileId ? (
                                  record.buktiDokumen.driveFileUrl ? (
                                    <a
                                      href={record.buktiDokumen.driveFileUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      title="Sudah terkirim ke Google Drive"
                                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#059669] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg hover:bg-[#D1FAE5] whitespace-nowrap shrink-0"
                                    >
                                      <CheckCircle2 className="w-3 h-3" />
                                      Drive
                                      <ExternalLink className="w-2.5 h-2.5" />
                                    </a>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#059669] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg whitespace-nowrap shrink-0">
                                      <CheckCircle2 className="w-3 h-3" />
                                      Drive
                                    </span>
                                  )
                                ) : (
                                  onSendProofToDrive && (
                                    <button
                                      type="button"
                                      disabled={Boolean(sendingProofIds[record.id])}
                                      onClick={() => {
                                        if (!isProofBridgeConfigured && canConfigureProofBridge) {
                                          setActiveTab('drive-bukti');
                                          onNotify(
                                            'Atur URL Bridge Apps Script khusus bukti terlebih dahulu.',
                                            'error'
                                          );
                                          return;
                                        }
                                        void onSendProofToDrive(record);
                                      }}
                                      title="Kirim file bukti ini ke Google Drive"
                                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] hover:bg-[#DBEAFE] rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
                                    >
                                      <CloudUpload className="w-3 h-3" />
                                      {sendingProofIds[record.id] ? 'Mengirim...' : 'Kirim Drive'}
                                    </button>
                                  )
                                )}
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openEditModal(record)}
                                className="text-xs font-medium text-[#64748B] hover:text-[#0D9488] hover:underline whitespace-nowrap"
                              >
                                + Unggah bukti
                              </button>
                            )}
                          </td>
                        )}
                        {cols.aksi && (
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(record)}
                                aria-label="Edit absensi"
                                className="btn-icon p-1.5 text-[#D97706] hover:bg-[#FFFBEB] rounded-lg"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(record)}
                                  aria-label="Hapus absensi"
                                  className="btn-icon p-1.5 text-[#64748B] hover:text-[#E11D48] hover:bg-[#FFF1F2] rounded-lg"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: REKAP BULANAN (PRINT-READY) */}
      {activeTab === 'rekap' && (
        <div className="view-enter bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-8 space-y-5 shadow-sm print-reset">
          <div className="pb-4 border-b border-[#0F172A]/20 flex flex-wrap items-start justify-between gap-3 sm:gap-4">
            <div>
              <p className="text-xs font-medium text-[#64748B]">
                {kelas.namaSekolah || 'Sekolah'} · Kelas {kelas.namaKelas}
              </p>
              <h2 className="mt-1 text-lg sm:text-xl font-bold text-[#0F172A]">
                Rekap Ketidakhadiran — {formatBulanTahun(selectedMonth)}
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm text-[#475569]">
                Wali Kelas: {kelas.namaWaliKelas} · TA {kelas.tahunAjaran} ({kelas.semester})
              </p>
            </div>
            <div className="text-xs text-[#64748B] tabular-nums">
              Total: <strong className="text-[#B45309]">{monthStats.sakit} S</strong> ·{' '}
              <strong className="text-[#1D4ED8]">{monthStats.izin} I</strong> ·{' '}
              <strong className="text-[#B91C1C]">{monthStats.alpha} A</strong>
            </div>
          </div>

          {/* Mobile Recap Card List */}
          <div className="md:hidden divide-y divide-[#F1F5F9] border border-[#E2E8F0] rounded-xl overflow-hidden no-print">
            {recapByStudent.map((row, idx) => (
              <div key={row.siswa.id} className="p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F172A] truncate">
                      <span className="font-mono text-xs text-[#64748B] mr-1.5">{idx + 1}.</span>
                      {row.siswa.nama}
                    </p>
                    <p className="text-[11px] font-mono text-[#64748B] tabular-nums">{row.siswa.nis}</p>
                  </div>
                  <span className="text-[11px] font-mono text-[#64748B] tabular-nums shrink-0">
                    Bukti: {row.total > 0 ? `${row.bukti}/${row.total}` : '—'}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5 text-center">
                  <div className="rounded-lg bg-[#FFFBEB] py-1.5 px-1">
                    <p className="text-[10px] font-semibold text-[#B45309]">Sakit</p>
                    <p className="font-mono text-xs font-bold text-[#92400E] tabular-nums">{row.sakit}</p>
                  </div>
                  <div className="rounded-lg bg-[#EFF6FF] py-1.5 px-1">
                    <p className="text-[10px] font-semibold text-[#1D4ED8]">Izin</p>
                    <p className="font-mono text-xs font-bold text-[#1E40AF] tabular-nums">{row.izin}</p>
                  </div>
                  <div className="rounded-lg bg-[#FFF1F2] py-1.5 px-1">
                    <p className="text-[10px] font-semibold text-[#BE123C]">Alpha</p>
                    <p className="font-mono text-xs font-bold text-[#9F1239] tabular-nums">{row.alpha}</p>
                  </div>
                  <div className="rounded-lg bg-[#F1F5F9] py-1.5 px-1">
                    <p className="text-[10px] font-semibold text-[#475569]">Total</p>
                    <p className="font-mono text-xs font-bold text-[#0F172A] tabular-nums">{row.total}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto border border-[#E2E8F0] rounded-lg">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-left text-xs font-medium text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5 w-12 text-center">No</th>
                  <th className="px-4 py-2.5 w-28">NIS</th>
                  <th className="px-4 py-2.5">Nama Siswa</th>
                  <th className="px-4 py-2.5 text-right w-24">Sakit</th>
                  <th className="px-4 py-2.5 text-right w-24">Izin</th>
                  <th className="px-4 py-2.5 text-right w-24">Alpha</th>
                  <th className="px-4 py-2.5 text-right w-28">Total</th>
                  <th className="px-4 py-2.5 text-right w-28">Bukti Dok.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {recapByStudent.map((row, idx) => (
                  <tr key={row.siswa.id}>
                    <td className="px-4 py-2.5 text-center font-mono text-xs text-[#64748B] tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-[#475569] tabular-nums">
                      {row.siswa.nis}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-[#0F172A]">{row.siswa.nama}</td>
                    <td
                      className={`px-4 py-2.5 text-right font-mono tabular-nums ${
                        row.sakit > 0 ? 'font-semibold text-[#B45309]' : 'text-[#94A3B8]'
                      }`}
                    >
                      {row.sakit}
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right font-mono tabular-nums ${
                        row.izin > 0 ? 'font-semibold text-[#1D4ED8]' : 'text-[#94A3B8]'
                      }`}
                    >
                      {row.izin}
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right font-mono tabular-nums ${
                        row.alpha > 0 ? 'font-semibold text-[#B91C1C]' : 'text-[#94A3B8]'
                      }`}
                    >
                      {row.alpha}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-[#0F172A] tabular-nums">
                      {row.total}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs text-[#64748B] tabular-nums">
                      {row.total > 0 ? `${row.bukti}/${row.total}` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: BRIDGE DRIVE BUKTI SURAT / FOTO ABSENSI (ADMIN ONLY) */}
      {canConfigureProofBridge &&
        activeTab === 'drive-bukti' &&
        proofDriveConfig &&
        onUpdateProofDriveConfig &&
        onSyncAllPendingProofs &&
        onClearProofDriveLogs && (
          <div className="view-enter">
            <ProofDriveBridgePanel
              absensiList={allAbsensiList ?? absensiList}
              config={proofDriveConfig}
              logs={proofDriveLogs}
              isSyncingAll={isSyncingAllProofs}
              onUpdateConfig={onUpdateProofDriveConfig}
              onSyncAllPending={onSyncAllPendingProofs}
              onClearLogs={onClearProofDriveLogs}
              onNotify={onNotify}
            />
          </div>
        )}

      {/* Modal Tambah / Edit Absensi + Upload Bukti Dokumen */}
      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingRecord ? 'Edit Catatan Ketidakhadiran' : 'Catat Ketidakhadiran Harian'}
        subtitle="Hanya mencatat siswa berstatus Sakit, Izin, atau Alpha"
        size="md"
        footer={
          <>
            <button
              type="button"
              disabled={saving}
              onClick={() => setModalOpen(false)}
              className="btn-secondary px-4 py-2 text-sm font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-xl"
            >
              Batal
            </button>
            <button
              type="submit"
              form="form-absensi"
              disabled={saving}
              className="btn-primary px-4 py-2 text-sm font-semibold disabled:opacity-60 rounded-xl"
            >
              {saving ? 'Menyimpan...' : 'Simpan Catatan'}
            </button>
          </>
        }
      >
        <form id="form-absensi" onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <p className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Tanggal *</label>
              <input
                type="date"
                required
                value={formTanggal}
                onChange={(e) => setFormTanggal(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Siswa *</label>
              <select
                required
                value={formSiswaId}
                onChange={(e) => setFormSiswaId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
              >
                {activeStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nama} ({s.nis})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1.5">
              Status Ketidakhadiran *
            </label>
            <div className="grid grid-cols-3 gap-2">
              {STATUS_OPTIONS.map((status) => {
                const selected = formStatus === status;
                const activeClasses =
                  status === 'Sakit'
                    ? 'bg-[#FFFBEB] border-[#D97706] text-[#92400E]'
                    : status === 'Izin'
                      ? 'bg-[#EFF6FF] border-[#2563EB] text-[#1E40AF]'
                      : 'bg-[#FEF2F2] border-[#DC2626] text-[#991B1B]';
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setFormStatus(status)}
                    className={`py-2.5 text-sm font-semibold rounded-lg border transition-colors ${
                      selected
                        ? activeClasses
                        : 'bg-white border-[#CBD5E1] text-[#475569] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {status}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Keterangan / Alasan
            </label>
            <textarea
              rows={2}
              value={formKeterangan}
              onChange={(e) => setFormKeterangan(e.target.value)}
              placeholder="Contoh: Demam, surat keterangan dari dokter klinik / izin acara keluarga..."
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
            />
          </div>

          {/* File Upload Dropzone */}
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1.5">
              Bukti Dokumen (Surat Dokter / Surat Izin Orang Tua)
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors ${
                dragActive
                  ? 'border-[#0F5C4D] bg-[#ECF5F2]'
                  : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#0F5C4D]/60'
              }`}
            >
              <Upload className="w-5 h-5 text-[#64748B] mx-auto mb-2" />
              <p className="text-sm font-medium text-[#0F172A]">
                Klik untuk pilih file atau seret ke sini
              </p>
              <p className="mt-0.5 text-xs text-[#64748B]">
                JPG, PNG, WEBP, PDF, DOC, DOCX · Maksimal 5 MB
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx"
                onChange={(e) => {
                  validateAndPickFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </div>

            {selectedFile && (
              <div className="mt-2.5 flex items-center justify-between gap-3 px-3 py-2.5 bg-[#ECF5F2] border border-[#BBDDD2] rounded-lg">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-[#0F5C4D] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#0F172A] truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-[11px] text-[#475569] tabular-nums">
                      {formatFileSize(selectedFile.size)} · Siap diunggah
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFile(null)}
                  aria-label="Hapus file terpilih"
                  className="p-1 text-[#475569] hover:text-[#0F172A]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {!selectedFile && existingDocMeta && !removeExistingDoc && (
              <div className="mt-2.5 flex items-center justify-between gap-3 px-3 py-2.5 bg-white border border-[#CBD5E1] rounded-lg">
                <div className="flex items-center gap-2 min-w-0">
                  <Paperclip className="w-4 h-4 text-[#0F5C4D] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#0F172A] truncate">
                      {existingDocMeta.fileName}
                    </p>
                    <p className="text-[11px] text-[#64748B] tabular-nums">
                      {formatFileSize(existingDocMeta.size)} ·{' '}
                      {existingDocMeta.driveFileId ? 'Sudah tersimpan di Drive' : 'Terlampir lokal'}
                    </p>
                  </div>
                </div>
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => setRemoveExistingDoc(true)}
                    className="text-xs font-medium text-[#B91C1C] hover:underline whitespace-nowrap shrink-0"
                  >
                    Hapus bukti
                  </button>
                )}
              </div>
            )}

            {(selectedFile || (existingDocMeta && !removeExistingDoc && !existingDocMeta.driveFileId)) &&
              isProofBridgeConfigured && (
                <label className="mt-2.5 flex items-start gap-2.5 px-3 py-2.5 rounded-lg bg-[#F0FDFA] border border-[#99F6E4] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sendToDriveOnSave}
                    onChange={(e) => setSendToDriveOnSave(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded accent-[#0D9488] shrink-0"
                  />
                  <span className="text-xs text-[#0F766E]">
                    Kirim bukti surat / foto ini otomatis ke folder Google Drive (
                    <code className="font-mono">{proofDriveConfig?.folderId}</code>) setelah disimpan
                  </span>
                </label>
              )}
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Hapus Catatan Ketidakhadiran?"
        message="Catatan dan dokumen bukti yang terlampir akan dihapus secara permanen dari browser ini."
      />
    </div>
  );
}
