<?php
/**
 * Menu: Backup & Restore (/pages/backup-restore.php)
 */
if (!defined('WALIKU_APP')) {
    header('Location: ../index.php?menu=backup-restore');
    exit;
}
require_admin_page();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $op = trim((string)($_POST['op'] ?? ''));

    if ($op === 'restore_json') {
        if (empty($_FILES['backup_file']['tmp_name']) || !is_uploaded_file($_FILES['backup_file']['tmp_name'])) {
            set_flash('Pilih file backup .json terlebih dahulu.', 'error');
            redirect_menu('backup-restore');
        }
        $raw = file_get_contents($_FILES['backup_file']['tmp_name']);
        $parsed = json_decode((string)$raw, true);
        if (!is_array($parsed)) {
            set_flash('File JSON tidak valid atau rusak.', 'error');
            redirect_menu('backup-restore');
        }
        $kelasRows = $parsed['kelasList'] ?? ($parsed['data']['kelasList'] ?? null);
        $siswaRows = $parsed['siswaList'] ?? ($parsed['data']['siswaList'] ?? []);
        $kasRows = $parsed['transaksiKasList'] ?? ($parsed['data']['transaksiKasList'] ?? []);
        $absRows = $parsed['absensiList'] ?? ($parsed['data']['absensiList'] ?? []);

        if (!is_array($kelasRows) || count($kelasRows) === 0) {
            set_flash('Struktur file backup tidak memiliki data kelas yang valid.', 'error');
            redirect_menu('backup-restore');
        }

        try {
            $pdo->beginTransaction();
            $stKelas = $pdo->prepare(
                'INSERT INTO kelas (id, nama_kelas, tingkat, jurusan, tahun_ajaran, semester, nama_wali_kelas, nip_wali_kelas, nama_sekolah, ruang_kelas, iuran_kas_bulanan, kkm_default)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE nama_kelas=VALUES(nama_kelas), nama_wali_kelas=VALUES(nama_wali_kelas), iuran_kas_bulanan=VALUES(iuran_kas_bulanan)'
            );
            foreach ($kelasRows as $k) {
                if (!is_array($k) || empty($k['id'])) continue;
                $stKelas->execute([
                    (string)$k['id'],
                    (string)($k['nama_kelas'] ?? ($k['namaKelas'] ?? 'Kelas')),
                    (string)($k['tingkat'] ?? 'X'),
                    (string)($k['jurusan'] ?? ''),
                    (string)($k['tahun_ajaran'] ?? ($k['tahunAjaran'] ?? '2026/2027')),
                    in_array(($k['semester'] ?? 'Ganjil'), ['Ganjil', 'Genap'], true) ? $k['semester'] : 'Ganjil',
                    (string)($k['nama_wali_kelas'] ?? ($k['namaWaliKelas'] ?? '')),
                    (string)($k['nip_wali_kelas'] ?? ($k['nipWaliKelas'] ?? '')),
                    (string)($k['nama_sekolah'] ?? ($k['namaSekolah'] ?? '')),
                    (string)($k['ruang_kelas'] ?? ($k['ruangKelas'] ?? '')),
                    (int)($k['iuran_kas_bulanan'] ?? ($k['iuranKasBulanan'] ?? 25000)),
                    (int)($k['kkm_default'] ?? ($k['kkmDefault'] ?? 75)),
                ]);
            }

            $fallbackKelasId = (string)($kelasRows[0]['id'] ?? '');
            $stSiswa = $pdo->prepare(
                'INSERT INTO siswa (id, kelas_id, nis, nisn, nama, jenis_kelamin, tempat_lahir, tanggal_lahir, nama_ortu, no_hp_ortu, jabatan_kelas, alamat, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE nama=VALUES(nama), status=VALUES(status), jabatan_kelas=VALUES(jabatan_kelas)'
            );
            foreach ($siswaRows as $s) {
                if (!is_array($s) || empty($s['id'])) continue;
                $stSiswa->execute([
                    (string)$s['id'],
                    (string)($s['kelas_id'] ?? ($s['kelasId'] ?? $fallbackKelasId)),
                    (string)($s['nis'] ?? ''),
                    (string)($s['nisn'] ?? ''),
                    (string)($s['nama'] ?? 'Siswa'),
                    ($s['jenis_kelamin'] ?? ($s['jenisKelamin'] ?? 'L')) === 'P' ? 'P' : 'L',
                    (string)($s['tempat_lahir'] ?? ($s['tempatLahir'] ?? '')),
                    (string)($s['tanggal_lahir'] ?? ($s['tanggalLahir'] ?? '')),
                    (string)($s['nama_ortu'] ?? ($s['namaOrtu'] ?? '')),
                    (string)($s['no_hp_ortu'] ?? ($s['noHpOrtu'] ?? '')),
                    (string)($s['jabatan_kelas'] ?? ($s['jabatanKelas'] ?? 'Anggota')),
                    (string)($s['alamat'] ?? ''),
                    in_array(($s['status'] ?? 'Aktif'), ['Aktif', 'Pindah', 'Mutasi'], true) ? $s['status'] : 'Aktif',
                ]);
            }

            $stKas = $pdo->prepare(
                'INSERT INTO transaksi_kas (id, kelas_id, bulan, tanggal, tipe, kategori, siswa_id, siswa_nama, deskripsi, nominal)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE nominal=VALUES(nominal), deskripsi=VALUES(deskripsi)'
            );
            foreach ($kasRows as $t) {
                if (!is_array($t) || empty($t['id'])) continue;
                $tgl = (string)($t['tanggal'] ?? date('Y-m-d'));
                if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $tgl)) $tgl = date('Y-m-d');
                $stKas->execute([
                    (string)$t['id'],
                    (string)($t['kelas_id'] ?? ($t['kelasId'] ?? $fallbackKelasId)),
                    (string)($t['bulan'] ?? substr($tgl, 0, 7)),
                    $tgl,
                    ($t['tipe'] ?? 'Pemasukan') === 'Pengeluaran' ? 'Pengeluaran' : 'Pemasukan',
                    (string)($t['kategori'] ?? 'Kelas'),
                    $t['siswa_id'] ?? ($t['siswaId'] ?? null),
                    $t['siswa_nama'] ?? ($t['siswaNama'] ?? null),
                    (string)($t['deskripsi'] ?? ''),
                    (int)($t['nominal'] ?? 0),
                ]);
            }

            $stAbs = $pdo->prepare(
                'INSERT INTO absensi (id, kelas_id, siswa_id, tanggal, status, keterangan)
                 VALUES (?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE status=VALUES(status), keterangan=VALUES(keterangan)'
            );
            foreach ($absRows as $a) {
                if (!is_array($a) || empty($a['id'])) continue;
                $tglA = (string)($a['tanggal'] ?? date('Y-m-d'));
                if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $tglA)) $tglA = date('Y-m-d');
                $stAbs->execute([
                    (string)$a['id'],
                    (string)($a['kelas_id'] ?? ($a['kelasId'] ?? $fallbackKelasId)),
                    (string)($a['siswa_id'] ?? ($a['siswaId'] ?? '')),
                    $tglA,
                    in_array(($a['status'] ?? 'Sakit'), ['Sakit', 'Izin', 'Alpha'], true) ? $a['status'] : 'Sakit',
                    (string)($a['keterangan'] ?? ''),
                ]);
            }
            $pdo->commit();
            set_flash('Restore data JSON ke MySQL berhasil diselesaikan.');
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            set_flash('Gagal memulihkan data JSON ke MySQL.', 'error');
        }
        redirect_menu('backup-restore');
    }
}

