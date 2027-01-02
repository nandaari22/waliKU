import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Download,
  Printer,
  Trash2,
  Pencil,
  Wallet,
  TrendingUp,
  AlertCircle,
  TrendingDown,
} from 'lucide-react';
import {
  AppearanceSettings,
  Kelas,
  PembayaranKas,
  Siswa,
  TransactionType,
  TransaksiKas,
} from '../types/models';
import { DEFAULT_APPEARANCE } from '../lib/appearance';
import {
  downloadCsv,
  formatBulanTahun,
  formatRupiah,
  formatTanggal,
  generateId,
  getCurrentMonthKey,
  getTodayISO,
  shiftMonthKey,
} from '../lib/format';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface KhasKelasViewProps {
  kelas: Kelas;
  siswaList: Siswa[];
  pembayaranKasList: PembayaranKas[];
  transaksiKasList: TransaksiKas[];
  onSavePembayaran: (payment: PembayaranKas) => void;
  onDeletePembayaran: (id: string) => void;
  onSaveTransaksi: (trx: TransaksiKas, isNew: boolean) => void;
  onDeleteTransaksi: (id: string) => void;
  onClearPembayaranBulan: (bulan: string) => void;
  onClearTransaksiBulan: (bulan: string) => void;
  onClearAllKasBulan: (bulan: string) => void;
  appearance?: AppearanceSettings;
  canDelete?: boolean;
}

type KasTab = 'iuran' | 'arus-kas' | 'laporan';

const KATEGORI_PENGELUARAN = [
  'Perlengkapan Kelas',
  'Kebersihan',
  'Fotokopi & Modul',
  'Sosial Kelas',
  'Kegiatan Sekolah',
  'Lainnya',
];

const KATEGORI_PEMASUKAN = [
  'Kelas',
  'Donasi / Lainnya',
  'Sisa Kegiatan',
  'Denda / Partisipasi',
  'Lainnya',
];

interface StudentKasAggregate {
  totalNominal: number;
  paymentCount: number;
  isLunas: boolean;
  lastTrx: TransaksiKas | null;
}

function isKelasIncomeTrx(t: TransaksiKas): boolean {
  return t.tipe === 'Pemasukan' && t.kategori === 'Kelas';
}

