<?php
/**
 * Menu: Data Siswa (/pages/data-siswa.php)
 */
if (!defined('WALIKU_APP')) {
    header('Location: ../index.php?menu=data-siswa');
    exit;
}
$kelasId = $activeKelas['id'] ?? '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $op = trim((string)($_POST['op'] ?? ''));

    if ($op === 'save_siswa') {
        $id = trim((string)($_POST['id'] ?? '')) ?: ('sis_' . bin2hex(random_bytes(5)));
        $nis = trim((string)($_POST['nis'] ?? ''));
        $nama = trim((string)($_POST['nama'] ?? ''));
        if ($kelasId === '' || $nis === '' || $nama === '') {
            set_flash('NIS dan nama lengkap siswa wajib diisi.', 'error');
            redirect_menu('data-siswa');
        }
        $stmt = $pdo->prepare(
            'INSERT INTO siswa (id, kelas_id, nis, nisn, nama, jenis_kelamin, tempat_lahir, tanggal_lahir, nama_ortu, no_hp_ortu, jabatan_kelas, alamat, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               nis=VALUES(nis), nisn=VALUES(nisn), nama=VALUES(nama),
               jenis_kelamin=VALUES(jenis_kelamin), tempat_lahir=VALUES(tempat_lahir), tanggal_lahir=VALUES(tanggal_lahir),
               nama_ortu=VALUES(nama_ortu), no_hp_ortu=VALUES(no_hp_ortu), jabatan_kelas=VALUES(jabatan_kelas),
               alamat=VALUES(alamat), status=VALUES(status)'
        );
        $stmt->execute([
            $id,
            $kelasId,
            $nis,
            trim((string)($_POST['nisn'] ?? '')),
            $nama,
            ($_POST['jenis_kelamin'] ?? 'L') === 'P' ? 'P' : 'L',
            trim((string)($_POST['tempat_lahir'] ?? '')),
            trim((string)($_POST['tanggal_lahir'] ?? '')),
            trim((string)($_POST['nama_ortu'] ?? '')),
            trim((string)($_POST['no_hp_ortu'] ?? '')),
            trim((string)($_POST['jabatan_kelas'] ?? 'Anggota')) ?: 'Anggota',
            trim((string)($_POST['alamat'] ?? '')),
            in_array(($_POST['status'] ?? 'Aktif'), ['Aktif', 'Pindah', 'Mutasi'], true) ? $_POST['status'] : 'Aktif',
        ]);
        set_flash('Data siswa berhasil disimpan ke MySQL.');
        redirect_menu('data-siswa');
    }

    if ($op === 'import_siswa_json') {
        $rawJson = (string)($_POST['rows_json'] ?? '[]');
        $rows = json_decode($rawJson, true);
        if (!is_array($rows) || count($rows) === 0 || $kelasId === '') {
            set_flash('Data impor Excel/CSV kosong atau tidak valid.', 'error');
            redirect_menu('data-siswa');
        }
        $stmt = $pdo->prepare(
            'INSERT INTO siswa (id, kelas_id, nis, nisn, nama, jenis_kelamin, tempat_lahir, tanggal_lahir, nama_ortu, no_hp_ortu, jabatan_kelas, alamat, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $count = 0;
        foreach ($rows as $r) {
            if (!is_array($r) || trim((string)($r['nama'] ?? '')) === '') continue;
            $stmt->execute([
                'sis_' . bin2hex(random_bytes(5)),
                $kelasId,
                trim((string)($r['nis'] ?? '')),
                trim((string)($r['nisn'] ?? '')),
                trim((string)$r['nama']),
                strtoupper(trim((string)($r['jenis_kelamin'] ?? 'L'))) === 'P' ? 'P' : 'L',
                trim((string)($r['tempat_lahir'] ?? '')),
                trim((string)($r['tanggal_lahir'] ?? '')),
                trim((string)($r['nama_ortu'] ?? '')),
                trim((string)($r['no_hp_ortu'] ?? '')),
                trim((string)($r['jabatan_kelas'] ?? 'Anggota')) ?: 'Anggota',
                trim((string)($r['alamat'] ?? '')),
                in_array(($r['status'] ?? 'Aktif'), ['Aktif', 'Pindah', 'Mutasi'], true) ? $r['status'] : 'Aktif',
            ]);
            $count++;
        }
        set_flash($count . ' siswa berhasil diimpor ke MySQL.');
        redirect_menu('data-siswa');
    }

    if ($op === 'delete_siswa') {
        if (!is_admin()) {
            set_flash('Akun Siswa tidak memiliki izin menghapus data siswa.', 'error');
            redirect_menu('data-siswa');
        }
        $id = trim((string)($_POST['id'] ?? ''));
        $pdo->prepare('DELETE FROM nilai_siswa WHERE siswa_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM akun_siswa WHERE siswa_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM absensi WHERE siswa_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM siswa WHERE id = ?')->execute([$id]);
        set_flash('Siswa berhasil dihapus.');
        redirect_menu('data-siswa');
    }
}

