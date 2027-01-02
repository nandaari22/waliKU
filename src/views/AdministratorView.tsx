import React, { useMemo, useRef, useState } from 'react';
import {
  ShieldCheck,
  School,
  Globe,
  Upload,
  Trash2,
  KeyRound,
  Search,
  RotateCcw,
  Users,
  CheckCircle2,
  UserCheck,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Kelas, Siswa } from '../types/models';
import {
  activateStudentsBatch,
  getActivatedStudentIds,
  resetStudentPassword,
} from '../lib/auth';
import {
  SCHOOL_LOGO_BLOB_ID,
  WEBSITE_LOGO_BLOB_ID,
} from '../lib/appearance';
import {
  MAX_DOCUMENT_SIZE_BYTES,
  deleteDocumentBlob,
  saveDocumentBlob,
} from '../lib/documentStore';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Modal } from '../components/Modal';

interface AdministratorViewProps {
  adminUsername: string;
  kelasList: Kelas[];
  siswaList: Siswa[];
  schoolLogoUrl?: string | null;
  websiteLogoUrl?: string | null;
  onSchoolLogoChanged: (url: string | null) => void;
  onWebsiteLogoChanged: (url: string | null) => void;
  onOpenChangePassword: () => void;
  onNotify: (text: string, tone?: 'success' | 'error') => void;
}

type AccountStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

