<?php
/**
 * Menu: Absensi (/pages/absensi.php)
 */
if (!defined('WALIKU_APP')) {
    header('Location: ../index.php?menu=absensi');
    exit;
}
$kelasId = $activeKelas['id'] ?? '';
$selectedMonth = trim((string)($_GET['bulan'] ?? ($_POST['bulan'] ?? date('Y-m'))));
if (!preg_match('/^\d{4}-\d{2}$/', $selectedMonth)) {
    $selectedMonth = date('Y-m');
}
$activeTab = trim((string)($_GET['tab'] ?? 'harian'));
$allowedTabs = is_admin() ? ['harian', 'rekap', 'drive-bukti'] : ['harian', 'rekap'];
if (!in_array($activeTab, $allowedTabs, true)) {
    $activeTab = 'harian';
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $op = trim((string)($_POST['op'] ?? ''));

    if ($op === 'save_absensi') {
        $id = trim((string)($_POST['id'] ?? '')) ?: ('abs_' . bin2hex(random_bytes(5)));
        $siswaId = trim((string)($_POST['siswa_id'] ?? ''));
        $tanggal = trim((string)($_POST['tanggal'] ?? date('Y-m-d')));
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $tanggal)) {
            $tanggal = date('Y-m-d');
        }
        $status = in_array(($_POST['status'] ?? 'Sakit'), ['Sakit', 'Izin', 'Alpha'], true) ? $_POST['status'] : 'Sakit';
        $keterangan = trim((string)($_POST['keterangan'] ?? ''));

        if ($kelasId === '' || $siswaId === '') {
            set_flash('Pilih siswa terlebih dahulu.', 'error');
            redirect_menu('absensi', ['bulan' => substr($tanggal, 0, 7)]);
        }

        $buktiFile = null;
        $buktiMime = null;
        $buktiSize = null;

        if (!empty($_FILES['bukti']['name']) && is_uploaded_file($_FILES['bukti']['tmp_name'])) {
            $allowedExt = ['jpg', 'jpeg', 'png', 'webp', 'pdf', 'doc', 'docx'];
            $ext = strtolower(pathinfo((string)$_FILES['bukti']['name'], PATHINFO_EXTENSION));
            if (!in_array($ext, $allowedExt, true)) {
                set_flash('Format file bukti tidak didukung. Gunakan JPG, PNG, WEBP, PDF, DOC, atau DOCX.', 'error');
                redirect_menu('absensi', ['bulan' => substr($tanggal, 0, 7)]);
            }
            if ((int)$_FILES['bukti']['size'] > 5 * 1024 * 1024) {
                set_flash('Ukuran file bukti maksimal 5 MB.', 'error');
                redirect_menu('absensi', ['bulan' => substr($tanggal, 0, 7)]);
            }
            if (!is_dir(UPLOAD_DIR)) {
                mkdir(UPLOAD_DIR, 0755, true);
            }
            $cleanName = preg_replace('/[^a-zA-Z0-9._-]/', '-', basename((string)$_FILES['bukti']['name']));
            $safeName = $id . '_' . $cleanName;
            if (move_uploaded_file($_FILES['bukti']['tmp_name'], UPLOAD_DIR . '/' . $safeName)) {
                $buktiFile = $safeName;
                $buktiMime = (string)($_FILES['bukti']['type'] ?? 'application/octet-stream');
                $buktiSize = (int)$_FILES['bukti']['size'];
            }
        }

        $pdo->prepare(
            'INSERT INTO absensi (id, kelas_id, siswa_id, tanggal, status, keterangan, bukti_file_name, bukti_mime_type, bukti_size)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               siswa_id=VALUES(siswa_id), tanggal=VALUES(tanggal), status=VALUES(status), keterangan=VALUES(keterangan),
               bukti_file_name=COALESCE(VALUES(bukti_file_name), bukti_file_name),
               bukti_mime_type=COALESCE(VALUES(bukti_mime_type), bukti_mime_type),
               bukti_size=COALESCE(VALUES(bukti_size), bukti_size)'
        )->execute([$id, $kelasId, $siswaId, $tanggal, $status, $keterangan, $buktiFile, $buktiMime, $buktiSize]);

        set_flash('Catatan absensi tersimpan ke MySQL.');
        redirect_menu('absensi', ['bulan' => substr($tanggal, 0, 7)]);
    }

    if ($op === 'delete_absensi') {
        if (!is_admin()) {
            set_flash('Akun Siswa tidak memiliki izin menghapus absensi.', 'error');
            redirect_menu('absensi', ['bulan' => $selectedMonth]);
        }
        $id = trim((string)($_POST['id'] ?? ''));
        $st = $pdo->prepare('SELECT bukti_file_name FROM absensi WHERE id = ? AND kelas_id = ? LIMIT 1');
        $st->execute([$id, $kelasId]);
        $row = $st->fetch();
        if ($row && !empty($row['bukti_file_name'])) {
            $base = realpath(UPLOAD_DIR);
            $target = $base ? realpath($base . DIRECTORY_SEPARATOR . basename((string)$row['bukti_file_name'])) : false;
            if ($target && $base && str_starts_with($target, $base . DIRECTORY_SEPARATOR) && is_file($target)) {
                @unlink($target);
            }
        }
        $pdo->prepare('DELETE FROM absensi WHERE id = ? AND kelas_id = ?')->execute([$id, $kelasId]);
        set_flash('Catatan absensi dihapus.');
        redirect_menu('absensi', ['bulan' => $selectedMonth]);
    }
}

