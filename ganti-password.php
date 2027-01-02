<?php
require_once __DIR__ . '/config.php';
$user = require_login();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    redirect_menu('dashboard');
}

verify_csrf();
$returnMenu = trim((string)($_POST['return_menu'] ?? 'dashboard'));
$current = (string)($_POST['current_password'] ?? '');
$next = (string)($_POST['new_password'] ?? '');
$confirm = (string)($_POST['confirm_password'] ?? '');

if (strlen($next) < 6) {
    set_flash('Password baru minimal 6 karakter.', 'error');
    redirect_menu($returnMenu);
}
if ($next !== $confirm) {
    set_flash('Konfirmasi password baru tidak sama.', 'error');
    redirect_menu($returnMenu);
}

try {
    $pdo = get_pdo();
    if (($user['role'] ?? '') === 'admin') {
        $stmt = $pdo->prepare('SELECT id, password_hash FROM akun_admin WHERE username = ? LIMIT 1');
        $stmt->execute([$user['username']]);
        $row = $stmt->fetch();
        if (!$row || !verify_waliku_password($current, (string)$row['password_hash'])) {
            set_flash('Password saat ini tidak sesuai.', 'error');
            redirect_menu($returnMenu);
        }
        $pdo->prepare('UPDATE akun_admin SET password_hash = ? WHERE id = ?')
            ->execute([password_hash($next, PASSWORD_BCRYPT), $row['id']]);
    } else {
        $stmt = $pdo->prepare('SELECT siswa_id, password_hash FROM akun_siswa WHERE siswa_id = ? LIMIT 1');
        $stmt->execute([$user['siswaId']]);
        $row = $stmt->fetch();
        if (!$row || !verify_waliku_password($current, (string)$row['password_hash'])) {
            set_flash('Password saat ini tidak sesuai.', 'error');
            redirect_menu($returnMenu);
        }
        $pdo->prepare('UPDATE akun_siswa SET password_hash = ? WHERE siswa_id = ?')
            ->execute([password_hash($next, PASSWORD_BCRYPT), $user['siswaId']]);
    }
    set_flash('Password akun berhasil diperbarui.');
} catch (Throwable $e) {
    set_flash('Gagal memperbarui password.', 'error');
}

redirect_menu($returnMenu);