export function KhasKelasView({
  kelas,
  siswaList,
  transaksiKasList,
  onSaveTransaksi,
  onDeleteTransaksi,
  onClearPembayaranBulan,
  onClearTransaksiBulan,
  onClearAllKasBulan,
  appearance,
  canDelete = true,
}: KhasKelasViewProps) {
  const iuranCols =
    appearance?.visibleColumns?.iuran ?? DEFAULT_APPEARANCE.visibleColumns.iuran;
  const arusCols =
    appearance?.visibleColumns?.arusKas ?? DEFAULT_APPEARANCE.visibleColumns.arusKas;
  const iuranColCount =
    1 +
    (iuranCols.no ? 1 : 0) +
    (iuranCols.nis ? 1 : 0) +
    (iuranCols.dibayar ? 1 : 0) +
    (iuranCols.status ? 1 : 0) +
    (iuranCols.tglTerakhir ? 1 : 0) +
    (iuranCols.aksi ? 1 : 0);
  const [activeTab, setActiveTab] = useState<KasTab>('iuran');
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthKey());
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'LUNAS' | 'BELUM'>('ALL');

  // Transaction modal (Arus Kas Tambahan)
  const [trxModalOpen, setTrxModalOpen] = useState(false);
  const [editingTrx, setEditingTrx] = useState<TransaksiKas | null>(null);
  const [trxTipe, setTrxTipe] = useState<TransactionType>('Pengeluaran');
  const [trxTanggal, setTrxTanggal] = useState<string>(getTodayISO());
  const [trxKategori, setTrxKategori] = useState<string>(KATEGORI_PENGELUARAN[0]);
  const [trxSiswaId, setTrxSiswaId] = useState<string>('');
  const [trxDeskripsi, setTrxDeskripsi] = useState<string>('');
  const [trxNominal, setTrxNominal] = useState<number>(0);

  // Delete dialogs
  const [deleteTrxTarget, setDeleteTrxTarget] = useState<TransaksiKas | null>(null);
  const [clearConfirmMode, setClearConfirmMode] = useState<'iuran' | 'arus-kas' | 'all' | null>(
    null
  );

  const activeStudents = useMemo(
    () =>
      siswaList
        .filter((s) => s.status === 'Aktif')
        .sort((a, b) => a.nama.localeCompare(b.nama, 'id')),
    [siswaList]
  );

  const trxThisMonth = useMemo(
    () =>
      transaksiKasList
        .filter((t) => t.bulan === selectedMonth)
        .sort(
          (a, b) =>
            b.tanggal.localeCompare(a.tanggal) || b.createdAt.localeCompare(a.createdAt)
        ),
    [transaksiKasList, selectedMonth]
  );

  const kelasIncomeThisMonth = useMemo(
    () => trxThisMonth.filter((t) => isKelasIncomeTrx(t)),
    [trxThisMonth]
  );

  // Aggregate student payment count & total directly from Arus Kas Tambahan (Pemasukan · Kelas)
  const studentKasMap = useMemo(() => {
    const map = new Map<string, StudentKasAggregate>();
    activeStudents.forEach((s) => {
      map.set(s.id, {
        totalNominal: 0,
        paymentCount: 0,
        isLunas: false,
        lastTrx: null,
      });
    });

    kelasIncomeThisMonth.forEach((t) => {
      if (!t.siswaId) return;
      const prev = map.get(t.siswaId) ?? {
        totalNominal: 0,
        paymentCount: 0,
        isLunas: false,
        lastTrx: null,
      };
      const nextTotal = prev.totalNominal + t.nominal;
      const lastTrx =
        !prev.lastTrx || t.tanggal.localeCompare(prev.lastTrx.tanggal) >= 0
          ? t
          : prev.lastTrx;
      map.set(t.siswaId, {
        totalNominal: nextTotal,
        paymentCount: prev.paymentCount + 1,
        isLunas: kelas.iuranKasBulanan > 0 && nextTotal >= kelas.iuranKasBulanan,
        lastTrx,
      });
    });

    return map;
  }, [activeStudents, kelasIncomeThisMonth, kelas.iuranKasBulanan]);

  // Monthly ledger calculation (single source of truth: transaksiKasList)
  const ledger = useMemo(() => {
    const masukBefore = transaksiKasList
      .filter((t) => t.bulan < selectedMonth && t.tipe === 'Pemasukan')
      .reduce((sum, t) => sum + t.nominal, 0);
    const keluarBefore = transaksiKasList
      .filter((t) => t.bulan < selectedMonth && t.tipe === 'Pengeluaran')
      .reduce((sum, t) => sum + t.nominal, 0);
    const saldoAwal = masukBefore - keluarBefore;

    const targetIuran = activeStudents.length * kelas.iuranKasBulanan;
    const iuranMasuk = kelasIncomeThisMonth.reduce((sum, t) => sum + t.nominal, 0);

    let lunasCount = 0;
    let belumCount = 0;
    activeStudents.forEach((s) => {
      const agg = studentKasMap.get(s.id);
      if (agg?.isLunas) {
        lunasCount += 1;
      } else {
        belumCount += 1;
      }
    });

    const tunggakan = Math.max(0, targetIuran - iuranMasuk);
    const pemasukanLain = trxThisMonth
      .filter((t) => t.tipe === 'Pemasukan' && t.kategori !== 'Kelas')
      .reduce((sum, t) => sum + t.nominal, 0);
    const pengeluaran = trxThisMonth
      .filter((t) => t.tipe === 'Pengeluaran')
      .reduce((sum, t) => sum + t.nominal, 0);

    const totalPemasukan = iuranMasuk + pemasukanLain;
    const saldoAkhir = saldoAwal + totalPemasukan - pengeluaran;
    const persenLunas =
      targetIuran > 0 ? Math.min(100, Math.round((iuranMasuk / targetIuran) * 100)) : 0;

    return {
      saldoAwal,
      targetIuran,
      iuranMasuk,
      tunggakan,
      pemasukanLain,
      pengeluaran,
      totalPemasukan,
      saldoAkhir,
      lunasCount,
      belumCount,
      persenLunas,
    };
  }, [
    transaksiKasList,
    selectedMonth,
    activeStudents,
    kelas.iuranKasBulanan,
    kelasIncomeThisMonth,
    studentKasMap,
    trxThisMonth,
  ]);

  const filteredStudents = useMemo(() => {
    return activeStudents.filter((s) => {
      const agg = studentKasMap.get(s.id);
      const isLunas = Boolean(agg?.isLunas);
      if (statusFilter === 'LUNAS') return isLunas;
      if (statusFilter === 'BELUM') return !isLunas;
      return true;
    });
  }, [activeStudents, studentKasMap, statusFilter]);

  const otherTrxThisMonth = useMemo(
    () => trxThisMonth.filter((t) => !isKelasIncomeTrx(t)),
    [trxThisMonth]
  );

  const openAddTrx = (defaultType: TransactionType) => {
    setEditingTrx(null);
    setTrxTipe(defaultType);
    setTrxTanggal(getTodayISO());
    setTrxKategori(
      defaultType === 'Pengeluaran' ? KATEGORI_PENGELUARAN[0] : KATEGORI_PEMASUKAN[0]
    );
    setTrxSiswaId(defaultType === 'Pemasukan' ? (activeStudents[0]?.id ?? '') : '');
    setTrxDeskripsi('');
    setTrxNominal(0);
    setTrxModalOpen(true);
  };

  const openEditTrx = (trx: TransaksiKas) => {
    setEditingTrx(trx);
    setTrxTipe(trx.tipe);
    setTrxTanggal(trx.tanggal);
    setTrxKategori(trx.kategori);
    setTrxSiswaId(trx.siswaId ?? (activeStudents[0]?.id ?? ''));
    setTrxDeskripsi(trx.deskripsi);
    setTrxNominal(trx.nominal);
    setTrxModalOpen(true);
  };

  const handleSubmitTrx = (e: React.FormEvent) => {
    e.preventDefault();
    const isKelasIncome = trxTipe === 'Pemasukan' && trxKategori === 'Kelas';
    if (Number(trxNominal) <= 0) return;
    if (!isKelasIncome && !trxDeskripsi.trim()) return;
    const selectedSiswa = isKelasIncome
      ? activeStudents.find((s) => s.id === trxSiswaId)
      : undefined;
    if (isKelasIncome && !selectedSiswa) return;
    const bulan = trxTanggal.slice(0, 7) || selectedMonth;
    const finalDeskripsi = isKelasIncome
      ? editingTrx && isKelasIncomeTrx(editingTrx) && editingTrx.deskripsi.trim()
        ? editingTrx.deskripsi.trim()
        : `Iuran kas ${formatBulanTahun(bulan)}`
      : trxDeskripsi.trim();
    onSaveTransaksi(
      {
        id: editingTrx ? editingTrx.id : generateId('trx'),
        kelasId: kelas.id,
        bulan,
        tanggal: trxTanggal,
        tipe: trxTipe,
        kategori: trxKategori,
        siswaId: selectedSiswa?.id,
        siswaNama: selectedSiswa?.nama,
        deskripsi: finalDeskripsi,
        nominal: Math.max(0, Number(trxNominal) || 0),
        createdAt: editingTrx ? editingTrx.createdAt : new Date().toISOString(),
      },
      !editingTrx
    );
    setTrxModalOpen(false);
    if (bulan !== selectedMonth) {
      setSelectedMonth(bulan);
    }
  };

  const handleExportReportCsv = () => {
    const rows: (string | number)[][] = [
      ['RINGKASAN LAPORAN KAS BULANAN', formatBulanTahun(selectedMonth)],
      ['Kelas', kelas.namaKelas],
      ['Saldo Awal Bulan', ledger.saldoAwal],
      ['Target Iuran Siswa', ledger.targetIuran],
      ['Iuran Siswa Terkumpul (Kategori Kelas)', ledger.iuranMasuk],
      ['Tunggakan Iuran', ledger.tunggakan],
      ['Pemasukan Lainnya', ledger.pemasukanLain],
      ['Total Pengeluaran', ledger.pengeluaran],
      ['Saldo Akhir Bulan', ledger.saldoAkhir],
      [],
      ['RINCIAN IURAN KAS SISWA'],
      ['NIS', 'Nama Siswa', 'Jumlah Pembayaran', 'Total Dibayar', 'Sisa', 'Tanggal Terakhir', 'Keterangan'],
    ];
    activeStudents.forEach((s) => {
      const agg = studentKasMap.get(s.id) ?? {
        totalNominal: 0,
        paymentCount: 0,
        isLunas: false,
        lastTrx: null,
      };
      const sisa = Math.max(0, kelas.iuranKasBulanan - agg.totalNominal);
      rows.push([
        s.nis,
        s.nama,
        `${agg.paymentCount}x bayar`,
        agg.totalNominal,
        sisa,
        agg.lastTrx?.tanggal ?? '',
        agg.isLunas ? 'Lunas' : 'Belum Lunas',
      ]);
    });
    rows.push([]);
    rows.push(['RINCIAN SELURUH ARUS KAS TAMBAHAN']);
    rows.push(['Tanggal', 'Tipe', 'Kategori', 'Deskripsi', 'Nominal']);
    trxThisMonth.forEach((t) => {
      rows.push([
        t.tanggal,
        t.tipe,
        t.kategori,
        t.siswaNama ? `${t.deskripsi} (${t.siswaNama})` : t.deskripsi,
        t.nominal,
      ]);
    });

    downloadCsv(
      `laporan-kas-${kelas.namaKelas.replace(/\s+/g, '-').toLowerCase()}-${selectedMonth}.csv`,
      ['Kolom 1', 'Kolom 2', 'Kolom 3', 'Kolom 4', 'Kolom 5', 'Kolom 6', 'Kolom 7'],
      rows
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Top Toolbar: Tabs + Month Picker */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-4 no-print">
        <div
          className="flex items-center p-1 bg-white border border-[#E2E8F0] shadow-xs rounded-xl gap-1 overflow-x-auto no-scrollbar max-w-full"
          role="tablist"
          aria-label="Tampilan khas kelas"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'iuran'}
            onClick={() => setActiveTab('iuran')}
            className={`min-h-[40px] sm:min-h-0 px-3.5 sm:px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 ${
              activeTab === 'iuran'
                ? 'bg-gradient-to-r from-[#10B981] to-[#059669] text-white shadow-sm shadow-[#059669]/25'
                : 'text-[#475569] hover:text-[#047857] hover:bg-[#ECFDF5]'
            }`}
          >
            Iuran Kas Siswa
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'arus-kas'}
            onClick={() => setActiveTab('arus-kas')}
            className={`min-h-[40px] sm:min-h-0 px-3.5 sm:px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 ${
              activeTab === 'arus-kas'
                ? 'bg-gradient-to-r from-[#0D9488] to-[#0F766E] text-white shadow-sm shadow-[#0D9488]/25'
                : 'text-[#475569] hover:text-[#0F766E] hover:bg-[#F0FDFA]'
            }`}
          >
            Arus Kas Tambahan
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'laporan'}
            onClick={() => setActiveTab('laporan')}
            className={`min-h-[40px] sm:min-h-0 px-3.5 sm:px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 ${
              activeTab === 'laporan'
                ? 'bg-gradient-to-r from-[#3B82F6] to-[#2563EB] text-white shadow-sm shadow-[#2563EB]/25'
                : 'text-[#475569] hover:text-[#1D4ED8] hover:bg-[#EFF6FF]'
            }`}
          >
            Laporan Bulanan
          </button>
        </div>

        {/* Month Switcher & Report Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex-1 sm:flex-none inline-flex items-center justify-between bg-white border border-[#CBD5E1] rounded-xl shadow-xs">
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => shiftMonthKey(m, -1))}
              aria-label="Bulan sebelumnya"
              className="btn-icon min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 text-[#475569] hover:text-[#0D9488] hover:bg-[#F0FDFA] rounded-l-xl"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 sm:px-3 text-xs sm:text-sm font-semibold text-[#0F172A] min-w-[120px] sm:min-w-[140px] text-center whitespace-nowrap">
              {formatBulanTahun(selectedMonth)}
            </span>
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => shiftMonthKey(m, 1))}
              aria-label="Bulan berikutnya"
              className="btn-icon min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 text-[#475569] hover:text-[#0D9488] hover:bg-[#F0FDFA] rounded-r-xl"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {activeTab === 'laporan' && (
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              {canDelete && (
                <button
                  type="button"
                  disabled={trxThisMonth.length === 0}
                  onClick={() => setClearConfirmMode('all')}
                  className="btn-danger min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-[#E11D48] bg-white border border-[#FECDD3] disabled:opacity-45 rounded-xl whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                  Hapus Semua
                </button>
              )}
              <button
                type="button"
                onClick={handleExportReportCsv}
                className="btn-secondary flex-1 sm:flex-none min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#1D4ED8] bg-white border border-[#BFDBFE] hover:bg-[#EFF6FF] rounded-xl whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-indigo flex-1 sm:flex-none min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl whitespace-nowrap shrink-0"
              >
                <Printer className="w-4 h-4" />
                Cetak
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 no-print">
        <div className="card-lift bg-gradient-to-br from-[#F0FDFA] to-white border border-[#99F6E4] rounded-2xl p-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#0F766E]">
              Saldo Akhir · {formatBulanTahun(selectedMonth, true)}
            </p>
            <p className="mt-1.5 font-mono text-xl font-bold text-[#0F172A] tabular-nums">
              {formatRupiah(ledger.saldoAkhir)}
            </p>
            <p className="mt-1 text-xs text-[#475569] tabular-nums">
              Saldo awal: {formatRupiah(ledger.saldoAwal)}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#14B8A6] to-[#0F766E] text-white flex items-center justify-center shadow-sm shrink-0">
            <Wallet className="w-4 h-4" />
          </div>
        </div>
        <div className="card-lift bg-gradient-to-br from-[#ECFDF5] to-white border border-[#A7F3D0] rounded-2xl p-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#047857]">Iuran Terkumpul (Kelas)</p>
            <p className="mt-1.5 font-mono text-xl font-bold text-[#059669] tabular-nums">
              {formatRupiah(ledger.iuranMasuk)}
            </p>
            <p className="mt-1 text-xs text-[#475569] tabular-nums">
              {ledger.persenLunas}% dari target {formatRupiah(ledger.targetIuran)}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#10B981] to-[#059669] text-white flex items-center justify-center shadow-sm shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>
        <div className="card-lift bg-gradient-to-br from-[#FFF1F2] to-white border border-[#FECDD3] rounded-2xl p-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#BE123C]">Belum Lunas / Tunggakan</p>
            <p className="mt-1.5 font-mono text-xl font-bold text-[#E11D48] tabular-nums">
              {formatRupiah(ledger.tunggakan)}
            </p>
            <p className="mt-1 text-xs text-[#475569] tabular-nums">
              {ledger.lunasCount} lunas · {ledger.belumCount} belum lunas
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#F43F5E] to-[#E11D48] text-white flex items-center justify-center shadow-sm shrink-0">
            <AlertCircle className="w-4 h-4" />
          </div>
        </div>
        <div className="card-lift bg-gradient-to-br from-[#FFFBEB] to-white border border-[#FDE68A] rounded-2xl p-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#B45309]">Pengeluaran Bulan Ini</p>
            <p className="mt-1.5 font-mono text-xl font-bold text-[#0F172A] tabular-nums">
              {formatRupiah(ledger.pengeluaran)}
            </p>
            <p className="mt-1 text-xs text-[#475569] tabular-nums">
              Pemasukan lain: {formatRupiah(ledger.pemasukanLain)}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-white flex items-center justify-center shadow-sm shrink-0">
            <TrendingDown className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* TAB 1: IURAN KAS SISWA (Calculated strictly from Arus Kas Tambahan) */}
      {activeTab === 'iuran' && (
        <div className="view-enter bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-[#E2E8F0] bg-gradient-to-r from-[#ECFDF5]/80 to-white flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-[#0F172A]">
                Iuran Kas Siswa · {formatBulanTahun(selectedMonth)}
              </h3>
              <p className="text-xs text-[#64748B]">
                Otomatis dari transaksi Pemasukan berkategori Kelas di tab Arus Kas Tambahan · Target{' '}
                <span className="font-mono">{formatRupiah(kelas.iuranKasBulanan)}</span> / siswa
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center p-0.5 bg-[#F1F5F9] rounded-lg">
                {(
                  [
                    ['ALL', 'Semua'],
                    ['LUNAS', 'Lunas'],
                    ['BELUM', 'Belum Lunas'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setStatusFilter(key)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      statusFilter === key
                        ? 'bg-white text-[#0F172A] shadow-sm'
                        : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {canDelete && (
                <button
                  type="button"
                  disabled={kelasIncomeThisMonth.length === 0}
                  onClick={() => setClearConfirmMode('iuran')}
                  className="btn-danger inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#E11D48] bg-white border border-[#FECDD3] disabled:opacity-45 rounded-xl whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus Semua
                </button>
              )}
            </div>
          </div>

          {/* Mobile Card List: Iuran Kas Siswa */}
          <div className="md:hidden">
            {filteredStudents.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-[#64748B]">
                Tidak ada siswa pada filter ini.
              </p>
            ) : (
              <ul className="divide-y divide-[#E2E8F0]">
                {filteredStudents.map((s) => {
                  const agg = studentKasMap.get(s.id) ?? {
                    totalNominal: 0,
                    paymentCount: 0,
                    isLunas: false,
                    lastTrx: null,
                  };
                  return (
                    <li key={s.id} className="p-3.5 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-[#0F172A] truncate">{s.nama}</p>
                          <p className="font-mono text-[11px] text-[#64748B] tabular-nums">
                            NIS {s.nis} · {agg.paymentCount}× pembayaran
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono text-sm font-bold text-[#0F172A] tabular-nums">
                            {agg.totalNominal > 0 ? formatRupiah(agg.totalNominal) : 'Rp0'}
                          </p>
                          <p
                            className={`text-[11px] font-semibold ${
                              agg.isLunas ? 'text-[#15803D]' : 'text-[#B91C1C]'
                            }`}
                          >
                            {agg.isLunas ? 'Lunas' : 'Belum Lunas'}
                          </p>
                        </div>
                      </div>
                      {agg.lastTrx && (
                        <p className="text-xs text-[#64748B] truncate">
                          Terakhir: {formatTanggal(agg.lastTrx.tanggal)} · {agg.lastTrx.deskripsi}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="app-table w-full text-sm">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-left text-xs font-medium text-[#64748B]">
                <tr>
                  {iuranCols.no && <th className="px-4 py-3 w-12 text-center">No</th>}
                  {iuranCols.nis && <th className="px-4 py-3 w-28">NIS</th>}
                  <th className="px-4 py-3">Siswa</th>
                  {iuranCols.dibayar && <th className="px-4 py-3 text-right w-36">Dibayar</th>}
                  {iuranCols.status && <th className="px-4 py-3 w-40">Status</th>}
                  {iuranCols.tglTerakhir && <th className="px-4 py-3 w-44">Tgl Terakhir</th>}
                  {iuranCols.aksi && <th className="px-4 py-3 w-36">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={iuranColCount} className="px-4 py-10 text-center text-sm text-[#64748B]">
                      Tidak ada siswa pada filter ini.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s, idx) => {
                    const agg = studentKasMap.get(s.id) ?? {
                      totalNominal: 0,
                      paymentCount: 0,
                      isLunas: false,
                      lastTrx: null,
                    };

                    return (
                      <tr key={s.id} className="hover:bg-[#F8FAFC]">
                        {iuranCols.no && (
                          <td className="px-4 py-3 text-center font-mono text-xs text-[#64748B] tabular-nums">
                            {idx + 1}
                          </td>
                        )}
                        {iuranCols.nis && (
                          <td className="px-4 py-3 font-mono text-xs text-[#475569] tabular-nums whitespace-nowrap">
                            {s.nis}
                          </td>
                        )}
                        <td className="px-4 py-3">
                          <p className="font-medium text-[#0F172A]">{s.nama}</p>
                        </td>
                        {iuranCols.dibayar && (
                          <td className="px-4 py-3 text-right font-mono text-sm font-medium text-[#0F172A] tabular-nums">
                            {agg.totalNominal > 0 ? formatRupiah(agg.totalNominal) : 'Rp0'}
                          </td>
                        )}
                        {iuranCols.status && (
                          <td className="px-4 py-3 text-sm tabular-nums">
                            <span
                              className={`font-medium ${
                                agg.paymentCount > 0 ? 'text-[#0F172A]' : 'text-[#94A3B8]'
                              }`}
                            >
                              {agg.paymentCount}× pembayaran
                            </span>
                          </td>
                        )}
                        {iuranCols.tglTerakhir && (
                          <td className="px-4 py-3 text-xs text-[#64748B] tabular-nums">
                            {agg.lastTrx ? (
                              <>
                                <p>{formatTanggal(agg.lastTrx.tanggal)}</p>
                                <p className="truncate max-w-[160px]">{agg.lastTrx.deskripsi}</p>
                              </>
                            ) : (
                              '—'
                            )}
                          </td>
                        )}
                        {iuranCols.aksi && (
                          <td className="px-4 py-3 text-xs font-semibold">
                            {agg.isLunas ? (
                              <span className="text-[#15803D]">Lunas</span>
                            ) : (
                              <span className="text-[#B91C1C]">Belum Lunas</span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: ARUS KAS TAMBAHAN */}
      {activeTab === 'arus-kas' && (
        <div className="view-enter bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-[#E2E8F0] bg-gradient-to-r from-[#F0FDFA]/80 to-white flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-[#0F172A]">
                Arus Kas Tambahan · {formatBulanTahun(selectedMonth)}
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Pemasukan berkategori Kelas otomatis dihitung ke dalam tab Iuran Kas Siswa
                {trxThisMonth.length >= 50 ? ` · ${trxThisMonth.length} transaksi` : ''}
              </p>
            </div>
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => openAddTrx('Pengeluaran')}
                className="btn-rose min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Pengeluaran
              </button>
              <button
                type="button"
                onClick={() => openAddTrx('Pemasukan')}
                className="btn-emerald min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Pemasukan
              </button>
              {canDelete && (
                <button
                  type="button"
                  disabled={trxThisMonth.length === 0}
                  onClick={() => setClearConfirmMode('arus-kas')}
                  className="btn-danger col-span-2 sm:col-span-1 min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#E11D48] bg-white border border-[#FECDD3] disabled:opacity-45 rounded-xl whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                  Hapus Semua
                </button>
              )}
            </div>
          </div>

          {trxThisMonth.length === 0 ? (
            <div className="py-14 px-6 text-center text-sm text-[#64748B]">
              Belum ada transaksi pada {formatBulanTahun(selectedMonth)}.
            </div>
          ) : (
            <>
              {/* Mobile Card List: Arus Kas Tambahan */}
              <ul className="md:hidden divide-y divide-[#E2E8F0]">
                {trxThisMonth.map((t) => (
                  <li key={t.id} className="p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-[#0F172A] break-words">
                          {t.deskripsi}
                        </p>
                        <p className="text-xs text-[#64748B] mt-0.5">
                          <span
                            className={`font-semibold ${
                              t.tipe === 'Pemasukan' ? 'text-[#15803D]' : 'text-[#B91C1C]'
                            }`}
                          >
                            {t.tipe}
                          </span>
                          {' · '}
                          {t.kategori}
                          {' · '}
                          <span className="tabular-nums">{formatTanggal(t.tanggal)}</span>
                        </p>
                        {t.siswaNama && (
                          <p className="text-xs text-[#475569] mt-0.5 truncate">
                            Siswa: {t.siswaNama}
                          </p>
                        )}
                      </div>
                      <p
                        className={`font-mono text-sm font-bold tabular-nums whitespace-nowrap shrink-0 ${
                          t.tipe === 'Pemasukan' ? 'text-[#15803D]' : 'text-[#B91C1C]'
                        }`}
                      >
                        {t.tipe === 'Pemasukan' ? '+' : '-'}
                        {formatRupiah(t.nominal)}
                      </p>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openEditTrx(t)}
                        className="btn-secondary min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F766E] bg-[#F0FDFA] border border-[#99F6E4] rounded-xl"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeleteTrxTarget(t)}
                          aria-label={`Hapus transaksi ${t.deskripsi}`}
                          className="btn-danger min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#E11D48] bg-[#FFF1F2] border border-[#FECDD3] rounded-xl"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>

              <div
                className={`hidden md:block overflow-x-auto ${
                  trxThisMonth.length >= 50 ? 'overflow-y-auto max-h-[640px]' : ''
                }`}
              >
                <table className="app-table w-full text-sm">
                  <thead
                    className={`bg-[#F8FAFC] border-b border-[#E2E8F0] text-left text-xs font-medium text-[#64748B] ${
                      trxThisMonth.length >= 50 ? 'sticky top-0 z-10' : ''
                    }`}
                  >
                    <tr>
                      {arusCols.tanggal && <th className="px-4 py-3 w-36">Tanggal</th>}
                      {arusCols.tipe && <th className="px-4 py-3 w-28">Tipe</th>}
                      {arusCols.kategori && <th className="px-4 py-3 w-40">Kategori</th>}
                      {arusCols.keterangan && <th className="px-4 py-3">Keterangan</th>}
                      {arusCols.nominal && <th className="px-4 py-3 text-right w-40">Nominal</th>}
                      {arusCols.aksi && <th className="px-4 py-3 text-right w-24">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {trxThisMonth.map((t) => (
                      <tr key={t.id} className="hover:bg-[#F8FAFC]">
                        {arusCols.tanggal && (
                          <td className="px-4 py-3 text-xs text-[#475569] tabular-nums whitespace-nowrap">
                            {formatTanggal(t.tanggal)}
                          </td>
                        )}
                        {arusCols.tipe && (
                          <td
                            className={`px-4 py-3 text-xs font-semibold whitespace-nowrap ${
                              t.tipe === 'Pemasukan' ? 'text-[#15803D]' : 'text-[#B91C1C]'
                            }`}
                          >
                            {t.tipe}
                          </td>
                        )}
                        {arusCols.kategori && (
                          <td className="px-4 py-3 text-xs text-[#475569]">
                            {t.kategori}
                          </td>
                        )}
                        {arusCols.keterangan && (
                          <td className="px-4 py-3">
                            <p className="font-medium text-[#0F172A]">{t.deskripsi}</p>
                            {t.siswaNama && (
                              <p className="text-xs text-[#64748B]">{t.siswaNama}</p>
                            )}
                          </td>
                        )}
                        {arusCols.nominal && (
                          <td
                            className={`px-4 py-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                              t.tipe === 'Pemasukan' ? 'text-[#15803D]' : 'text-[#B91C1C]'
                            }`}
                          >
                            {t.tipe === 'Pemasukan' ? '+' : '-'}
                            {formatRupiah(t.nominal)}
                          </td>
                        )}
                        {arusCols.aksi && (
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditTrx(t)}
                                aria-label={`Edit transaksi ${t.deskripsi}`}
                                className="btn-icon p-1.5 text-[#0D9488] hover:bg-[#F0FDFA] rounded-lg"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTrxTarget(t)}
                                  aria-label={`Hapus transaksi ${t.deskripsi}`}
                                  className="btn-icon p-1.5 text-[#64748B] hover:text-[#E11D48] hover:bg-[#FFF1F2] rounded-lg"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 3: LAPORAN BULANAN (PRINT-READY) */}
      {activeTab === 'laporan' && (
        <div className="view-enter bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm print-reset">
          {/* Kop Laporan */}
          <div className="pb-5 border-b border-[#0F172A]/20 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#64748B]">
                {kelas.namaSekolah || 'Sekolah'} · Kelas {kelas.namaKelas}
              </p>
              <h2 className="mt-1 text-2xl font-bold text-[#0F172A] tracking-tight">
                Laporan Kas Kelas — {formatBulanTahun(selectedMonth)}
              </h2>
              <p className="mt-1 text-sm text-[#475569]">
                Tahun Ajaran {kelas.tahunAjaran} · Semester {kelas.semester} · Wali Kelas: {kelas.namaWaliKelas}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs text-[#64748B]">Saldo Akhir Bulan</p>
              <p className="font-mono text-2xl font-bold text-[#0F5C4D] tabular-nums">
                {formatRupiah(ledger.saldoAkhir)}
              </p>
            </div>
          </div>

          {/* Ringkasan Arus Kas */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A] mb-3">Rekapitulasi Keuangan</h3>
              <dl className="divide-y divide-[#F1F5F9] border border-[#E2E8F0] rounded-lg text-sm">
                <div className="px-4 py-2.5 flex justify-between">
                  <dt className="text-[#475569]">Saldo Awal Bulan</dt>
                  <dd className="font-mono tabular-nums font-medium">{formatRupiah(ledger.saldoAwal)}</dd>
                </div>
                <div className="px-4 py-2.5 flex justify-between">
                  <dt className="text-[#475569]">Pemasukan Iuran Siswa (Kelas)</dt>
                  <dd className="font-mono tabular-nums text-[#15803D] font-medium">
                    +{formatRupiah(ledger.iuranMasuk)}
                  </dd>
                </div>
                <div className="px-4 py-2.5 flex justify-between">
                  <dt className="text-[#475569]">Pemasukan Lainnya</dt>
                  <dd className="font-mono tabular-nums text-[#15803D] font-medium">
                    +{formatRupiah(ledger.pemasukanLain)}
                  </dd>
                </div>
                <div className="px-4 py-2.5 flex justify-between">
                  <dt className="text-[#475569]">Total Pengeluaran</dt>
                  <dd className="font-mono tabular-nums text-[#B91C1C] font-medium">
                    -{formatRupiah(ledger.pengeluaran)}
                  </dd>
                </div>
                <div className="px-4 py-3 flex justify-between bg-[#F8FAFC] font-semibold">
                  <dt className="text-[#0F172A]">Saldo Akhir</dt>
                  <dd className="font-mono tabular-nums text-[#0F172A]">{formatRupiah(ledger.saldoAkhir)}</dd>
                </div>
              </dl>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#0F172A] mb-3">Statistik Pembayaran Siswa</h3>
              <dl className="divide-y divide-[#F1F5F9] border border-[#E2E8F0] rounded-lg text-sm">
                <div className="px-4 py-2.5 flex justify-between">
                  <dt className="text-[#475569]">Jumlah Siswa Aktif</dt>
                  <dd className="font-mono tabular-nums font-medium">{activeStudents.length} siswa</dd>
                </div>
                <div className="px-4 py-2.5 flex justify-between">
                  <dt className="text-[#475569]">Target Iuran ({formatRupiah(kelas.iuranKasBulanan)}/siswa)</dt>
                  <dd className="font-mono tabular-nums font-medium">{formatRupiah(ledger.targetIuran)}</dd>
                </div>
                <div className="px-4 py-2.5 flex justify-between">
                  <dt className="text-[#475569]">Sudah Lunas</dt>
                  <dd className="font-mono tabular-nums text-[#15803D] font-medium">
                    {ledger.lunasCount} siswa
                  </dd>
                </div>
                <div className="px-4 py-2.5 flex justify-between">
                  <dt className="text-[#475569]">Belum Lunas</dt>
                  <dd className="font-mono tabular-nums text-[#B91C1C] font-medium">
                    {ledger.belumCount} siswa
                  </dd>
                </div>
                <div className="px-4 py-3 flex justify-between bg-[#F8FAFC] font-semibold">
                  <dt className="text-[#0F172A]">Total Tunggakan Bulan Ini</dt>
                  <dd className="font-mono tabular-nums text-[#B91C1C]">{formatRupiah(ledger.tunggakan)}</dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Rincian Siswa */}
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A] mb-3">
              Rincian Pembayaran Siswa ({formatBulanTahun(selectedMonth)})
            </h3>
            <div className="overflow-x-auto border border-[#E2E8F0] rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-left text-xs font-medium text-[#64748B]">
                  <tr>
                    <th className="px-4 py-2.5 w-10 text-center">No</th>
                    <th className="px-4 py-2.5 w-24">NIS</th>
                    <th className="px-4 py-2.5">Nama Siswa</th>
                    <th className="px-4 py-2.5 w-36">Status</th>
                    <th className="px-4 py-2.5 text-right">Dibayar</th>
                    <th className="px-4 py-2.5 text-right">Sisa</th>
                    <th className="px-4 py-2.5 w-32">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {activeStudents.map((s, idx) => {
                    const agg = studentKasMap.get(s.id) ?? {
                      totalNominal: 0,
                      paymentCount: 0,
                      isLunas: false,
                      lastTrx: null,
                    };
                    const sisa = Math.max(0, kelas.iuranKasBulanan - agg.totalNominal);
                    return (
                      <tr key={s.id}>
                        <td className="px-4 py-2 text-center font-mono text-xs text-[#64748B] tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-2 font-mono text-xs text-[#475569] tabular-nums">
                          {s.nis}
                        </td>
                        <td className="px-4 py-2 font-medium text-[#0F172A]">{s.nama}</td>
                        <td className="px-4 py-2 text-xs text-[#475569] tabular-nums">
                          {agg.paymentCount}× pembayaran
                        </td>
                        <td className="px-4 py-2 text-right font-mono tabular-nums">
                          {formatRupiah(agg.totalNominal)}
                        </td>
                        <td className="px-4 py-2 text-right font-mono tabular-nums text-[#64748B]">
                          {sisa > 0 ? formatRupiah(sisa) : '—'}
                        </td>
                        <td className="px-4 py-2 text-xs font-semibold">
                          {agg.isLunas ? (
                            <span className="text-[#15803D]">Lunas</span>
                          ) : (
                            <span className="text-[#B91C1C]">Belum Lunas</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Rincian Pengeluaran / Pemasukan Lain */}
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A] mb-3">
              Rincian Pengeluaran &amp; Pemasukan Lain
            </h3>
            {otherTrxThisMonth.length === 0 ? (
              <p className="text-sm text-[#64748B]">
                Tidak ada pengeluaran atau pemasukan di luar kategori Kelas pada bulan ini.
              </p>
            ) : (
              <div className="overflow-x-auto border border-[#E2E8F0] rounded-lg">
                <table className="w-full text-sm">
                  <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-left text-xs font-medium text-[#64748B]">
                    <tr>
                      <th className="px-4 py-2.5 w-32">Tanggal</th>
                      <th className="px-4 py-2.5 w-28">Tipe</th>
                      <th className="px-4 py-2.5 w-40">Kategori</th>
                      <th className="px-4 py-2.5">Keterangan</th>
                      <th className="px-4 py-2.5 text-right w-36">Nominal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {otherTrxThisMonth.map((t) => (
                      <tr key={t.id}>
                        <td className="px-4 py-2 text-xs text-[#475569] tabular-nums">
                          {formatTanggal(t.tanggal)}
                        </td>
                        <td
                          className={`px-4 py-2 text-xs font-semibold ${
                            t.tipe === 'Pemasukan' ? 'text-[#15803D]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {t.tipe}
                        </td>
                        <td className="px-4 py-2 text-xs text-[#475569]">{t.kategori}</td>
                        <td className="px-4 py-2 text-[#0F172A]">
                          {t.deskripsi}
                          {t.siswaNama && (
                            <span className="ml-1.5 text-xs text-[#64748B]">
                              ({t.siswaNama})
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2 text-right font-mono font-medium tabular-nums">
                          {formatRupiah(t.nominal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Signature Block */}
          <div className="pt-8 flex justify-end">
            <div className="text-center min-w-[220px]">
              <p className="text-xs text-[#64748B]">Wali Kelas {kelas.namaKelas},</p>
              <div className="h-14" />
              <p className="text-sm font-semibold text-[#0F172A] border-t border-[#CBD5E1] pt-2">
                {kelas.namaWaliKelas}
              </p>
              {kelas.nipWaliKelas && (
                <p className="text-xs font-mono text-[#64748B] mt-0.5 tabular-nums">
                  NIP. {kelas.nipWaliKelas}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah/Edit Transaksi Arus Kas */}
      <Modal
        open={trxModalOpen}
        onClose={() => setTrxModalOpen(false)}
        title={editingTrx ? 'Edit Transaksi Kas' : `Catat ${trxTipe} Kas`}
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setTrxModalOpen(false)}
              className="btn-secondary px-4 py-2 text-sm font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-xl"
            >
              Batal
            </button>
            <button
              type="submit"
              form="form-transaksi"
              className={`px-4 py-2 text-sm font-semibold rounded-xl ${
                trxTipe === 'Pemasukan' ? 'btn-emerald' : 'btn-rose'
              }`}
            >
              Simpan
            </button>
          </>
        }
      >
        <form id="form-transaksi" onSubmit={handleSubmitTrx} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 bg-[#F1F5F9] rounded-lg">
            {(['Pengeluaran', 'Pemasukan'] as const).map((tipe) => (
              <button
                key={tipe}
                type="button"
                onClick={() => {
                  setTrxTipe(tipe);
                  setTrxKategori(
                    tipe === 'Pengeluaran' ? KATEGORI_PENGELUARAN[0] : KATEGORI_PEMASUKAN[0]
                  );
                  if (tipe === 'Pemasukan' && !trxSiswaId) {
                    setTrxSiswaId(activeStudents[0]?.id ?? '');
                  }
                }}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                  trxTipe === tipe
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {tipe}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Tanggal</label>
              <input
                type="date"
                required
                value={trxTanggal}
                onChange={(e) => setTrxTanggal(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Nominal (Rp)</label>
              <input
                type="number"
                min={100}
                required
                value={trxNominal || ''}
                onChange={(e) => setTrxNominal(Number(e.target.value))}
                placeholder="25000"
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg font-mono tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Kategori</label>
            <select
              value={trxKategori}
              onChange={(e) => {
                const nextKat = e.target.value;
                setTrxKategori(nextKat);
                if (trxTipe === 'Pemasukan' && nextKat === 'Kelas' && !trxSiswaId) {
                  setTrxSiswaId(activeStudents[0]?.id ?? '');
                }
              }}
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
            >
              {(trxTipe === 'Pengeluaran' ? KATEGORI_PENGELUARAN : KATEGORI_PEMASUKAN).map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
          {trxTipe === 'Pemasukan' && trxKategori === 'Kelas' && (
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Pilih Siswa *
              </label>
              <select
                required
                value={trxSiswaId}
                onChange={(e) => setTrxSiswaId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
              >
                {activeStudents.length === 0 ? (
                  <option value="">Belum ada siswa aktif</option>
                ) : (
                  activeStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama} ({s.nis})
                    </option>
                  ))
                )}
              </select>
            </div>
          )}
          {!(trxTipe === 'Pemasukan' && trxKategori === 'Kelas') && (
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Keterangan *</label>
              <textarea
                rows={2}
                required
                placeholder="Contoh: Beli spidol papan tulis dan tinta isi ulang"
                value={trxDeskripsi}
                onChange={(e) => setTrxDeskripsi(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTrxTarget)}
        onClose={() => setDeleteTrxTarget(null)}
        onConfirm={() => deleteTrxTarget && onDeleteTransaksi(deleteTrxTarget.id)}
        title="Hapus Transaksi Kas?"
        message={`Catatan "${deleteTrxTarget?.deskripsi ?? ''}" sebesar ${formatRupiah(deleteTrxTarget?.nominal ?? 0)} akan dihapus dari laporan kas.`}
      />

      <ConfirmDialog
        open={Boolean(clearConfirmMode)}
        onClose={() => setClearConfirmMode(null)}
        onConfirm={() => {
          if (clearConfirmMode === 'iuran') onClearPembayaranBulan(selectedMonth);
          if (clearConfirmMode === 'arus-kas') onClearTransaksiBulan(selectedMonth);
          if (clearConfirmMode === 'all') onClearAllKasBulan(selectedMonth);
        }}
        title={
          clearConfirmMode === 'iuran'
            ? `Hapus Semua Iuran Kas ${formatBulanTahun(selectedMonth)}?`
            : clearConfirmMode === 'arus-kas'
              ? `Hapus Semua Arus Kas Tambahan ${formatBulanTahun(selectedMonth)}?`
              : `Hapus Semua Data Kas ${formatBulanTahun(selectedMonth)}?`
        }
        message={
          clearConfirmMode === 'iuran'
            ? `Seluruh ${kelasIncomeThisMonth.length} transaksi pemasukan berkategori Kelas pada bulan ${formatBulanTahun(selectedMonth)} akan dihapus.`
            : clearConfirmMode === 'arus-kas'
              ? `Seluruh ${trxThisMonth.length} transaksi pemasukan dan pengeluaran pada bulan ${formatBulanTahun(selectedMonth)} akan dihapus.`
              : `Seluruh ${trxThisMonth.length} data transaksi kas pada bulan ${formatBulanTahun(selectedMonth)} akan dihapus.`
        }
        confirmLabel="Ya, Hapus Semua"
      />
    </div>
  );
}