$searchQ = trim((string)($_GET['q'] ?? ''));
$statusFilter = trim((string)($_GET['status'] ?? 'ALL'));
$genderFilter = trim((string)($_GET['jk'] ?? 'ALL'));

$stmt = $pdo->prepare('SELECT * FROM siswa WHERE kelas_id = ? ORDER BY nama ASC');
$stmt->execute([$kelasId]);
$allSiswa = $stmt->fetchAll();

$filtered = array_values(array_filter($allSiswa, function ($s) use ($searchQ, $statusFilter, $genderFilter) {
    if ($statusFilter !== 'ALL' && ($s['status'] ?? 'Aktif') !== $statusFilter) return false;
    if ($genderFilter !== 'ALL' && ($s['jenis_kelamin'] ?? 'L') !== $genderFilter) return false;
    if ($searchQ !== '') {
        $q = lower_str($searchQ);
        $hay = lower_str(($s['nama'] ?? '') . ' ' . ($s['nis'] ?? '') . ' ' . ($s['nisn'] ?? '') . ' ' . ($s['jabatan_kelas'] ?? ''));
        if (!str_contains($hay, $q)) return false;
    }
    return true;
}));

$editSiswa = null;
if (!empty($_GET['edit'])) {
    $editId = trim((string)$_GET['edit']);
    foreach ($allSiswa as $s) {
        if ($s['id'] === $editId) {
            $editSiswa = $s;
            break;
        }
    }
}
?>