$stmtSiswa = $pdo->prepare("SELECT * FROM siswa WHERE kelas_id = ? AND status = 'Aktif' ORDER BY nama ASC");
$stmtSiswa->execute([$kelasId]);
$aktifSiswa = $stmtSiswa->fetchAll();

$statusFilter = trim((string)($_GET['status'] ?? 'ALL'));
$stmtAbs = $pdo->prepare(
    'SELECT a.*, s.nama AS siswa_nama, s.nis AS siswa_nis
     FROM absensi a
     LEFT JOIN siswa s ON s.id = a.siswa_id
     WHERE a.kelas_id = ? AND DATE_FORMAT(a.tanggal, "%Y-%m") = ?
     ORDER BY a.tanggal DESC, a.created_at DESC'
);
$stmtAbs->execute([$kelasId, $selectedMonth]);
$monthAbs = $stmtAbs->fetchAll();

$filteredAbs = array_values(array_filter($monthAbs, function ($a) use ($statusFilter) {
    if ($statusFilter !== 'ALL' && ($a['status'] ?? '') !== $statusFilter) return false;
    return true;
}));

$counts = ['Sakit' => 0, 'Izin' => 0, 'Alpha' => 0];
$rekapSiswa = [];
foreach ($aktifSiswa as $s) {
    $rekapSiswa[$s['id']] = ['nis' => $s['nis'], 'nama' => $s['nama'], 'Sakit' => 0, 'Izin' => 0, 'Alpha' => 0, 'Total' => 0];
}
foreach ($monthAbs as $a) {
    $st = $a['status'] ?? 'Sakit';
    if (isset($counts[$st])) $counts[$st]++;
    $sid = (string)$a['siswa_id'];
    if (isset($rekapSiswa[$sid][$st])) {
        $rekapSiswa[$sid][$st]++;
        $rekapSiswa[$sid]['Total']++;
    }
}

$prevMonth = date('Y-m', strtotime($selectedMonth . '-01 -1 month'));
$nextMonth = date('Y-m', strtotime($selectedMonth . '-01 +1 month'));
?>

