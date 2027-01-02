<?php
/**
 * WaliKu - Konfigurasi Inti & Helper Keamanan PHP + MySQL
 * Kompatibel dengan PHP 7.4 / 8.0 / 8.1+ & MySQL 5.7+ / 8.0 / MariaDB (XAMPP / Laragon / cPanel)
 */

@ini_set('display_errors', '0');
error_reporting(E_ALL & ~E_DEPRECATED & ~E_NOTICE);

if (!defined('BASEPATH')) {
    define('BASEPATH', __DIR__ . '/');
}

function waliku_env(string $key, ?string $default = null): ?string {
    if (function_exists('getenv')) {
        $val = @getenv($key);
        if ($val !== false) {
            return (string)$val;
        }
    }
    return $default;
}

if (!defined('ENVIRONMENT')) {
    define('ENVIRONMENT', waliku_env('WALIKU_ENV', 'production') ?: 'production');
}

if (!function_exists('str_starts_with')) {
    function str_starts_with(string $haystack, string $needle): bool {
        return $needle === '' || strncmp($haystack, $needle, strlen($needle)) === 0;
    }
}

if (!function_exists('str_contains')) {
    function str_contains(string $haystack, string $needle): bool {
        return $needle === '' || strpos($haystack, $needle) !== false;
    }
}

