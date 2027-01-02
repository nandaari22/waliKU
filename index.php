<?php
define('WALIKU_APP', true);
require_once __DIR__ . '/config.php';

$currentUser = require_login();

try {
    $pdo = get_pdo();
} catch (Throwable $e) {
    waliku_render_fatal_page(
        'Koneksi Database MySQL Gagal',
        $e->getMessage(),
        'Pastikan layanan MySQL aktif, database "' . DB_NAME . '" sudah dibuat, file walikU.sql sudah diimpor lewat phpMyAdmin, dan pengaturan hostname/username/password/database di database.php sudah sesuai dengan hosting Anda.'
    );
}

try {
    [$kelasList, $activeKelas] = resolve_active_kelas($pdo);
    $appearance = load_appearance($pdo);
} catch (Throwable $e) {
    waliku_render_fatal_page(
        'Tabel Database Belum Siap',
        $e->getMessage(),
        'Database "' . DB_NAME . '" sudah terhubung, tetapi tabel WaliKu belum lengkap. Silakan impor ulang file walikU.sql ke database "' . DB_NAME . '" lewat phpMyAdmin.'
    );
}

$menuMap = [
    'dashboard' => ['title' => 'Dashboard', 'file' => __DIR__ . '/pages/dashboard.php', 'admin' => false],
    'data-kelas' => ['title' => 'Data Kelas', 'file' => __DIR__ . '/pages/data-kelas.php', 'admin' => false],
    'data-siswa' => ['title' => 'Data Siswa', 'file' => __DIR__ . '/pages/data-siswa.php', 'admin' => false],
    'khas-kelas' => ['title' => 'Khas Kelas', 'file' => __DIR__ . '/pages/khas-kelas.php', 'admin' => false],
    'absensi' => ['title' => 'Absensi', 'file' => __DIR__ . '/pages/absensi.php', 'admin' => false],
    'administrator' => ['title' => 'Administrator · Kelola Akun', 'file' => __DIR__ . '/pages/administrator.php', 'admin' => true],
    'backup-restore' => ['title' => 'Backup & Restore', 'file' => __DIR__ . '/pages/backup-restore.php', 'admin' => true],
    'seting-tampilan' => ['title' => 'Seting Tampilan', 'file' => __DIR__ . '/pages/seting-tampilan.php', 'admin' => true],
];

$requestedMenu = trim((string)($_GET['menu'] ?? 'dashboard'));
if (!isset($menuMap[$requestedMenu])) {
    $requestedMenu = 'dashboard';
}

if ($menuMap[$requestedMenu]['admin'] && !is_admin()) {
    set_flash('Menu tersebut khusus untuk Administrator.', 'error');
    redirect_menu('dashboard');
}

$activeMenu = $requestedMenu;
$menuTitle = $menuMap[$activeMenu]['title'];
$pageFile = $menuMap[$activeMenu]['file'];

if (!is_file($pageFile)) {
    waliku_render_fatal_page(
        'Halaman Menu Tidak Ditemukan',
        'File menu ' . basename($pageFile) . ' tidak ditemukan di folder pages/.',
        'Pastikan seluruh folder pages/ dan includes/ ikut diunggah ke root hosting Anda.'
    );
}

ob_start();
try {
    require $pageFile;
    $pageContent = (string)ob_get_clean();
} catch (Throwable $e) {
    if (ob_get_level() > 0) {
        @ob_end_clean();
    }
    waliku_render_fatal_page(
        'Gagal Memuat Menu ' . $menuTitle,
        $e->getMessage(),
        'Periksa kecocokan database (impor walikU.sql) dan pastikan folder uploads/ dapat ditulisi.'
    );
}

require __DIR__ . '/includes/layout_top.php';
echo $pageContent;
require __DIR__ . '/includes/layout_bottom.php';
