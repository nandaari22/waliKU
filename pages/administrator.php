<?php
/**
 * Menu: Administrator - Kelola Akun (/pages/administrator.php)
 */
if (!defined('WALIKU_APP')) {
    header('Location: ../index.php?menu=administrator');
    exit;
}
require_admin_page();

$kelasId = $activeKelas['id'] ?? '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $op = trim((string)($_POST['op'] ?? ''));

    if ($op === 'toggle_one') {
        $sid = trim((string)($_POST['siswa_id'] ?? ''));
        $next = !empty($_POST['next_active']) ? 1 : 0;
        $customPass = trim((string)($_POST['custom_password'] ?? ''));

        $st = $pdo->prepare('SELECT nis FROM siswa WHERE id = ? LIMIT 1');
        $st->execute([$sid]);
        $row = $st->fetch();
        if (!$row) {
            set_flash('Siswa tidak ditemukan.', 'error');
            redirect_menu('administrator');
        }
        $defaultPass = str_pad((string)$row['nis'], 6, '0');
        $passToHash = $customPass !== '' ? $customPass : $defaultPass;
        if (strlen($passToHash) < 6) {
            set_flash('Password akun siswa minimal 6 karakter.', 'error');
            redirect_menu('administrator');
        }
        $hash = password_hash($passToHash, PASSWORD_BCRYPT);
        if ($customPass !== '') {
            $pdo->prepare(
                'INSERT INTO akun_siswa (siswa_id, password_hash, is_active) VALUES (?, ?, ?)
                 ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), is_active = VALUES(is_active)'
            )->execute([$sid, $hash, $next]);
        } else {
            $pdo->prepare(
                'INSERT INTO akun_siswa (siswa_id, password_hash, is_active) VALUES (?, ?, ?)
                 ON DUPLICATE KEY UPDATE is_active = VALUES(is_active)'
            )->execute([$sid, $hash, $next]);
        }
        set_flash($next ? 'Akun siswa diaktifkan.' : 'Akun siswa dinonaktifkan.');
        redirect_menu('administrator');
    }

    if ($op === 'batch_action') {
        $ids = is_array($_POST['siswa_ids'] ?? null) ? $_POST['siswa_ids'] : [];
        $mode = trim((string)($_POST['batch_mode'] ?? 'activate'));
        $massPass = trim((string)($_POST['mass_password'] ?? ''));
        if (count($ids) === 0) {
            set_flash('Pilih minimal satu siswa terlebih dahulu.', 'error');
            redirect_menu('administrator');
        }
        if ($massPass !== '' && strlen($massPass) < 6) {
            set_flash('Password massal minimal 6 karakter.', 'error');
            redirect_menu('administrator');
        }
        $nextActive = $mode === 'deactivate' ? 0 : 1;
        $stSel = $pdo->prepare('SELECT nis FROM siswa WHERE id = ? LIMIT 1');
        $stWithPass = $pdo->prepare(
            'INSERT INTO akun_siswa (siswa_id, password_hash, is_active) VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), is_active = VALUES(is_active)'
        );
        $stKeepPass = $pdo->prepare(
            'INSERT INTO akun_siswa (siswa_id, password_hash, is_active) VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE is_active = VALUES(is_active)'
        );
        foreach ($ids as $rawSid) {
            $sid = trim((string)$rawSid);
            if ($sid === '') continue;
            if ($massPass !== '') {
                $stWithPass->execute([$sid, password_hash($massPass, PASSWORD_BCRYPT), $nextActive]);
            } else {
                $stSel->execute([$sid]);
                $r = $stSel->fetch();
                $def = str_pad((string)($r['nis'] ?? '123456'), 6, '0');
                $stKeepPass->execute([$sid, password_hash($def, PASSWORD_BCRYPT), $nextActive]);
            }
        }
        set_flash(count($ids) . ' akun siswa berhasil diperbarui.');
        redirect_menu('administrator');
    }

    if ($op === 'update_admin_profile') {
        $displayName = trim((string)($_POST['display_name'] ?? ''));
        if ($displayName === '') {
            set_flash('Nama tampilan admin wajib diisi.', 'error');
            redirect_menu('administrator');
        }
        $pdo->prepare('UPDATE akun_admin SET display_name = ? WHERE username = ?')
            ->execute([$displayName, $currentUser['username']]);
        $_SESSION['waliku_user']['displayName'] = $displayName;
        set_flash('Profil admin berhasil diperbarui.');
        redirect_menu('administrator');
    }
}

