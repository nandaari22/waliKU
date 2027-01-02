import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Upload,
  UserPlus,
  Camera,
  X,
} from 'lucide-react';
import {
  AppearanceSettings,
  BuktiDokumenMeta,
  Gender,
  Kelas,
  Siswa,
  StudentStatus,
} from '../types/models';
import { DEFAULT_APPEARANCE } from '../lib/appearance';
import {
  MAX_DOCUMENT_SIZE_BYTES,
  deleteDocumentBlob,
  saveDocumentBlob,
} from '../lib/documentStore';
import { formatTanggal, generateId } from '../lib/format';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { StudentPhoto } from '../components/StudentPhoto';
import {
  ImportSiswaExcelModal,
  ParsedSiswaRow,
} from '../components/ImportSiswaExcelModal';

interface DataSiswaViewProps {
  kelas: Kelas;
  siswaList: Siswa[];
  onSaveSiswa: (siswa: Siswa, isNew: boolean) => void;
  onImportSiswa: (rows: ParsedSiswaRow[], updateExisting: boolean) => void;
  onDeleteSiswa: (id: string) => void;
  onNotify: (text: string, tone?: 'success' | 'error') => void;
  appearance?: AppearanceSettings;
  canDelete?: boolean;
}

const JABATAN_PRESETS = [
  'Anggota',
  'Ketua Kelas',
  'Wakil Ketua',
  'Sekretaris',
  'Bendahara',
  'Seksi Kebersihan',
  'Seksi Keamanan',
  'Seksi Pendidikan',
  'Seksi Olahraga',
  'Seksi Kerohanian',
];

const EMPTY_SISWA_FORM = {
  nis: '',
  nisn: '',
  nama: '',
  jenisKelamin: 'L' as Gender,
  tempatLahir: '',
  tanggalLahir: '',
  namaOrtu: '',
  noHpOrtu: '',
  jabatanKelas: 'Anggota',
  alamat: '',
  status: 'Aktif' as StudentStatus,
};

