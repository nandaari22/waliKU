<?php
/**
 * Menu: Dashboard (/pages/dashboard.php)
 */
if (!defined('WALIKU_APP')) {
    header('Location: ../index.php?menu=dashboard');
    exit;
}
$kelasId = $activeKelas['id'] ?? '';
$bulanIni = date('Y-m');

$stmtSiswa = $pdo->prepare('SELECT * FROM siswa WHERE kelas_id = ? ORDER BY nama ASC');
$stmtSiswa->execute([$kelasId]);
$siswaList = $stmtSiswa->fetchAll();

$aktifSiswa = array_values(array_filter($siswaList, fn($s) => ($s['status'] ?? 'Aktif') === 'Aktif'));
$lakiCount = count(array_filter($aktifSiswa, fn($s) => ($s['jenis_kelamin'] ?? 'L') === 'L'));
$perempuanCount = count(array_filter($aktifSiswa, fn($s) => ($s['jenis_kelamin'] ?? 'L') === 'P'));

$stmtKas = $pdo->prepare('SELECT * FROM transaksi_kas WHERE kelas_id = ? ORDER BY tanggal DESC, created_at DESC');
$stmtKas->execute([$kelasId]);
$kasList = $stmtKas->fetchAll();

$totalMasuk = 0;
$totalKeluar = 0;
$paidByStudent = [];
$monthlySeries = [];

for ($i = 5; $i >= 0; $i--) {
    $ym = date('Y-m', strtotime("-{$i} months"));
    $monthlySeries[$ym] = ['masuk' => 0, 'keluar' => 0];
}

foreach ($kasList as $trx) {
    $nom = (int)($trx['nominal'] ?? 0);
    $b = (string)($trx['bulan'] ?? '');
    if ($trx['tipe'] === 'Pemasukan') {
        $totalMasuk += $nom;
        if (isset($monthlySeries[$b])) $monthlySeries[$b]['masuk'] += $nom;
        if ($b === $bulanIni && ($trx['kategori'] ?? '') === 'Kelas' && !empty($trx['siswa_id'])) {
            $sid = (string)$trx['siswa_id'];
            $paidByStudent[$sid] = ($paidByStudent[$sid] ?? 0) + $nom;
        }
    } else {
        $totalKeluar += $nom;
        if (isset($monthlySeries[$b])) $monthlySeries[$b]['keluar'] += $nom;
    }
}

$saldoKas = $totalMasuk - $totalKeluar;
$iuranTarget = (int)($activeKelas['iuran_kas_bulanan'] ?? 25000);
$lunasCount = 0;
$tunggakanList = [];

foreach ($aktifSiswa as $s) {
    $paid = $paidByStudent[$s['id']] ?? 0;
    if ($iuranTarget > 0 && $paid >= $iuranTarget) {
        $lunasCount++;
    } else {
        $tunggakanList[] = [
            'siswa' => $s,
            'paid' => $paid,
            'kurang' => max(0, $iuranTarget - $paid),
        ];
    }
}

$stmtAbs = $pdo->prepare('SELECT a.*, s.nama AS siswa_nama, s.nis AS siswa_nis FROM absensi a LEFT JOIN siswa s ON s.id = a.siswa_id WHERE a.kelas_id = ? ORDER BY a.tanggal DESC, a.created_at DESC');
$stmtAbs->execute([$kelasId]);
$absList = $stmtAbs->fetchAll();

$absCounts = ['Sakit' => 0, 'Izin' => 0, 'Alpha' => 0];
$absPerSiswa = [];
foreach ($absList as $a) {
    $st = (string)($a['status'] ?? 'Sakit');
    if (isset($absCounts[$st])) $absCounts[$st]++;
    $sid = (string)$a['siswa_id'];
    if (!isset($absPerSiswa[$sid])) {
        $absPerSiswa[$sid] = ['nama' => $a['siswa_nama'] ?: $sid, 'nis' => $a['siswa_nis'] ?: '-', 'Sakit' => 0, 'Izin' => 0, 'Alpha' => 0, 'total' => 0];
    }
    if (isset($absPerSiswa[$sid][$st])) {
        $absPerSiswa[$sid][$st]++;
        $absPerSiswa[$sid]['total']++;
    }
}
usort($absPerSiswa, fn($a, $b) => $b['total'] <=> $a['total']);
$maxKasChart = 1;
foreach ($monthlySeries as $m) {
    $maxKasChart = max($maxKasChart, $m['masuk'], $m['keluar']);
}
?>

