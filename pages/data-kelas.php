<?php
/**
 * Menu: Data Kelas (/pages/data-kelas.php)
 */
if (!defined('WALIKU_APP')) {
    header('Location: ../index.php?menu=data-kelas');
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $op = trim((string)($_POST['op'] ?? ''));

    if ($op === 'save_kelas') {
        $id = trim((string)($_POST['id'] ?? '')) ?: ('kls_' . bin2hex(random_bytes(5)));
        $namaKelas = trim((string)($_POST['nama_kelas'] ?? ''));
        $namaWali = trim((string)($_POST['nama_wali_kelas'] ?? ''));
        if ($namaKelas === '' || $namaWali === '') {
            set_flash('Nama kelas dan nama wali kelas wajib diisi.', 'error');
            redirect_menu('data-kelas');
        }
        $stmt = $pdo->prepare(
            'INSERT INTO kelas (id, nama_kelas, tingkat, jurusan, tahun_ajaran, semester, nama_wali_kelas, nip_wali_kelas, nama_sekolah, ruang_kelas, iuran_kas_bulanan, kkm_default)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               nama_kelas=VALUES(nama_kelas), tingkat=VALUES(tingkat), jurusan=VALUES(jurusan),
               tahun_ajaran=VALUES(tahun_ajaran), semester=VALUES(semester), nama_wali_kelas=VALUES(nama_wali_kelas),
               nip_wali_kelas=VALUES(nip_wali_kelas), nama_sekolah=VALUES(nama_sekolah),
               ruang_kelas=VALUES(ruang_kelas), iuran_kas_bulanan=VALUES(iuran_kas_bulanan), kkm_default=VALUES(kkm_default)'
        );
        $stmt->execute([
            $id,
            $namaKelas,
            trim((string)($_POST['tingkat'] ?? 'X')),
            trim((string)($_POST['jurusan'] ?? '')),
            trim((string)($_POST['tahun_ajaran'] ?? '2026/2027')),
            in_array(($_POST['semester'] ?? 'Ganjil'), ['Ganjil', 'Genap'], true) ? $_POST['semester'] : 'Ganjil',
            $namaWali,
            trim((string)($_POST['nip_wali_kelas'] ?? '')),
            trim((string)($_POST['nama_sekolah'] ?? '')),
            trim((string)($_POST['ruang_kelas'] ?? '')),
            max(0, (int)($_POST['iuran_kas_bulanan'] ?? 25000)),
            max(0, min(100, (int)($_POST['kkm_default'] ?? 75))),
        ]);
        $_SESSION['waliku_active_kelas_id'] = $id;
        set_flash('Data kelas berhasil disimpan ke MySQL.');
        redirect_menu('data-kelas');
    }

    if ($op === 'delete_kelas') {
        if (!is_admin()) {
            set_flash('Akun Siswa tidak memiliki izin menghapus kelas.', 'error');
            redirect_menu('data-kelas');
        }
        $id = trim((string)($_POST['id'] ?? ''));
        $count = (int)$pdo->query('SELECT COUNT(*) FROM kelas')->fetchColumn();
        if ($count <= 1) {
            set_flash('Minimal harus tersedia 1 kelas aktif.', 'error');
            redirect_menu('data-kelas');
        }
        $pdo->prepare('DELETE FROM nilai_siswa WHERE kelas_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM mata_pelajaran WHERE kelas_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM absensi WHERE kelas_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM transaksi_kas WHERE kelas_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM siswa WHERE kelas_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM kelas WHERE id = ?')->execute([$id]);
        unset($_SESSION['waliku_active_kelas_id']);
        set_flash('Kelas beserta data terkait berhasil dihapus.');
        redirect_menu('data-kelas');
    }

    if ($op === 'save_mapel') {
        $id = trim((string)($_POST['mapel_id'] ?? '')) ?: ('mpl_' . bin2hex(random_bytes(5)));
        $kelasId = trim((string)($_POST['kelas_id'] ?? ($activeKelas['id'] ?? '')));
        $kode = strtoupper(trim((string)($_POST['kode'] ?? '')));
        $nama = trim((string)($_POST['nama'] ?? ''));
        $kkm = max(0, min(100, (int)($_POST['kkm'] ?? 75)));
        if ($kelasId === '' || $kode === '' || $nama === '') {
            set_flash('Kode dan nama mata pelajaran wajib diisi.', 'error');
            redirect_menu('data-kelas');
        }
        $pdo->prepare(
            'INSERT INTO mata_pelajaran (id, kelas_id, kode, nama, kkm) VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE kode=VALUES(kode), nama=VALUES(nama), kkm=VALUES(kkm)'
        )->execute([$id, $kelasId, $kode, $nama, $kkm]);
        set_flash('Mata pelajaran berhasil disimpan.');
        redirect_menu('data-kelas');
    }

    if ($op === 'delete_mapel') {
        if (!is_admin()) {
            set_flash('Akun Siswa tidak memiliki izin menghapus mata pelajaran.', 'error');
            redirect_menu('data-kelas');
        }
        $id = trim((string)($_POST['mapel_id'] ?? ''));
        $pdo->prepare('DELETE FROM nilai_siswa WHERE mapel_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM mata_pelajaran WHERE id = ?')->execute([$id]);
        set_flash('Mata pelajaran dihapus.');
        redirect_menu('data-kelas');
    }
}