<div class="space-y-5 sm:space-y-6">
  <!-- Header Tab & Bulan -->
  <section class="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 no-print">
    <div class="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar max-w-full">
      <a href="index.php?menu=absensi&tab=harian&bulan=<?= e($selectedMonth) ?>" class="px-3.5 py-2 min-h-[40px] inline-flex items-center text-xs font-bold rounded-xl whitespace-nowrap shrink-0 <?= $activeTab === 'harian' ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-700' ?>">Catatan Harian</a>
      <a href="index.php?menu=absensi&tab=rekap&bulan=<?= e($selectedMonth) ?>" class="px-3.5 py-2 min-h-[40px] inline-flex items-center text-xs font-bold rounded-xl whitespace-nowrap shrink-0 <?= $activeTab === 'rekap' ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-700' ?>">Rekap Bulanan</a>
      <?php if (is_admin()): ?>
        <a href="index.php?menu=absensi&tab=drive-bukti&bulan=<?= e($selectedMonth) ?>" class="px-3.5 py-2 min-h-[40px] inline-flex items-center text-xs font-bold rounded-xl whitespace-nowrap shrink-0 <?= $activeTab === 'drive-bukti' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700' ?>">Bridge Drive Bukti</a>
      <?php endif; ?>
    </div>

    <div class="flex flex-wrap items-center gap-2 w-full lg:w-auto">
      <div class="flex-1 sm:flex-initial flex items-center gap-1.5">
        <a href="index.php?menu=absensi&tab=<?= e($activeTab) ?>&bulan=<?= e($prevMonth) ?>" class="min-w-[42px] min-h-[42px] inline-flex items-center justify-center border border-slate-300 rounded-xl text-xs font-bold">◀</a>
        <input type="month" value="<?= e($selectedMonth) ?>" onchange="window.location='index.php?menu=absensi&tab=<?= e($activeTab) ?>&bulan='+this.value" class="flex-1 sm:w-auto px-3 py-1.5 text-xs border border-slate-300 rounded-xl" />
        <a href="index.php?menu=absensi&tab=<?= e($activeTab) ?>&bulan=<?= e($nextMonth) ?>" class="min-w-[42px] min-h-[42px] inline-flex items-center justify-center border border-slate-300 rounded-xl text-xs font-bold">▶</a>
      </div>
      <button type="button" onclick="window.print()" class="btn-secondary px-4 py-2 min-h-[42px] bg-slate-800 text-white text-xs font-bold whitespace-nowrap shrink-0">Cetak</button>
    </div>
  </section>

  <!-- Ringkasan S / I / A -->
  <section class="grid grid-cols-3 gap-2.5 sm:gap-4">
    <div class="theme-kpi-card card-lift bg-white rounded-2xl border border-slate-200 p-3 sm:p-4">
      <p class="text-[11px] sm:text-xs text-slate-500">Sakit</p>
      <p class="text-xl sm:text-2xl font-bold text-amber-700 tabular-nums mt-0.5 sm:mt-1"><?= $counts['Sakit'] ?></p>
    </div>
    <div class="theme-kpi-card card-lift bg-white rounded-2xl border border-slate-200 p-3 sm:p-4">
      <p class="text-[11px] sm:text-xs text-slate-500">Izin</p>
      <p class="text-xl sm:text-2xl font-bold text-blue-700 tabular-nums mt-0.5 sm:mt-1"><?= $counts['Izin'] ?></p>
    </div>
    <div class="theme-kpi-card card-lift bg-white rounded-2xl border border-slate-200 p-3 sm:p-4">
      <p class="text-[11px] sm:text-xs text-slate-500">Alpha</p>
      <p class="text-xl sm:text-2xl font-bold text-rose-700 tabular-nums mt-0.5 sm:mt-1"><?= $counts['Alpha'] ?></p>
    </div>
  </section>

  <?php if ($activeTab === 'harian'): ?>
    <!-- Form Input Absensi + Bukti -->
    <section class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 no-print">
      <h2 class="text-sm font-bold text-slate-900">Input Ketidakhadiran &amp; Unggah Bukti Surat / Foto</h2>
      <form method="post" action="index.php?menu=absensi&bulan=<?= e($selectedMonth) ?>" enctype="multipart/form-data" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <?= csrf_field() ?>
        <input type="hidden" name="op" value="save_absensi" />
        <select name="siswa_id" required class="px-3 py-2 text-xs border border-slate-300 rounded-xl">
          <option value="">-- Pilih Siswa --</option>
          <?php foreach ($aktifSiswa as $s): ?>
            <option value="<?= e($s['id']) ?>"><?= e($s['nama']) ?> (<?= e($s['nis']) ?>)</option>
          <?php endforeach; ?>
        </select>
        <input type="date" name="tanggal" required value="<?= e(date('Y-m-d')) ?>" class="px-3 py-2 text-xs border border-slate-300 rounded-xl" />
        <select name="status" class="px-3 py-2 text-xs border border-slate-300 rounded-xl">
          <option value="Sakit">Sakit</option>
          <option value="Izin">Izin</option>
          <option value="Alpha">Alpha</option>
        </select>
        <input type="text" name="keterangan" placeholder="Keterangan (opsional)" class="px-3 py-2 text-xs border border-slate-300 rounded-xl" />
        <div class="flex flex-col sm:flex-row gap-2 sm:items-center">
          <input type="file" name="bukti" accept=".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx" class="w-full text-xs text-slate-600 py-1.5" />
          <button type="submit" class="btn-primary px-4 py-2.5 min-h-[44px] text-xs font-bold whitespace-nowrap shrink-0">Simpan</button>
        </div>
      </form>
    </section>

    <!-- Daftar Absensi -->
    <section class="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div class="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <h3 class="text-sm font-bold text-slate-900">Catatan Absensi — <?= e(format_bulan_tahun($selectedMonth)) ?></h3>
        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full no-print">
          <?php foreach (['ALL' => 'Semua', 'Sakit' => 'Sakit', 'Izin' => 'Izin', 'Alpha' => 'Alpha'] as $k => $lbl): ?>
            <a href="index.php?menu=absensi&tab=harian&bulan=<?= e($selectedMonth) ?>&status=<?= e($k) ?>" class="px-3 py-1.5 min-h-[36px] inline-flex items-center text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 <?= $statusFilter === $k ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600' ?>"><?= e($lbl) ?></a>
          <?php endforeach; ?>
        </div>
      </div>

      <!-- Mobile Card List Absensi -->
      <div class="md:hidden divide-y divide-slate-100">
        <?php foreach ($filteredAbs as $a): ?>
          <div class="p-3.5 space-y-2">
            <div class="flex items-start justify-between gap-2.5">
              <div class="min-w-0">
                <p class="text-sm font-bold text-slate-900 truncate"><?= e($a['siswa_nama'] ?: $a['siswa_id']) ?></p>
                <p class="text-xs font-mono text-slate-500 tabular-nums mt-0.5"><?= e(format_tanggal($a['tanggal'])) ?></p>
              </div>
              <span class="text-xs font-bold shrink-0 px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 <?= $a['status'] === 'Sakit' ? 'text-amber-700' : ($a['status'] === 'Izin' ? 'text-blue-700' : 'text-rose-700') ?>"><?= e($a['status']) ?></span>
            </div>
            <?php if (!empty($a['keterangan'])): ?>
              <p class="text-xs text-slate-600 bg-slate-50 rounded-lg px-2.5 py-2"><?= e($a['keterangan']) ?></p>
            <?php endif; ?>
            <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <?php if (!empty($a['bukti_file_name'])): ?>
                  <a href="download-bukti.php?file=<?= e(rawurlencode((string)$a['bukti_file_name'])) ?>" target="_blank" class="px-3 py-1.5 min-h-[38px] inline-flex items-center bg-teal-50 text-teal-700 border border-teal-200 rounded-xl text-xs font-semibold">Lihat File</a>
                <?php else: ?>
                  <span class="text-xs text-slate-400">Tanpa file</span>
                <?php endif; ?>
                <?php if (!empty($a['drive_file_url']) && preg_match('#^https?://#i', (string)$a['drive_file_url'])): ?>
                  <a href="<?= e($a['drive_file_url']) ?>" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 min-h-[38px] inline-flex items-center bg-blue-50 text-blue-700 border border-blue-200 rounded-xl text-xs font-semibold">Drive</a>
                <?php endif; ?>
              </div>
              <?php if (is_admin()): ?>
                <form method="post" action="index.php?menu=absensi&bulan=<?= e($selectedMonth) ?>" class="no-print" onsubmit="return confirm('Hapus catatan absensi ini?')">
                  <?= csrf_field() ?>
                  <input type="hidden" name="op" value="delete_absensi" />
                  <input type="hidden" name="id" value="<?= e($a['id']) ?>" />
                  <button type="submit" class="px-3 py-1.5 min-h-[38px] text-xs font-semibold text-rose-700 bg-rose-50 rounded-xl">Hapus</button>
                </form>
              <?php endif; ?>
            </div>
          </div>
        <?php endforeach; ?>
        <?php if (empty($filteredAbs)): ?>
          <p class="px-4 py-8 text-center text-xs text-slate-400">Belum ada catatan absensi pada periode ini.</p>
        <?php endif; ?>
      </div>

      <div class="hidden md:block overflow-x-auto">
        <table class="waliku-table app-table w-full text-xs">
          <thead class="bg-slate-50 text-left text-slate-600 border-b">
            <tr><th class="px-4 py-2.5">Tanggal</th><th class="px-4 py-2.5">Siswa</th><th class="px-4 py-2.5">Status</th><th class="px-4 py-2.5">Keterangan</th><th class="px-4 py-2.5">Bukti Surat / Foto</th><th class="px-4 py-2.5 text-right no-print">Aksi</th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <?php foreach ($filteredAbs as $a): ?>
              <tr>
                <td class="px-4 py-2.5 font-mono tabular-nums whitespace-nowrap"><?= e(format_tanggal($a['tanggal'])) ?></td>
                <td class="px-4 py-2.5 font-semibold text-slate-900"><?= e($a['siswa_nama'] ?: $a['siswa_id']) ?></td>
                <td class="px-4 py-2.5 font-bold <?= $a['status'] === 'Sakit' ? 'text-amber-700' : ($a['status'] === 'Izin' ? 'text-blue-700' : 'text-rose-700') ?>"><?= e($a['status']) ?></td>
                <td class="px-4 py-2.5"><?= e($a['keterangan'] ?: '—') ?></td>
                <td class="px-4 py-2.5 whitespace-nowrap space-x-2">
                  <?php if (!empty($a['bukti_file_name'])): ?>
                    <a href="download-bukti.php?file=<?= e(rawurlencode((string)$a['bukti_file_name'])) ?>" target="_blank" class="text-teal-700 font-semibold hover:underline">Lihat File</a>
                  <?php else: ?>
                    <span class="text-slate-400">Tidak ada</span>
                  <?php endif; ?>
                  <?php if (!empty($a['drive_file_url']) && preg_match('#^https?://#i', (string)$a['drive_file_url'])): ?>
                    <a href="<?= e($a['drive_file_url']) ?>" target="_blank" rel="noopener noreferrer" class="text-blue-700 font-semibold hover:underline">Drive</a>
                  <?php endif; ?>
                </td>
                <td class="px-4 py-2.5 text-right no-print">
                  <?php if (is_admin()): ?>
                    <form method="post" action="index.php?menu=absensi&bulan=<?= e($selectedMonth) ?>" class="inline" onsubmit="return confirm('Hapus catatan absensi ini?')">
                      <?= csrf_field() ?>
                      <input type="hidden" name="op" value="delete_absensi" />
                      <input type="hidden" name="id" value="<?= e($a['id']) ?>" />
                      <button type="submit" class="text-rose-600 font-semibold hover:underline">Hapus</button>
                    </form>
                  <?php else: ?>
                    <span class="text-slate-400">—</span>
                  <?php endif; ?>
                </td>
              </tr>
            <?php endforeach; ?>
            <?php if (empty($filteredAbs)): ?>
              <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">Belum ada catatan absensi pada periode ini.</td></tr>
            <?php endif; ?>
          </tbody>
        </table>
      </div>
    </section>

  <?php elseif ($activeTab === 'rekap'): ?>
    <section class="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div class="p-4 border-b border-slate-200">
        <h3 class="text-sm font-bold text-slate-900">Rekap Ketidakhadiran per Siswa — <?= e(format_bulan_tahun($selectedMonth)) ?></h3>
      </div>

      <!-- Mobile Card List Rekap -->
      <div class="md:hidden divide-y divide-slate-100">
        <?php foreach ($rekapSiswa as $r): ?>
          <div class="p-3.5 space-y-2">
            <div>
              <p class="text-sm font-bold text-slate-900 truncate"><?= e($r['nama']) ?></p>
              <p class="text-[11px] font-mono text-slate-500 tabular-nums"><?= e($r['nis']) ?></p>
            </div>
            <div class="grid grid-cols-4 gap-1.5 text-center">
              <div class="rounded-lg bg-amber-50 py-1.5"><p class="text-[10px] font-semibold text-amber-700">Sakit</p><p class="font-mono text-xs font-bold text-amber-800 tabular-nums"><?= (int)$r['Sakit'] ?></p></div>
              <div class="rounded-lg bg-blue-50 py-1.5"><p class="text-[10px] font-semibold text-blue-700">Izin</p><p class="font-mono text-xs font-bold text-blue-800 tabular-nums"><?= (int)$r['Izin'] ?></p></div>
              <div class="rounded-lg bg-rose-50 py-1.5"><p class="text-[10px] font-semibold text-rose-700">Alpha</p><p class="font-mono text-xs font-bold text-rose-800 tabular-nums"><?= (int)$r['Alpha'] ?></p></div>
              <div class="rounded-lg bg-slate-100 py-1.5"><p class="text-[10px] font-semibold text-slate-600">Total</p><p class="font-mono text-xs font-bold text-slate-900 tabular-nums"><?= (int)$r['Total'] ?></p></div>
            </div>
          </div>
        <?php endforeach; ?>
      </div>

      <div class="hidden md:block overflow-x-auto">
        <table class="waliku-table app-table w-full text-xs">
          <thead class="bg-slate-50 text-left text-slate-600 border-b">
            <tr><th class="px-4 py-2.5">NIS</th><th class="px-4 py-2.5">Nama Siswa</th><th class="px-4 py-2.5 text-right">Sakit</th><th class="px-4 py-2.5 text-right">Izin</th><th class="px-4 py-2.5 text-right">Alpha</th><th class="px-4 py-2.5 text-right">Total</th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <?php foreach ($rekapSiswa as $r): ?>
              <tr>
                <td class="px-4 py-2.5 font-mono tabular-nums"><?= e($r['nis']) ?></td>
                <td class="px-4 py-2.5 font-semibold text-slate-900"><?= e($r['nama']) ?></td>
                <td class="px-4 py-2.5 text-right font-mono tabular-nums text-amber-700 font-bold"><?= (int)$r['Sakit'] ?></td>
                <td class="px-4 py-2.5 text-right font-mono tabular-nums text-blue-700 font-bold"><?= (int)$r['Izin'] ?></td>
                <td class="px-4 py-2.5 text-right font-mono tabular-nums text-rose-700 font-bold"><?= (int)$r['Alpha'] ?></td>
                <td class="px-4 py-2.5 text-right font-mono tabular-nums font-bold"><?= (int)$r['Total'] ?></td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    </section>

  <?php elseif ($activeTab === 'drive-bukti' && is_admin()): ?>
    <section class="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
      <div>
        <h2 class="text-base font-bold text-slate-900">Pengiriman Bukti Surat / Foto Absensi ke Google Drive</h2>
        <p class="text-xs text-slate-500 mt-1">Gunakan URL Bridge Google Apps Script Khusus Bukti dengan Folder ID tujuan <code class="px-1.5 py-0.5 bg-slate-100 rounded font-mono">1UEAf8UHivKLynduD5D2kNi9ivhLZiKic</code>.</p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">ID Folder Google Drive Bukti</label>
            <input id="proof-folder-id" type="text" value="1UEAf8UHivKLynduD5D2kNi9ivhLZiKic" class="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-xl" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">URL Bridge Apps Script Khusus Bukti</label>
            <input id="proof-bridge-url" type="url" placeholder="https://script.google.com/macros/s/.../exec" class="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-xl" />
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" onclick="saveProofCfg()" class="btn-indigo px-4 py-2 min-h-[42px] text-xs font-bold">Simpan Konfigurasi</button>
            <button type="button" onclick="testProofCfg()" class="btn-secondary px-4 py-2 min-h-[42px] bg-slate-100 text-slate-800 text-xs font-bold">Uji Koneksi Bridge</button>
          </div>
          <p id="proof-bridge-msg" class="text-xs font-semibold text-slate-600"></p>
        </div>
        <div class="bg-slate-900 text-slate-100 rounded-xl p-4 text-[11px] font-mono overflow-x-auto">