$q = trim((string)($_GET['q'] ?? ''));
$stmt = $pdo->prepare(
    'SELECT s.id, s.nis, s.nama, s.jabatan_kelas, s.status, COALESCE(a.is_active, 0) AS is_active
     FROM siswa s
     LEFT JOIN akun_siswa a ON a.siswa_id = s.id
     WHERE s.kelas_id = ?
     ORDER BY s.nama ASC'
);
$stmt->execute([$kelasId]);
$rows = $stmt->fetchAll();

if ($q !== '') {
    $ql = lower_str($q);
    $rows = array_values(array_filter($rows, fn($r) => str_contains(lower_str(($r['nama'] ?? '') . ' ' . ($r['nis'] ?? '')), $ql)));
}
$activeTotal = count(array_filter($rows, fn($r) => (int)$r['is_active'] === 1));
?>

<div class="space-y-5 sm:space-y-6">
  <!-- Profil Akun Admin -->
  <section class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 flex flex-col lg:flex-row lg:items-end justify-between gap-3 sm:gap-4">
    <form method="post" action="index.php?menu=administrator" class="flex flex-col sm:flex-row sm:flex-wrap sm:items-end gap-3 flex-1">
      <?= csrf_field() ?>
      <input type="hidden" name="op" value="update_admin_profile" />
      <div class="sm:w-44">
        <label class="block text-xs font-semibold text-slate-700 mb-1">Username Admin</label>
        <input type="text" disabled value="<?= e($currentUser['username'] ?? 'admin') ?>" class="w-full px-3 py-2 text-xs font-mono bg-slate-100 border border-slate-200 rounded-xl text-slate-600" />
      </div>
      <div class="flex-1 sm:min-w-[200px]">
        <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Tampilan Wali Kelas</label>
        <input type="text" name="display_name" required value="<?= e($currentUser['displayName'] ?? '') ?>" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl" />
      </div>
      <button type="submit" class="btn-primary w-full sm:w-auto px-4 py-2.5 min-h-[44px] text-xs font-bold whitespace-nowrap shrink-0">Simpan Profil</button>
    </form>
    <button type="button" onclick="document.getElementById('modal-ganti-password').classList.remove('hidden')" class="btn-secondary w-full lg:w-auto px-4 py-2.5 min-h-[44px] bg-slate-800 text-white text-xs font-bold whitespace-nowrap shrink-0">
      Ubah Password Admin
    </button>
  </section>

  <!-- Kelola Akun Siswa -->
  <section class="bg-white rounded-2xl border border-slate-200 overflow-hidden">
    <div class="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div>
        <h2 class="text-base font-bold text-slate-900">Kelola Akun Siswa — <?= e($activeKelas['nama_kelas'] ?? '') ?></h2>
        <p class="text-xs text-slate-500">Akun aktif: <strong class="tabular-nums"><?= $activeTotal ?></strong> dari <strong class="tabular-nums"><?= count($rows) ?></strong> siswa. Password awal siswa mengikuti NIS (min. 6 digit).</p>
      </div>
      <form method="get" action="index.php" class="flex items-center gap-2 w-full lg:w-auto">
        <input type="hidden" name="menu" value="administrator" />
        <input type="text" name="q" value="<?= e($q) ?>" placeholder="Cari nama / NIS..." class="flex-1 sm:w-56 px-3 py-2 text-xs border border-slate-300 rounded-xl" />
        <button type="submit" class="btn-primary px-4 py-2 min-h-[42px] text-xs font-bold whitespace-nowrap shrink-0">Cari</button>
      </form>
    </div>

    <form method="post" action="index.php?menu=administrator">
      <?= csrf_field() ?>
      <input type="hidden" name="op" value="batch_action" />
      <div class="p-3.5 sm:p-4 bg-slate-50 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <label class="inline-flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer min-h-[36px]">
          <input type="checkbox" class="w-4 h-4" onclick="toggleAllSiswa(this.checked)" />
          Pilih Semua Siswa (<?= count($rows) ?>)
        </label>
        <div class="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto">
          <input type="text" name="mass_password" placeholder="Password massal (opsional)" class="col-span-2 sm:w-48 px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white" />
          <button type="submit" name="batch_mode" value="activate" class="btn-emerald px-3.5 py-2 min-h-[42px] text-xs font-bold whitespace-nowrap shrink-0">Aktifkan Terpilih</button>
          <button type="submit" name="batch_mode" value="deactivate" class="btn-secondary px-3.5 py-2 min-h-[42px] bg-slate-200 text-slate-700 text-xs font-bold whitespace-nowrap shrink-0">Nonaktifkan Terpilih</button>
        </div>
      </div>

      <!-- Mobile Card List Kelola Akun -->
      <div class="md:hidden divide-y divide-slate-100">
        <?php foreach ($rows as $r): ?>
          <?php $act = (int)$r['is_active'] === 1; ?>
          <div class="p-3.5 flex items-center justify-between gap-3">
            <div class="flex items-start gap-3 min-w-0">
              <input
                type="checkbox"
                data-sid="<?= e($r['id']) ?>"
                onchange="syncSiswaCheck(this.dataset.sid, this.checked)"
                class="chk-siswa-mobile mt-0.5 w-5 h-5 rounded accent-teal-600 shrink-0"
                aria-label="Pilih <?= e($r['nama']) ?>"
              />
              <div class="min-w-0">
                <p class="text-sm font-bold text-slate-900 truncate"><?= e($r['nama']) ?></p>
                <p class="text-xs font-mono text-slate-500 tabular-nums mt-0.5"><?= e($r['nis']) ?> · <?= e($r['jabatan_kelas']) ?></p>
                <p class="text-xs font-bold mt-1 <?= $act ? 'text-emerald-700' : 'text-slate-400' ?>"><?= $act ? 'Akun Aktif' : 'Belum Aktif' ?></p>
              </div>
            </div>
            <button
              type="button"
              onclick="toggleOneSiswa('<?= e($r['id']) ?>', <?= $act ? 0 : 1 ?>)"
              class="px-3 py-2 min-h-[40px] rounded-xl border text-xs font-semibold shrink-0 whitespace-nowrap <?= $act ? 'border-rose-200 text-rose-700 bg-rose-50' : 'border-emerald-200 text-emerald-700 bg-emerald-50' ?>"
            >
              <?= $act ? 'Nonaktifkan' : 'Aktifkan' ?>
            </button>
          </div>
        <?php endforeach; ?>
        <?php if (empty($rows)): ?>
          <p class="px-4 py-8 text-center text-xs text-slate-400">Tidak ada data siswa.</p>
        <?php endif; ?>
      </div>

      <div class="hidden md:block overflow-x-auto">
        <table class="waliku-table app-table w-full text-xs">
          <thead class="bg-slate-50 text-left text-slate-600 border-b">
            <tr><th class="px-4 py-2.5 w-10"></th><th class="px-4 py-2.5">NIS</th><th class="px-4 py-2.5">Nama Siswa</th><th class="px-4 py-2.5">Jabatan</th><th class="px-4 py-2.5">Status Akun</th><th class="px-4 py-2.5 text-right">Aksi Cepat</th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <?php foreach ($rows as $r): ?>
              <?php $act = (int)$r['is_active'] === 1; ?>
              <tr>
                <td class="px-4 py-2.5"><input type="checkbox" class="chk-siswa" name="siswa_ids[]" value="<?= e($r['id']) ?>" onchange="syncMobileCheck(this.value, this.checked)" /></td>
                <td class="px-4 py-2.5 font-mono tabular-nums"><?= e($r['nis']) ?></td>
                <td class="px-4 py-2.5 font-semibold text-slate-900"><?= e($r['nama']) ?></td>
                <td class="px-4 py-2.5"><?= e($r['jabatan_kelas']) ?></td>
                <td class="px-4 py-2.5 font-bold <?= $act ? 'text-emerald-700' : 'text-slate-400' ?>"><?= $act ? 'Aktif' : 'Belum Aktif' ?></td>
                <td class="px-4 py-2.5 text-right">
                  <button
                    type="button"
                    onclick="toggleOneSiswa('<?= e($r['id']) ?>', <?= $act ? 0 : 1 ?>)"
                    class="px-3 py-1 rounded-lg border text-xs font-semibold <?= $act ? 'border-rose-200 text-rose-700 hover:bg-rose-50' : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50' ?>"
                  >
                    <?= $act ? 'Nonaktifkan' : 'Aktifkan' ?>
                  </button>
                </td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    </form>

    <form id="form-toggle-one" method="post" action="index.php?menu=administrator" class="hidden">
      <?= csrf_field() ?>
      <input type="hidden" name="op" value="toggle_one" />
      <input type="hidden" name="siswa_id" id="toggle-one-id" />
      <input type="hidden" name="next_active" id="toggle-one-next" />
    </form>
  </section>
</div>

<script>
function toggleAllSiswa(checked) {
  document.querySelectorAll('.chk-siswa, .chk-siswa-mobile').forEach(function (c) { c.checked = checked; });
}
function syncSiswaCheck(id, checked) {
  document.querySelectorAll('.chk-siswa').forEach(function (c) { if (c.value === id) c.checked = checked; });
}
function syncMobileCheck(id, checked) {
  document.querySelectorAll('.chk-siswa-mobile').forEach(function (c) { if (c.dataset.sid === id) c.checked = checked; });
}
function toggleOneSiswa(id, nextActive) {
  document.getElementById('toggle-one-id').value = id;
  document.getElementById('toggle-one-next').value = String(nextActive);
  document.getElementById('form-toggle-one').submit();
}
</script>
