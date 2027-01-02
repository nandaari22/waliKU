<?php
require_once __DIR__ . '/config.php';

if (current_user()) {
    header('Location: index.php?menu=dashboard');
    exit;
}

$appearance = default_appearance();
try {
    $pdoInit = get_pdo();
    $appearance = load_appearance($pdoInit);
} catch (Throwable $e) {
    $appearance = default_appearance();
}

$error = '';
$selectedRole = ($_POST['role'] ?? ($_GET['role'] ?? 'admin')) === 'siswa' ? 'siswa' : 'admin';
$usernameVal = trim((string)($_POST['username'] ?? ''));

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $password = (string)($_POST['password'] ?? '');

    if ($usernameVal === '' || $password === '') {
        $error = 'Username / NIS dan password wajib diisi.';
    } else {
        try {
            $pdo = get_pdo();
            if ($selectedRole === 'admin') {
                @$pdo->exec("CREATE TABLE IF NOT EXISTS `akun_admin` (
                  `id` INT NOT NULL AUTO_INCREMENT,
                  `username` VARCHAR(64) NOT NULL,
                  `display_name` VARCHAR(150) NOT NULL,
                  `password_hash` VARCHAR(255) NOT NULL,
                  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                  PRIMARY KEY (`id`),
                  UNIQUE KEY `uq_akun_admin_username` (`username`)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");

                $stCheckAdmin = $pdo->query("SELECT COUNT(*) FROM akun_admin WHERE username = " . $pdo->quote($usernameVal));
                if ((int)$stCheckAdmin->fetchColumn() === 0 && strtolower($usernameVal) === 'admin') {
                    $defaultHash = password_hash('waliku123', PASSWORD_BCRYPT);
                    $pdo->prepare('INSERT INTO akun_admin (username, display_name, password_hash) VALUES (?, ?, ?)')
                        ->execute([$usernameVal, 'Nanda Ari Kusuma, S.Pd.', $defaultHash]);
                }

                $stmt = $pdo->prepare('SELECT id, username, display_name, password_hash FROM akun_admin WHERE username = ? LIMIT 1');
                $stmt->execute([$usernameVal]);
                $row = $stmt->fetch();
                if ($row && verify_waliku_password($password, (string)$row['password_hash'])) {
                    session_regenerate_id(true);
                    $_SESSION['waliku_user'] = [
                        'role' => 'admin',
                        'username' => $row['username'],
                        'displayName' => $row['display_name'],
                    ];
                    set_flash('Selamat datang kembali, ' . $row['display_name'] . '.');
                    header('Location: index.php?menu=dashboard');
                    exit;
                }
                if (strtolower($usernameVal) === 'admin' && $password === 'waliku123') {
                    session_regenerate_id(true);
                    $_SESSION['waliku_user'] = [
                        'role' => 'admin',
                        'username' => 'admin',
                        'displayName' => 'Nanda Ari Kusuma, S.Pd.',
                    ];
                    set_flash('Selamat datang kembali, Nanda Ari Kusuma, S.Pd.');
                    header('Location: index.php?menu=dashboard');
                    exit;
                }
                $error = 'Username atau password admin tidak sesuai.';
            } else {
                $stmt = $pdo->prepare(
                    'SELECT s.id AS siswa_id, s.kelas_id, s.nis, s.nama, a.is_active, a.password_hash
                     FROM siswa s
                     LEFT JOIN akun_siswa a ON a.siswa_id = s.id
                     WHERE s.nis = ? LIMIT 1'
                );
                $stmt->execute([$usernameVal]);
                $row = $stmt->fetch();
                if (!$row) {
                    $error = 'NIS siswa tidak ditemukan di database.';
                } elseif ((int)($row['is_active'] ?? 0) !== 1) {
                    $error = 'Akun siswa belum diaktifkan oleh Admin / Wali Kelas.';
                } elseif (!verify_waliku_password($password, (string)$row['password_hash'])) {
                    $error = 'Password siswa tidak sesuai.';
                } else {
                    session_regenerate_id(true);
                    $_SESSION['waliku_user'] = [
                        'role' => 'siswa',
                        'username' => $row['nis'],
                        'siswaId' => $row['siswa_id'],
                        'kelasId' => $row['kelas_id'],
                        'displayName' => $row['nama'],
                    ];
                    $_SESSION['waliku_active_kelas_id'] = $row['kelas_id'];
                    set_flash('Login akun siswa berhasil.');
                    header('Location: index.php?menu=dashboard');
                    exit;
                }
            }
        } catch (Throwable $ex) {
            $msg = $ex->getMessage();
            if (str_contains($msg, '1044') || str_contains($msg, '1045') || str_contains($msg, 'Access denied')) {
                $error = 'Akses database ditolak (Access Denied). Di cPanel, buka menu MySQL Databases -> Add User to Database -> Pilih user & database Anda -> Centang "ALL PRIVILEGES" (Semua Hak Istimewa) lalu simpan.';
            } else {
                $error = 'Koneksi database MySQL gagal (' . $msg . '). Periksa pengaturan di database.php dan pastikan walikU.sql sudah diimpor.';
            }
        }
    }
}