export function DataSiswaView({
  kelas,
  siswaList,
  onSaveSiswa,
  onImportSiswa,
  onDeleteSiswa,
  onNotify,
  appearance,
  canDelete = true,
}: DataSiswaViewProps) {
  const cols = appearance?.visibleColumns?.siswa ?? DEFAULT_APPEARANCE.visibleColumns.siswa;
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState<'ALL' | Gender>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | StudentStatus>('ALL');

  // Siswa modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSiswa, setEditingSiswa] = useState<Siswa | null>(null);
  const [form, setForm] = useState(EMPTY_SISWA_FORM);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Profil siswa modal
  const [profileSiswa, setProfileSiswa] = useState<Siswa | null>(null);

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState<Siswa | null>(null);

  // Import Excel modal
  const [importModalOpen, setImportModalOpen] = useState(false);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const quickPhotoInputRef = useRef<HTMLInputElement>(null);

  const filteredSiswa = useMemo(() => {
    const q = search.trim().toLowerCase();
    return siswaList
      .filter((s) => {
        if (genderFilter !== 'ALL' && s.jenisKelamin !== genderFilter) return false;
        if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
        if (!q) return true;
        return (
          s.nama.toLowerCase().includes(q) ||
          s.nis.toLowerCase().includes(q) ||
          s.nisn.toLowerCase().includes(q) ||
          (s.jabatanKelas || '').toLowerCase().includes(q) ||
          s.namaOrtu.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
  }, [siswaList, search, genderFilter, statusFilter]);

  const clearPendingPhoto = () => {
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoFile(null);
    setPhotoPreviewUrl(null);
  };

  const openAddSiswa = () => {
    setEditingSiswa(null);
    setForm(EMPTY_SISWA_FORM);
    clearPendingPhoto();
    setRemoveExistingPhoto(false);
    setFormError('');
    setModalOpen(true);
  };

  const openEditSiswa = (s: Siswa) => {
    setEditingSiswa(s);
    setForm({
      nis: s.nis,
      nisn: s.nisn,
      nama: s.nama,
      jenisKelamin: s.jenisKelamin,
      tempatLahir: s.tempatLahir,
      tanggalLahir: s.tanggalLahir,
      namaOrtu: s.namaOrtu,
      noHpOrtu: s.noHpOrtu,
      jabatanKelas: s.jabatanKelas || 'Anggota',
      alamat: s.alamat,
      status: s.status,
    });
    clearPendingPhoto();
    setRemoveExistingPhoto(false);
    setFormError('');
    setModalOpen(true);
  };

  const handlePickPhotoInForm = (file: File | null | undefined) => {
    if (!file) return;
    setFormError('');
    if (!file.type.startsWith('image/')) {
      setFormError('Pilih file gambar (JPG, PNG, atau WEBP) untuk foto siswa.');
      return;
    }
    if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
      setFormError('Ukuran foto maksimal 5 MB.');
      return;
    }
    clearPendingPhoto();
    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
    setRemoveExistingPhoto(false);
  };

  const handleQuickUploadPhotoInProfile = async (
    siswa: Siswa,
    file: File | null | undefined
  ) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Pilih file gambar (JPG, PNG, atau WEBP).', 'error');
      return;
    }
    if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
      onNotify('Ukuran foto maksimal 5 MB.', 'error');
      return;
    }
    try {
      const photoId = generateId('foto');
      await saveDocumentBlob(photoId, file);
      if (siswa.fotoMeta?.id) {
        await deleteDocumentBlob(siswa.fotoMeta.id).catch(() => {});
      }
      const updated: Siswa = {
        ...siswa,
        fotoMeta: {
          id: photoId,
          fileName: file.name,
          mimeType: file.type,
          size: file.size,
          uploadedAt: new Date().toISOString(),
        },
      };
      onSaveSiswa(updated, false);
      setProfileSiswa(updated);
    } catch {
      onNotify('Gagal menyimpan foto siswa.', 'error');
    }
  };

  const handleSubmitSiswa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nama.trim() || !form.nis.trim()) {
      setFormError('NIS dan Nama Lengkap siswa wajib diisi.');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      let fotoMeta: BuktiDokumenMeta | undefined = removeExistingPhoto
        ? undefined
        : editingSiswa?.fotoMeta;
      let fotoUrl: string | undefined = removeExistingPhoto
        ? undefined
        : editingSiswa?.fotoUrl;

      if (photoFile) {
        const photoId = generateId('foto');
        await saveDocumentBlob(photoId, photoFile);
        if (editingSiswa?.fotoMeta?.id) {
          await deleteDocumentBlob(editingSiswa.fotoMeta.id).catch(() => {});
        }
        fotoMeta = {
          id: photoId,
          fileName: photoFile.name,
          mimeType: photoFile.type,
          size: photoFile.size,
          uploadedAt: new Date().toISOString(),
        };
      } else if (removeExistingPhoto && editingSiswa?.fotoMeta?.id) {
        await deleteDocumentBlob(editingSiswa.fotoMeta.id).catch(() => {});
      }

      const payload: Siswa = {
        id: editingSiswa ? editingSiswa.id : generateId('sis'),
        kelasId: kelas.id,
        createdAt: editingSiswa ? editingSiswa.createdAt : new Date().toISOString(),
        ...form,
        nis: form.nis.trim(),
        nisn: form.nisn.trim(),
        nama: form.nama.trim(),
        namaOrtu: form.namaOrtu.trim(),
        noHpOrtu: form.noHpOrtu.trim(),
        jabatanKelas: form.jabatanKelas.trim() || 'Anggota',
        alamat: form.alamat.trim(),
        fotoUrl,
        fotoMeta,
      };
      onSaveSiswa(payload, !editingSiswa);
      clearPendingPhoto();
      setModalOpen(false);
      if (profileSiswa && profileSiswa.id === payload.id) {
        setProfileSiswa(payload);
      }
    } catch {
      setFormError('Gagal menyimpan foto siswa ke penyimpanan browser.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.fotoMeta?.id) {
      await deleteDocumentBlob(deleteTarget.fotoMeta.id).catch(() => {});
    }
    onDeleteSiswa(deleteTarget.id);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header action bar (no tabs) */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center sm:justify-end gap-2">
        <button
          type="button"
          onClick={() => setImportModalOpen(true)}
          className="btn-emerald min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl whitespace-nowrap shrink-0"
        >
          <Upload className="w-4 h-4" />
          Impor Excel
        </button>
        <button
          type="button"
          onClick={openAddSiswa}
          className="btn-primary min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Siswa
        </button>
      </div>

      {/* Daftar Siswa */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-sm">
        {/* Search & Filters */}
        <div className="p-3.5 sm:p-4 border-b border-[#E2E8F0] bg-gradient-to-r from-[#ECFEFF]/70 via-white to-[#F0FDFA]/50 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3">
          <div className="relative flex-1 min-w-0 sm:min-w-[220px]">
            <Search className="w-4 h-4 text-[#0891B2] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NIS, NISN, atau jabatan..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-xl"
            />
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2">
            <select
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value as 'ALL' | Gender)}
              aria-label="Filter jenis kelamin"
              className="w-full sm:w-auto px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-xl text-[#334155]"
            >
              <option value="ALL">Semua L/P</option>
              <option value="L">Laki-laki</option>
              <option value="P">Perempuan</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | StudentStatus)}
              aria-label="Filter status siswa"
              className="w-full sm:w-auto px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-xl text-[#334155]"
            >
              <option value="ALL">Semua Status</option>
              <option value="Aktif">Aktif</option>
              <option value="Pindah">Pindah</option>
              <option value="Mutasi">Mutasi</option>
            </select>
          </div>
        </div>

        {filteredSiswa.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <UserPlus className="w-8 h-8 text-[#94A3B8] mx-auto mb-3" />
            <p className="text-sm font-medium text-[#0F172A]">
              {siswaList.length === 0
                ? 'Belum ada data siswa di kelas ini'
                : 'Tidak ada siswa yang sesuai pencarian'}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              {siswaList.length === 0
                ? 'Tambahkan siswa pertama untuk mulai mengelola kas kelas dan absensi.'
                : 'Coba ubah kata kunci atau filter yang dipilih.'}
            </p>
            {siswaList.length === 0 && (
              <button
                type="button"
                onClick={openAddSiswa}
                className="mt-4 min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F5C4D] hover:bg-[#0B463B] rounded-xl"
              >
                <Plus className="w-4 h-4" />
                Tambah Siswa Pertama
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <ul className="md:hidden divide-y divide-[#E2E8F0]">
              {filteredSiswa.map((s) => {
                const jabatan = s.jabatanKelas || 'Anggota';
                const isPengurus = jabatan !== 'Anggota';
                return (
                  <li key={s.id} className="p-3.5 space-y-2.5">
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => setProfileSiswa(s)}
                        aria-label={`Lihat profil ${s.nama}`}
                        className="shrink-0 rounded-xl focus-visible:outline-[#0D9488]"
                      >
                        <StudentPhoto
                          name={s.nama}
                          fotoUrl={s.fotoUrl}
                          fotoMeta={s.fotoMeta}
                          size="sm"
                        />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setProfileSiswa(s)}
                            className="text-left font-semibold text-sm text-[#0F172A] leading-snug break-words"
                          >
                            {s.nama}
                          </button>
                          <span
                            className={`text-[11px] font-semibold shrink-0 ${
                              s.status === 'Aktif' ? 'text-[#059669]' : 'text-[#64748B]'
                            }`}
                          >
                            {s.status}
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono text-xs text-[#0E7490] tabular-nums">
                          NIS {s.nis}
                          {s.nisn ? ` · NISN ${s.nisn}` : ''}
                        </p>
                        <p className="mt-0.5 text-xs text-[#475569]">
                          {s.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'} ·{' '}
                          <span className={isPengurus ? 'font-semibold text-[#1D4ED8]' : ''}>
                            {jabatan}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setProfileSiswa(s)}
                        className="btn-secondary flex-1 min-h-[40px] px-3 py-1.5 text-xs font-semibold text-[#334155] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl"
                      >
                        Lihat Profil
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditSiswa(s)}
                        className="btn-secondary min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0891B2] bg-[#ECFEFF] border border-[#A5F3FC] rounded-xl"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(s)}
                          aria-label={`Hapus ${s.nama}`}
                          className="btn-danger min-w-[40px] min-h-[40px] inline-flex items-center justify-center p-2 text-[#E11D48] bg-[#FFF1F2] border border-[#FECDD3] rounded-xl shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="app-table w-full text-sm">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-left text-xs font-medium text-[#64748B]">
                  <tr>
                    {cols.no && <th className="px-4 py-3 w-12 text-center">No</th>}
                    {cols.nis && <th className="px-4 py-3 w-28">NIS</th>}
                    {cols.nisn && <th className="px-4 py-3 w-32">NISN</th>}
                    <th className="px-4 py-3 min-w-[200px]">Nama Lengkap</th>
                    {cols.profil && <th className="px-4 py-3 w-28 text-center">Profil Siswa</th>}
                    {cols.lp && <th className="px-4 py-3 w-14 text-center">L/P</th>}
                    {cols.jabatan && <th className="px-4 py-3 min-w-[160px]">Jabatan di Kelas</th>}
                    {cols.status && <th className="px-4 py-3 w-24">Status</th>}
                    {cols.aksi && <th className="px-4 py-3 text-right w-24">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {filteredSiswa.map((s, idx) => {
                    const jabatan = s.jabatanKelas || 'Anggota';
                    const isPengurus = jabatan !== 'Anggota';
                    return (
                      <tr key={s.id} className="hover:bg-[#ECFEFF]/45 transition-colors">
                        {cols.no && (
                          <td className="px-4 py-2.5 text-center font-mono text-xs text-[#64748B] tabular-nums">
                            {idx + 1}
                          </td>
                        )}
                        {cols.nis && (
                          <td className="px-4 py-2.5 font-mono text-xs font-semibold text-[#0E7490] tabular-nums whitespace-nowrap">
                            {s.nis}
                          </td>
                        )}
                        {cols.nisn && (
                          <td className="px-4 py-2.5 font-mono text-xs text-[#475569] tabular-nums whitespace-nowrap">
                            {s.nisn || '—'}
                          </td>
                        )}
                        <td className="px-4 py-2.5">
                          <p className="font-medium text-[#0F172A]">{s.nama}</p>
                        </td>
                        {cols.profil && (
                          <td className="px-4 py-2 text-center">
                            <button
                              type="button"
                              onClick={() => setProfileSiswa(s)}
                              title={`Lihat profil & foto ${s.nama}`}
                              className="btn-icon inline-flex items-center justify-center rounded-lg focus-visible:outline-[#0D9488] hover:shadow-md"
                            >
                              <StudentPhoto
                                name={s.nama}
                                fotoUrl={s.fotoUrl}
                                fotoMeta={s.fotoMeta}
                                size="sm"
                              />
                            </button>
                          </td>
                        )}
                        {cols.lp && (
                          <td className="px-4 py-2.5 text-center text-xs font-semibold text-[#334155]">
                            {s.jenisKelamin}
                          </td>
                        )}
                        {cols.jabatan && (
                          <td className="px-4 py-2.5">
                            <span
                              className={`text-sm ${
                                isPengurus ? 'font-semibold text-[#1D4ED8]' : 'text-[#64748B]'
                              }`}
                            >
                              {jabatan}
                            </span>
                          </td>
                        )}
                        {cols.status && (
                          <td className="px-4 py-2.5">
                            <span
                              className={`text-xs font-semibold ${
                                s.status === 'Aktif' ? 'text-[#059669]' : 'text-[#64748B]'
                              }`}
                            >
                              {s.status}
                            </span>
                          </td>
                        )}
                        {cols.aksi && (
                          <td className="px-4 py-2.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditSiswa(s)}
                                aria-label={`Edit ${s.nama}`}
                                className="btn-icon p-1.5 text-[#0891B2] hover:bg-[#ECFEFF] rounded-lg"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(s)}
                                  aria-label={`Hapus ${s.nama}`}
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

      {/* Modal Profil Siswa */}
      <Modal
        open={Boolean(profileSiswa)}
        onClose={() => setProfileSiswa(null)}
        title="Profil Siswa"
        subtitle={profileSiswa ? `Kelas ${kelas.namaKelas}` : undefined}
        size="md"
        footer={
          profileSiswa && (
            <>
              <button
                type="button"
                onClick={() => setProfileSiswa(null)}
                className="btn-secondary px-4 py-2 text-sm font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-xl"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  const s = profileSiswa;
                  setProfileSiswa(null);
                  openEditSiswa(s);
                }}
                className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-xl"
              >
                <Pencil className="w-4 h-4" />
                Edit Data
              </button>
            </>
          )
        }
      >
        {profileSiswa && (
          <div className="space-y-5">
            <div className="flex items-center gap-4 pb-5 border-b border-[#E2E8F0]">
              <StudentPhoto
                name={profileSiswa.nama}
                fotoUrl={profileSiswa.fotoUrl}
                fotoMeta={profileSiswa.fotoMeta}
                size="lg"
              />
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-semibold text-[#0F172A] truncate">
                  {profileSiswa.nama}
                </h3>
                <p className="mt-0.5 text-sm text-[#64748B]">
                  {profileSiswa.jabatanKelas || 'Anggota'} · {profileSiswa.status}
                </p>
                <div className="mt-2.5 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => quickPhotoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F5C4D] bg-[#ECF5F2] hover:bg-[#DCECE7] rounded-lg transition-colors"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {profileSiswa.fotoMeta || profileSiswa.fotoUrl ? 'Ganti Foto' : 'Unggah Foto'}
                  </button>
                  <input
                    ref={quickPhotoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      handleQuickUploadPhotoInProfile(profileSiswa, e.target.files?.[0]);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </div>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <div>
                <dt className="text-xs text-[#64748B]">NIS</dt>
                <dd className="mt-0.5 font-mono font-medium text-[#0F172A] tabular-nums">
                  {profileSiswa.nis}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">NISN</dt>
                <dd className="mt-0.5 font-mono font-medium text-[#0F172A] tabular-nums">
                  {profileSiswa.nisn || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">Jenis Kelamin</dt>
                <dd className="mt-0.5 text-[#0F172A]">
                  {profileSiswa.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">Jabatan di Kelas</dt>
                <dd className="mt-0.5 font-medium text-[#0F172A]">
                  {profileSiswa.jabatanKelas || 'Anggota'}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#64748B]">Tempat, Tanggal Lahir</dt>
                <dd className="mt-0.5 text-[#0F172A]">
                  {profileSiswa.tempatLahir || '—'}
                  {profileSiswa.tanggalLahir ? `, ${formatTanggal(profileSiswa.tanggalLahir)}` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">Nama Orang Tua / Wali</dt>
                <dd className="mt-0.5 text-[#0F172A]">{profileSiswa.namaOrtu || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">No. HP Orang Tua</dt>
                <dd className="mt-0.5 font-mono text-[#0F172A] tabular-nums">
                  {profileSiswa.noHpOrtu || '—'}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#64748B]">Alamat Rumah</dt>
                <dd className="mt-0.5 text-[#0F172A] leading-relaxed">
                  {profileSiswa.alamat || '—'}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </Modal>

      {/* Modal Tambah/Edit Siswa */}
      <Modal
        open={modalOpen}
        onClose={() => {
          if (!saving) {
            clearPendingPhoto();
            setModalOpen(false);
          }
        }}
        title={editingSiswa ? `Edit Data ${editingSiswa.nama}` : 'Tambah Siswa Baru'}
        subtitle={`Kelas ${kelas.namaKelas}`}
        size="lg"
        footer={
          <>
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                clearPendingPhoto();
                setModalOpen(false);
              }}
              className="btn-secondary px-4 py-2 text-sm font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-xl"
            >
              Batal
            </button>
            <button
              type="submit"
              form="form-siswa"
              disabled={saving}
              className="btn-primary px-4 py-2 text-sm font-semibold disabled:opacity-60 rounded-xl"
            >
              {saving ? 'Menyimpan...' : 'Simpan Siswa'}
            </button>
          </>
        }
      >
        <form id="form-siswa" onSubmit={handleSubmitSiswa} className="space-y-4">
          {formError && (
            <p className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
              {formError}
            </p>
          )}

          {/* Foto Siswa Upload */}
          <div className="flex items-center gap-4 pb-4 border-b border-[#E2E8F0]">
            {photoPreviewUrl ? (
              <img
                src={photoPreviewUrl}
                alt="Pratinjau foto siswa"
                className="w-20 h-20 rounded-xl object-cover object-top border border-[#E2E8F0] shrink-0"
              />
            ) : (
              <StudentPhoto
                name={form.nama || 'Siswa'}
                fotoUrl={removeExistingPhoto ? undefined : editingSiswa?.fotoUrl}
                fotoMeta={removeExistingPhoto ? undefined : editingSiswa?.fotoMeta}
                size="lg"
              />
            )}
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#475569]">Foto Siswa (Opsional)</p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F5C4D] bg-[#ECF5F2] hover:bg-[#DCECE7] rounded-lg transition-colors"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Pilih Foto
                </button>
                {canDelete &&
                  (photoFile ||
                    (!removeExistingPhoto &&
                      (editingSiswa?.fotoMeta || editingSiswa?.fotoUrl))) && (
                  <button
                    type="button"
                    onClick={() => {
                      clearPendingPhoto();
                      setRemoveExistingPhoto(true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    Hapus Foto
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[#64748B]">Format JPG, PNG, atau WEBP · Maks. 5 MB</p>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  handlePickPhotoInForm(e.target.files?.[0]);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">NIS *</label>
              <input
                type="text"
                required
                value={form.nis}
                onChange={(e) => setForm({ ...form, nis: e.target.value })}
                placeholder="261013"
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">NISN</label>
              <input
                type="text"
                value={form.nisn}
                onChange={(e) => setForm({ ...form, nisn: e.target.value })}
                placeholder="0104829113"
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#475569] mb-1">Nama Lengkap *</label>
              <input
                type="text"
                required
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                placeholder="Nama lengkap sesuai ijazah"
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Jabatan di Kelas</label>
              <input
                type="text"
                list="jabatan-kelas-options"
                value={form.jabatanKelas}
                onChange={(e) => setForm({ ...form, jabatanKelas: e.target.value })}
                placeholder="Anggota / Ketua Kelas / Sekretaris"
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
              <datalist id="jabatan-kelas-options">
                {JABATAN_PRESETS.map((j) => (
                  <option key={j} value={j} />
                ))}
              </datalist>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">Jenis Kelamin</label>
                <select
                  value={form.jenisKelamin}
                  onChange={(e) => setForm({ ...form, jenisKelamin: e.target.value as Gender })}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
                >
                  <option value="L">Laki-laki</option>
                  <option value="P">Perempuan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as StudentStatus })}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Pindah">Pindah</option>
                  <option value="Mutasi">Mutasi</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Tempat Lahir</label>
              <input
                type="text"
                value={form.tempatLahir}
                onChange={(e) => setForm({ ...form, tempatLahir: e.target.value })}
                placeholder="Bandung"
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Tanggal Lahir</label>
              <input
                type="date"
                value={form.tanggalLahir}
                onChange={(e) => setForm({ ...form, tanggalLahir: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Nama Orang Tua / Wali</label>
              <input
                type="text"
                value={form.namaOrtu}
                onChange={(e) => setForm({ ...form, namaOrtu: e.target.value })}
                placeholder="Nama ayah/ibu/wali"
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">No. HP Orang Tua</label>
              <input
                type="tel"
                value={form.noHpOrtu}
                onChange={(e) => setForm({ ...form, noHpOrtu: e.target.value })}
                placeholder="0812-xxxx-xxxx"
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#475569] mb-1">Alamat Rumah</label>
              <textarea
                rows={2}
                value={form.alamat}
                onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                placeholder="Alamat tempat tinggal siswa"
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={`Hapus Siswa ${deleteTarget?.nama ?? ''}?`}
        message="Data foto, nilai, catatan pembayaran kas, dan absensi siswa ini juga akan dihapus."
      />

      <ImportSiswaExcelModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        kelas={kelas}
        existingSiswa={siswaList}
        onConfirmImport={onImportSiswa}
      />
    </div>
  );
}
