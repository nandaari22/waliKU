import { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
} from 'recharts';
import {
  ArrowRight,
  Paperclip,
  Users,
  GraduationCap,
  Wallet,
  ClipboardX,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import {
  AbsensiRecord,
  AppearanceSettings,
  Kelas,
  MataPelajaran,
  MenuKey,
  NilaiSiswa,
  PembayaranKas,
  Siswa,
  TransaksiKas,
} from '../types/models';
import { DEFAULT_APPEARANCE, getBarRadius } from '../lib/appearance';
import {
  computeNilaiAkhir,
  formatBulanTahun,
  formatRupiah,
  formatTanggalPendek,
  getCurrentMonthKey,
  shiftMonthKey,
} from '../lib/format';

interface DashboardViewProps {
  kelas: Kelas;
  siswaList: Siswa[];
  mapelList: MataPelajaran[];
  nilaiList: NilaiSiswa[];
  pembayaranKasList: PembayaranKas[];
  transaksiKasList: TransaksiKas[];
  absensiList: AbsensiRecord[];
  onNavigate: (menu: MenuKey) => void;
  onPreviewDocument: (record: AbsensiRecord) => void;
  appearance?: AppearanceSettings;
}

export function DashboardView({
  kelas,
  siswaList,
  mapelList,
  nilaiList,
  transaksiKasList,
  absensiList,
  onNavigate,
  onPreviewDocument,
  appearance = DEFAULT_APPEARANCE,
}: DashboardViewProps) {
  const currentMonth = getCurrentMonthKey();
  const barRadius = getBarRadius(appearance.barCornerStyle);
  const hBarRadius = getBarRadius(appearance.barCornerStyle, true);

  const activeStudents = useMemo(
    () => siswaList.filter((s) => s.status === 'Aktif'),
    [siswaList]
  );

  const studentMap = useMemo(() => {
    const map = new Map<string, Siswa>();
    siswaList.forEach((s) => map.set(s.id, s));
    return map;
  }, [siswaList]);

  // Average class grade across all recorded student-subject grades
  const gradeStats = useMemo(() => {
    const studentAvgs: Array<{ siswa: Siswa; avg: number }> = [];
    const allScores: number[] = [];

    activeStudents.forEach((s) => {
      const sGrades = nilaiList.filter((n) => n.siswaId === s.id);
      const finals = sGrades
        .map((n) => computeNilaiAkhir(n))
        .filter((v): v is number => v !== null);
      if (finals.length > 0) {
        const avg = finals.reduce((a, b) => a + b, 0) / finals.length;
        studentAvgs.push({ siswa: s, avg: Math.round(avg * 10) / 10 });
        allScores.push(...finals);
      }
    });

    const classAvg =
      allScores.length > 0
        ? Math.round((allScores.reduce((a, b) => a + b, 0) / allScores.length) * 10) / 10
        : null;
    const belowKkmCount = studentAvgs.filter((item) => item.avg < kelas.kkmDefault).length;

    return { classAvg, belowKkmCount, studentAvgs, totalMapel: mapelList.length };
  }, [activeStudents, nilaiList, kelas.kkmDefault, mapelList.length]);

  // Cash summary (cumulative balance + current month collection from Arus Kas Tambahan)
  const kasStats = useMemo(() => {
    const totalPemasukanAll = transaksiKasList
      .filter((t) => t.tipe === 'Pemasukan')
      .reduce((sum, t) => sum + t.nominal, 0);
    const totalPengeluaranAll = transaksiKasList
      .filter((t) => t.tipe === 'Pengeluaran')
      .reduce((sum, t) => sum + t.nominal, 0);
    const saldoAkhir = totalPemasukanAll - totalPengeluaranAll;

    const paidByStudent = new Map<string, number>();
    let terkumpulBulanIni = 0;
    let pemasukanBulanIni = 0;
    let pengeluaranBulanIni = 0;
    transaksiKasList.forEach((t) => {
      if (t.bulan === currentMonth) {
        if (t.tipe === 'Pemasukan') {
          pemasukanBulanIni += t.nominal;
          if (t.kategori === 'Kelas' && t.siswaId) {
            paidByStudent.set(t.siswaId, (paidByStudent.get(t.siswaId) ?? 0) + t.nominal);
            terkumpulBulanIni += t.nominal;
          }
        } else {
          pengeluaranBulanIni += t.nominal;
        }
      }
    });

    const targetBulanIni = activeStudents.length * kelas.iuranKasBulanan;
    const lunasCount = activeStudents.filter(
      (s) => kelas.iuranKasBulanan > 0 && (paidByStudent.get(s.id) ?? 0) >= kelas.iuranKasBulanan
    ).length;

    return {
      saldoAkhir,
      terkumpulBulanIni,
      pemasukanBulanIni,
      pengeluaranBulanIni,
      targetBulanIni,
      lunasCount,
      persenLunas:
        targetBulanIni > 0 ? Math.min(100, Math.round((terkumpulBulanIni / targetBulanIni) * 100)) : 0,
    };
  }, [transaksiKasList, activeStudents, kelas.iuranKasBulanan, currentMonth]);

  // Current month attendance exceptions (Sakit, Izin, Alpha only)
  const absensiBulanIni = useMemo(() => {
    const list = absensiList.filter((a) => a.tanggal.startsWith(currentMonth));
    const sakit = list.filter((a) => a.status === 'Sakit').length;
    const izin = list.filter((a) => a.status === 'Izin').length;
    const alpha = list.filter((a) => a.status === 'Alpha').length;
    const denganBukti = list.filter((a) => Boolean(a.buktiDokumen)).length;
    return { total: list.length, sakit, izin, alpha, denganBukti };
  }, [absensiList, currentMonth]);

  // 6-month trend for attendance exceptions & cash flow
  const monthlyCharts = useMemo(() => {
    const months = [-4, -3, -2, -1, 0].map((offset) => shiftMonthKey(currentMonth, offset));
    let runningBalance = 0;

    // Seed balance before first displayed month
    const firstMonth = months[0];
    transaksiKasList
      .filter((t) => t.bulan < firstMonth)
      .forEach((t) => {
        runningBalance += t.tipe === 'Pemasukan' ? t.nominal : -t.nominal;
      });

    return months.map((mKey) => {
      const mAbs = absensiList.filter((a) => a.tanggal.startsWith(mKey));
      const masuk = transaksiKasList
        .filter((t) => t.bulan === mKey && t.tipe === 'Pemasukan')
        .reduce((s, t) => s + t.nominal, 0);
      const keluar = transaksiKasList
        .filter((t) => t.bulan === mKey && t.tipe === 'Pengeluaran')
        .reduce((s, t) => s + t.nominal, 0);
      runningBalance += masuk - keluar;

      return {
        bulan: formatBulanTahun(mKey, true),
        Sakit: mAbs.filter((a) => a.status === 'Sakit').length,
        Izin: mAbs.filter((a) => a.status === 'Izin').length,
        Alpha: mAbs.filter((a) => a.status === 'Alpha').length,
        Saldo: runningBalance,
        Pemasukan: masuk,
        Pengeluaran: keluar,
      };
    });
  }, [currentMonth, absensiList, transaksiKasList]);

  // Transaksi kas kelas terbaru
  const recentTransaksiKas = useMemo(
    () =>
      [...transaksiKasList]
        .sort((a, b) => {
          const byDate = b.tanggal.localeCompare(a.tanggal);
          if (byDate !== 0) return byDate;
          return (b.createdAt || '').localeCompare(a.createdAt || '');
        })
        .slice(0, 5),
    [transaksiKasList]
  );

  const recentAbsensi = useMemo(
    () =>
      [...absensiList]
        .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
        .slice(0, 6),
    [absensiList]
  );

  const lakiCount = activeStudents.filter((s) => s.jenisKelamin === 'L').length;
  const perempuanCount = activeStudents.filter((s) => s.jenisKelamin === 'P').length;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* KPI Strip — 2-up on phones, 4-up on wide screens */}
      <section
        aria-label="Ringkasan kelas"
        className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4"
      >
        <div className="theme-kpi-card card-lift bg-gradient-to-br from-[#ECFEFF] to-white border border-[#A5F3FC] rounded-2xl p-3.5 sm:p-5 flex items-start justify-between gap-2 sm:gap-3">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-semibold text-[#0E7490] truncate">Siswa Aktif</p>
            <p className="mt-1.5 sm:mt-2 font-mono text-xl sm:text-2xl font-bold text-[#0F172A] tabular-nums">
              {activeStudents.length}
            </p>
            <p className="mt-1 text-[11px] sm:text-xs text-[#475569] tabular-nums truncate">
              {lakiCount} L · {perempuanCount} P
            </p>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#06B6D4] to-[#0891B2] text-white flex items-center justify-center shadow-sm shadow-[#0891B2]/25 shrink-0">
            <Users className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="theme-kpi-card card-lift bg-gradient-to-br from-[#EFF6FF] to-white border border-[#BFDBFE] rounded-2xl p-3.5 sm:p-5 flex items-start justify-between gap-2 sm:gap-3">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-semibold text-[#1D4ED8] truncate">Rata-rata Nilai</p>
            <p className="mt-1.5 sm:mt-2 font-mono text-xl sm:text-2xl font-bold text-[#0F172A] tabular-nums">
              {gradeStats.classAvg !== null ? gradeStats.classAvg.toFixed(1) : '—'}
            </p>
            <p className="mt-1 text-[11px] sm:text-xs text-[#475569] tabular-nums truncate">
              KKM {kelas.kkmDefault} · {gradeStats.belowKkmCount} &lt; KKM
            </p>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#3B82F6] to-[#2563EB] text-white flex items-center justify-center shadow-sm shadow-[#2563EB]/25 shrink-0">
            <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="theme-kpi-card card-lift bg-gradient-to-br from-[#ECFDF5] to-white border border-[#A7F3D0] rounded-2xl p-3.5 sm:p-5 flex items-start justify-between gap-2 sm:gap-3">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-semibold text-[#047857] truncate">Saldo Kas Kelas</p>
            <p className="mt-1.5 sm:mt-2 font-mono text-base sm:text-2xl font-bold text-[#064E3B] tabular-nums truncate">
              {formatRupiah(kasStats.saldoAkhir)}
            </p>
            <p className="mt-1 text-[11px] sm:text-xs text-[#475569] tabular-nums truncate">
              {kasStats.lunasCount}/{activeStudents.length} lunas
            </p>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#10B981] to-[#059669] text-white flex items-center justify-center shadow-sm shadow-[#059669]/25 shrink-0">
            <Wallet className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="theme-kpi-card card-lift bg-gradient-to-br from-[#FFFBEB] to-white border border-[#FDE68A] rounded-2xl p-3.5 sm:p-5 flex items-start justify-between gap-2 sm:gap-3">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-semibold text-[#B45309] truncate">
              Absensi · {formatBulanTahun(currentMonth, true)}
            </p>
            <p className="mt-1.5 sm:mt-2 font-mono text-xl sm:text-2xl font-bold text-[#0F172A] tabular-nums">
              {absensiBulanIni.total}
            </p>
            <p className="mt-1 text-[11px] sm:text-xs text-[#475569] tabular-nums truncate">
              S:{absensiBulanIni.sakit} · I:{absensiBulanIni.izin} · A:{absensiBulanIni.alpha}
            </p>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-white flex items-center justify-center shadow-sm shadow-[#D97706]/25 shrink-0">
            <ClipboardX className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6 items-stretch">
        <div className="card-lift bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-4 mb-4 sm:mb-5">
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-[#0F172A]">
                Tren Ketidakhadiran (Sakit, Izin, Alpha)
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Akumulasi kasus ketidakhadiran 5 bulan terakhir
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('absensi')}
              className="btn-link-arrow min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#B45309] bg-[#FFFBEB] hover:bg-[#FEF3C7] whitespace-nowrap shrink-0"
            >
              Lihat absensi
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-[210px] sm:h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {appearance.attendanceChartType === 'line' ? (
                <LineChart data={monthlyCharts} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                  {appearance.showChartGrid && (
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  )}
                  <XAxis
                    dataKey="bulan"
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#CBD5E1',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Line type="monotone" dataKey="Sakit" stroke="#D97706" strokeWidth={2.5} dot={{ r: 3.5 }} />
                  <Line type="monotone" dataKey="Izin" stroke={appearance.secondaryColor} strokeWidth={2.5} dot={{ r: 3.5 }} />
                  <Line type="monotone" dataKey="Alpha" stroke="#DC2626" strokeWidth={2.5} dot={{ r: 3.5 }} />
                </LineChart>
              ) : appearance.attendanceChartType === 'area' ? (
                <AreaChart data={monthlyCharts} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                  {appearance.showChartGrid && (
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  )}
                  <XAxis
                    dataKey="bulan"
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#CBD5E1',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Area type="monotone" dataKey="Sakit" stroke="#D97706" fill="#D97706" fillOpacity={0.18} />
                  <Area type="monotone" dataKey="Izin" stroke={appearance.secondaryColor} fill={appearance.secondaryColor} fillOpacity={0.18} />
                  <Area type="monotone" dataKey="Alpha" stroke="#DC2626" fill="#DC2626" fillOpacity={0.18} />
                </AreaChart>
              ) : appearance.attendanceChartType === 'horizontal-bar' ? (
                <BarChart data={monthlyCharts} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 0 }}>
                  {appearance.showChartGrid && (
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  )}
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="bulan"
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={56}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#CBD5E1',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="Sakit" fill="#D97706" radius={hBarRadius} maxBarSize={14} />
                  <Bar dataKey="Izin" fill={appearance.secondaryColor} radius={hBarRadius} maxBarSize={14} />
                  <Bar dataKey="Alpha" fill="#DC2626" radius={hBarRadius} maxBarSize={14} />
                </BarChart>
              ) : (
                <BarChart data={monthlyCharts} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                  {appearance.showChartGrid && (
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  )}
                  <XAxis
                    dataKey="bulan"
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#CBD5E1',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="Sakit" fill="#D97706" radius={barRadius} maxBarSize={26} />
                  <Bar dataKey="Izin" fill={appearance.secondaryColor} radius={barRadius} maxBarSize={26} />
                  <Bar dataKey="Alpha" fill="#DC2626" radius={barRadius} maxBarSize={26} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#475569]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#D97706]" />
              Sakit
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-sm"
                style={{ backgroundColor: appearance.secondaryColor }}
              />
              Izin
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#DC2626]" />
              Alpha
            </span>
          </div>
        </div>

        <div className="card-lift bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-4 mb-4 sm:mb-5">
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-[#0F172A]">
                Perkembangan Saldo Kas Kelas
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Akumulasi iuran &amp; transaksi 5 bulan terakhir
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('khas-kelas')}
              className="btn-link-arrow min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#047857] bg-[#ECFDF5] hover:bg-[#D1FAE5] whitespace-nowrap shrink-0"
            >
              Buka kas kelas
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-[210px] sm:h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {appearance.cashChartType === 'line' ? (
                <LineChart data={monthlyCharts} margin={{ top: 4, right: 8, left: 4, bottom: 0 }}>
                  {appearance.showChartGrid && (
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  )}
                  <XAxis
                    dataKey="bulan"
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(val: number) => `${Math.round(val / 1000)}rb`}
                  />
                  <Tooltip
                    formatter={(value) => [formatRupiah(Number(value ?? 0)), 'Saldo Kas']}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#CBD5E1',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="Saldo"
                    stroke={appearance.primaryColor}
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              ) : appearance.cashChartType === 'bar' ? (
                <BarChart data={monthlyCharts} margin={{ top: 4, right: 8, left: 4, bottom: 0 }}>
                  {appearance.showChartGrid && (
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  )}
                  <XAxis
                    dataKey="bulan"
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(val: number) => `${Math.round(val / 1000)}rb`}
                  />
                  <Tooltip
                    formatter={(value) => [formatRupiah(Number(value ?? 0)), 'Saldo Kas']}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#CBD5E1',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="Saldo"
                    fill={appearance.primaryColor}
                    radius={barRadius}
                    maxBarSize={38}
                  />
                </BarChart>
              ) : (
                <AreaChart data={monthlyCharts} margin={{ top: 4, right: 8, left: 4, bottom: 0 }}>
                  <defs>
                    <linearGradient id="kasSaldoGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={appearance.primaryColor} stopOpacity={0.28} />
                      <stop offset="95%" stopColor={appearance.primaryColor} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  {appearance.showChartGrid && (
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  )}
                  <XAxis
                    dataKey="bulan"
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(val: number) => `${Math.round(val / 1000)}rb`}
                  />
                  <Tooltip
                    formatter={(value) => [formatRupiah(Number(value ?? 0)), 'Saldo Kas']}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#CBD5E1',
                      borderRadius: '10px',
                      fontSize: '12px',
                      boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="Saldo"
                    stroke={appearance.primaryColor}
                    strokeWidth={2.5}
                    fill="url(#kasSaldoGrad)"
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-[#64748B] tabular-nums">
            <span>
              Terkumpul bulan ini: <strong className="text-[#0F172A]">{formatRupiah(kasStats.terkumpulBulanIni)}</strong>
            </span>
            <span>{kasStats.persenLunas}% dari target</span>
          </div>
        </div>
      </section>

      {/* Bottom Split: Kas Kelas & Absensi Terbaru */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6 items-stretch">
        {/* Kas Kelas */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl flex flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E2E8F0] bg-gradient-to-r from-[#ECFDF5]/80 to-white">
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-[#0F172A]">Kas Kelas</h2>
              <p className="text-xs text-[#64748B] mt-0.5 truncate">
                Ringkasan kas {formatBulanTahun(currentMonth, true)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('khas-kelas')}
              className="btn-link-arrow min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#047857] bg-[#ECFDF5] hover:bg-[#D1FAE5] whitespace-nowrap shrink-0"
            >
              Buka kas kelas
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="px-4 sm:px-5 py-3.5 border-b border-[#F1F5F9] bg-[#F8FAFC]/70 space-y-3">
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#64748B] truncate">Masuk</p>
                <p className="mt-0.5 font-mono text-xs sm:text-sm font-bold text-[#059669] tabular-nums truncate">
                  +{formatRupiah(kasStats.pemasukanBulanIni)}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#64748B] truncate">Keluar</p>
                <p className="mt-0.5 font-mono text-xs sm:text-sm font-bold text-[#E11D48] tabular-nums truncate">
                  -{formatRupiah(kasStats.pengeluaranBulanIni)}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#64748B] truncate">Lunas</p>
                <p className="mt-0.5 font-mono text-xs sm:text-sm font-bold text-[#0F172A] tabular-nums truncate">
                  {kasStats.lunasCount}/{activeStudents.length}{' '}
                  <span className="text-[11px] font-semibold text-[#059669]">
                    ({kasStats.persenLunas}%)
                  </span>
                </p>
              </div>
            </div>
            <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${kasStats.persenLunas}%`,
                  backgroundColor: appearance.primaryColor,
                }}
              />
            </div>
          </div>

          {recentTransaksiKas.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#64748B]">
              Belum ada transaksi kas kelas yang tercatat.
            </div>
          ) : (
            <ul className="divide-y divide-[#F1F5F9]">
              {recentTransaksiKas.map((trx) => {
                const isMasuk = trx.tipe === 'Pemasukan';
                return (
                  <li
                    key={trx.id}
                    className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-[#F8FAFC] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isMasuk
                            ? 'bg-[#ECFDF5] text-[#059669]'
                            : 'bg-[#FFF1F2] text-[#E11D48]'
                        }`}
                      >
                        {isMasuk ? (
                          <ArrowDownRight className="w-4 h-4" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#0F172A] truncate">
                          {trx.deskripsi || trx.siswaNama || trx.kategori}
                        </p>
                        <p className="text-xs text-[#64748B] mt-0.5 truncate">
                          <span className="font-medium text-[#475569]">{trx.kategori}</span>
                          {trx.siswaNama && (
                            <>
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <span>{trx.siswaNama}</span>
                            </>
                          )}
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="tabular-nums">{formatTanggalPendek(trx.tanggal)}</span>
                        </p>
                      </div>
                    </div>
                    <span
                      className={`font-mono text-xs sm:text-sm font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                        isMasuk ? 'text-[#059669]' : 'text-[#E11D48]'
                      }`}
                    >
                      {isMasuk ? '+' : '-'}
                      {formatRupiah(trx.nominal)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Catatan Ketidakhadiran Terbaru */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2E8F0] bg-gradient-to-r from-[#FFFBEB]/80 to-white">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">Ketidakhadiran Terbaru</h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Hanya menampilkan catatan Sakit, Izin, dan Alpha beserta bukti dokumen
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('absensi')}
              className="btn-link-arrow inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#B45309] bg-[#FEF3C7] hover:bg-[#FDE68A] whitespace-nowrap shrink-0"
            >
              Catat baru
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentAbsensi.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#64748B]">
              Belum ada catatan ketidakhadiran (Sakit, Izin, atau Alpha).
            </div>
          ) : (
            <ul className="divide-y divide-[#F1F5F9]">
              {recentAbsensi.map((record) => {
                const siswa = studentMap.get(record.siswaId);
                const statusTextClass =
                  record.status === 'Sakit'
                    ? 'text-[#B45309]'
                    : record.status === 'Izin'
                      ? 'text-[#1D4ED8]'
                      : 'text-[#B91C1C]';
                return (
                  <li
                    key={record.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F8FAFC] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F172A] truncate">
                        {siswa?.nama ?? 'Siswa tidak ditemukan'}
                      </p>
                      <p className="text-xs text-[#64748B] mt-0.5 truncate">
                        <span className={`font-semibold ${statusTextClass}`}>{record.status}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatTanggalPendek(record.tanggal)}</span>
                        {record.keterangan && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{record.keterangan}</span>
                          </>
                        )}
                      </p>
                    </div>
                    {record.buktiDokumen ? (
                      <button
                        type="button"
                        onClick={() => onPreviewDocument(record)}
                        className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#0F766E] bg-[#CCFBF1]/70 border border-[#99F6E4] hover:bg-[#99F6E4]/70 rounded-lg whitespace-nowrap shrink-0"
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                        Bukti
                      </button>
                    ) : (
                      <span className="text-xs text-[#94A3B8] whitespace-nowrap shrink-0">
                        Tanpa bukti
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
