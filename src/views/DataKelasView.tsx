import React, { useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Check,
} from 'lucide-react';
import { Kelas } from '../types/models';
import { formatRupiah, generateId } from '../lib/format';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface DataKelasViewProps {
  kelasList: Kelas[];
  activeKelasId: string;
  studentCountByKelas: Record<string, number>;
  onSelectKelas: (id: string) => void;
  onSaveKelas: (kelas: Kelas, isNew: boolean) => void;
  onDeleteKelas: (id: string) => void;
  canDelete?: boolean;
}

const EMPTY_KELAS: Omit<Kelas, 'id' | 'createdAt'> = {
  namaKelas: '',
  tingkat: 'X',
  jurusan: 'MIPA',
  tahunAjaran: '2026/2027',
  semester: 'Ganjil',
  namaWaliKelas: '',
  nipWaliKelas: '',
  namaSekolah: '',
  ruangKelas: '',
  iuranKasBulanan: 25000,
  kkmDefault: 75,
};

export function DataKelasView({
  kelasList,
  activeKelasId,
  studentCountByKelas,
  onSelectKelas,
  onSaveKelas,
  onDeleteKelas,
  canDelete = true,
}: DataKelasViewProps) {
  const activeKelas = kelasList.find((k) => k.id === activeKelasId) ?? kelasList[0];

  const [kelasModalOpen, setKelasModalOpen] = useState(false);
  const [editingKelas, setEditingKelas] = useState<Kelas | null>(null);
  const [kelasForm, setKelasForm] = useState<Omit<Kelas, 'id' | 'createdAt'>>(EMPTY_KELAS);
  const [kelasFormError, setKelasFormError] = useState('');

  const [deleteKelasTarget, setDeleteKelasTarget] = useState<Kelas | null>(null);

  const openAddKelas = () => {
    setEditingKelas(null);
    setKelasForm({
      ...EMPTY_KELAS,
      namaSekolah: activeKelas?.namaSekolah ?? '',
      namaWaliKelas: activeKelas?.namaWaliKelas ?? '',
      nipWaliKelas: activeKelas?.nipWaliKelas ?? '',
    });
    setKelasFormError('');
    setKelasModalOpen(true);
  };

  const openEditKelas = (kelas: Kelas) => {
    setEditingKelas(kelas);
    setKelasForm({
      namaKelas: kelas.namaKelas,
      tingkat: kelas.tingkat,
      jurusan: kelas.jurusan,
      tahunAjaran: kelas.tahunAjaran,
      semester: kelas.semester,
      namaWaliKelas: kelas.namaWaliKelas,
      nipWaliKelas: kelas.nipWaliKelas,
      namaSekolah: kelas.namaSekolah,
      ruangKelas: kelas.ruangKelas,
      iuranKasBulanan: kelas.iuranKasBulanan,
      kkmDefault: kelas.kkmDefault,
    });
    setKelasFormError('');
    setKelasModalOpen(true);
  };

  const handleSubmitKelas = (e: React.FormEvent) => {
    e.preventDefault();
    if (!kelasForm.namaKelas.trim()) {
      setKelasFormError('Nama kelas wajib diisi.');
      return;
    }
    if (!kelasForm.namaWaliKelas.trim()) {
      setKelasFormError('Nama wali kelas wajib diisi.');
      return;
    }
    const payload: Kelas = {
      id: editingKelas ? editingKelas.id : generateId('kls'),
      createdAt: editingKelas ? editingKelas.createdAt : new Date().toISOString(),
      ...kelasForm,
      namaKelas: kelasForm.namaKelas.trim(),
      namaWaliKelas: kelasForm.namaWaliKelas.trim(),
      iuranKasBulanan: Math.max(0, Number(kelasForm.iuranKasBulanan) || 0),
      kkmDefault: Math.min(100, Math.max(0, Number(kelasForm.kkmDefault) || 75)),
    };
    onSaveKelas(payload, !editingKelas);
    setKelasModalOpen(false);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header action bar */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onClick={openAddKelas}
          className="btn-indigo w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Kelas
        </button>
      </div>

      {/* Daftar Kelas Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {kelasList.map((kelas, idx) => {
          const isActive = kelas.id === activeKelasId;
          const totalSiswa = studentCountByKelas[kelas.id] ?? 0;
          const accents = [
            'from-[#2563EB] to-[#0D9488]',
            'from-[#0891B2] to-[#3B82F6]',
            'from-[#059669] to-[#0D9488]',
            'from-[#D97706] to-[#E11D48]',
          ];
          const topBar = accents[idx % accents.length];
          return (
            <div
              key={kelas.id}
              className={`card-lift bg-white rounded-2xl border overflow-hidden ${
                isActive
                  ? 'border-[#2563EB] shadow-md shadow-[#2563EB]/10'
                  : 'border-[#E2E8F0] hover:border-[#93C5FD]'
              }`}
            >
              <div className={`h-1.5 w-full bg-gradient-to-r ${topBar}`} />
              <div className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base sm:text-lg font-bold text-[#0F172A] truncate">
                        {kelas.namaKelas}
                      </h3>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] whitespace-nowrap shrink-0">
                          <Check className="w-3.5 h-3.5" />
                          Aktif
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      Tingkat {kelas.tingkat} · {kelas.jurusan} · TA {kelas.tahunAjaran} ({kelas.semester})
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditKelas(kelas)}
                      aria-label={`Edit kelas ${kelas.namaKelas}`}
                      className="btn-icon min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 text-[#2563EB] hover:bg-[#EFF6FF] rounded-lg"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    {canDelete && kelasList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setDeleteKelasTarget(kelas)}
                        aria-label={`Hapus kelas ${kelas.namaKelas}`}
                        className="btn-icon min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 text-[#64748B] hover:text-[#E11D48] hover:bg-[#FFF1F2] rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <dl className="mt-4 pt-3.5 border-t border-[#F1F5F9] grid grid-cols-2 gap-x-3 sm:gap-x-4 gap-y-2.5 text-sm">
                  <div className="min-w-0">
                    <dt className="text-xs text-[#64748B]">Wali Kelas</dt>
                    <dd className="font-medium text-[#0F172A] truncate">{kelas.namaWaliKelas}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs text-[#64748B]">NIP / NUPTK</dt>
                    <dd className="font-mono text-xs text-[#334155] mt-0.5 tabular-nums truncate">
                      {kelas.nipWaliKelas || '—'}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs text-[#64748B]">Ruang &amp; Sekolah</dt>
                    <dd className="text-[#334155] truncate">{kelas.ruangKelas || kelas.namaSekolah || '—'}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs text-[#64748B]">Jumlah Siswa</dt>
                    <dd className="font-mono font-semibold text-[#0E7490] tabular-nums">{totalSiswa} siswa</dd>
                  </div>
                  <div className="col-span-2 sm:col-span-1 min-w-0">
                    <dt className="text-xs text-[#64748B]">Iuran Kas Bulanan</dt>
                    <dd className="font-mono font-semibold text-[#047857] tabular-nums">
                      {formatRupiah(kelas.iuranKasBulanan)}
                    </dd>
                  </div>
                </dl>

                {!isActive && (
                  <div className="mt-4 pt-3 border-t border-[#F1F5F9]">
                    <button
                      type="button"
                      onClick={() => onSelectKelas(kelas.id)}
                      className="btn-secondary w-full min-h-[44px] sm:min-h-0 py-2 px-3 text-sm font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] hover:bg-[#DBEAFE] rounded-xl"
                    >
                      Jadikan Kelas Aktif
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* Modal Tambah/Edit Kelas */}
      <Modal
        open={kelasModalOpen}
        onClose={() => setKelasModalOpen(false)}
        title={editingKelas ? `Edit Kelas ${editingKelas.namaKelas}` : 'Tambah Kelas Baru'}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setKelasModalOpen(false)}
              className="btn-secondary px-4 py-2 text-sm font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-xl"
            >
              Batal
            </button>
            <button
              type="submit"
              form="form-kelas"
              className="btn-indigo px-4 py-2 text-sm font-semibold rounded-xl"
            >
              Simpan Kelas
            </button>
          </>
        }
      >
        <form id="form-kelas" onSubmit={handleSubmitKelas} className="space-y-4">
          {kelasFormError && (
            <p className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
              {kelasFormError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Nama Kelas *</label>
              <input
                type="text"
                required
                placeholder="Contoh: X IPA 1"
                value={kelasForm.namaKelas}
                onChange={(e) => setKelasForm({ ...kelasForm, namaKelas: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Tingkat / Jurusan</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="X / XI / XII"
                  value={kelasForm.tingkat}
                  onChange={(e) => setKelasForm({ ...kelasForm, tingkat: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                />
                <input
                  type="text"
                  placeholder="MIPA / IPS"
                  value={kelasForm.jurusan}
                  onChange={(e) => setKelasForm({ ...kelasForm, jurusan: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Tahun Ajaran</label>
              <input
                type="text"
                placeholder="2026/2027"
                value={kelasForm.tahunAjaran}
                onChange={(e) => setKelasForm({ ...kelasForm, tahunAjaran: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Semester</label>
              <select
                value={kelasForm.semester}
                onChange={(e) =>
                  setKelasForm({ ...kelasForm, semester: e.target.value as 'Ganjil' | 'Genap' })
                }
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Nama Wali Kelas *</label>
              <input
                type="text"
                required
                placeholder="Nama lengkap beserta gelar"
                value={kelasForm.namaWaliKelas}
                onChange={(e) => setKelasForm({ ...kelasForm, namaWaliKelas: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">NIP / NUPTK</label>
              <input
                type="text"
                placeholder="19890412 201503 1 004"
                value={kelasForm.nipWaliKelas}
                onChange={(e) => setKelasForm({ ...kelasForm, nipWaliKelas: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Nama Sekolah</label>
              <input
                type="text"
                placeholder="SMA Negeri 1 ..."
                value={kelasForm.namaSekolah}
                onChange={(e) => setKelasForm({ ...kelasForm, namaSekolah: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Ruang Kelas</label>
              <input
                type="text"
                placeholder="Gedung B · Ruang 204"
                value={kelasForm.ruangKelas}
                onChange={(e) => setKelasForm({ ...kelasForm, ruangKelas: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Target Iuran Kas / Bulan (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={kelasForm.iuranKasBulanan}
                onChange={(e) =>
                  setKelasForm({ ...kelasForm, iuranKasBulanan: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg font-mono tabular-nums"
              />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteKelasTarget)}
        onClose={() => setDeleteKelasTarget(null)}
        onConfirm={() => deleteKelasTarget && onDeleteKelas(deleteKelasTarget.id)}
        title={`Hapus Kelas ${deleteKelasTarget?.namaKelas ?? ''}?`}
        message="Seluruh data siswa, nilai, kas kelas, dan catatan absensi di dalam kelas ini akan ikut terhapus."
      />
    </div>
  );
}
