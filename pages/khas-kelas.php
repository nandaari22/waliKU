<?php
/**
 * Menu: Khas Kelas (/pages/khas-kelas.php)
 */
if (!defined('WALIKU_APP')) {
    header('Location: ../index.php?menu=khas-kelas');
    exit;
}
$kelasId = $activeKelas['id'] ?? '';
$selectedMonth = trim((string)($_GET['bulan'] ?? ($_POST['bulan'] ?? date('Y-m'))));
if (!preg_match('/^\d{4}-\d{2}$/', $selectedMonth)) {
    $selectedMonth = date('Y-m');
}
$activeTab = trim((string)($_GET['tab'] ?? 'iuran'));
if (!in_array($activeTab, ['iuran', 'arus-kas', 'laporan'], true)) {
    $activeTab = 'iuran';
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $op = trim((string)($_POST['op'] ?? ''));

    if ($op === 'save_transaksi') {
        $id = trim((string)($_POST['id'] ?? '')) ?: ('trx_' . bin2hex(random_bytes(5)));
        $tanggal = trim((string)($_POST['tanggal'] ?? date('Y-m-d')));
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $tanggal)) {
            $tanggal = date('Y-m-d');
        }
        $bulanTrx = substr($tanggal, 0, 7);
        $tipe = ($_POST['tipe'] ?? 'Pemasukan') === 'Pengeluaran' ? 'Pengeluaran' : 'Pemasukan';
        $kategori = trim((string)($_POST['kategori'] ?? 'Kelas')) ?: 'Kelas';
        $siswaId = trim((string)($_POST['siswa_id'] ?? ''));
        $siswaNama = null;
        if ($siswaId !== '') {
            $stS = $pdo->prepare('SELECT nama FROM siswa WHERE id = ? LIMIT 1');
            $stS->execute([$siswaId]);
            $sRow = $stS->fetch();
            $siswaNama = $sRow['nama'] ?? null;
        }
        $pdo->prepare(
            'INSERT INTO transaksi_kas (id, kelas_id, bulan, tanggal, tipe, kategori, siswa_id, siswa_nama, deskripsi, nominal)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               bulan=VALUES(bulan), tanggal=VALUES(tanggal), tipe=VALUES(tipe), kategori=VALUES(kategori),
               siswa_id=VALUES(siswa_id), siswa_nama=VALUES(siswa_nama), deskripsi=VALUES(deskripsi), nominal=VALUES(nominal)'
        )->execute([
            $id,
            $kelasId,
            $bulanTrx,
            $tanggal,
            $tipe,
            $kategori,
            $siswaId !== '' ? $siswaId : null,
            $siswaNama,
            trim((string)($_POST['deskripsi'] ?? '')),
            max(0, (int)($_POST['nominal'] ?? 0)),
        ]);
        set_flash('Transaksi kas berhasil disimpan ke MySQL.');
        redirect_menu('khas-kelas', ['bulan' => $bulanTrx, 'tab' => trim((string)($_POST['return_tab'] ?? 'arus-kas'))]);
    }

    if ($op === 'delete_transaksi') {
        if (!is_admin()) {
            set_flash('Akun Siswa tidak memiliki izin menghapus transaksi kas.', 'error');
            redirect_menu('khas-kelas', ['bulan' => $selectedMonth, 'tab' => 'arus-kas']);
        }
        $pdo->prepare('DELETE FROM transaksi_kas WHERE id = ? AND kelas_id = ?')
            ->execute([trim((string)($_POST['id'] ?? '')), $kelasId]);
        set_flash('Transaksi kas dihapus.');
        redirect_menu('khas-kelas', ['bulan' => $selectedMonth, 'tab' => 'arus-kas']);
    }

    if ($op === 'clear_bulan') {
        if (!is_admin()) {
            set_flash('Hanya Admin yang dapat membersihkan kas bulanan.', 'error');
            redirect_menu('khas-kelas', ['bulan' => $selectedMonth]);
        }
        $pdo->prepare('DELETE FROM transaksi_kas WHERE kelas_id = ? AND bulan = ?')->execute([$kelasId, $selectedMonth]);
        set_flash('Seluruh transaksi kas bulan ' . format_bulan_tahun($selectedMonth) . ' dibersihkan.');
        redirect_menu('khas-kelas', ['bulan' => $selectedMonth]);
    }
}