$stats = [
    'kelas' => (int)$pdo->query('SELECT COUNT(*) FROM kelas')->fetchColumn(),
    'siswa' => (int)$pdo->query('SELECT COUNT(*) FROM siswa')->fetchColumn(),
    'kas' => (int)$pdo->query('SELECT COUNT(*) FROM transaksi_kas')->fetchColumn(),
    'absensi' => (int)$pdo->query('SELECT COUNT(*) FROM absensi')->fetchColumn(),
];
?>

<div class="space-y-5 sm:space-y-6">
  <!-- Ringkasan Database MySQL -->
  <section class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
    <div class="theme-kpi-card card-lift bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4"><p class="text-[11px] sm:text-xs text-slate-500">Total Kelas</p><p class="text-xl sm:text-2xl font-bold tabular-nums mt-1"><?= $stats['kelas'] ?></p></div>
    <div class="theme-kpi-card card-lift bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4"><p class="text-[11px] sm:text-xs text-slate-500">Total Siswa</p><p class="text-xl sm:text-2xl font-bold tabular-nums mt-1"><?= $stats['siswa'] ?></p></div>
    <div class="theme-kpi-card card-lift bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4"><p class="text-[11px] sm:text-xs text-slate-500">Total Transaksi Kas</p><p class="text-xl sm:text-2xl font-bold tabular-nums mt-1"><?= $stats['kas'] ?></p></div>
    <div class="theme-kpi-card card-lift bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4"><p class="text-[11px] sm:text-xs text-slate-500">Total Catatan Absensi</p><p class="text-xl sm:text-2xl font-bold tabular-nums mt-1"><?= $stats['absensi'] ?></p></div>
  </section>

  <!-- Backup Lokal & Restore MySQL -->
  <section class="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
    <div class="card-lift bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
      <h2 class="text-base font-bold text-slate-900">Backup Lokal (.json) dari MySQL</h2>
      <p class="text-xs text-slate-600 leading-relaxed">Unduh salinan lengkap seluruh tabel kelas, siswa, transaksi kas, dan absensi dari database MySQL dalam format JSON.</p>
      <a href="api.php?action=export_json" class="btn-indigo w-full sm:w-auto inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] text-xs font-bold">
        Unduh Backup MySQL (.json)
      </a>
    </div>

    <div class="card-lift bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
      <h2 class="text-base font-bold text-slate-900">Restore Data ke MySQL</h2>
      <p class="text-xs text-slate-600 leading-relaxed">Unggah file backup <code class="font-mono">.json</code> WaliKu untuk memulihkan atau menggabungkan data ke MySQL.</p>
      <form method="post" action="index.php?menu=backup-restore" enctype="multipart/form-data" class="flex flex-col sm:flex-row sm:items-center gap-3">
        <?= csrf_field() ?>
        <input type="hidden" name="op" value="restore_json" />
        <input type="file" name="backup_file" accept=".json,application/json" required class="w-full sm:flex-1 text-xs text-slate-600 py-1.5" />
        <button type="submit" class="btn-primary w-full sm:w-auto px-4 py-2.5 min-h-[44px] text-xs font-bold whitespace-nowrap shrink-0">
          Restore ke MySQL
        </button>
      </form>
    </div>
  </section>

  <!-- Backup Terjadwal Google Drive via URL Bridge Apps Script -->
  <section class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
    <div>
      <h2 class="text-base font-bold text-slate-900">Backup ke Google Drive via URL Bridge Apps Script</h2>
      <p class="text-xs text-slate-500 mt-1 break-words">Folder ID Google Drive tujuan: <code class="px-1.5 py-0.5 bg-slate-100 rounded font-mono break-all">1lm0Pc65K9NaCuDXegn-gHFEzAHId2Fn3</code></p>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div class="space-y-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">ID Folder Google Drive Tujuan</label>
          <input id="drive-folder-id" type="text" value="1lm0Pc65K9NaCuDXegn-gHFEzAHId2Fn3" class="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-xl" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">URL Bridge Google Apps Script</label>
          <input id="drive-bridge-url" type="url" placeholder="https://script.google.com/macros/s/.../exec" class="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-xl" />
        </div>
        <div class="flex flex-col sm:flex-row gap-2">
          <button type="button" onclick="saveDriveBridgeCfg()" class="btn-secondary flex-1 px-4 py-2.5 min-h-[44px] bg-slate-800 text-white text-xs font-bold">Simpan Konfigurasi</button>
          <button type="button" onclick="sendDriveBackupNow()" class="btn-primary flex-1 px-4 py-2.5 min-h-[44px] text-xs font-bold">Kirim Backup Sekarang</button>
        </div>
        <p id="drive-bridge-status" class="text-xs font-semibold text-slate-600"></p>
      </div>
      <div class="bg-slate-900 text-slate-100 rounded-xl p-4 text-[11px] font-mono overflow-x-auto">