<div class="space-y-6">
  <!-- Form Tambah / Edit Siswa -->
  <section class="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-base font-bold text-slate-900">
          <?= $editSiswa ? 'Edit Siswa: ' . e($editSiswa['nama']) : 'Tambah Siswa Baru' ?>
        </h2>
        <p class="text-xs text-slate-500">Data tersimpan langsung di tabel MySQL siswa untuk kelas <?= e($activeKelas['nama_kelas'] ?? '') ?>.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto">
        <?php if ($editSiswa): ?>
          <a href="index.php?menu=data-siswa" class="btn-secondary px-3.5 py-2 min-h-[42px] inline-flex items-center text-xs font-semibold bg-slate-100 text-slate-700 whitespace-nowrap shrink-0">Batal Edit</a>
        <?php endif; ?>
        <label class="btn-indigo flex-1 sm:flex-initial inline-flex items-center justify-center px-3.5 py-2 min-h-[42px] text-xs font-bold cursor-pointer whitespace-nowrap shrink-0">
          Impor Excel / CSV
          <input type="file" accept=".xlsx,.xls,.csv" onchange="importExcelSiswa(event)" class="hidden" />
        </label>
        <button type="button" onclick="exportSiswaCsv()" class="btn-secondary flex-1 sm:flex-initial inline-flex items-center justify-center px-3.5 py-2 min-h-[42px] bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold whitespace-nowrap shrink-0">
          Ekspor CSV
        </button>
      </div>
    </div>

    <form id="form-import-siswa" method="post" action="index.php?menu=data-siswa" class="hidden">
      <?= csrf_field() ?>
      <input type="hidden" name="op" value="import_siswa_json" />
      <input type="hidden" name="rows_json" id="import-rows-json" />
    </form>

    <form method="post" action="index.php?menu=data-siswa" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <?= csrf_field() ?>
      <input type="hidden" name="op" value="save_siswa" />
      <input type="hidden" name="id" value="<?= e($editSiswa['id'] ?? '') ?>" />

      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">NIS *</label>
        <input type="text" name="nis" required value="<?= e($editSiswa['nis'] ?? '') ?>" placeholder="261001" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl font-mono" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">NISN</label>
        <input type="text" name="nisn" value="<?= e($editSiswa['nisn'] ?? '') ?>" placeholder="0104829..." class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl font-mono" />
      </div>
      <div class="sm:col-span-2">
        <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap *</label>
        <input type="text" name="nama" required value="<?= e($editSiswa['nama'] ?? '') ?>" placeholder="Nama Lengkap Siswa" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Jenis Kelamin</label>
        <select name="jenis_kelamin" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl">
          <option value="L" <?= ($editSiswa['jenis_kelamin'] ?? 'L') === 'L' ? 'selected' : '' ?>>Laki-laki (L)</option>
          <option value="P" <?= ($editSiswa['jenis_kelamin'] ?? '') === 'P' ? 'selected' : '' ?>>Perempuan (P)</option>
        </select>
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Tempat Lahir</label>
        <input type="text" name="tempat_lahir" value="<?= e($editSiswa['tempat_lahir'] ?? '') ?>" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggal Lahir</label>
        <input type="date" name="tanggal_lahir" value="<?= e($editSiswa['tanggal_lahir'] ?? '') ?>" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Jabatan Kelas</label>
        <input type="text" name="jabatan_kelas" value="<?= e($editSiswa['jabatan_kelas'] ?? 'Anggota') ?>" placeholder="Ketua Kelas / Anggota" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Orang Tua / Wali</label>
        <input type="text" name="nama_ortu" value="<?= e($editSiswa['nama_ortu'] ?? '') ?>" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">No. HP Orang Tua</label>
        <input type="text" name="no_hp_ortu" value="<?= e($editSiswa['no_hp_ortu'] ?? '') ?>" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl font-mono" />
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Status Siswa</label>
        <select name="status" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl">
          <option value="Aktif" <?= ($editSiswa['status'] ?? 'Aktif') === 'Aktif' ? 'selected' : '' ?>>Aktif</option>
          <option value="Pindah" <?= ($editSiswa['status'] ?? '') === 'Pindah' ? 'selected' : '' ?>>Pindah</option>
          <option value="Mutasi" <?= ($editSiswa['status'] ?? '') === 'Mutasi' ? 'selected' : '' ?>>Mutasi</option>
        </select>
      </div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Alamat</label>
        <input type="text" name="alamat" value="<?= e($editSiswa['alamat'] ?? '') ?>" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl" />
      </div>
      <div class="sm:col-span-2 lg:col-span-4 flex justify-end">
        <button type="submit" class="btn-primary w-full sm:w-auto px-5 py-2.5 min-h-[44px] text-xs font-bold whitespace-nowrap shrink-0">
          <?= $editSiswa ? 'Perbarui Data Siswa' : 'Simpan Siswa Baru' ?>
        </button>
      </div>
    </form>
  </section>

  <!-- Filter & Daftar Siswa -->
  <section class="bg-white rounded-2xl border border-slate-200 overflow-hidden">
    <div class="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <p class="text-sm font-bold text-slate-900">Daftar Siswa (<?= count($filtered) ?>)</p>
      <form method="get" action="index.php" class="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto">
        <input type="hidden" name="menu" value="data-siswa" />
        <input type="text" name="q" value="<?= e($searchQ) ?>" placeholder="Cari nama / NIS..." class="col-span-2 sm:w-48 px-3 py-2 text-xs border border-slate-300 rounded-xl" />
        <select name="jk" class="px-2.5 py-2 text-xs border border-slate-300 rounded-xl">
          <option value="ALL">Semua L/P</option>
          <option value="L" <?= $genderFilter === 'L' ? 'selected' : '' ?>>Laki-laki</option>
          <option value="P" <?= $genderFilter === 'P' ? 'selected' : '' ?>>Perempuan</option>
        </select>
        <select name="status" class="px-2.5 py-2 text-xs border border-slate-300 rounded-xl">
          <option value="ALL">Semua Status</option>
          <option value="Aktif" <?= $statusFilter === 'Aktif' ? 'selected' : '' ?>>Aktif</option>
          <option value="Pindah" <?= $statusFilter === 'Pindah' ? 'selected' : '' ?>>Pindah</option>
          <option value="Mutasi" <?= $statusFilter === 'Mutasi' ? 'selected' : '' ?>>Mutasi</option>
        </select>
        <button type="submit" class="btn-primary col-span-2 sm:col-span-1 px-4 py-2 min-h-[42px] text-xs font-bold whitespace-nowrap shrink-0">Filter</button>
      </form>
    </div>

    <!-- Mobile Card List Siswa -->
    <div class="md:hidden divide-y divide-slate-100">
      <?php foreach ($filtered as $idx => $s): ?>
        <div class="p-3.5 space-y-2.5">
          <div class="flex items-start justify-between gap-2.5">
            <div class="min-w-0">
              <p class="text-sm font-bold text-slate-900 truncate">
                <span class="font-mono text-xs text-slate-400 mr-1"><?= $idx + 1 ?>.</span>
                <?= e($s['nama']) ?>
              </p>
              <p class="text-xs font-mono text-slate-500 tabular-nums mt-0.5">
                NIS <?= e($s['nis']) ?><?= !empty($s['nisn']) ? ' · NISN ' . e($s['nisn']) : '' ?>
              </p>
            </div>
            <span class="text-xs font-bold shrink-0 px-2 py-0.5 rounded-md <?= $s['status'] === 'Aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700' ?>">
              <?= e($s['status']) ?>
            </span>
          </div>
          <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
            <span><?= $s['jenis_kelamin'] === 'P' ? 'Perempuan' : 'Laki-laki' ?></span>
            <span>· <?= e($s['jabatan_kelas']) ?></span>
            <?php if (!empty($s['nama_ortu'])): ?>
              <span class="truncate">· Ortu: <?= e($s['nama_ortu']) ?></span>
            <?php endif; ?>
          </div>
          <div class="flex items-center gap-2 pt-1">
            <a href="index.php?menu=data-siswa&edit=<?= e(rawurlencode($s['id'])) ?>" class="flex-1 inline-flex items-center justify-center py-2 min-h-[40px] bg-blue-50 text-blue-700 text-xs font-semibold rounded-xl">Edit</a>
            <?php if (is_admin()): ?>
              <form method="post" action="index.php?menu=data-siswa" class="flex-1" onsubmit="return confirm('Hapus siswa ini dari database?')">
                <?= csrf_field() ?>
                <input type="hidden" name="op" value="delete_siswa" />
                <input type="hidden" name="id" value="<?= e($s['id']) ?>" />
                <button type="submit" class="w-full inline-flex items-center justify-center py-2 min-h-[40px] bg-rose-50 text-rose-700 text-xs font-semibold rounded-xl">Hapus</button>
              </form>
            <?php endif; ?>
          </div>
        </div>
      <?php endforeach; ?>
      <?php if (empty($filtered)): ?>
        <p class="px-4 py-8 text-center text-xs text-slate-400">Tidak ada data siswa yang cocok.</p>
      <?php endif; ?>
    </div>

    <div class="hidden md:block overflow-x-auto">
      <table class="waliku-table app-table w-full text-xs">
        <thead class="bg-slate-50 text-left text-slate-600 border-b">
          <tr>
            <th class="px-4 py-2.5">No</th>
            <th class="px-4 py-2.5">NIS / NISN</th>
            <th class="px-4 py-2.5">Nama Siswa</th>
            <th class="px-4 py-2.5">L/P</th>
            <th class="px-4 py-2.5">Jabatan</th>
            <th class="px-4 py-2.5">Orang Tua</th>
            <th class="px-4 py-2.5">Status</th>
            <th class="px-4 py-2.5 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <?php foreach ($filtered as $idx => $s): ?>
            <tr>
              <td class="px-4 py-2.5 tabular-nums text-slate-500"><?= $idx + 1 ?></td>
              <td class="px-4 py-2.5 font-mono tabular-nums">
                <div class="font-semibold text-slate-900"><?= e($s['nis']) ?></div>
                <?php if (!empty($s['nisn'])): ?><div class="text-[11px] text-slate-400"><?= e($s['nisn']) ?></div><?php endif; ?>
              </td>
              <td class="px-4 py-2.5 font-semibold text-slate-900"><?= e($s['nama']) ?></td>
              <td class="px-4 py-2.5 font-bold"><?= e($s['jenis_kelamin']) ?></td>
              <td class="px-4 py-2.5"><?= e($s['jabatan_kelas']) ?></td>
              <td class="px-4 py-2.5">
                <div><?= e($s['nama_ortu'] ?: '—') ?></div>
                <?php if (!empty($s['no_hp_ortu'])): ?><div class="text-[11px] font-mono text-slate-400"><?= e($s['no_hp_ortu']) ?></div><?php endif; ?>
              </td>
              <td class="px-4 py-2.5 font-bold <?= $s['status'] === 'Aktif' ? 'text-emerald-700' : 'text-amber-700' ?>"><?= e($s['status']) ?></td>
              <td class="px-4 py-2.5 text-right whitespace-nowrap space-x-2">
                <a href="index.php?menu=data-siswa&edit=<?= e(rawurlencode($s['id'])) ?>" class="text-blue-600 font-semibold hover:underline">Edit</a>
                <?php if (is_admin()): ?>
                  <form method="post" action="index.php?menu=data-siswa" class="inline" onsubmit="return confirm('Hapus siswa ini dari database?')">
                    <?= csrf_field() ?>
                    <input type="hidden" name="op" value="delete_siswa" />
                    <input type="hidden" name="id" value="<?= e($s['id']) ?>" />
                    <button type="submit" class="text-rose-600 font-semibold hover:underline">Hapus</button>
                  </form>
                <?php endif; ?>
              </td>
            </tr>
          <?php endforeach; ?>
          <?php if (empty($filtered)): ?>
            <tr><td colspan="8" class="px-4 py-8 text-center text-slate-400">Tidak ada data siswa yang cocok.</td></tr>
          <?php endif; ?>
        </tbody>
      </table>
    </div>
  </section>