export function AdministratorView({
  adminUsername,
  kelasList,
  siswaList,
  schoolLogoUrl,
  websiteLogoUrl,
  onSchoolLogoChanged,
  onWebsiteLogoChanged,
  onOpenChangePassword,
  onNotify,
}: AdministratorViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AccountStatusFilter>('ALL');
  const [activatedIds, setActivatedIds] = useState<Set<string>>(() =>
    getActivatedStudentIds()
  );
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [resetTarget, setResetTarget] = useState<Siswa | null>(null);

  // Logo upload refs & loading state
  const schoolLogoInputRef = useRef<HTMLInputElement>(null);
  const websiteLogoInputRef = useRef<HTMLInputElement>(null);
  const [savingLogo, setSavingLogo] = useState<'school' | 'website' | null>(null);

  // Activate modal state (handles 1 or multiple selected students)
  const [activateTargets, setActivateTargets] = useState<Siswa[]>([]);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [activateError, setActivateError] = useState('');
  const [activating, setActivating] = useState(false);

  const kelasNameMap = useMemo(() => {
    const map = new Map<string, string>();
    kelasList.forEach((k) => map.set(k.id, k.namaKelas));
    return map;
  }, [kelasList]);

  const filteredSiswa = useMemo(() => {
    const q = search.trim().toLowerCase();
    return siswaList
      .filter((s) => {
        const isActive = activatedIds.has(s.id);
        if (statusFilter === 'ACTIVE' && !isActive) return false;
        if (statusFilter === 'INACTIVE' && isActive) return false;
        if (!q) return true;
        const kelasName = (kelasNameMap.get(s.kelasId) || '').toLowerCase();
        return (
          s.nama.toLowerCase().includes(q) ||
          s.nis.toLowerCase().includes(q) ||
          kelasName.includes(q)
        );
      })
      .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
  }, [siswaList, search, statusFilter, activatedIds, kelasNameMap]);

  const activeAccountCount = useMemo(
    () => siswaList.filter((s) => activatedIds.has(s.id)).length,
    [siswaList, activatedIds]
  );

  const allFilteredSelected =
    filteredSiswa.length > 0 && filteredSiswa.every((s) => selectedIds.has(s.id));

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        filteredSiswa.forEach((s) => next.delete(s.id));
      } else {
        filteredSiswa.forEach((s) => next.add(s.id));
      }
      return next;
    });
  };

  const selectedStudents = useMemo(
    () => siswaList.filter((s) => selectedIds.has(s.id)),
    [siswaList, selectedIds]
  );

  const openActivateModal = (targets: Siswa[]) => {
    if (targets.length === 0) return;
    setActivateTargets(targets);
    setNewPassword('');
    setConfirmPassword('');
    setShowPass(false);
    setActivateError('');
  };

  const closeActivateModal = () => {
    if (activating) return;
    setActivateTargets([]);
    setNewPassword('');
    setConfirmPassword('');
    setActivateError('');
  };

  const handleSubmitActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setActivateError('');
    if (newPassword.length < 6) {
      setActivateError('Password awal minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setActivateError('Konfirmasi password tidak cocok.');
      return;
    }

    setActivating(true);
    try {
      const ids = activateTargets.map((s) => s.id);
      const res = await activateStudentsBatch(ids, newPassword);
      if (!res.ok) {
        setActivateError(res.error || 'Gagal mengaktifkan akun siswa.');
        return;
      }
      setActivatedIds(getActivatedStudentIds());
      setSelectedIds((prev) => {
        const next = new Set(prev);
        ids.forEach((id) => next.delete(id));
        return next;
      });
      if (activateTargets.length === 1) {
        onNotify(`Akun siswa ${activateTargets[0].nama} berhasil diaktifkan.`);
      } else {
        onNotify(`${res.count} akun siswa berhasil diaktifkan.`);
      }
      setActivateTargets([]);
    } finally {
      setActivating(false);
    }
  };

  const handleConfirmReset = () => {
    if (!resetTarget) return;
    const ok = resetStudentPassword(resetTarget.id);
    if (ok) {
      setActivatedIds(getActivatedStudentIds());
      onNotify(
        `Password akun siswa ${resetTarget.nama} direset. Siswa dapat mengaktifkan ulang saat login.`
      );
    }
    setResetTarget(null);
  };

  const handleUploadLogo = async (
    kind: 'school' | 'website',
    file: File | null | undefined
  ) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Pilih file gambar (PNG, JPG, WEBP, atau SVG) untuk logo.', 'error');
      return;
    }
    if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
      onNotify('Ukuran file logo maksimal 5 MB.', 'error');
      return;
    }

    const blobId = kind === 'school' ? SCHOOL_LOGO_BLOB_ID : WEBSITE_LOGO_BLOB_ID;
    const label = kind === 'school' ? 'Logo sekolah' : 'Logo website';
    setSavingLogo(kind);
    try {
      await saveDocumentBlob(blobId, file);
      const url = URL.createObjectURL(file);
      if (kind === 'school') onSchoolLogoChanged(url);
      else onWebsiteLogoChanged(url);
      onNotify(`${label} berhasil diperbarui.`);
    } catch {
      onNotify(`Gagal menyimpan ${label.toLowerCase()}.`, 'error');
    } finally {
      setSavingLogo(null);
    }
  };

  const handleRemoveLogo = async (kind: 'school' | 'website') => {
    const blobId = kind === 'school' ? SCHOOL_LOGO_BLOB_ID : WEBSITE_LOGO_BLOB_ID;
    const label = kind === 'school' ? 'Logo sekolah' : 'Logo website';
    setSavingLogo(kind);
    try {
      await deleteDocumentBlob(blobId);
      if (kind === 'school') onSchoolLogoChanged(null);
      else onWebsiteLogoChanged(null);
      onNotify(`${label} dihapus.`);
    } catch {
      onNotify(`Gagal menghapus ${label.toLowerCase()}.`, 'error');
    } finally {
      setSavingLogo(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Quick Access to Admin Sub-Menus */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="theme-kpi-card card-lift bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#64748B]">Akun Admin Aktif</p>
              <p className="mt-1.5 text-lg font-bold text-[#0F172A] truncate">
                {adminUsername || 'admin'}
              </p>
              <p className="text-xs text-[#64748B] mt-0.5">
                Akses penuh · Khusus Administrator
              </p>
            </div>
            <span className="w-10 h-10 rounded-xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenChangePassword}
            className="btn-primary inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold whitespace-nowrap"
          >
            <KeyRound className="w-3.5 h-3.5" />
            Ganti Password Admin
          </button>
        </div>

        <div className="theme-kpi-card card-lift bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#64748B]">Identitas Sekolah</p>
              <p className="mt-1.5 text-lg font-bold text-[#0F172A]">
                Logo Sekolah
              </p>
              <p className="text-xs text-[#64748B] mt-0.5">
                PNG, JPG, WEBP, atau SVG · Maks. 5 MB
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-center overflow-hidden shrink-0">
              {schoolLogoUrl ? (
                <img
                  src={schoolLogoUrl}
                  alt="Pratinjau logo sekolah"
                  className="w-full h-full object-contain p-1"
                />
              ) : (
                <School className="w-5 h-5 text-[#2563EB]" />
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={schoolLogoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={(e) => {
                handleUploadLogo('school', e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={savingLogo === 'school'}
              onClick={() => schoolLogoInputRef.current?.click()}
              className="btn-secondary flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] hover:bg-[#DBEAFE] disabled:opacity-60 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              {savingLogo === 'school'
                ? 'Menyimpan...'
                : schoolLogoUrl
                  ? 'Ganti Logo'
                  : 'Impor Logo'}
            </button>
            {schoolLogoUrl && (
              <button
                type="button"
                disabled={savingLogo === 'school'}
                onClick={() => handleRemoveLogo('school')}
                aria-label="Hapus logo sekolah"
                className="btn-icon p-2 min-w-[42px] min-h-[42px] flex items-center justify-center text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] hover:bg-[#FEE2E2] rounded-xl shrink-0 disabled:opacity-60"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="theme-kpi-card card-lift bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#64748B]">Identitas Aplikasi</p>
              <p className="mt-1.5 text-lg font-bold text-[#0F172A]">
                Logo Website
              </p>
              <p className="text-xs text-[#64748B] mt-0.5">
                Tampil di sidebar, halaman login &amp; tab browser
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-center overflow-hidden shrink-0">
              {websiteLogoUrl ? (
                <img
                  src={websiteLogoUrl}
                  alt="Pratinjau logo website"
                  className="w-full h-full object-contain p-1"
                />
              ) : (
                <Globe className="w-5 h-5 text-[#0891B2]" />
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={websiteLogoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={(e) => {
                handleUploadLogo('website', e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={savingLogo === 'website'}
              onClick={() => websiteLogoInputRef.current?.click()}
              className="btn-secondary flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] text-xs font-semibold text-[#0E7490] bg-[#ECFEFF] border border-[#A5F3FC] hover:bg-[#CFFAFE] disabled:opacity-60 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              {savingLogo === 'website'
                ? 'Menyimpan...'
                : websiteLogoUrl
                  ? 'Ganti Logo'
                  : 'Impor Logo'}
            </button>
            {websiteLogoUrl && (
              <button
                type="button"
                disabled={savingLogo === 'website'}
                onClick={() => handleRemoveLogo('website')}
                aria-label="Hapus logo website"
                className="btn-icon p-2 min-w-[42px] min-h-[42px] flex items-center justify-center text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] hover:bg-[#FEE2E2] rounded-xl shrink-0 disabled:opacity-60"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Student Account Management */}
      <section className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-sm">
        <div className="p-5 border-b border-[#E2E8F0] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">
                  Kelola Akun Siswa
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  <span className="font-mono tabular-nums">
                    {activeAccountCount} dari {siswaList.length}
                  </span>{' '}
                  akun aktif · Dapat membuka semua menu utama tanpa hak hapus data
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
              <select
                aria-label="Filter status akun siswa"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as AccountStatusFilter)}
                className="w-full sm:w-auto px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl bg-white text-[#334155]"
              >
                <option value="ALL">Semua Status</option>
                <option value="INACTIVE">Belum Aktivasi</option>
                <option value="ACTIVE">Sudah Aktif</option>
              </select>

              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama, NIS, atau kelas..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-[#CBD5E1] rounded-xl bg-white"
                />
              </div>
            </div>
          </div>

          {/* Selection Action Bar */}
          {selectedStudents.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]">
              <p className="text-xs font-semibold text-[#1E40AF]">
                {selectedStudents.length} siswa dipilih
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="btn-secondary px-3 py-1.5 text-xs font-semibold text-[#475569] bg-white border border-[#CBD5E1] rounded-lg whitespace-nowrap"
                >
                  Batal Pilih
                </button>
                <button
                  type="button"
                  onClick={() => openActivateModal(selectedStudents)}
                  className="btn-indigo inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  Aktifkan Terpilih ({selectedStudents.length})
                </button>
              </div>
            </div>
          )}
        </div>

        {filteredSiswa.length === 0 ? (
          <div className="py-12 px-6 text-center text-sm text-[#64748B]">
            Tidak ada data siswa yang cocok dengan filter atau pencarian.
          </div>
        ) : (
          <>
          {/* Mobile Student Accounts Card List */}
          <div className="md:hidden divide-y divide-[#F1F5F9]">
            <div className="px-4 py-2.5 bg-[#F8FAFC] flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={allFilteredSelected}
                  onChange={toggleSelectAllFiltered}
                  className="w-5 h-5 rounded accent-[#2563EB] cursor-pointer"
                />
                Pilih Semua ({filteredSiswa.length})
              </label>
              <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                {activeAccountCount} Aktif
              </span>
            </div>
            {filteredSiswa.map((s) => {
              const isActive = activatedIds.has(s.id);
              const isSelected = selectedIds.has(s.id);
              return (
                <div key={s.id} className="p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <input
                      type="checkbox"
                      aria-label={`Pilih ${s.nama}`}
                      checked={isSelected}
                      onChange={() => toggleSelectOne(s.id)}
                      className="mt-0.5 w-5 h-5 rounded accent-[#2563EB] cursor-pointer shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#0F172A] truncate">{s.nama}</p>
                      <p className="text-xs font-mono text-[#64748B] tabular-nums mt-0.5">
                        {s.nis} · {kelasNameMap.get(s.kelasId) || '—'}
                      </p>
                      <p className="mt-1 text-xs font-semibold">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 text-[#059669]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Sudah Aktif
                          </span>
                        ) : (
                          <span className="text-[#64748B]">Belum Aktivasi</span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0">
                    {isActive ? (
                      <button
                        type="button"
                        onClick={() => setResetTarget(s)}
                        className="btn-secondary inline-flex items-center gap-1 px-3 py-2 min-h-[40px] text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openActivateModal([s])}
                        className="btn-emerald inline-flex items-center gap-1 px-3 py-2 min-h-[40px] text-xs font-semibold rounded-xl whitespace-nowrap"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        Aktifkan
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block overflow-x-auto max-h-[460px] overflow-y-auto">
            <table className="app-table w-full text-sm">
              <thead className="sticky top-0 z-10 border-b text-left text-xs font-semibold">
                <tr>
                  <th className="px-4 py-3 w-12 text-center">
                    <input
                      type="checkbox"
                      aria-label="Pilih semua siswa yang tampil"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAllFiltered}
                      className="w-4 h-4 rounded accent-[#2563EB] cursor-pointer"
                    />
                  </th>
                  <th className="px-3 py-3 w-12 text-center">No</th>
                  <th className="px-4 py-3 w-28">NIS</th>
                  <th className="px-4 py-3">Nama Siswa</th>
                  <th className="px-4 py-3">Kelas</th>
                  <th className="px-4 py-3 w-36">Status Akun</th>
                  <th className="px-4 py-3 text-right w-44">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredSiswa.map((s, idx) => {
                  const isActive = activatedIds.has(s.id);
                  const isSelected = selectedIds.has(s.id);
                  return (
                    <tr key={s.id}>
                      <td className="px-4 py-2.5 text-center">
                        <input
                          type="checkbox"
                          aria-label={`Pilih ${s.nama}`}
                          checked={isSelected}
                          onChange={() => toggleSelectOne(s.id)}
                          className="w-4 h-4 rounded accent-[#2563EB] cursor-pointer"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono text-xs tabular-nums opacity-75">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                        {s.nis}
                      </td>
                      <td className="px-4 py-2.5 font-medium">{s.nama}</td>
                      <td className="px-4 py-2.5 text-xs opacity-80 whitespace-nowrap">
                        {kelasNameMap.get(s.kelasId) || '—'}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Sudah Aktif
                          </span>
                        ) : (
                          <span className="text-xs font-medium opacity-65">
                            Belum Aktivasi
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        {isActive ? (
                          <button
                            type="button"
                            onClick={() => setResetTarget(s)}
                            className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] hover:bg-[#FEE2E2] rounded-lg whitespace-nowrap"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Reset Password
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openActivateModal([s])}
                            className="btn-emerald inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded-lg whitespace-nowrap"
                          >
                            <UserCheck className="w-3 h-3" />
                            Aktifkan
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>

      {/* Modal Aktivasi Akun Siswa (1 atau banyak terpilih) */}
      <Modal
        open={activateTargets.length > 0}
        onClose={closeActivateModal}
        title={
          activateTargets.length === 1
            ? `Aktifkan Akun ${activateTargets[0].nama}`
            : `Aktifkan ${activateTargets.length} Akun Siswa`
        }
        subtitle={
          activateTargets.length === 1
            ? `NIS ${activateTargets[0].nis} · ${kelasNameMap.get(activateTargets[0].kelasId) || ''}`
            : 'Semua siswa terpilih akan diaktifkan menggunakan password awal ini'
        }
        size="sm"
        footer={
          <>
            <button
              type="button"
              disabled={activating}
              onClick={closeActivateModal}
              className="btn-secondary px-4 py-2 text-sm font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-xl"
            >
              Batal
            </button>
            <button
              type="submit"
              form="form-activate-students"
              disabled={activating}
              className="btn-emerald inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold disabled:opacity-60 rounded-xl"
            >
              <UserCheck className="w-4 h-4" />
              {activating ? 'Mengaktifkan...' : 'Aktifkan Sekarang'}
            </button>
          </>
        }
      >
        <form id="form-activate-students" onSubmit={handleSubmitActivate} className="space-y-4">
          {activateError && (
            <p className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3 py-2">
              {activateError}
            </p>
          )}

          {activateTargets.length > 1 && (
            <div className="max-h-28 overflow-y-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#475569] space-y-1">
              {activateTargets.map((s) => (
                <p key={s.id} className="truncate">
                  <span className="font-mono font-semibold text-[#0F172A]">{s.nis}</span> · {s.nama}
                </p>
              ))}
            </div>
          )}

          <div>
            <label
              htmlFor="activate-new-password"
              className="block text-xs font-semibold text-[#475569] mb-1"
            >
              Password Awal Siswa (min. 6 karakter)
            </label>
            <div className="relative">
              <input
                id="activate-new-password"
                type={showPass ? 'text' : 'password'}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Buat password awal"
                className="w-full pl-3 pr-10 py-2 text-sm border border-[#CBD5E1] rounded-xl bg-white"
                required
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
                className="btn-icon absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A] rounded-lg"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="activate-confirm-password"
              className="block text-xs font-semibold text-[#475569] mb-1"
            >
              Ulangi Password Awal
            </label>
            <input
              id="activate-confirm-password"
              type={showPass ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Konfirmasi password awal"
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl bg-white"
              required
            />
          </div>

          <p className="text-[11px] text-[#64748B]">
            Siswa dapat langsung login menggunakan NIS dan password ini, lalu menggantinya di Portal Siswa.
          </p>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        onConfirm={handleConfirmReset}
        title={`Reset Password ${resetTarget?.nama ?? ''}?`}
        message="Password akun siswa ini akan dihapus sehingga siswa dapat melakukan aktivasi ulang atau diaktifkan kembali oleh Admin."
        confirmLabel="Ya, Reset Password"
      />
    </div>
  );
}