$countRows = $pdo->query('SELECT kelas_id, COUNT(*) AS total FROM siswa GROUP BY kelas_id')->fetchAll();
$studentCountMap = [];
foreach ($countRows as $r) {
    $studentCountMap[$r['kelas_id']] = (int)$r['total'];
}

$editKelas = null;
if (!empty($_GET['edit_kelas'])) {
    $editId = trim((string)$_GET['edit_kelas']);
    foreach ($kelasList as $k) {
        if ($k['id'] === $editId) {
            $editKelas = $k;
            break;
        }
    }
}

$stmtMapel = $pdo->prepare('SELECT * FROM mata_pelajaran WHERE kelas_id = ? ORDER BY nama ASC');
$stmtMapel->execute([$activeKelas['id'] ?? '']);
$mapelList = $stmtMapel->fetchAll();
?>

<div class="space-y-5 sm:space-y-6">
  <!-- Form Tambah / Edit Kelas -->
  <section class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 class="text-base font-bold text-slate-900">
          <?= $editKelas ? 'Edit Data Kelas: ' . e($editKelas['nama_kelas']) : 'Tambah Kelas Baru' ?>
        </h2>
        <p class="text-xs text-slate-500">Atur identitas kelas, wali kelas, target iuran kas bulanan, dan KKM.</p>
      </div>
      <?php if ($editKelas): ?>
        <a href="index.php?menu=data-kelas" class="btn-secondary px-3.5 py-2 min-h-[40px] inline-flex items-center text-xs font-semibold bg-slate-100 text-slate-700 whitespace-nowrap shrink-0">Batal Edit</a>
      <?php endif; ?>
    </div>

    <form method="post" action="index.php?menu=data-kelas" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <?= csrf_field() ?>
      <input type="hidden" name="op" value="save_kelas" />
      <input type="hidden" name="id" value="<?= e($editKelas['id'] ?? '') ?>" />

      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Kelas *</label>
        <input type="text" name="nama_kelas" required value="<?= e($editKelas['nama_kelas'] ?? '') ?>" placeholder="X IPA 1" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Tingkat</label>
        <input type="text" name="tingkat" value="<?= e($editKelas['tingkat'] ?? 'X') ?>" placeholder="X / XI / XII" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Jurusan / Program</label>
        <input type="text" name="jurusan" value="<?= e($editKelas['jurusan'] ?? 'MIPA') ?>" placeholder="MIPA / IPS" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Tahun Ajaran</label>
        <input type="text" name="tahun_ajaran" value="<?= e($editKelas['tahun_ajaran'] ?? '2026/2027') ?>" placeholder="2026/2027" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Semester</label>
        <select name="semester" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl">
          <option value="Ganjil" <?= ($editKelas['semester'] ?? 'Ganjil') === 'Ganjil' ? 'selected' : '' ?>>Ganjil</option>
          <option value="Genap" <?= ($editKelas['semester'] ?? '') === 'Genap' ? 'selected' : '' ?>>Genap</option>
        </select>
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Wali Kelas *</label>
        <input type="text" name="nama_wali_kelas" required value="<?= e($editKelas['nama_wali_kelas'] ?? ($activeKelas['nama_wali_kelas'] ?? '')) ?>" placeholder="Nama Guru" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">NIP Wali Kelas</label>
        <input type="text" name="nip_wali_kelas" value="<?= e($editKelas['nip_wali_kelas'] ?? ($activeKelas['nip_wali_kelas'] ?? '')) ?>" placeholder="NIP" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Sekolah</label>
        <input type="text" name="nama_sekolah" value="<?= e($editKelas['nama_sekolah'] ?? ($activeKelas['nama_sekolah'] ?? '')) ?>" placeholder="SMA Negeri 1..." class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Ruang Kelas</label>
        <input type="text" name="ruang_kelas" value="<?= e($editKelas['ruang_kelas'] ?? '') ?>" placeholder="Gedung B · 204" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Iuran Kas Bulanan (Rp)</label>
        <input type="number" name="iuran_kas_bulanan" min="0" value="<?= (int)($editKelas['iuran_kas_bulanan'] ?? 25000) ?>" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl tabular-nums" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">KKM Default</label>
        <input type="number" name="kkm_default" min="0" max="100" value="<?= (int)($editKelas['kkm_default'] ?? 75) ?>" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl tabular-nums" />
      </div>
      <div class="flex items-end">
        <button type="submit" class="btn-indigo w-full py-2.5 min-h-[44px] px-4 text-xs font-bold whitespace-nowrap shrink-0">
          <?= $editKelas ? 'Perbarui Kelas' : 'Tambah Kelas' ?>
        </button>
      </div>
    </form>
  </section>

  <!-- Grid Kartu Kelas -->
  <section class="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
    <?php foreach ($kelasList as $k): ?>
      <?php $isAct = $activeKelas && $k['id'] === $activeKelas['id']; ?>
      <div class="card-lift bg-white rounded-2xl border overflow-hidden <?= $isAct ? 'border-blue-600 shadow-md' : 'border-slate-200' ?>">
        <div class="h-1.5 w-full bg-gradient-to-r from-blue-600 to-teal-500"></div>
        <div class="p-4 sm:p-5 space-y-3">
          <div class="flex items-start justify-between gap-2.5">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <h3 class="text-base sm:text-lg font-bold text-slate-900 truncate"><?= e($k['nama_kelas']) ?></h3>
                <?php if ($isAct): ?>
                  <span class="text-xs font-bold text-blue-700 shrink-0">✓ Aktif</span>
                <?php endif; ?>
              </div>
              <p class="text-xs text-slate-500 mt-0.5">Tingkat <?= e($k['tingkat']) ?> · <?= e($k['jurusan']) ?> · TA <?= e($k['tahun_ajaran']) ?> (<?= e($k['semester']) ?>)</p>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <a href="index.php?menu=data-kelas&edit_kelas=<?= e(rawurlencode($k['id'])) ?>" class="px-3 py-2 min-h-[38px] inline-flex items-center text-xs font-semibold text-blue-700 bg-blue-50 rounded-xl whitespace-nowrap shrink-0">Edit</a>
              <?php if (is_admin() && count($kelasList) > 1): ?>
                <form method="post" action="index.php?menu=data-kelas" onsubmit="return confirm('Hapus kelas ini beserta semua siswa, kas, dan absensinya?')">
                  <?= csrf_field() ?>
                  <input type="hidden" name="op" value="delete_kelas" />
                  <input type="hidden" name="id" value="<?= e($k['id']) ?>" />
                  <button type="submit" class="px-3 py-2 min-h-[38px] inline-flex items-center text-xs font-semibold text-rose-700 bg-rose-50 rounded-xl whitespace-nowrap shrink-0">Hapus</button>
                </form>
              <?php endif; ?>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl">
            <div><span class="text-slate-500 block">Wali Kelas</span><span class="font-semibold text-slate-800"><?= e($k['nama_wali_kelas'] ?: '—') ?></span></div>
            <div><span class="text-slate-500 block">Sekolah</span><span class="font-semibold text-slate-800"><?= e($k['nama_sekolah'] ?: '—') ?></span></div>
            <div><span class="text-slate-500 block">Jumlah Siswa</span><span class="font-bold text-slate-900 tabular-nums"><?= (int)($studentCountMap[$k['id']] ?? 0) ?> siswa</span></div>
            <div><span class="text-slate-500 block">Iuran Kas</span><span class="font-mono font-bold text-emerald-700 tabular-nums"><?= e(format_rupiah((int)$k['iuran_kas_bulanan'])) ?>/bln</span></div>
          </div>

          <?php if (!$isAct): ?>
            <a href="index.php?menu=data-kelas&set_kelas=<?= e(rawurlencode($k['id'])) ?>" class="w-full sm:w-auto px-3.5 py-2.5 min-h-[42px] inline-flex items-center justify-center bg-teal-50 text-xs font-bold text-teal-700 hover:bg-teal-100 rounded-xl">
              Jadikan Kelas Aktif →
            </a>
          <?php endif; ?>
        </div>
      </div>
    <?php endforeach; ?>
  </section>

  <!-- Mata Pelajaran Kelas Aktif -->
  <?php if ($activeKelas): ?>
    <section class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
      <div>
        <h3 class="text-base font-bold text-slate-900">Mata Pelajaran — <?= e($activeKelas['nama_kelas']) ?></h3>
        <p class="text-xs text-slate-500">Daftar mata pelajaran dan KKM pada kelas aktif.</p>
      </div>
      <form method="post" action="index.php?menu=data-kelas" class="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
        <?= csrf_field() ?>
        <input type="hidden" name="op" value="save_mapel" />
        <input type="hidden" name="kelas_id" value="<?= e($activeKelas['id']) ?>" />
        <input type="text" name="kode" required placeholder="Kode (cth: MAT)" class="px-3 py-2 text-xs border border-slate-300 rounded-xl" />
        <input type="text" name="nama" required placeholder="Nama Mata Pelajaran" class="px-3 py-2 text-xs border border-slate-300 rounded-xl sm:col-span-2" />
        <div class="flex gap-2">
          <input type="number" name="kkm" value="<?= (int)$activeKelas['kkm_default'] ?>" min="0" max="100" class="w-24 px-3 py-2 text-xs border border-slate-300 rounded-xl tabular-nums" />
          <button type="submit" class="btn-primary flex-1 py-2.5 min-h-[42px] px-3 text-xs font-bold whitespace-nowrap shrink-0">Simpan Mapel</button>
        </div>
      </form>

      <!-- Mobile Mapel Card List -->
      <div class="md:hidden divide-y divide-slate-100 border-t border-slate-200">
        <?php foreach ($mapelList as $mp): ?>
          <div class="py-3 flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-sm font-semibold text-slate-900 truncate"><?= e($mp['nama']) ?></p>
              <p class="text-xs text-slate-500 font-mono mt-0.5"><?= e($mp['kode']) ?> · KKM <strong class="text-slate-700"><?= (int)$mp['kkm'] ?></strong></p>
            </div>
            <?php if (is_admin()): ?>
              <form method="post" action="index.php?menu=data-kelas" class="shrink-0" onsubmit="return confirm('Hapus mata pelajaran ini?')">
                <?= csrf_field() ?>
                <input type="hidden" name="op" value="delete_mapel" />
                <input type="hidden" name="mapel_id" value="<?= e($mp['id']) ?>" />
                <button type="submit" class="px-3 py-2 min-h-[38px] text-xs font-semibold text-rose-600 bg-rose-50 rounded-xl">Hapus</button>
              </form>
            <?php endif; ?>
          </div>
        <?php endforeach; ?>
        <?php if (empty($mapelList)): ?>
          <p class="py-5 text-center text-xs text-slate-400">Belum ada mata pelajaran untuk kelas ini.</p>
        <?php endif; ?>
      </div>

      <div class="hidden md:block overflow-x-auto">
        <table class="waliku-table app-table w-full text-xs border-t border-slate-200">
          <thead class="bg-slate-50 text-left text-slate-600">
            <tr><th class="px-3 py-2.5">Kode</th><th class="px-3 py-2.5">Mata Pelajaran</th><th class="px-3 py-2.5">KKM</th><th class="px-3 py-2.5 text-right">Aksi</th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <?php foreach ($mapelList as $mp): ?>
              <tr>
                <td class="px-3 py-2.5 font-mono font-bold"><?= e($mp['kode']) ?></td>
                <td class="px-3 py-2.5 font-medium"><?= e($mp['nama']) ?></td>
                <td class="px-3 py-2.5 font-mono tabular-nums"><?= (int)$mp['kkm'] ?></td>
                <td class="px-3 py-2.5 text-right">
                  <?php if (is_admin()): ?>
                    <form method="post" action="index.php?menu=data-kelas" class="inline" onsubmit="return confirm('Hapus mata pelajaran ini?')">
                      <?= csrf_field() ?>
                      <input type="hidden" name="op" value="delete_mapel" />
                      <input type="hidden" name="mapel_id" value="<?= e($mp['id']) ?>" />
                      <button type="submit" class="text-rose-600 font-semibold">Hapus</button>
                    </form>
                  <?php else: ?>
                    <span class="text-slate-400">—</span>
                  <?php endif; ?>
                </td>
              </tr>
            <?php endforeach; ?>
            <?php if (empty($mapelList)): ?>
              <tr><td colspan="4" class="px-3 py-5 text-center text-slate-400">Belum ada mata pelajaran untuk kelas ini.</td></tr>
            <?php endif; ?>
          </tbody>
        </table>
      </div>
    </section>
  <?php endif; ?>
</div>
