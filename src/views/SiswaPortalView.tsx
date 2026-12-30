import { useMemo, useState } from 'react';
import {
  LogOut,
  KeyRound,
  Wallet,
  ClipboardX,
  UserCheck,
  Paperclip,
} from 'lucide-react';
import {
  AbsensiRecord,
  AppearanceSettings,
  Kelas,
  Siswa,
  TransaksiKas,
} from '../types/models';
import {
  formatBulanTahun,
  formatRupiah,
  formatTanggal,
  getCurrentMonthKey,
} from '../lib/format';
import { StudentPhoto } from '../components/StudentPhoto';

interface SiswaPortalViewProps {
  kelas: Kelas;
  siswa: Siswa;
  transaksiKasList: TransaksiKas[];
  absensiList: AbsensiRecord[];
  appearance: AppearanceSettings;
  customBgUrl: string | null;
  onPreviewDocument: (record: AbsensiRecord) => void;
  onOpenChangePassword: () => void;
  onLogout: () => void;
}

export function SiswaPortalView({
  kelas,
  siswa,
  transaksiKasList,
  absensiList,
  appearance,
  customBgUrl,
  onPreviewDocument,
  onOpenChangePassword,
  onLogout,
}: SiswaPortalViewProps) {
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getCurrentMonthKey());

  // Strictly scoped to this student only
  const myPaymentsAll = useMemo(
    () =>
      transaksiKasList
        .filter(
          (t) =>
            t.kelasId === kelas.id &&
            t.tipe === 'Pemasukan' &&
            t.kategori === 'Kelas' &&
            t.siswaId === siswa.id
        )
        .sort((a, b) => b.tanggal.localeCompare(a.tanggal)),
    [transaksiKasList, kelas.id, siswa.id]
  );

  const myPaymentsThisMonth = useMemo(
    () => myPaymentsAll.filter((t) => t.bulan === selectedMonth),
    [myPaymentsAll, selectedMonth]
  );

  const totalPaidThisMonth = useMemo(
    () => myPaymentsThisMonth.reduce((sum, t) => sum + t.nominal, 0),
    [myPaymentsThisMonth]
  );

  const isLunas = kelas.iuranKasBulanan > 0 && totalPaidThisMonth >= kelas.iuranKasBulanan;

  const myAbsensi = useMemo(
    () =>
      absensiList
        .filter((a) => a.kelasId === kelas.id && a.siswaId === siswa.id)
        .sort((a, b) => b.tanggal.localeCompare(a.tanggal)),
    [absensiList, kelas.id, siswa.id]
  );

  const absensiCounts = useMemo(() => {
    const c = { Sakit: 0, Izin: 0, Alpha: 0 };
    myAbsensi.forEach((a) => {
      c[a.status] += 1;
    });
    return c;
  }, [myAbsensi]);

  return (
    <div className="min-h-screen flex flex-col text-[#0F172A] relative isolate">
      {/* Live Customizable Background Layer */}
      <div className="app-bg-layer no-print" aria-hidden="true">
        {appearance.bgType === 'image' && customBgUrl && (
          <>
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: `url("${customBgUrl}")`,
                backgroundSize:
                  appearance.bgImageFit === 'contain'
                    ? 'contain'
                    : appearance.bgImageFit === 'tile'
                      ? '240px auto'
                      : 'cover',
                backgroundPosition:
                  appearance.bgImageFit === 'tile' ? 'top left' : 'center',
                backgroundRepeat:
                  appearance.bgImageFit === 'tile' ? 'repeat' : 'no-repeat',
                filter:
                  appearance.bgBlur > 0 ? `blur(${appearance.bgBlur}px)` : undefined,
                transform: appearance.bgBlur > 0 ? 'scale(1.06)' : undefined,
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                backgroundColor: appearance.bgBaseColor,
                opacity: appearance.bgOverlayOpacity / 100,
              }}
            />
          </>
        )}
      </div>

      {/* Top Header */}
      <header className="sticky top-0 z-30 h-16 bg-white/85 backdrop-blur-md border-b border-[#E2E8F0] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 no-print">
        <div
          aria-hidden="true"
          className="app-ambient-bar absolute inset-x-0 top-0 h-[3px]"
        />
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-display font-bold text-sm shrink-0"
            style={{
              backgroundImage: `linear-gradient(135deg, ${appearance.primaryColor}, ${appearance.secondaryColor})`,
            }}
          >
            W
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-[#0F172A] truncate">
              Portal Siswa · {kelas.namaKelas}
            </h1>
            <p className="text-[11px] text-[#64748B] truncate hidden sm:block">
              {kelas.namaSekolah} · TA {kelas.tahunAjaran} ({kelas.semester})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenChangePassword}
            className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#334155] bg-white border border-[#CBD5E1] rounded-xl whitespace-nowrap"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Password</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="btn-danger inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6 view-enter">
        {/* Welcome Student Profile Card */}
        <section
          className="rounded-2xl p-6 text-white shadow-md flex flex-wrap items-center gap-5"
          style={{
            backgroundImage: `linear-gradient(125deg, ${appearance.sidebarBg} 0%, ${appearance.primaryColor} 115%)`,
          }}
        >
          <div className="ring-2 ring-white/40 rounded-xl overflow-hidden shrink-0">
            <StudentPhoto
              name={siswa.nama}
              fotoUrl={siswa.fotoUrl}
              fotoMeta={siswa.fotoMeta}
              size="lg"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-white/80">
              Selamat datang di WaliKu
            </p>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight truncate mt-0.5">
              {siswa.nama}
            </h2>
            <p className="text-sm text-white/85 mt-1 font-mono tabular-nums">
              NIS {siswa.nis}
              {siswa.nisn ? ` · NISN ${siswa.nisn}` : ''}
              {' · '}
              <span className="font-sans">{siswa.jabatanKelas || 'Anggota'}</span>
            </p>
          </div>
        </section>

        {/* Summary KPIs */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="theme-kpi-card card-lift bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2 text-[#059669]">
              <p className="text-xs font-semibold text-[#64748B]">
                Iuran Kas · {formatBulanTahun(selectedMonth)}
              </p>
              <Wallet className="w-4 h-4 shrink-0" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
              {formatRupiah(totalPaidThisMonth)}
            </p>
            <p
              className={`mt-1 text-xs font-semibold ${
                isLunas ? 'text-[#059669]' : 'text-[#D97706]'
              }`}
            >
              {isLunas
                ? 'Lunas'
                : `Belum lunas (Target ${formatRupiah(kelas.iuranKasBulanan)})`}
            </p>
          </div>

          <div className="theme-kpi-card card-lift bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2 text-[#2563EB]">
              <p className="text-xs font-semibold text-[#64748B]">
                Frekuensi Pembayaran
              </p>
              <UserCheck className="w-4 h-4 shrink-0" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
              {myPaymentsThisMonth.length}×
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Total sepanjang waktu: {myPaymentsAll.length}× transaksi
            </p>
          </div>

          <div className="theme-kpi-card card-lift bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2 text-[#D97706]">
              <p className="text-xs font-semibold text-[#64748B]">
                Catatan Ketidakhadiran
              </p>
              <ClipboardX className="w-4 h-4 shrink-0" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
              {myAbsensi.length}
            </p>
            <p className="mt-1 text-xs text-[#64748B] font-mono tabular-nums">
              S: {absensiCounts.Sakit} · I: {absensiCounts.Izin} · A: {absensiCounts.Alpha}
            </p>
          </div>
        </section>

        {/* Riwayat Iuran Kas */}
        <section className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 sm:p-5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#0F172A]">
                Riwayat Iuran Kas Saya
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Menampilkan pembayaran kas atas nama Anda
              </p>
            </div>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Pilih bulan iuran kas"
              className="px-3 py-1.5 text-sm border border-[#CBD5E1] rounded-xl bg-white"
            />
          </div>

          {myPaymentsThisMonth.length === 0 ? (
            <div className="py-10 px-6 text-center text-sm text-[#64748B]">
              Belum ada pembayaran iuran kas tercatat pada {formatBulanTahun(selectedMonth)}.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="app-table w-full text-sm">
                <thead className="border-b text-left text-xs font-semibold">
                  <tr>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3">Keterangan</th>
                    <th className="px-4 py-3 text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {myPaymentsThisMonth.map((t) => (
                    <tr key={t.id}>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums whitespace-nowrap">
                        {formatTanggal(t.tanggal)}
                      </td>
                      <td className="px-4 py-3 text-xs">{t.kategori}</td>
                      <td className="px-4 py-3">{t.deskripsi || 'Iuran kas kelas'}</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-[#059669] tabular-nums whitespace-nowrap">
                        {formatRupiah(t.nominal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Riwayat Ketidakhadiran */}
        <section className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-sm">
          <div className="p-4 sm:p-5 border-b border-[#E2E8F0]">
            <h3 className="text-base font-bold text-[#0F172A]">
              Riwayat Ketidakhadiran (Absensi)
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Catatan Sakit, Izin, dan Alpha milik Anda
            </p>
          </div>

          {myAbsensi.length === 0 ? (
            <div className="py-10 px-6 text-center text-sm text-[#64748B]">
              Tidak ada catatan ketidakhadiran. Kehadiran Anda sangat baik!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="app-table w-full text-sm">
                <thead className="border-b text-left text-xs font-semibold">
                  <tr>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Keterangan</th>
                    <th className="px-4 py-3 text-right">Bukti</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {myAbsensi.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums whitespace-nowrap">
                        {formatTanggal(a.tanggal)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs font-bold ${
                            a.status === 'Sakit'
                              ? 'text-[#D97706]'
                              : a.status === 'Izin'
                                ? 'text-[#2563EB]'
                                : 'text-[#E11D48]'
                          }`}
                        >
                          {a.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">{a.keterangan || '—'}</td>
                      <td className="px-4 py-3 text-right">
                        {a.buktiDokumen ? (
                          <button
                            type="button"
                            onClick={() => onPreviewDocument(a)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0891B2] hover:underline whitespace-nowrap"
                          >
                            <Paperclip className="w-3.5 h-3.5" />
                            Lihat
                          </button>
                        ) : (
                          <span className="text-xs text-[#94A3B8]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Biodata Siswa */}
        <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-sm">
          <h3 className="text-base font-bold text-[#0F172A] mb-4">Biodata Saya</h3>
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 text-sm">
            <div>
              <dt className="text-xs text-[#64748B]">Jenis Kelamin</dt>
              <dd className="mt-0.5 font-medium text-[#0F172A]">
                {siswa.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">Tempat, Tanggal Lahir</dt>
              <dd className="mt-0.5 font-medium text-[#0F172A]">
                {siswa.tempatLahir || '—'}
                {siswa.tanggalLahir ? `, ${formatTanggal(siswa.tanggalLahir)}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">Status Siswa</dt>
              <dd className="mt-0.5 font-semibold text-[#059669]">{siswa.status}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">Nama Orang Tua / Wali</dt>
              <dd className="mt-0.5 text-[#0F172A]">{siswa.namaOrtu || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">No. HP Orang Tua</dt>
              <dd className="mt-0.5 font-mono text-[#0F172A] tabular-nums">
                {siswa.noHpOrtu || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">Wali Kelas</dt>
              <dd className="mt-0.5 text-[#0F172A]">{kelas.namaWaliKelas || '—'}</dd>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <dt className="text-xs text-[#64748B]">Alamat Rumah</dt>
              <dd className="mt-0.5 text-[#0F172A]">{siswa.alamat || '—'}</dd>
            </div>
          </dl>
        </section>
      </main>
    </div>
  );
}