function waliku_render_fatal_page(string $title, string $detail, string $hint = ''): void {
    while (ob_get_level() > 0) {
        @ob_end_clean();
    }
    $scriptName = basename((string)($_SERVER['SCRIPT_NAME'] ?? ''));
    if ($scriptName === 'api.php') {
        if (!headers_sent()) {
            http_response_code(500);
            header('Content-Type: application/json; charset=utf-8');
        }
        echo json_encode(['ok' => false, 'error' => $title . ': ' . $detail], JSON_UNESCAPED_UNICODE);
        exit;
    }
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: text/html; charset=utf-8');
    }
    $safeTitle = htmlspecialchars($title, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $safeDetail = htmlspecialchars($detail, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $safeHint = htmlspecialchars($hint, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    echo '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        . '<title>' . $safeTitle . ' — WaliKu</title>'
        . '<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;background:#f8fafc;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0f172a}'
        . '.card{max-width:560px;width:100%;background:#fff;border:1px solid #fecdd3;border-radius:16px;padding:24px;box-shadow:0 10px 30px rgba(15,23,42,.08)}'
        . 'h1{margin:0 0 10px;font-size:18px;color:#be123c}p{margin:0 0 12px;font-size:14px;line-height:1.55;color:#334155}'
        . '.box{background:#fff1f2;border:1px solid #ffe4e6;border-radius:10px;padding:12px;font-family:ui-monospace,monospace;font-size:12px;color:#9f1239;word-break:break-word;margin-bottom:14px}'
        . '.btn{display:inline-block;padding:10px 16px;background:#0d9488;color:#fff;text-decoration:none;border-radius:10px;font-size:13px;font-weight:700}</style></head>'
        . '<body><div class="card"><h1>' . $safeTitle . '</h1>'
        . '<div class="box">' . $safeDetail . '</div>'
        . ($safeHint !== '' ? '<p>' . $safeHint . '</p>' : '')
        . '<a class="btn" href="login.php">Coba Muat Ulang Halaman Masuk</a></div></body></html>';
    exit;
}

set_exception_handler(function ($ex) {
    $msg = ($ex instanceof Throwable) ? $ex->getMessage() : 'Terjadi kesalahan sistem.';
    $hint = 'Pastikan kredensial di database.php sudah sesuai dengan hosting Anda dan file walikU.sql sudah diimpor ke database MySQL.';
    if (str_contains($msg, '1044') || str_contains($msg, '1045') || str_contains($msg, 'Access denied')) {
        $hint = 'Akses ditolak (Access Denied). Di cPanel, buka menu MySQL Databases -> Add User to Database -> Pilih user & database Anda -> Centang "ALL PRIVILEGES" (Semua Hak Istimewa).';
    }
    waliku_render_fatal_page(
        'Terjadi Gangguan Sistem PHP / Database',
        $msg,
        $hint
    );
});

register_shutdown_function(function () {
    $err = error_get_last();
    if ($err && in_array($err['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR, E_USER_ERROR], true)) {
        $msg = $err['message'] . ' (' . basename((string)$err['file']) . ':' . (int)$err['line'] . ')';
        waliku_render_fatal_page(
            'Kesalahan Fatal PHP di Server',
            $msg,
            'Periksa versi PHP hosting (disarankan PHP 8.0 / 8.1+) serta pengaturan database.php.'
        );
    }
});

$active_group = 'default';
$db = [];
if (is_file(__DIR__ . '/database.php')) {
    require __DIR__ . '/database.php';
}
$__walikuDbCfg = $db[$active_group] ?? [];

define('DB_HOST', waliku_env('WALIKU_DB_HOST') ?? (string)($__walikuDbCfg['hostname'] ?? 'localhost'));
define('DB_PORT', waliku_env('WALIKU_DB_PORT') ?? (string)($__walikuDbCfg['port'] ?? '3306'));
define('DB_NAME', waliku_env('WALIKU_DB_NAME') ?? (string)($__walikuDbCfg['database'] ?? 'walikU'));
define('DB_USER', waliku_env('WALIKU_DB_USER') ?? (string)($__walikuDbCfg['username'] ?? 'root'));
define('DB_PASS', waliku_env('WALIKU_DB_PASS') ?? (string)($__walikuDbCfg['password'] ?? ' '));
define('DB_DSN_CUSTOM', (string)($__walikuDbCfg['dsn'] ?? ''));
define('DB_CHARSET', (string)($__walikuDbCfg['char_set'] ?? 'utf8'));
define('DB_COLLAT', (string)($__walikuDbCfg['dbcollat'] ?? 'utf8_general_ci'));
define('DB_DEBUG', (bool)($__walikuDbCfg['db_debug'] ?? false));
define('UPLOAD_DIR', __DIR__ . '/uploads');

if (session_status() === PHP_SESSION_NONE && !headers_sent()) {
    $savePath = (string)@session_save_path();
    if ($savePath === '' || !@is_writable($savePath)) {
        $tmpDir = @sys_get_temp_dir();
        if (is_string($tmpDir) && $tmpDir !== '' && @is_writable($tmpDir)) {
            @session_save_path($tmpDir);
        }
    }
    $cfHttps = isset($_SERVER['HTTP_CF_VISITOR']) && strpos((string)$_SERVER['HTTP_CF_VISITOR'], 'https') !== false;
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || ((string)($_SERVER['SERVER_PORT'] ?? '') === '443')
        || (strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https')
        || $cfHttps;
    @session_set_cookie_params([
        'lifetime' => 86400,
        'path' => '/',
        'httponly' => true,
        'secure' => $isHttps,
        'samesite' => 'Lax',
    ]);
    @session_start();
}

function get_pdo(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }
    if (!extension_loaded('pdo_mysql')) {
        throw new RuntimeException('Ekstensi PHP pdo_mysql belum aktif di server hosting Anda.');
    }
    $charset = preg_match('/^[a-zA-Z0-9_]+$/', DB_CHARSET) ? DB_CHARSET : 'utf8';
    $dsn = DB_DSN_CUSTOM !== ''
        ? DB_DSN_CUSTOM
        : 'mysql:host=' . DB_HOST . ';port=' . DB_PORT . ';dbname=' . DB_NAME . ';charset=' . $charset;
    $pdo = new PDO($dsn, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    return $pdo;
}

function lower_str(?string $val): string {
    $s = (string)($val ?? '');
    return function_exists('mb_strtolower') ? mb_strtolower($s, 'UTF-8') : strtolower($s);
}

function e($val): string {
    return htmlspecialchars((string)($val ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function csrf_token(): string {
    if (empty($_SESSION['waliku_csrf'])) {
        $_SESSION['waliku_csrf'] = bin2hex(random_bytes(32));
    }
    return (string)$_SESSION['waliku_csrf'];
}

function csrf_field(): string {
    return '<input type="hidden" name="csrf_token" value="' . e(csrf_token()) . '" />';
}

function verify_csrf(): void {
    $submitted = (string)($_POST['csrf_token'] ?? $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
    $expected = (string)($_SESSION['waliku_csrf'] ?? '');
    if ($submitted === '' || $expected === '' || !hash_equals($expected, $submitted)) {
        http_response_code(403);
        exit('Permintaan ditolak (token keamanan tidak valid). Silakan muat ulang halaman.');
    }
}

function set_flash(string $message, string $tone = 'success'): void {
    $_SESSION['waliku_flash'] = [
        'message' => $message,
        'tone' => $tone === 'error' ? 'error' : 'success',
    ];
}

function pull_flash(): ?array {
    if (empty($_SESSION['waliku_flash'])) {
        return null;
    }
    $flash = $_SESSION['waliku_flash'];
    unset($_SESSION['waliku_flash']);
    return $flash;
}

function current_user(): ?array {
    return $_SESSION['waliku_user'] ?? null;
}

function is_admin(): bool {
    $u = current_user();
    return is_array($u) && ($u['role'] ?? '') === 'admin';
}

function require_login(): array {
    $u = current_user();
    if (!$u) {
        header('Location: login.php');
        exit;
    }
    return $u;
}

function require_admin_page(): array {
    $u = require_login();
    if (($u['role'] ?? '') !== 'admin') {
        set_flash('Menu ini hanya tersedia untuk akun Administrator.', 'error');
        header('Location: index.php?menu=dashboard');
        exit;
    }
    return $u;
}

function require_auth(): array {
    $u = current_user();
    if (!$u) {
        json_out(['ok' => false, 'error' => 'Silakan login terlebih dahulu.'], 401);
    }
    return $u;
}

function require_admin(): array {
    $user = require_auth();
    if (($user['role'] ?? '') !== 'admin') {
        json_out(['ok' => false, 'error' => 'Aksi ini khusus akun Admin.'], 403);
    }
    return $user;
}

function json_out(array $payload, int $status = 200): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function verify_waliku_password(string $plain, ?string $stored): bool {
    if ($stored === null || $stored === '') {
        return false;
    }
    if (password_verify($plain, $stored)) {
        return true;
    }
    if (str_starts_with($stored, 'sha256:')) {
        return hash_equals(substr($stored, 7), hash('sha256', $plain));
    }
    if ($plain === $stored) {
        return true;
    }
    return false;
}

function format_rupiah($nominal): string {
    return 'Rp ' . number_format((float)$nominal, 0, ',', '.');
}

function format_tanggal(?string $iso): string {
    if ($iso === null || $iso === '') return '—';
    $ts = strtotime($iso);
    if ($ts === false) return e($iso);
    $bulan = [
        1 => 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
        'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
    ];
    return date('d', $ts) . ' ' . ($bulan[(int)date('n', $ts)] ?? '') . ' ' . date('Y', $ts);
}

function format_bulan_tahun(?string $ym): string {
    $ymStr = (string)($ym ?? '');
    if (!preg_match('/^(\d{4})-(\d{2})$/', $ymStr, $m)) {
        return $ymStr;
    }
    $bulan = [
        '01' => 'Januari', '02' => 'Februari', '03' => 'Maret', '04' => 'April',
        '05' => 'Mei', '06' => 'Juni', '07' => 'Juli', '08' => 'Agustus',
        '09' => 'September', '10' => 'Oktober', '11' => 'November', '12' => 'Desember',
    ];
    return ($bulan[$m[2]] ?? $m[2]) . ' ' . $m[1];
}

function sanitize_hex_color(string $val, string $fallback): string {
    return preg_match('/^#[0-9A-Fa-f]{6}$/', $val) ? strtolower($val) : strtolower($fallback);
}

function waliku_hex_to_rgb(string $hex): array {
    $safe = sanitize_hex_color($hex, '#0d9488');
    $raw = substr($safe, 1);
    return [
        hexdec(substr($raw, 0, 2)),
        hexdec(substr($raw, 2, 2)),
        hexdec(substr($raw, 4, 2)),
    ];
}

function waliku_hex_to_rgba(string $hex, float $alpha): string {
    [$r, $g, $b] = waliku_hex_to_rgb($hex);
    $a = max(0.0, min(1.0, $alpha));
    return sprintf('rgba(%d, %d, %d, %.3f)', $r, $g, $b, $a);
}

function waliku_adjust_hex(string $hex, int $delta): string {
    [$r, $g, $b] = waliku_hex_to_rgb($hex);
    $shift = function (int $c) use ($delta): string {
        return str_pad(dechex(max(0, min(255, $c + $delta))), 2, '0', STR_PAD_LEFT);
    };
    return '#' . $shift($r) . $shift($g) . $shift($b);
}

function waliku_theme_presets(): array {
    return [
        'teal-cerah' => ['label' => 'Teal Cerah', 'primaryColor' => '#0d9488', 'secondaryColor' => '#2563eb', 'sidebarBg' => '#0f2928', 'bgBaseColor' => '#f3f7fb'],
        'biru-samudra' => ['label' => 'Biru Samudra', 'primaryColor' => '#2563eb', 'secondaryColor' => '#06b6d4', 'sidebarBg' => '#0f1f3d', 'bgBaseColor' => '#f0f6ff'],
        'hijau-segar' => ['label' => 'Hijau Segar', 'primaryColor' => '#059669', 'secondaryColor' => '#84cc16', 'sidebarBg' => '#0d2b20', 'bgBaseColor' => '#f1faf5'],
        'senja-hangat' => ['label' => 'Senja Hangat', 'primaryColor' => '#ea580c', 'secondaryColor' => '#e11d48', 'sidebarBg' => '#2e1918', 'bgBaseColor' => '#fff7f2'],
        'ungu-kreatif' => ['label' => 'Ungu Kreatif', 'primaryColor' => '#7c3aed', 'secondaryColor' => '#ec4899', 'sidebarBg' => '#21153b', 'bgBaseColor' => '#f7f4ff'],
        'koral-manis' => ['label' => 'Koral Manis', 'primaryColor' => '#e11d48', 'secondaryColor' => '#f59e0b', 'sidebarBg' => '#2d1522', 'bgBaseColor' => '#fff5f7'],
    ];
}

function waliku_table_color_presets(): array {
    return [
        'standar' => ['label' => 'Standar Bersih', 'tableHeaderBg' => '#f8fafc', 'tableHeaderText' => '#64748b', 'tableBodyBg' => '#ffffff', 'tableRowHoverBg' => '#f1f5f9', 'tableBorderColor' => '#e2e8f0', 'tableTextColor' => '#0f172a'],
        'teal' => ['label' => 'Teal Segar', 'tableHeaderBg' => '#0d9488', 'tableHeaderText' => '#ffffff', 'tableBodyBg' => '#ffffff', 'tableRowHoverBg' => '#f0fdfa', 'tableBorderColor' => '#ccfbf1', 'tableTextColor' => '#0f172a'],
        'biru' => ['label' => 'Biru Modern', 'tableHeaderBg' => '#1d4ed8', 'tableHeaderText' => '#ffffff', 'tableBodyBg' => '#ffffff', 'tableRowHoverBg' => '#eff6ff', 'tableBorderColor' => '#dbeafe', 'tableTextColor' => '#0f172a'],
        'emerald' => ['label' => 'Hijau Lembut', 'tableHeaderBg' => '#ecfdf5', 'tableHeaderText' => '#065f46', 'tableBodyBg' => '#ffffff', 'tableRowHoverBg' => '#d1fae5', 'tableBorderColor' => '#a7f3d0', 'tableTextColor' => '#064e3b'],
        'amber' => ['label' => 'Amber Hangat', 'tableHeaderBg' => '#fef3c7', 'tableHeaderText' => '#92400e', 'tableBodyBg' => '#fffdf7', 'tableRowHoverBg' => '#fef3c7', 'tableBorderColor' => '#fde68a', 'tableTextColor' => '#451a03'],
        'ungu' => ['label' => 'Ungu Elegan', 'tableHeaderBg' => '#6d28d9', 'tableHeaderText' => '#ffffff', 'tableBodyBg' => '#ffffff', 'tableRowHoverBg' => '#f5f3ff', 'tableBorderColor' => '#ede9fe', 'tableTextColor' => '#1e1b4b'],
    ];
}

function default_menu_styles(): array {
    return [
        'dashboard' => ['label' => 'Dashboard', 'subtitle' => 'Ringkasan kelas, statistik ketidakhadiran, dan saldo kas terkini', 'accentFrom' => '#14b8a6', 'accentTo' => '#0d9488', 'useCustomBg' => false, 'bgColor' => '#f0fdfa', 'cardStyle' => 'global', 'showHeaderBanner' => false],
        'data-kelas' => ['label' => 'Data Kelas', 'subtitle' => 'Profil kelas, wali kelas, tahun ajaran, dan nominal iuran kas', 'accentFrom' => '#3b82f6', 'accentTo' => '#2563eb', 'useCustomBg' => false, 'bgColor' => '#eff6ff', 'cardStyle' => 'global', 'showHeaderBanner' => false],
        'data-siswa' => ['label' => 'Data Siswa', 'subtitle' => 'Daftar siswa lengkap, NIS/NISN, foto profil, dan jabatan kelas', 'accentFrom' => '#06b6d4', 'accentTo' => '#0891b2', 'useCustomBg' => false, 'bgColor' => '#ecfeff', 'cardStyle' => 'global', 'showHeaderBanner' => false],
        'khas-kelas' => ['label' => 'Khas Kelas', 'subtitle' => 'Rekap iuran kas siswa, arus kas tambahan, dan laporan bulanan', 'accentFrom' => '#10b981', 'accentTo' => '#059669', 'useCustomBg' => false, 'bgColor' => '#ecfdf5', 'cardStyle' => 'global', 'showHeaderBanner' => false],
        'absensi' => ['label' => 'Absensi', 'subtitle' => 'Catatan ketidakhadiran Sakit, Izin, dan Alpha beserta bukti dokumen', 'accentFrom' => '#f59e0b', 'accentTo' => '#d97706', 'useCustomBg' => false, 'bgColor' => '#fffbeb', 'cardStyle' => 'global', 'showHeaderBanner' => false],
    ];
}

function default_appearance(): array {
    return [
        'themePreset' => 'teal-cerah',
        'primaryColor' => '#0d9488',
        'secondaryColor' => '#2563eb',
        'sidebarBg' => '#0f2928',
        'cardStyle' => 'soft',
        'colorAnim' => 'flow',
        'colorAnimSpeed' => 'normal',
        'buttonAnim' => 'shine',
        'buttonRadius' => 'medium',
        'iconAnim' => 'float',
        'iconAnimTrigger' => 'hover',
        'iconIdleAnim' => 'float',
        'iconTouchAnim' => 'bounce',
        'iconColorMode' => 'default',
        'attendanceChartType' => 'bar',
        'cashChartType' => 'area',
        'barCornerStyle' => 'rounded',
        'showChartGrid' => true,
        'bgType' => 'gradient',
        'bgBaseColor' => '#f3f7fb',
        'bgAmbientOpacity' => 65,
        'bgImagePath' => '',
        'bgImageFit' => 'cover',
        'bgApplyToSidebar' => true,
        'bgOverlayOpacity' => 35,
        'bgBlur' => 0,
        'sidebarBgType' => 'gradient',
        'sidebarBgImagePath' => '',
        'sidebarBgImageFit' => 'cover',
        'sidebarBgOverlayOpacity' => 55,
        'sidebarBgBlur' => 0,
        'schoolLogoPath' => '',
        'websiteLogoPath' => '',
        'tableDensity' => 'normal',
        'tableBorder' => 'horizontal',
        'tableStriped' => false,
        'tableColoredHeader' => false,
        'tableHeaderBg' => '#f8fafc',
        'tableHeaderText' => '#64748b',
        'tableBodyBg' => '#ffffff',
        'tableRowHoverBg' => '#f1f5f9',
        'tableBorderColor' => '#e2e8f0',
        'tableTextColor' => '#0f172a',
        'visibleMenus' => [
            'dashboard' => true,
            'data-kelas' => true,
            'data-siswa' => true,
            'khas-kelas' => true,
            'absensi' => true,
        ],
        'menuStyles' => default_menu_styles(),
    ];
}

function normalize_appearance(array $raw): array {
    $def = default_appearance();
    $out = array_merge($def, $raw);
    $out['primaryColor'] = sanitize_hex_color((string)$out['primaryColor'], $def['primaryColor']);
    $out['secondaryColor'] = sanitize_hex_color((string)$out['secondaryColor'], $def['secondaryColor']);
    $out['sidebarBg'] = sanitize_hex_color((string)$out['sidebarBg'], $def['sidebarBg']);
    $out['bgBaseColor'] = sanitize_hex_color((string)$out['bgBaseColor'], $def['bgBaseColor']);
    $out['cardStyle'] = in_array($out['cardStyle'], ['soft', 'clean', 'bold'], true) ? $out['cardStyle'] : 'soft';
    $out['colorAnim'] = in_array($out['colorAnim'], ['flow', 'shimmer', 'pulse', 'none'], true) ? $out['colorAnim'] : 'flow';
    $out['colorAnimSpeed'] = in_array($out['colorAnimSpeed'], ['slow', 'normal', 'fast'], true) ? $out['colorAnimSpeed'] : 'normal';
    $out['buttonAnim'] = in_array($out['buttonAnim'], ['shine', 'smooth', 'bounce', 'pulse', 'minimal'], true) ? $out['buttonAnim'] : 'shine';
    $out['buttonRadius'] = in_array($out['buttonRadius'], ['sharp', 'medium', 'pill'], true) ? $out['buttonRadius'] : 'medium';
    $validIconAnims = ['none', 'bounce', 'pulse', 'float', 'wiggle', 'spin', 'swing', 'pop'];
    $out['iconIdleAnim'] = in_array($out['iconIdleAnim'], $validIconAnims, true) ? $out['iconIdleAnim'] : 'float';
    $out['iconTouchAnim'] = in_array($out['iconTouchAnim'], $validIconAnims, true) ? $out['iconTouchAnim'] : 'bounce';
    $out['iconAnimTrigger'] = in_array($out['iconAnimTrigger'], ['always', 'hover'], true) ? $out['iconAnimTrigger'] : 'hover';
    $out['iconColorMode'] = in_array($out['iconColorMode'], ['default', 'rainbow', 'neon', 'pastel', 'sunset', 'ocean'], true) ? $out['iconColorMode'] : 'default';
    $out['bgType'] = in_array($out['bgType'], ['gradient', 'dots', 'grid', 'solid', 'image'], true) ? $out['bgType'] : 'gradient';
    $out['bgAmbientOpacity'] = max(0, min(100, (int)$out['bgAmbientOpacity']));
    $out['bgOverlayOpacity'] = max(0, min(90, (int)$out['bgOverlayOpacity']));
    $out['bgBlur'] = max(0, min(16, (int)$out['bgBlur']));
    $out['bgImageFit'] = in_array($out['bgImageFit'], ['cover', 'contain', 'tile'], true) ? $out['bgImageFit'] : 'cover';
    $out['bgApplyToSidebar'] = !empty($out['bgApplyToSidebar']);
    $out['sidebarBgType'] = in_array($out['sidebarBgType'], ['gradient', 'solid', 'dots', 'grid', 'image'], true) ? $out['sidebarBgType'] : 'gradient';
    $out['sidebarBgOverlayOpacity'] = max(0, min(90, (int)$out['sidebarBgOverlayOpacity']));
    $out['sidebarBgBlur'] = max(0, min(16, (int)$out['sidebarBgBlur']));
    $out['sidebarBgImageFit'] = in_array($out['sidebarBgImageFit'], ['cover', 'contain', 'tile'], true) ? $out['sidebarBgImageFit'] : 'cover';
    $out['tableDensity'] = in_array($out['tableDensity'], ['compact', 'normal', 'relaxed'], true) ? $out['tableDensity'] : 'normal';
    $out['tableBorder'] = in_array($out['tableBorder'], ['horizontal', 'grid', 'none'], true) ? $out['tableBorder'] : 'horizontal';
    $out['tableStriped'] = !empty($out['tableStriped']);
    $out['tableHeaderBg'] = sanitize_hex_color((string)$out['tableHeaderBg'], $def['tableHeaderBg']);
    $out['tableHeaderText'] = sanitize_hex_color((string)$out['tableHeaderText'], $def['tableHeaderText']);
    $out['tableBodyBg'] = sanitize_hex_color((string)$out['tableBodyBg'], $def['tableBodyBg']);
    $out['tableRowHoverBg'] = sanitize_hex_color((string)$out['tableRowHoverBg'], $def['tableRowHoverBg']);
    $out['tableBorderColor'] = sanitize_hex_color((string)$out['tableBorderColor'], $def['tableBorderColor']);
    $out['tableTextColor'] = sanitize_hex_color((string)$out['tableTextColor'], $def['tableTextColor']);

    $vis = is_array($raw['visibleMenus'] ?? null) ? $raw['visibleMenus'] : [];
    $out['visibleMenus'] = array_merge($def['visibleMenus'], [
        'dashboard' => array_key_exists('dashboard', $vis) ? (bool)$vis['dashboard'] : true,
        'data-kelas' => array_key_exists('data-kelas', $vis) ? (bool)$vis['data-kelas'] : true,
        'data-siswa' => array_key_exists('data-siswa', $vis) ? (bool)$vis['data-siswa'] : true,
        'khas-kelas' => array_key_exists('khas-kelas', $vis) ? (bool)$vis['khas-kelas'] : true,
        'absensi' => array_key_exists('absensi', $vis) ? (bool)$vis['absensi'] : true,
    ]);

    $defStyles = default_menu_styles();
    $inStyles = is_array($raw['menuStyles'] ?? null) ? $raw['menuStyles'] : [];
    $mergedStyles = [];
    foreach ($defStyles as $key => $dStyle) {
        $inc = is_array($inStyles[$key] ?? null) ? $inStyles[$key] : [];
        $mergedStyles[$key] = [
            'label' => trim((string)($inc['label'] ?? '')) !== '' ? trim((string)$inc['label']) : $dStyle['label'],
            'subtitle' => isset($inc['subtitle']) ? (string)$inc['subtitle'] : $dStyle['subtitle'],
            'accentFrom' => sanitize_hex_color((string)($inc['accentFrom'] ?? ''), $dStyle['accentFrom']),
            'accentTo' => sanitize_hex_color((string)($inc['accentTo'] ?? ''), $dStyle['accentTo']),
            'useCustomBg' => !empty($inc['useCustomBg']),
            'bgColor' => sanitize_hex_color((string)($inc['bgColor'] ?? ''), $dStyle['bgColor']),
            'cardStyle' => in_array(($inc['cardStyle'] ?? 'global'), ['global', 'soft', 'clean', 'bold'], true) ? $inc['cardStyle'] : 'global',
            'showHeaderBanner' => !empty($inc['showHeaderBanner']),
        ];
    }
    $out['menuStyles'] = $mergedStyles;

    foreach (['bgImagePath', 'sidebarBgImagePath', 'schoolLogoPath', 'websiteLogoPath'] as $imgKey) {
        $fn = basename((string)($out[$imgKey] ?? ''));
        if ($fn !== '' && is_file(UPLOAD_DIR . '/' . $fn)) {
            $out[$imgKey] = $fn;
        } else {
            $out[$imgKey] = '';
        }
    }

    return $out;
}

function load_appearance(PDO $pdo): array {
    try {
        $row = $pdo->query('SELECT config_json FROM pengaturan_tampilan WHERE id = 1 LIMIT 1')->fetch();
        if (!$row || empty($row['config_json'])) {
            return default_appearance();
        }
        $decoded = json_decode((string)$row['config_json'], true);
        if (!is_array($decoded)) {
            return default_appearance();
        }
        return normalize_appearance($decoded);
    } catch (Throwable $e) {
        return default_appearance();
    }
}

function waliku_theme_style_vars(array $appearance): string {
    $primary = $appearance['primaryColor'];
    $secondary = $appearance['secondaryColor'];
    $sidebar = $appearance['sidebarBg'];
    $ambientFactor = ((int)$appearance['bgAmbientOpacity']) / 100.0;
    $btnRadius = $appearance['buttonRadius'] === 'sharp' ? '6px' : ($appearance['buttonRadius'] === 'pill' ? '9999px' : '12px');
    $animDuration = $appearance['colorAnimSpeed'] === 'slow' ? '11s' : ($appearance['colorAnimSpeed'] === 'fast' ? '3.2s' : '6s');

    $vars = [
        '--accent-primary' => $primary,
        '--accent-primary-dark' => waliku_adjust_hex($primary, -22),
        '--accent-primary-light' => waliku_adjust_hex($primary, 28),
        '--accent-primary-soft' => waliku_hex_to_rgba($primary, 0.12),
        '--accent-primary-glow' => waliku_hex_to_rgba($primary, 0.30),
        '--accent-secondary' => $secondary,
        '--accent-secondary-dark' => waliku_adjust_hex($secondary, -22),
        '--accent-secondary-soft' => waliku_hex_to_rgba($secondary, 0.11),
        '--sidebar-from' => $sidebar,
        '--sidebar-mid' => waliku_adjust_hex($sidebar, 10),
        '--sidebar-to' => waliku_adjust_hex($sidebar, -10),
        '--bg-base' => $appearance['bgBaseColor'],
        '--bg-ambient-1' => waliku_hex_to_rgba($primary, 0.18 * $ambientFactor),
        '--bg-ambient-2' => waliku_hex_to_rgba($secondary, 0.16 * $ambientFactor),
        '--bg-ambient-3' => waliku_hex_to_rgba($primary, 0.10 * $ambientFactor),
        '--bg-pattern-dot' => waliku_hex_to_rgba($primary, 0.18 * max(0.35, $ambientFactor)),
        '--bg-pattern-grid' => waliku_hex_to_rgba($secondary, 0.11 * max(0.35, $ambientFactor)),
        '--btn-radius' => $btnRadius,
        '--color-anim-duration' => $animDuration,
        '--table-header-bg' => $appearance['tableHeaderBg'],
        '--table-header-text' => $appearance['tableHeaderText'],
        '--table-body-bg' => $appearance['tableBodyBg'],
        '--table-row-hover-bg' => $appearance['tableRowHoverBg'],
        '--table-border-color' => $appearance['tableBorderColor'],
        '--table-text-color' => $appearance['tableTextColor'],
    ];

    $css = [];
    foreach ($vars as $k => $v) {
        $css[] = $k . ':' . $v;
    }
    return implode(';', $css);
}

function waliku_svg_icon(string $name, string $class = 'w-[18px] h-[18px] shrink-0'): string {
    $paths = [
        'dashboard' => '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
        'data-kelas' => '<path d="M14 22v-4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v4"/><path d="M18 10h4v12H2V10h4"/><path d="M4 10V6l8-4l8 4v4"/><circle cx="12" cy="9" r="2"/>',
        'data-siswa' => '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
        'khas-kelas' => '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
        'absensi' => '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m15 11-6 6"/><path d="m9 11 6 6"/>',
        'administrator' => '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
        'seting-tampilan' => '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
        'backup-restore' => '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 12A9 3 0 0 0 14.59 14.87"/><path d="M21 5v7"/><path d="M3 5v14a9 3 0 0 0 11.47 2.86"/><path d="M16 19h6"/><path d="m19 16 3 3-3 3"/>',
    ];
    $d = $paths[$name] ?? $paths['dashboard'];
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide ' . e($class) . '">' . $d . '</svg>';
}

function resolve_active_kelas(PDO $pdo): array {
    $kelasList = $pdo->query('SELECT * FROM kelas ORDER BY created_at ASC, nama_kelas ASC')->fetchAll();
    if (empty($kelasList)) {
        return [[], null];
    }

    if (!empty($_GET['set_kelas'])) {
        $reqId = trim((string)$_GET['set_kelas']);
        foreach ($kelasList as $k) {
            if ($k['id'] === $reqId) {
                $_SESSION['waliku_active_kelas_id'] = $reqId;
                break;
            }
        }
    }

    $activeId = (string)($_SESSION['waliku_active_kelas_id'] ?? $kelasList[0]['id']);
    $activeKelas = $kelasList[0];
    foreach ($kelasList as $k) {
        if ($k['id'] === $activeId) {
            $activeKelas = $k;
            break;
        }
    }
    $_SESSION['waliku_active_kelas_id'] = $activeKelas['id'];
    return [$kelasList, $activeKelas];
}

function redirect_menu(string $menu, array $extraQuery = []): void {
    $params = array_merge(['menu' => $menu], $extraQuery);
    header('Location: index.php?' . http_build_query($params));
    exit;
}