<div class="space-y-5 sm:space-y-6">
  <!-- KPI Cards -->
  <section class="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
    <div class="theme-kpi-card card-lift bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-5 shadow-xs">
      <p class="text-[11px] sm:text-xs font-semibold text-slate-500">Siswa Aktif Kelas</p>
      <p class="text-2xl sm:text-3xl font-bold text-slate-900 mt-1.5 sm:mt-2 tabular-nums"><?= count($aktifSiswa) ?></p>
      <p class="text-[11px] sm:text-xs text-slate-500 mt-1 tabular-nums">L: <?= $lakiCount ?> · P: <?= $perempuanCount ?></p>
    </div>

    <div class="theme-kpi-card card-lift bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-5 shadow-xs">
      <p class="text-[11px] sm:text-xs font-semibold text-slate-500">Saldo Kas Kelas</p>
      <p class="text-lg sm:text-2xl font-bold text-emerald-700 mt-1.5 sm:mt-2 font-mono tabular-nums break-words"><?= e(format_rupiah($saldoKas)) ?></p>
      <p class="text-[11px] sm:text-xs text-slate-500 mt-1 tabular-nums truncate">Masuk <?= e(format_rupiah($totalMasuk)) ?></p>
    </div>

    <div class="theme-kpi-card card-lift bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-5 shadow-xs">
      <p class="text-[11px] sm:text-xs font-semibold text-slate-500">Lunas Kas · <?= e(format_bulan_tahun($bulanIni)) ?></p>
      <p class="text-2xl sm:text-3xl font-bold text-blue-700 mt-1.5 sm:mt-2 tabular-nums"><?= $lunasCount ?> / <?= count($aktifSiswa) ?></p>
      <p class="text-[11px] sm:text-xs text-slate-500 mt-1 tabular-nums">Iuran <?= e(format_rupiah($iuranTarget)) ?> / bln</p>
    </div>

    <div class="theme-kpi-card card-lift bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-5 shadow-xs">
      <p class="text-[11px] sm:text-xs font-semibold text-slate-500">Total Catatan Absensi</p>
      <p class="text-2xl sm:text-3xl font-bold text-amber-700 mt-1.5 sm:mt-2 tabular-nums"><?= count($absList) ?></p>
      <p class="text-[11px] sm:text-xs text-slate-500 mt-1 font-mono tabular-nums">S:<?= $absCounts['Sakit'] ?> I:<?= $absCounts['Izin'] ?> A:<?= $absCounts['Alpha'] ?></p>
    </div>
  </section>

  <!-- Grafik Ringkas Arus Kas & Ketidakhadiran -->
  <section class="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
    <div class="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-sm font-bold text-slate-900">Arus Kas 6 Bulan Terakhir</h2>
          <p class="text-xs text-slate-500">Perbandingan pemasukan dan pengeluaran kas kelas</p>
        </div>
        <a href="index.php?menu=khas-kelas" class="text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap shrink-0">Buka Khas Kelas →</a>
      </div>
      <div class="grid grid-cols-6 gap-1.5 sm:gap-3 items-end h-40 sm:h-44 pt-4 border-b border-slate-200">
        <?php foreach ($monthlySeries as $ym => $vals): ?>
          <?php
            $hIn = (int)round(($vals['masuk'] / $maxKasChart) * 100);
            $hOut = (int)round(($vals['keluar'] / $maxKasChart) * 100);
          ?>
          <div class="flex flex-col items-center h-full justify-end gap-1.5">
            <div class="flex items-end gap-0.5 sm:gap-1 h-28 sm:h-32 w-full justify-center">
              <div class="w-2.5 sm:w-4 bg-emerald-500 rounded-t-md" style="height: <?= max(4, $hIn) ?>%" title="Masuk: <?= e(format_rupiah($vals['masuk'])) ?>"></div>
              <div class="w-2.5 sm:w-4 bg-rose-400 rounded-t-md" style="height: <?= max(4, $hOut) ?>%" title="Keluar: <?= e(format_rupiah($vals['keluar'])) ?>"></div>
            </div>
            <span class="text-[10px] sm:text-[11px] font-mono text-slate-500"><?= e(substr($ym, 2)) ?></span>
          </div>
        <?php endforeach; ?>
      </div>
      <div class="flex items-center gap-4 text-xs text-slate-600">
        <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-emerald-500 inline-block"></span> Pemasukan</span>
        <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-rose-400 inline-block"></span> Pengeluaran</span>
      </div>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
      <div class="flex items-center justify-between">
        <h2 class="text-sm font-bold text-slate-900">Ringkasan Absensi</h2>
        <a href="index.php?menu=absensi" class="text-xs font-semibold text-amber-700 hover:underline whitespace-nowrap shrink-0">Detail →</a>
      </div>
      <div class="space-y-3">
        <?php $totalAbs = max(1, count($absList)); ?>
        <div>
          <div class="flex justify-between text-xs font-semibold mb-1"><span class="text-amber-700">Sakit</span><span class="tabular-nums"><?= $absCounts['Sakit'] ?></span></div>
          <div class="h-2.5 bg-slate-100 rounded-full overflow-hidden"><div class="h-full bg-amber-500" style="width: <?= round(($absCounts['Sakit'] / $totalAbs) * 100) ?>%"></div></div>
        </div>
        <div>
          <div class="flex justify-between text-xs font-semibold mb-1"><span class="text-blue-700">Izin</span><span class="tabular-nums"><?= $absCounts['Izin'] ?></span></div>
          <div class="h-2.5 bg-slate-100 rounded-full overflow-hidden"><div class="h-full bg-blue-500" style="width: <?= round(($absCounts['Izin'] / $totalAbs) * 100) ?>%"></div></div>
        </div>
        <div>
          <div class="flex justify-between text-xs font-semibold mb-1"><span class="text-rose-700">Alpha</span><span class="tabular-nums"><?= $absCounts['Alpha'] ?></span></div>
          <div class="h-2.5 bg-slate-100 rounded-full overflow-hidden"><div class="h-full bg-rose-500" style="width: <?= round(($absCounts['Alpha'] / $totalAbs) * 100) ?>%"></div></div>
        </div>
      </div>
      <div class="pt-3 border-t border-slate-100 space-y-2">
        <p class="text-xs font-semibold text-slate-500">Siswa Perlu Perhatian Absensi</p>
        <?php foreach (array_slice($absPerSiswa, 0, 4) as $item): ?>
          <div class="flex items-center justify-between text-xs">
            <span class="font-medium text-slate-800 truncate"><?= e($item['nama']) ?></span>
            <span class="font-mono text-slate-600 tabular-nums shrink-0">S:<?= $item['Sakit'] ?> I:<?= $item['Izin'] ?> A:<?= $item['Alpha'] ?></span>
          </div>
        <?php endforeach; ?>
        <?php if (empty($absPerSiswa)): ?>
          <p class="text-xs text-slate-400">Belum ada catatan ketidakhadiran.</p>
        <?php endif; ?>
      </div>
    </div>
  </section>

  <!-- Tabel Tunggakan & Absensi Terbaru -->
  <section class="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
    <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div class="p-4 border-b border-slate-200 flex items-center justify-between gap-2">
        <div class="min-w-0">
          <h3 class="text-sm font-bold text-slate-900 truncate">Belum Lunas Kas · <?= e(format_bulan_tahun($bulanIni)) ?></h3>
          <p class="text-xs text-slate-500"><?= count($tunggakanList) ?> siswa belum lunas bulan ini</p>
        </div>
        <a href="index.php?menu=khas-kelas" class="btn-emerald px-3 py-2 min-h-[38px] inline-flex items-center text-xs font-semibold whitespace-nowrap shrink-0">Catat Kas</a>
      </div>

      <!-- Mobile Card List Tunggakan -->
      <div class="md:hidden divide-y divide-slate-100">
        <?php foreach (array_slice($tunggakanList, 0, 8) as $t): ?>
          <div class="p-3.5 flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-sm font-semibold text-slate-900 truncate"><?= e($t['siswa']['nama']) ?></p>
              <p class="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">Dibayar: <?= e(format_rupiah($t['paid'])) ?></p>
            </div>
            <div class="text-right shrink-0">
              <p class="text-[10px] text-slate-500">Kurang</p>
              <p class="text-xs font-mono font-bold text-amber-700 tabular-nums"><?= e(format_rupiah($t['kurang'])) ?></p>
            </div>
          </div>
        <?php endforeach; ?>
        <?php if (empty($tunggakanList)): ?>
          <p class="px-4 py-6 text-center text-xs text-slate-500">Semua siswa aktif sudah lunas kas bulan ini.</p>
        <?php endif; ?>
      </div>

      <div class="hidden md:block overflow-x-auto">
        <table class="waliku-table app-table w-full text-xs">
          <thead class="bg-slate-50 text-left text-slate-600 border-b">
            <tr><th class="px-4 py-2.5">Siswa</th><th class="px-4 py-2.5 text-right">Sudah Bayar</th><th class="px-4 py-2.5 text-right">Kekurangan</th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <?php foreach (array_slice($tunggakanList, 0, 8) as $t): ?>
              <tr>
                <td class="px-4 py-2.5 font-medium text-slate-900"><?= e($t['siswa']['nama']) ?></td>
                <td class="px-4 py-2.5 text-right font-mono tabular-nums"><?= e(format_rupiah($t['paid'])) ?></td>
                <td class="px-4 py-2.5 text-right font-mono font-semibold text-amber-700 tabular-nums"><?= e(format_rupiah($t['kurang'])) ?></td>
              </tr>
            <?php endforeach; ?>
            <?php if (empty($tunggakanList)): ?>
              <tr><td colspan="3" class="px-4 py-6 text-center text-slate-500">Semua siswa aktif sudah lunas kas bulan ini.</td></tr>
            <?php endif; ?>
          </tbody>
        </table>
      </div>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div class="p-4 border-b border-slate-200 flex items-center justify-between gap-2">
        <div class="min-w-0">
          <h3 class="text-sm font-bold text-slate-900 truncate">Absensi &amp; Bukti Terbaru</h3>
          <p class="text-xs text-slate-500">Riwayat Sakit, Izin, dan Alpha terbaru</p>
        </div>
        <a href="index.php?menu=absensi" class="btn-primary px-3 py-2 min-h-[38px] inline-flex items-center text-xs font-semibold whitespace-nowrap shrink-0">Input Absensi</a>
      </div>

      <!-- Mobile Card List Absensi Terbaru -->
      <div class="md:hidden divide-y divide-slate-100">
        <?php foreach (array_slice($absList, 0, 8) as $a): ?>
          <div class="p-3.5 flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-sm font-semibold text-slate-900 truncate"><?= e($a['siswa_nama'] ?: $a['siswa_id']) ?></p>
              <p class="text-[11px] font-mono text-slate-500 tabular-nums mt-0.5"><?= e(format_tanggal($a['tanggal'])) ?> · <span class="font-bold <?= $a['status'] === 'Sakit' ? 'text-amber-700' : ($a['status'] === 'Izin' ? 'text-blue-700' : 'text-rose-700') ?>"><?= e($a['status']) ?></span></p>
            </div>
            <div class="shrink-0">
              <?php if (!empty($a['bukti_file_name'])): ?>
                <a href="download-bukti.php?file=<?= e(rawurlencode($a['bukti_file_name'])) ?>" target="_blank" class="px-2.5 py-1.5 inline-flex items-center bg-teal-50 text-teal-700 border border-teal-200 rounded-lg text-xs font-semibold">Lihat</a>
              <?php elseif (!empty($a['drive_file_url']) && preg_match('#^https?://#i', (string)$a['drive_file_url'])): ?>
                <a href="<?= e($a['drive_file_url']) ?>" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1.5 inline-flex items-center bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-xs font-semibold">Drive</a>
              <?php else: ?>
                <span class="text-xs text-slate-400">—</span>
              <?php endif; ?>
            </div>
          </div>
        <?php endforeach; ?>
        <?php if (empty($absList)): ?>
          <p class="px-4 py-6 text-center text-xs text-slate-500">Belum ada catatan absensi.</p>
        <?php endif; ?>
      </div>

      <div class="hidden md:block overflow-x-auto">
        <table class="waliku-table app-table w-full text-xs">
          <thead class="bg-slate-50 text-left text-slate-600 border-b">
            <tr><th class="px-4 py-2.5">Tanggal</th><th class="px-4 py-2.5">Siswa</th><th class="px-4 py-2.5">Status</th><th class="px-4 py-2.5 text-right">Bukti</th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <?php foreach (array_slice($absList, 0, 8) as $a): ?>
              <tr>
                <td class="px-4 py-2.5 font-mono tabular-nums whitespace-nowrap"><?= e(format_tanggal($a['tanggal'])) ?></td>
                <td class="px-4 py-2.5 font-medium text-slate-900"><?= e($a['siswa_nama'] ?: $a['siswa_id']) ?></td>
                <td class="px-4 py-2.5 font-bold <?= $a['status'] === 'Sakit' ? 'text-amber-700' : ($a['status'] === 'Izin' ? 'text-blue-700' : 'text-rose-700') ?>"><?= e($a['status']) ?></td>
                <td class="px-4 py-2.5 text-right whitespace-nowrap">
                  <?php if (!empty($a['bukti_file_name'])): ?>
                    <a href="download-bukti.php?file=<?= e(rawurlencode($a['bukti_file_name'])) ?>" target="_blank" class="text-teal-700 font-semibold hover:underline">Lihat</a>
                  <?php elseif (!empty($a['drive_file_url']) && preg_match('#^https?://#i', (string)$a['drive_file_url'])): ?>
                    <a href="<?= e($a['drive_file_url']) ?>" target="_blank" rel="noopener noreferrer" class="text-blue-700 font-semibold hover:underline">Drive</a>
                  <?php else: ?>
                    <span class="text-slate-400">—</span>
                  <?php endif; ?>
                </td>
              </tr>
            <?php endforeach; ?>
            <?php if (empty($absList)): ?>
              <tr><td colspan="4" class="px-4 py-6 text-center text-slate-500">Belum ada catatan absensi.</td></tr>
            <?php endif; ?>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</div>