$stmtSiswa = $pdo->prepare("SELECT * FROM siswa WHERE kelas_id = ? AND status = 'Aktif' ORDER BY nama ASC");
$stmtSiswa->execute([$kelasId]);
$aktifSiswa = $stmtSiswa->fetchAll();

$stmtTrxAll = $pdo->prepare('SELECT * FROM transaksi_kas WHERE kelas_id = ? ORDER BY tanggal DESC, created_at DESC');
$stmtTrxAll->execute([$kelasId]);
$trxAll = $stmtTrxAll->fetchAll();

$trxBulan = array_values(array_filter($trxAll, fn($t) => ($t['bulan'] ?? '') === $selectedMonth));

$saldoKumulatif = 0;
foreach ($trxAll as $t) {
    $saldoKumulatif += ($t['tipe'] === 'Pemasukan' ? 1 : -1) * (int)$t['nominal'];
}

$masukBulan = 0;
$keluarBulan = 0;
$paidMap = [];
$kategoriRekap = [];

foreach ($trxBulan as $t) {
    $nom = (int)$t['nominal'];
    if ($t['tipe'] === 'Pemasukan') {
        $masukBulan += $nom;
        if (($t['kategori'] ?? '') === 'Kelas' && !empty($t['siswa_id'])) {
            $sid = (string)$t['siswa_id'];
            if (!isset($paidMap[$sid])) {
                $paidMap[$sid] = ['total' => 0, 'count' => 0, 'lastDate' => $t['tanggal']];
            }
            $paidMap[$sid]['total'] += $nom;
            $paidMap[$sid]['count']++;
            if ($t['tanggal'] > $paidMap[$sid]['lastDate']) $paidMap[$sid]['lastDate'] = $t['tanggal'];
        }
    } else {
        $keluarBulan += $nom;
    }
    $kKey = $t['tipe'] . '|' . ($t['kategori'] ?: 'Lainnya');
    if (!isset($kategoriRekap[$kKey])) {
        $kategoriRekap[$kKey] = ['tipe' => $t['tipe'], 'kategori' => $t['kategori'] ?: 'Lainnya', 'total' => 0, 'count' => 0];
    }
    $kategoriRekap[$kKey]['total'] += $nom;
    $kategoriRekap[$kKey]['count']++;
}

$iuranTarget = (int)($activeKelas['iuran_kas_bulanan'] ?? 25000);
$prevMonth = date('Y-m', strtotime($selectedMonth . '-01 -1 month'));
$nextMonth = date('Y-m', strtotime($selectedMonth . '-01 +1 month'));
$quickSiswaId = trim((string)($_GET['bayar_siswa'] ?? ''));
?>