<pre>function doPost(e) {
  var body = JSON.parse(e.postData.contents || '{}');
  var folder = DriveApp.getFolderById(body.folderId || '1lm0Pc65K9NaCuDXegn-gHFEzAHId2Fn3');
  var file = folder.createFile(body.fileName, body.content, 'application/json');
  return ContentService.createTextOutput(JSON.stringify({ ok: true, fileId: file.getId(), fileUrl: file.getUrl() }))
    .setMimeType(ContentService.MimeType.JSON);
}</pre>
      </div>
    </div>
  </section>
</div>

<script>
const DRIVE_KEY = 'waliku_php_drive_bridge_cfg';
(function () {
  try {
    const c = JSON.parse(localStorage.getItem(DRIVE_KEY) || '{}');
    if (c.folderId) document.getElementById('drive-folder-id').value = c.folderId;
    if (c.bridgeUrl) document.getElementById('drive-bridge-url').value = c.bridgeUrl;
  } catch {}
})();
function saveDriveBridgeCfg() {
  const cfg = {
    folderId: document.getElementById('drive-folder-id').value.trim(),
    bridgeUrl: document.getElementById('drive-bridge-url').value.trim(),
  };
  localStorage.setItem(DRIVE_KEY, JSON.stringify(cfg));
  document.getElementById('drive-bridge-status').textContent = 'Konfigurasi Bridge disimpan.';
}
async function sendDriveBackupNow() {
  saveDriveBridgeCfg();
  const bridgeUrl = document.getElementById('drive-bridge-url').value.trim();
  const folderId = document.getElementById('drive-folder-id').value.trim();
  if (!bridgeUrl) return alert('Masukkan URL Bridge Google Apps Script terlebih dahulu.');
  const st = document.getElementById('drive-bridge-status');
  st.textContent = 'Mengambil data MySQL & mengirim ke Google Drive...';
  const expRes = await fetch('api.php?action=export_json');
  const payload = await expRes.json();
  const fileName = 'waliku-mysql-backup-' + new Date().toISOString().slice(0,19).replace(/[:T]/g,'-') + '.json';
  const sendRes = await fetch(bridgeUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'upload', folderId, fileName, content: JSON.stringify(payload, null, 2) }),
  });
  const out = await sendRes.json();
  st.textContent = out.ok ? ('Backup berhasil terkirim ke Drive (' + fileName + ')') : ('Gagal: ' + (out.error || 'Error'));
}
</script>