<pre>function doPost(e) {
  var body = JSON.parse(e.postData.contents || '{}');
  if (body.action === 'ping') {
    var f = DriveApp.getFolderById(body.folderId);
    return ContentService.createTextOutput(JSON.stringify({ ok: true, folderName: f.getName() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  var folder = DriveApp.getFolderById(body.folderId || '1UEAf8UHivKLynduD5D2kNi9ivhLZiKic');
  var bytes = Utilities.base64Decode(body.fileBase64);
  var blob = Utilities.newBlob(bytes, body.mimeType || 'application/octet-stream', body.fileName);
  var file = folder.createFile(blob);
  return ContentService.createTextOutput(JSON.stringify({ ok: true, fileId: file.getId(), fileUrl: file.getUrl() }))
    .setMimeType(ContentService.MimeType.JSON);
}</pre>
        </div>
      </div>
    </section>
    <script>
      const PROOF_KEY = 'waliku_php_proof_drive_cfg';
      (function () {
        try {
          const saved = JSON.parse(localStorage.getItem(PROOF_KEY) || '{}');
          if (saved.folderId) document.getElementById('proof-folder-id').value = saved.folderId;
          if (saved.bridgeUrl) document.getElementById('proof-bridge-url').value = saved.bridgeUrl;
        } catch {}
      })();
      function saveProofCfg() {
        const cfg = {
          folderId: document.getElementById('proof-folder-id').value.trim(),
          bridgeUrl: document.getElementById('proof-bridge-url').value.trim(),
        };
        localStorage.setItem(PROOF_KEY, JSON.stringify(cfg));
        document.getElementById('proof-bridge-msg').textContent = 'Konfigurasi Bridge Bukti disimpan.';
      }
      async function testProofCfg() {
        saveProofCfg();
        const url = document.getElementById('proof-bridge-url').value.trim();
        const folderId = document.getElementById('proof-folder-id').value.trim();
        if (!url) return alert('Masukkan URL Bridge Apps Script terlebih dahulu.');
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'ping', folderId }),
        });
        const data = await res.json();
        document.getElementById('proof-bridge-msg').textContent = data.ok ? 'Terhubung ke folder: ' + data.folderName : ('Gagal: ' + (data.error || 'Error'));
      }
    </script>
  <?php endif; ?>
</div>