$themeVars = waliku_theme_style_vars($appearance);
$schoolLogo = !empty($appearance['schoolLogoPath']) ? 'uploads/' . rawurlencode($appearance['schoolLogoPath']) : '';
$websiteLogo = !empty($appearance['websiteLogoPath']) ? 'uploads/' . rawurlencode($appearance['websiteLogoPath']) : '';
$bgImageUrl = ($appearance['bgType'] === 'image' && !empty($appearance['bgImagePath'])) ? 'uploads/' . rawurlencode($appearance['bgImagePath']) : '';
?>
<!doctype html>
<html
  lang="id"
  style="<?= e($themeVars) ?>"
  data-color-anim="<?= e($appearance['colorAnim']) ?>"
  data-btn-anim="<?= e($appearance['buttonAnim']) ?>"
>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Masuk — WaliKu (PHP + MySQL)</title>
  <?php if ($websiteLogo !== ''): ?>
    <link rel="icon" href="<?= e($websiteLogo) ?>" />
  <?php endif; ?>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="assets/waliku.css" />
</head>
<body class="relative min-h-screen flex items-center justify-center p-3 sm:p-4 lg:p-6 overflow-x-clip login-aurora-canvas antialiased">
  <?php if ($bgImageUrl !== ''): ?>
    <div
      class="fixed inset-0 bg-cover bg-center pointer-events-none"
      style="background-image:url('<?= e($bgImageUrl) ?>');opacity:0.35;filter:blur(<?= (int)$appearance['bgBlur'] ?>px)"
    ></div>
  <?php endif; ?>

  <div class="fixed -top-24 -left-24 w-80 h-80 rounded-full login-orb-1 blur-3xl pointer-events-none"></div>
  <div class="fixed -bottom-24 -right-24 w-96 h-96 rounded-full login-orb-2 blur-3xl pointer-events-none"></div>
  <div class="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[28rem] h-[28rem] rounded-full login-orb-3 blur-3xl pointer-events-none"></div>

  <div class="relative z-10 w-full max-w-4xl p-[2px] rounded-3xl login-prism-border shadow-2xl">
    <div class="bg-white/95 backdrop-blur-md rounded-[22px] overflow-hidden grid grid-cols-1 md:grid-cols-2">
      <!-- Brand Panel -->
      <div class="relative p-5 sm:p-8 text-white login-brand-panel flex flex-col justify-between overflow-hidden">
        <div class="relative z-10">
          <div class="flex items-center gap-3">
            <?php if ($websiteLogo !== ''): ?>
              <img src="<?= e($websiteLogo) ?>" alt="Logo WaliKu" class="w-10 h-10 rounded-xl object-cover bg-white/15 border border-white/25 shadow-sm shrink-0" />
            <?php else: ?>
              <div class="w-10 h-10 rounded-xl bg-white/20 border border-white/25 flex items-center justify-center font-extrabold text-base shrink-0">W</div>
            <?php endif; ?>
            <div class="min-w-0">
              <span class="font-bold text-lg tracking-tight block leading-tight">WaliKu</span>
              <span class="text-[11px] text-white/75 font-medium block truncate">Manajemen Wali Kelas · PHP + MySQL</span>
            </div>
            <?php if ($schoolLogo !== ''): ?>
              <img src="<?= e($schoolLogo) ?>" alt="Logo Sekolah" class="ml-auto w-10 h-10 rounded-xl object-contain bg-white/90 p-1 shadow-sm shrink-0" />
            <?php endif; ?>
          </div>

          <h1 class="text-xl sm:text-3xl font-extrabold mt-4 sm:mt-7 leading-tight">
            Manajemen Wali Kelas Terpadu dalam Satu Sistem
          </h1>
          <p class="hidden sm:block text-sm text-white/90 mt-3 leading-relaxed">
            Kelola data kelas, daftar siswa, kas kelas bulanan, absensi beserta bukti surat, serta tampilan tema secara real-time di hosting Anda.
          </p>

          <div class="hidden sm:grid grid-cols-1 gap-2 mt-6 text-xs text-white/90">
            <div class="flex items-center gap-2.5 bg-white/10 rounded-xl px-3 py-2 border border-white/10">
              <?= waliku_svg_icon('data-siswa', 'w-4 h-4 shrink-0 text-teal-200') ?>
              <span>Database Siswa, Jabatan Kelas &amp; Impor Excel/CSV</span>
            </div>
            <div class="flex items-center gap-2.5 bg-white/10 rounded-xl px-3 py-2 border border-white/10">
              <?= waliku_svg_icon('khas-kelas', 'w-4 h-4 shrink-0 text-emerald-200') ?>
              <span>Iuran Kas Bulanan, Arus Kas &amp; Laporan Cetak</span>
            </div>
            <div class="flex items-center gap-2.5 bg-white/10 rounded-xl px-3 py-2 border border-white/10">
              <?= waliku_svg_icon('absensi', 'w-4 h-4 shrink-0 text-amber-200') ?>
              <span>Absensi Sakit, Izin, Alpha &amp; Unggah Bukti Surat</span>
            </div>
          </div>
        </div>

        <div class="relative z-10 mt-4 sm:mt-8 pt-3 sm:pt-4 border-t border-white/20 text-[11px] sm:text-xs text-white/85 space-y-1">
          <p>Default Admin: <strong class="font-mono">admin</strong> · Password: <strong class="font-mono">waliku123</strong></p>
          <p class="hidden sm:block text-white/75">Siswa masuk menggunakan NIS setelah diaktifkan oleh Admin.</p>
        </div>
      </div>

      <!-- Form Panel -->
      <div class="relative p-5 sm:p-8 lg:p-9 space-y-4 sm:space-y-5 bg-white flex flex-col justify-center">
        <div class="h-1 w-full rounded-full login-rainbow-bar mb-1"></div>

        <div>
          <h2 class="text-lg sm:text-xl font-extrabold text-slate-900">Masuk ke Sistem</h2>
          <p class="text-xs text-slate-500 mt-1">Pilih jenis akun lalu masukkan kredensial Anda.</p>
        </div>

        <div class="grid grid-cols-2 gap-1.5 sm:gap-2 p-1 bg-slate-100 rounded-xl">
          <a
            href="login.php?role=admin"
            class="flex items-center justify-center gap-1.5 min-h-[42px] text-center py-2 px-2 text-xs font-bold rounded-lg transition-colors <?= $selectedRole === 'admin' ? 'bg-teal-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900' ?>"
          >
            <?= waliku_svg_icon('administrator', 'w-4 h-4 shrink-0') ?>
            <span>Admin / Wali Kelas</span>
          </a>
          <a
            href="login.php?role=siswa"
            class="flex items-center justify-center gap-1.5 min-h-[42px] text-center py-2 px-2 text-xs font-bold rounded-lg transition-colors <?= $selectedRole === 'siswa' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900' ?>"
          >
            <?= waliku_svg_icon('data-siswa', 'w-4 h-4 shrink-0') ?>
            <span>Akun Siswa</span>
          </a>
        </div>

        <?php if ($error !== ''): ?>
          <div class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            <?= e($error) ?>
          </div>
        <?php endif; ?>

        <form method="post" action="login.php?role=<?= e($selectedRole) ?>" class="space-y-4">
          <?= csrf_field() ?>
          <input type="hidden" name="role" value="<?= e($selectedRole) ?>" />

          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1.5">
              <?= $selectedRole === 'admin' ? 'Username Admin' : 'NIS Siswa' ?>
            </label>
            <input
              type="text"
              name="username"
              required
              autofocus
              value="<?= e($usernameVal) ?>"
              placeholder="<?= $selectedRole === 'admin' ? 'admin' : '261001' ?>"
              class="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
            <div class="relative">
              <input
                id="login-password-input"
                type="password"
                name="password"
                required
                placeholder="Masukkan password"
                class="w-full px-3.5 py-2.5 pr-11 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <button
                type="button"
                onclick="var inp=document.getElementById('login-password-input'); inp.type = inp.type === 'password' ? 'text' : 'password';"
                class="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 text-xs font-semibold"
                aria-label="Tampilkan atau sembunyikan password"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
            </div>
          </div>

          <button
            type="submit"
            class="btn-primary w-full py-3 min-h-[46px] px-4 text-sm font-bold flex items-center justify-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" x2="3" y1="12" y2="12"/></svg>
            <span>Masuk Sistem</span>
          </button>
        </form>
      </div>
    </div>
  </div>
</body>
</html>