<div class="space-y-5 sm:space-y-6">
  <!-- Header Bulan & Tab -->
  <section class="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 no-print">
    <div class="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar max-w-full">
      <a href="index.php?menu=khas-kelas&tab=iuran&bulan=<?= e($selectedMonth) ?>" class="px-3.5 py-2 min-h-[40px] inline-flex items-center text-xs font-bold rounded-xl whitespace-nowrap shrink-0 <?= $activeTab === 'iuran' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700' ?>">Iuran Siswa</a>
      <a href="index.php?menu=khas-kelas&tab=arus-kas&bulan=<?= e($selectedMonth) ?>" class="px-3.5 py-2 min-h-[40px] inline-flex items-center text-xs font-bold rounded-xl whitespace-nowrap shrink-0 <?= $activeTab === 'arus-kas' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700' ?>">Arus Kas</a>
      <a href="index.php?menu=khas-kelas&tab=laporan&bulan=<?= e($selectedMonth) ?>" class="px-3.5 py-2 min-h-[40px] inline-flex items-center text-xs font-bold rounded-xl whitespace-nowrap shrink-0 <?= $activeTab === 'laporan' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700' ?>">Laporan Bulanan</a>
    </div>

    <div class="flex flex-wrap items-center gap-2 w-full lg:w-auto">
      <div class="flex-1 sm:flex-initial flex items-center gap-1.5">
        <a href="index.php?menu=khas-kelas&tab=<?= e($activeTab) ?>&bulan=<?= e($prevMonth) ?>" class="min-w-[42px] min-h-[42px] inline-flex items-center justify-center border border-slate-300 rounded-xl text-xs font-bold">◀</a>
        <input type="month" value="<?= e($selectedMonth) ?>" onchange="window.location='index.php?menu=khas-kelas&tab=<?= e($activeTab) ?>&bulan='+this.value" class="flex-1 sm:w-auto px-3 py-1.5 text-xs border border-slate-300 rounded-xl" />
        <a href="index.php?menu=khas-kelas&tab=<?= e($activeTab) ?>&bulan=<?= e($nextMonth) ?>" class="min-w-[42px] min-h-[42px] inline-flex items-center justify-center border border-slate-300 rounded-xl text-xs font-bold">▶</a>
      </div>
      <button type="button" onclick="window.print()" class="btn-secondary px-4 py-2 min-h-[42px] bg-slate-800 text-white text-xs font-bold whitespace-nowrap shrink-0">Cetak</button>
    </div>
  </section>

  <!-- Ringkasan Saldo -->
  <section class="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
    <div class="theme-kpi-card card-lift bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4">
      <p class="text-[11px] sm:text-xs text-slate-500">Pemasukan</p>
      <p class="text-base sm:text-xl font-bold text-emerald-700 font-mono tabular-nums mt-1 break-words"><?= e(format_rupiah($masukBulan)) ?></p>
    </div>
    <div class="theme-kpi-card card-lift bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4">
      <p class="text-[11px] sm:text-xs text-slate-500">Pengeluaran</p>
      <p class="text-base sm:text-xl font-bold text-rose-700 font-mono tabular-nums mt-1 break-words"><?= e(format_rupiah($keluarBulan)) ?></p>
    </div>
    <div class="theme-kpi-card card-lift col-span-2 sm:col-span-1 bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4">
      <p class="text-[11px] sm:text-xs text-slate-500">Saldo Kas Keseluruhan</p>
      <p class="text-lg sm:text-xl font-bold text-slate-900 font-mono tabular-nums mt-1"><?= e(format_rupiah($saldoKumulatif)) ?></p>
    </div>
  </section>

  <?php if ($activeTab === 'iuran'): ?>
    <section class="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div class="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 class="text-sm font-bold text-slate-900">Rekap Iuran Kas Siswa — <?= e(format_bulan_tahun($selectedMonth)) ?></h2>
          <p class="text-xs text-slate-500">Target iuran bulanan: <strong class="font-mono"><?= e(format_rupiah($iuranTarget)) ?></strong></p>
        </div>
        <a href="index.php?menu=khas-kelas&tab=arus-kas&bulan=<?= e($selectedMonth) ?>" class="btn-emerald w-full sm:w-auto inline-flex items-center justify-center px-3.5 py-2.5 min-h-[42px] text-xs font-bold whitespace-nowrap shrink-0 no-print">+ Catat Pemasukan</a>
      </div>

      <!-- Mobile Card List Iuran -->
      <div class="md:hidden divide-y divide-slate-100">
        <?php foreach ($aktifSiswa as $idx => $s): ?>
          <?php
            $agg = $paidMap[$s['id']] ?? ['total' => 0, 'count' => 0, 'lastDate' => null];
            $lunas = $iuranTarget > 0 && $agg['total'] >= $iuranTarget;
          ?>
          <div class="p-3.5 space-y-2">
            <div class="flex items-start justify-between gap-2.5">
              <div class="min-w-0">
                <p class="text-sm font-bold text-slate-900 truncate"><span class="font-mono text-xs text-slate-400 mr-1"><?= $idx + 1 ?>.</span><?= e($s['nama']) ?></p>
                <p class="text-xs font-mono text-slate-500 tabular-nums"><?= e($s['nis']) ?><?= $agg['lastDate'] ? ' · Tgl ' . e(format_tanggal($agg['lastDate'])) : '' ?></p>
              </div>
              <span class="text-xs font-bold shrink-0 <?= $lunas ? 'text-emerald-700' : 'text-amber-700' ?>"><?= $lunas ? 'Lunas' : 'Belum Lunas' ?></span>
            </div>
            <div class="flex items-center justify-between gap-2 pt-1">
              <span class="text-sm font-mono font-bold text-slate-900 tabular-nums"><?= e(format_rupiah($agg['total'])) ?></span>
              <a href="index.php?menu=khas-kelas&tab=arus-kas&bulan=<?= e($selectedMonth) ?>&bayar_siswa=<?= e(rawurlencode($s['id'])) ?>" class="inline-flex items-center justify-center px-3.5 py-2 min-h-[38px] bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold whitespace-nowrap no-print">+ Bayar</a>
            </div>
          </div>
        <?php endforeach; ?>
      </div>

      <div class="hidden md:block overflow-x-auto">
        <table class="waliku-table app-table w-full text-xs">
          <thead class="bg-slate-50 text-left text-slate-600 border-b">
            <tr>
              <th class="px-4 py-2.5">No</th>
              <th class="px-4 py-2.5">NIS</th>
              <th class="px-4 py-2.5">Nama Siswa</th>
              <th class="px-4 py-2.5 text-right">Dibayar</th>
              <th class="px-4 py-2.5">Status</th>
              <th class="px-4 py-2.5">Tgl Terakhir</th>
              <th class="px-4 py-2.5 text-right no-print">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <?php foreach ($aktifSiswa as $idx => $s): ?>
              <?php
                $agg = $paidMap[$s['id']] ?? ['total' => 0, 'count' => 0, 'lastDate' => null];
                $lunas = $iuranTarget > 0 && $agg['total'] >= $iuranTarget;
              ?>
              <tr>
                <td class="px-4 py-2.5 tabular-nums text-slate-500"><?= $idx + 1 ?></td>
                <td class="px-4 py-2.5 font-mono tabular-nums"><?= e($s['nis']) ?></td>
                <td class="px-4 py-2.5 font-semibold text-slate-900"><?= e($s['nama']) ?></td>
                <td class="px-4 py-2.5 text-right font-mono font-bold tabular-nums"><?= e(format_rupiah($agg['total'])) ?></td>
                <td class="px-4 py-2.5 font-bold <?= $lunas ? 'text-emerald-700' : 'text-amber-700' ?>"><?= $lunas ? 'Lunas' : 'Belum Lunas' ?></td>
                <td class="px-4 py-2.5 font-mono text-slate-500"><?= $agg['lastDate'] ? e(format_tanggal($agg['lastDate'])) : '—' ?></td>
                <td class="px-4 py-2.5 text-right no-print">
                  <a href="index.php?menu=khas-kelas&tab=arus-kas&bulan=<?= e($selectedMonth) ?>&bayar_siswa=<?= e(rawurlencode($s['id'])) ?>" class="text-emerald-700 font-semibold hover:underline whitespace-nowrap">+ Bayar</a>
                </td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    </section>

  <?php elseif ($activeTab === 'arus-kas'): ?>
    <!-- Form Tambah Transaksi Kas -->
    <section class="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 no-print">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-sm font-bold text-slate-900">Catat Transaksi Arus Kas</h2>
        <?php if (is_admin() && count($trxBulan) > 0): ?>
          <form method="post" action="index.php?menu=khas-kelas&bulan=<?= e($selectedMonth) ?>" onsubmit="return confirm('Hapus seluruh transaksi kas pada bulan ini?')">
            <?= csrf_field() ?>
            <input type="hidden" name="op" value="clear_bulan" />
            <button type="submit" class="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 rounded-lg whitespace-nowrap shrink-0">Bersihkan Bulan Ini</button>
          </form>
        <?php endif; ?>
      </div>
      <form method="post" action="index.php?menu=khas-kelas&bulan=<?= e($selectedMonth) ?>" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
        <?= csrf_field() ?>
        <input type="hidden" name="op" value="save_transaksi" />
        <input type="hidden" name="return_tab" value="arus-kas" />
        <?php
          $monthTs = strtotime($selectedMonth . '-01') ?: time();
          $defaultDay = min((int)date('d'), (int)date('t', $monthTs));
          $defaultTrxDate = sprintf('%s-%02d', $selectedMonth, $defaultDay);
        ?>
        <input type="date" name="tanggal" required value="<?= e($defaultTrxDate) ?>" class="px-3 py-2 text-xs border border-slate-300 rounded-xl" />
        <select name="tipe" class="px-3 py-2 text-xs border border-slate-300 rounded-xl">
          <option value="Pemasukan" selected>Pemasukan</option>
          <option value="Pengeluaran">Pengeluaran</option>
        </select>
        <input type="text" name="kategori" value="Kelas" placeholder="Kategori" class="px-3 py-2 text-xs border border-slate-300 rounded-xl" />
        <select name="siswa_id" class="px-3 py-2 text-xs border border-slate-300 rounded-xl">
          <option value="">-- Umum / Non-Siswa --</option>
          <?php foreach ($aktifSiswa as $s): ?>
            <option value="<?= e($s['id']) ?>" <?= $quickSiswaId === $s['id'] ? 'selected' : '' ?>><?= e($s['nama']) ?></option>
          <?php endforeach; ?>
        </select>
        <input type="text" name="deskripsi" required value="<?= $quickSiswaId ? 'Iuran kas bulanan' : '' ?>" placeholder="Keterangan transaksi" class="px-3 py-2 text-xs border border-slate-300 rounded-xl" />
        <div class="flex gap-2">
          <input type="number" name="nominal" required min="1" value="<?= $quickSiswaId ? $iuranTarget : '' ?>" placeholder="Nominal" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl tabular-nums" />
          <button type="submit" class="btn-emerald px-4 py-2 min-h-[44px] text-xs font-bold whitespace-nowrap shrink-0">Simpan</button>
        </div>
      </form>
    </section>

    <section class="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div class="p-4 border-b border-slate-200"><h3 class="text-sm font-bold text-slate-900">Daftar Transaksi · <?= e(format_bulan_tahun($selectedMonth)) ?></h3></div>

      <!-- Mobile Card List Transaksi Kas -->
      <div class="md:hidden divide-y divide-slate-100">
        <?php foreach ($trxBulan as $t): ?>
          <div class="p-3.5 space-y-2">
            <div class="flex items-start justify-between gap-2.5">
              <div class="min-w-0">
                <p class="text-sm font-bold text-slate-900 truncate"><?= e($t['deskripsi']) ?></p>
                <p class="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                  <?= e(format_tanggal($t['tanggal'])) ?> · <?= e($t['kategori']) ?>
                  <?= !empty($t['siswa_nama']) ? ' · ' . e($t['siswa_nama']) : '' ?>
                </p>
              </div>
              <span class="text-xs font-mono font-bold tabular-nums shrink-0 <?= $t['tipe'] === 'Pemasukan' ? 'text-emerald-700' : 'text-rose-700' ?>">
                <?= $t['tipe'] === 'Pemasukan' ? '+' : '-' ?> <?= e(format_rupiah((int)$t['nominal'])) ?>
              </span>
            </div>
            <?php if (is_admin()): ?>
              <div class="flex justify-end no-print">
                <form method="post" action="index.php?menu=khas-kelas&bulan=<?= e($selectedMonth) ?>" onsubmit="return confirm('Hapus transaksi ini?')">
                  <?= csrf_field() ?>
                  <input type="hidden" name="op" value="delete_transaksi" />
                  <input type="hidden" name="id" value="<?= e($t['id']) ?>" />
                  <button type="submit" class="px-3 py-1.5 min-h-[36px] text-xs font-semibold text-rose-700 bg-rose-50 rounded-lg">Hapus</button>
                </form>
              </div>
            <?php endif; ?>
          </div>
        <?php endforeach; ?>
        <?php if (empty($trxBulan)): ?>
          <p class="px-4 py-8 text-center text-xs text-slate-400">Belum ada transaksi kas pada bulan ini.</p>
        <?php endif; ?>
      </div>

      <div class="hidden md:block overflow-x-auto">
        <table class="waliku-table app-table w-full text-xs">
          <thead class="bg-slate-50 text-left text-slate-600 border-b">
            <tr><th class="px-4 py-2.5">Tanggal</th><th class="px-4 py-2.5">Tipe</th><th class="px-4 py-2.5">Kategori</th><th class="px-4 py-2.5">Keterangan</th><th class="px-4 py-2.5 text-right">Nominal</th><th class="px-4 py-2.5 text-right no-print">Aksi</th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <?php foreach ($trxBulan as $t): ?>
              <tr>
                <td class="px-4 py-2.5 font-mono tabular-nums whitespace-nowrap"><?= e(format_tanggal($t['tanggal'])) ?></td>
                <td class="px-4 py-2.5 font-bold <?= $t['tipe'] === 'Pemasukan' ? 'text-emerald-700' : 'text-rose-700' ?>"><?= e($t['tipe']) ?></td>
                <td class="px-4 py-2.5"><?= e($t['kategori']) ?></td>
                <td class="px-4 py-2.5"><?= e($t['deskripsi']) ?><?= !empty($t['siswa_nama']) ? ' <span class="text-slate-500">(' . e($t['siswa_nama']) . ')</span>' : '' ?></td>
                <td class="px-4 py-2.5 text-right font-mono font-bold tabular-nums <?= $t['tipe'] === 'Pemasukan' ? 'text-emerald-700' : 'text-rose-700' ?>">
                  <?= $t['tipe'] === 'Pemasukan' ? '+' : '-' ?> <?= e(format_rupiah((int)$t['nominal'])) ?>
                </td>
                <td class="px-4 py-2.5 text-right no-print">
                  <?php if (is_admin()): ?>
                    <form method="post" action="index.php?menu=khas-kelas&bulan=<?= e($selectedMonth) ?>" class="inline" onsubmit="return confirm('Hapus transaksi ini?')">
                      <?= csrf_field() ?>
                      <input type="hidden" name="op" value="delete_transaksi" />
                      <input type="hidden" name="id" value="<?= e($t['id']) ?>" />
                      <button type="submit" class="text-rose-600 font-semibold hover:underline">Hapus</button>
                    </form>
                  <?php else: ?>
                    <span class="text-slate-400">—</span>
                  <?php endif; ?>
                </td>
              </tr>
            <?php endforeach; ?>
            <?php if (empty($trxBulan)): ?>
              <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">Belum ada transaksi kas pada bulan ini.</td></tr>
            <?php endif; ?>
          </tbody>
        </table>
      </div>
    </section>

  <?php else: ?>
    <!-- Laporan Bulanan -->
    <section class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-base font-bold text-slate-900">Laporan Kas Bulanan — <?= e(format_bulan_tahun($selectedMonth)) ?></h2>
          <p class="text-xs text-slate-500">Kelas <?= e($activeKelas['nama_kelas'] ?? '') ?> · Wali Kelas <?= e($activeKelas['nama_wali_kelas'] ?? '') ?></p>
        </div>
      </div>

      <!-- Mobile Card List Laporan Kategori -->
      <div class="md:hidden divide-y divide-slate-100 border-t border-slate-200">
        <?php foreach ($kategoriRekap as $kr): ?>
          <div class="py-3 flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-sm font-semibold text-slate-900 truncate"><?= e($kr['kategori']) ?></p>
              <p class="text-xs font-bold mt-0.5 <?= $kr['tipe'] === 'Pemasukan' ? 'text-emerald-700' : 'text-rose-700' ?>"><?= e($kr['tipe']) ?> · <span class="font-mono font-normal text-slate-500"><?= (int)$kr['count'] ?>×</span></p>
            </div>
            <span class="text-sm font-mono font-bold tabular-nums shrink-0 <?= $kr['tipe'] === 'Pemasukan' ? 'text-emerald-700' : 'text-rose-700' ?>"><?= e(format_rupiah($kr['total'])) ?></span>
          </div>
        <?php endforeach; ?>
        <?php if (empty($kategoriRekap)): ?>
          <p class="py-6 text-center text-xs text-slate-400">Belum ada transaksi pada bulan ini.</p>
        <?php endif; ?>
      </div>

      <div class="hidden md:block overflow-x-auto">
        <table class="waliku-table app-table w-full text-xs border-t border-slate-200">
          <thead class="bg-slate-50 text-left text-slate-600">
            <tr><th class="px-4 py-2.5">Tipe</th><th class="px-4 py-2.5">Kategori</th><th class="px-4 py-2.5 text-right">Jumlah Transaksi</th><th class="px-4 py-2.5 text-right">Total Nominal</th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <?php foreach ($kategoriRekap as $kr): ?>
              <tr>
                <td class="px-4 py-2.5 font-bold <?= $kr['tipe'] === 'Pemasukan' ? 'text-emerald-700' : 'text-rose-700' ?>"><?= e($kr['tipe']) ?></td>
                <td class="px-4 py-2.5 font-medium"><?= e($kr['kategori']) ?></td>
                <td class="px-4 py-2.5 text-right font-mono tabular-nums"><?= (int)$kr['count'] ?>×</td>
                <td class="px-4 py-2.5 text-right font-mono font-bold tabular-nums"><?= e(format_rupiah($kr['total'])) ?></td>
              </tr>
            <?php endforeach; ?>
            <?php if (empty($kategoriRekap)): ?>
              <tr><td colspan="4" class="px-4 py-6 text-center text-slate-400">Belum ada transaksi pada bulan ini.</td></tr>
            <?php endif; ?>
          </tbody>
        </table>
      </div>
    </section>
  <?php endif; ?>
</div>