</div>

<script>
const SISWA_EXPORT_DATA = <?= json_encode($filtered, JSON_UNESCAPED_UNICODE) ?>;
function exportSiswaCsv() {
  const headers = ['NIS','NISN','Nama','JK','Jabatan','OrangTua','NoHP','Status','Alamat'];
  const rows = SISWA_EXPORT_DATA.map((s) => [
    s.nis, s.nisn, s.nama, s.jenis_kelamin, s.jabatan_kelas, s.nama_ortu, s.no_hp_ortu, s.status, s.alamat
  ].map((v) => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(','));
  const blob = new Blob(['\ufeff' + headers.join(',') + '\n' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'data-siswa-<?= e($activeKelas['nama_kelas'] ?? 'kelas') ?>.csv';
  a.click();
}
async function importExcelSiswa(e) {
  const file = e.target.files[0];
  if (!file || typeof XLSX === 'undefined') return;
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf);
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const raw = XLSX.utils.sheet_to_json(sheet);
  const mapped = raw.map((r) => ({
    nis: String(r.NIS || r.nis || ''),
    nisn: String(r.NISN || r.nisn || ''),
    nama: String(r.Nama || r['Nama Siswa'] || r.nama || ''),
    jenis_kelamin: String(r['L/P'] || r.JK || r.jenis_kelamin || 'L').toUpperCase().startsWith('P') ? 'P' : 'L',
    jabatan_kelas: String(r.Jabatan || r.jabatan_kelas || 'Anggota'),
    nama_ortu: String(r['Orang Tua'] || r.nama_ortu || ''),
    no_hp_ortu: String(r['No HP'] || r.no_hp_ortu || ''),
    alamat: String(r.Alamat || r.alamat || ''),
  })).filter((r) => r.nama.trim() !== '');
  if (mapped.length === 0) return alert('Tidak ada baris siswa valid di file.');
  document.getElementById('import-rows-json').value = JSON.stringify(mapped);
  document.getElementById('form-import-siswa').submit();
}
</script>
