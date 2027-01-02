<?php
require_once __DIR__ . '/config.php';

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    $pdo = get_pdo();
} catch (Throwable $e) {
    json_out(['ok' => false, 'error' => 'Koneksi MySQL gagal (' . $e->getMessage() . '). Periksa database.php dan pastikan walikU.sql sudah diimpor.'], 500);
}

$rawBody = file_get_contents('php://input');
$input = is_string($rawBody) && $rawBody !== '' ? json_decode($rawBody, true) : [];
if (!is_array($input)) {
    $input = [];
}

if ($action === 'session') {
    json_out([
        'ok' => true,
        'user' => $_SESSION['waliku_user'] ?? null,
    ]);
}

if ($action === 'login' && $method === 'POST') {
    $role = ($input['role'] ?? 'admin') === 'siswa' ? 'siswa' : 'admin';
    $username = trim((string)($input['username'] ?? ''));
    $password = (string)($input['password'] ?? '');

    if ($username === '' || $password === '') {
        json_out(['ok' => false, 'error' => 'Username/NIS dan password wajib diisi.'], 400);
    }

    if ($role === 'admin') {
        $stmt = $pdo->prepare('SELECT id, username, display_name, password_hash FROM akun_admin WHERE username = ? LIMIT 1');
        $stmt->execute([$username]);
        $row = $stmt->fetch();
        if (!$row || !verify_waliku_password($password, (string)$row['password_hash'])) {
            json_out(['ok' => false, 'error' => 'Username atau password admin tidak cocok.'], 401);
        }
        session_regenerate_id(true);
        $_SESSION['waliku_user'] = [
            'role' => 'admin',
            'username' => $row['username'],
            'displayName' => $row['display_name'],
        ];
        json_out(['ok' => true, 'user' => $_SESSION['waliku_user']]);
    }

    $stmt = $pdo->prepare('SELECT s.id AS siswa_id, s.nis, s.nama, a.is_active, a.password_hash FROM siswa s LEFT JOIN akun_siswa a ON a.siswa_id = s.id WHERE s.nis = ? LIMIT 1');
    $stmt->execute([$username]);
    $row = $stmt->fetch();
    if (!$row || (int)($row['is_active'] ?? 0) !== 1) {
        json_out(['ok' => false, 'error' => 'Akun siswa belum diaktifkan oleh Admin.'], 403);
    }
    if (!verify_waliku_password($password, (string)$row['password_hash'])) {
        json_out(['ok' => false, 'error' => 'NIS atau password siswa salah.'], 401);
    }
    session_regenerate_id(true);
    $_SESSION['waliku_user'] = [
        'role' => 'siswa',
        'username' => $row['nis'],
        'siswaId' => $row['siswa_id'],
        'displayName' => $row['nama'],
    ];
    json_out(['ok' => true, 'user' => $_SESSION['waliku_user']]);
}

if ($action === 'logout' && $method === 'POST') {
    $_SESSION = [];
    @session_destroy();
    json_out(['ok' => true]);
}

if ($action === 'change_password' && $method === 'POST') {
    $user = require_auth();
    $current = (string)($input['currentPassword'] ?? '');
    $next = (string)($input['newPassword'] ?? '');
    if (strlen($next) < 6) {
        json_out(['ok' => false, 'error' => 'Password baru minimal 6 karakter.'], 400);
    }

    if ($user['role'] === 'admin') {
        $stmt = $pdo->prepare('SELECT id, password_hash FROM akun_admin WHERE username = ? LIMIT 1');
        $stmt->execute([$user['username']]);
        $row = $stmt->fetch();
        if (!$row || !verify_waliku_password($current, (string)$row['password_hash'])) {
            json_out(['ok' => false, 'error' => 'Password saat ini tidak sesuai.'], 400);
        }
        $upd = $pdo->prepare('UPDATE akun_admin SET password_hash = ? WHERE id = ?');
        $upd->execute([password_hash($next, PASSWORD_BCRYPT), $row['id']]);
        json_out(['ok' => true]);
    }

    $stmt = $pdo->prepare('SELECT siswa_id, password_hash FROM akun_siswa WHERE siswa_id = ? LIMIT 1');
    $stmt->execute([$user['siswaId']]);
    $row = $stmt->fetch();
    if (!$row || !verify_waliku_password($current, (string)$row['password_hash'])) {
        json_out(['ok' => false, 'error' => 'Password saat ini tidak sesuai.'], 400);
    }
    $upd = $pdo->prepare('UPDATE akun_siswa SET password_hash = ? WHERE siswa_id = ?');
    $upd->execute([password_hash($next, PASSWORD_BCRYPT), $user['siswaId']]);
    json_out(['ok' => true]);
}

if ($action === 'bootstrap' && $method === 'GET') {
    require_auth();
    $kelas = $pdo->query('SELECT * FROM kelas ORDER BY created_at ASC')->fetchAll();
    $siswa = $pdo->query('SELECT * FROM siswa ORDER BY nama ASC')->fetchAll();
    $transaksi = $pdo->query('SELECT * FROM transaksi_kas ORDER BY tanggal DESC, created_at DESC')->fetchAll();
    $absensi = $pdo->query('SELECT * FROM absensi ORDER BY tanggal DESC, created_at DESC')->fetchAll();
    $mapel = $pdo->query('SELECT * FROM mata_pelajaran ORDER BY nama ASC')->fetchAll();
    $akunSiswa = $pdo->query('SELECT siswa_id, is_active FROM akun_siswa')->fetchAll();
    $tampilanRow = $pdo->query('SELECT config_json FROM pengaturan_tampilan WHERE id = 1 LIMIT 1')->fetch();

    $activeMap = [];
    foreach ($akunSiswa as $a) {
        $activeMap[$a['siswa_id']] = (int)$a['is_active'] === 1;
    }

    json_out([
        'ok' => true,
        'data' => [
            'kelasList' => $kelas,
            'siswaList' => $siswa,
            'transaksiKasList' => $transaksi,
            'absensiList' => $absensi,
            'mapelList' => $mapel,
            'activeStudentAccounts' => $activeMap,
            'appearance' => $tampilanRow ? json_decode((string)$tampilanRow['config_json'], true) : null,
        ],
    ]);
}

if ($action === 'save_kelas' && $method === 'POST') {
    require_auth();
    $id = trim((string)($input['id'] ?? '')) ?: ('kls_' . bin2hex(random_bytes(5)));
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
        trim((string)($input['nama_kelas'] ?? 'Kelas Baru')),
        trim((string)($input['tingkat'] ?? 'X')),
        trim((string)($input['jurusan'] ?? '')),
        trim((string)($input['tahun_ajaran'] ?? '2026/2027')),
        in_array(($input['semester'] ?? 'Ganjil'), ['Ganjil', 'Genap'], true) ? $input['semester'] : 'Ganjil',
        trim((string)($input['nama_wali_kelas'] ?? '')),
        trim((string)($input['nip_wali_kelas'] ?? '')),
        trim((string)($input['nama_sekolah'] ?? '')),
        trim((string)($input['ruang_kelas'] ?? '')),
        max(0, (int)($input['iuran_kas_bulanan'] ?? 25000)),
        max(0, min(100, (int)($input['kkm_default'] ?? 75))),
    ]);
    json_out(['ok' => true, 'id' => $id]);
}

if ($action === 'delete_kelas' && $method === 'POST') {
    require_admin();
    $id = trim((string)($input['id'] ?? ''));
    $count = (int)$pdo->query('SELECT COUNT(*) FROM kelas')->fetchColumn();
    if ($count <= 1) {
        json_out(['ok' => false, 'error' => 'Minimal harus ada 1 kelas aktif.'], 400);
    }
    $pdo->prepare('DELETE FROM absensi WHERE kelas_id = ?')->execute([$id]);
    $pdo->prepare('DELETE FROM transaksi_kas WHERE kelas_id = ?')->execute([$id]);
    $pdo->prepare('DELETE FROM siswa WHERE kelas_id = ?')->execute([$id]);
    $pdo->prepare('DELETE FROM kelas WHERE id = ?')->execute([$id]);
    json_out(['ok' => true]);
}

if ($action === 'save_siswa' && $method === 'POST') {
    require_auth();
    $id = trim((string)($input['id'] ?? '')) ?: ('sis_' . bin2hex(random_bytes(5)));
    $stmt = $pdo->prepare(
        'INSERT INTO siswa (id, kelas_id, nis, nisn, nama, jenis_kelamin, tempat_lahir, tanggal_lahir, nama_ortu, no_hp_ortu, jabatan_kelas, alamat, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           kelas_id=VALUES(kelas_id), nis=VALUES(nis), nisn=VALUES(nisn), nama=VALUES(nama),
           jenis_kelamin=VALUES(jenis_kelamin), tempat_lahir=VALUES(tempat_lahir), tanggal_lahir=VALUES(tanggal_lahir),
           nama_ortu=VALUES(nama_ortu), no_hp_ortu=VALUES(no_hp_ortu), jabatan_kelas=VALUES(jabatan_kelas),
           alamat=VALUES(alamat), status=VALUES(status)'
    );
    $stmt->execute([
        $id,
        trim((string)($input['kelas_id'] ?? '')),
        trim((string)($input['nis'] ?? '')),
        trim((string)($input['nisn'] ?? '')),
        trim((string)($input['nama'] ?? '')),
        ($input['jenis_kelamin'] ?? 'L') === 'P' ? 'P' : 'L',
        trim((string)($input['tempat_lahir'] ?? '')),
        trim((string)($input['tanggal_lahir'] ?? '')),
        trim((string)($input['nama_ortu'] ?? '')),
        trim((string)($input['no_hp_ortu'] ?? '')),
        trim((string)($input['jabatan_kelas'] ?? 'Anggota')),
        trim((string)($input['alamat'] ?? '')),
        in_array(($input['status'] ?? 'Aktif'), ['Aktif', 'Pindah', 'Mutasi'], true) ? $input['status'] : 'Aktif',
    ]);
    json_out(['ok' => true, 'id' => $id]);
}

if ($action === 'import_siswa' && $method === 'POST') {
    require_auth();
    $kelasId = trim((string)($input['kelas_id'] ?? ''));
    $rows = is_array($input['rows'] ?? null) ? $input['rows'] : [];
    if ($kelasId === '' || count($rows) === 0) {
        json_out(['ok' => false, 'error' => 'Data impor siswa kosong.'], 400);
    }

    $inserted = 0;
    $stmt = $pdo->prepare(
        'INSERT INTO siswa (id, kelas_id, nis, nisn, nama, jenis_kelamin, nama_ortu, no_hp_ortu, jabatan_kelas, alamat, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    foreach ($rows as $row) {
        if (!is_array($row) || empty($row['nama'])) continue;
        $stmt->execute([
            'sis_' . bin2hex(random_bytes(5)),
            $kelasId,
            trim((string)($row['nis'] ?? '')),
            trim((string)($row['nisn'] ?? '')),
            trim((string)$row['nama']),
            ($row['jenis_kelamin'] ?? 'L') === 'P' ? 'P' : 'L',
            trim((string)($row['nama_ortu'] ?? '')),
            trim((string)($row['no_hp_ortu'] ?? '')),
            trim((string)($row['jabatan_kelas'] ?? 'Anggota')),
            trim((string)($row['alamat'] ?? '')),
            in_array(($row['status'] ?? 'Aktif'), ['Aktif', 'Pindah', 'Mutasi'], true) ? $row['status'] : 'Aktif',
        ]);
        $inserted++;
    }
    json_out(['ok' => true, 'count' => $inserted]);
}

if ($action === 'delete_siswa' && $method === 'POST') {
    require_admin();
    $id = trim((string)($input['id'] ?? ''));
    $pdo->prepare('DELETE FROM akun_siswa WHERE siswa_id = ?')->execute([$id]);
    $pdo->prepare('DELETE FROM absensi WHERE siswa_id = ?')->execute([$id]);
    $pdo->prepare('DELETE FROM siswa WHERE id = ?')->execute([$id]);
    json_out(['ok' => true]);
}

if ($action === 'save_transaksi' && $method === 'POST') {
    require_auth();
    $id = trim((string)($input['id'] ?? '')) ?: ('trx_' . bin2hex(random_bytes(5)));
    $tanggal = trim((string)($input['tanggal'] ?? date('Y-m-d')));
    $bulan = substr($tanggal, 0, 7);
    $stmt = $pdo->prepare(
        'INSERT INTO transaksi_kas (id, kelas_id, bulan, tanggal, tipe, kategori, siswa_id, siswa_nama, deskripsi, nominal)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           bulan=VALUES(bulan), tanggal=VALUES(tanggal), tipe=VALUES(tipe), kategori=VALUES(kategori),
           siswa_id=VALUES(siswa_id), siswa_nama=VALUES(siswa_nama), deskripsi=VALUES(deskripsi), nominal=VALUES(nominal)'
    );
    $stmt->execute([
        $id,
        trim((string)($input['kelas_id'] ?? '')),
        $bulan,
        $tanggal,
        ($input['tipe'] ?? 'Pemasukan') === 'Pengeluaran' ? 'Pengeluaran' : 'Pemasukan',
        trim((string)($input['kategori'] ?? 'Kelas')),
        ($input['siswa_id'] ?? '') !== '' ? trim((string)$input['siswa_id']) : null,
        ($input['siswa_nama'] ?? '') !== '' ? trim((string)$input['siswa_nama']) : null,
        trim((string)($input['deskripsi'] ?? '')),
        max(0, (int)($input['nominal'] ?? 0)),
    ]);
    json_out(['ok' => true, 'id' => $id]);
}

if ($action === 'delete_transaksi' && $method === 'POST') {
    require_admin();
    $pdo->prepare('DELETE FROM transaksi_kas WHERE id = ?')->execute([trim((string)($input['id'] ?? ''))]);
    json_out(['ok' => true]);
}

if ($action === 'save_absensi' && $method === 'POST') {
    require_auth();
    $id = trim((string)($_POST['id'] ?? ($input['id'] ?? ''))) ?: ('abs_' . bin2hex(random_bytes(5)));
    $kelasId = trim((string)($_POST['kelas_id'] ?? ($input['kelas_id'] ?? '')));
    $siswaId = trim((string)($_POST['siswa_id'] ?? ($input['siswa_id'] ?? '')));
    $tanggal = trim((string)($_POST['tanggal'] ?? ($input['tanggal'] ?? date('Y-m-d'))));
    $status = trim((string)($_POST['status'] ?? ($input['status'] ?? 'Sakit')));
    $keterangan = trim((string)($_POST['keterangan'] ?? ($input['keterangan'] ?? '')));

    $buktiFile = null;
    $buktiMime = null;
    $buktiSize = null;

    if (!empty($_FILES['bukti']['name']) && is_uploaded_file($_FILES['bukti']['tmp_name'])) {
        $allowedExt = ['jpg', 'jpeg', 'png', 'webp', 'pdf', 'doc', 'docx'];
        $ext = strtolower(pathinfo($_FILES['bukti']['name'], PATHINFO_EXTENSION));
        if (!in_array($ext, $allowedExt, true)) {
            json_out(['ok' => false, 'error' => 'Format file bukti tidak didukung.'], 400);
        }
        if ($_FILES['bukti']['size'] > 5 * 1024 * 1024) {
            json_out(['ok' => false, 'error' => 'Ukuran file bukti maksimal 5 MB.'], 400);
        }
        if (!is_dir(UPLOAD_DIR)) {
            mkdir(UPLOAD_DIR, 0755, true);
        }
        $safeFileName = $id . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '-', basename($_FILES['bukti']['name']));
        move_uploaded_file($_FILES['bukti']['tmp_name'], UPLOAD_DIR . '/' . $safeFileName);
        $buktiFile = $safeFileName;
        $buktiMime = $_FILES['bukti']['type'] ?? 'application/octet-stream';
        $buktiSize = (int)$_FILES['bukti']['size'];
    }

    $stmt = $pdo->prepare(
        'INSERT INTO absensi (id, kelas_id, siswa_id, tanggal, status, keterangan, bukti_file_name, bukti_mime_type, bukti_size)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           siswa_id=VALUES(siswa_id), tanggal=VALUES(tanggal), status=VALUES(status), keterangan=VALUES(keterangan),
           bukti_file_name=COALESCE(VALUES(bukti_file_name), bukti_file_name),
           bukti_mime_type=COALESCE(VALUES(bukti_mime_type), bukti_mime_type),
           bukti_size=COALESCE(VALUES(bukti_size), bukti_size)'
    );
    $stmt->execute([
        $id,
        $kelasId,
        $siswaId,
        $tanggal,
        in_array($status, ['Sakit', 'Izin', 'Alpha'], true) ? $status : 'Sakit',
        $keterangan,
        $buktiFile,
        $buktiMime,
        $buktiSize,
    ]);
    json_out(['ok' => true, 'id' => $id, 'bukti_file_name' => $buktiFile]);
}

if ($action === 'delete_absensi' && $method === 'POST') {
    require_admin();
    $pdo->prepare('DELETE FROM absensi WHERE id = ?')->execute([trim((string)($input['id'] ?? ''))]);
    json_out(['ok' => true]);
}

if ($action === 'toggle_siswa_account' && $method === 'POST') {
    require_admin();
    $siswaId = trim((string)($input['siswa_id'] ?? ''));
    $isActive = !empty($input['is_active']) ? 1 : 0;
    $newPass = trim((string)($input['password'] ?? ''));

    if ($newPass !== '') {
        if (strlen($newPass) < 6) {
            json_out(['ok' => false, 'error' => 'Password minimal 6 karakter.'], 400);
        }
        $hash = password_hash($newPass, PASSWORD_BCRYPT);
        $stmt = $pdo->prepare(
            'INSERT INTO akun_siswa (siswa_id, password_hash, is_active) VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), is_active = VALUES(is_active)'
        );
        $stmt->execute([$siswaId, $hash, $isActive]);
    } else {
        $stmt = $pdo->prepare('SELECT nis FROM siswa WHERE id = ? LIMIT 1');
        $stmt->execute([$siswaId]);
        $row = $stmt->fetch();
        $defaultPass = str_pad((string)($row['nis'] ?? '123456'), 6, '0');
        $defaultHash = password_hash($defaultPass, PASSWORD_BCRYPT);
        $stmt2 = $pdo->prepare(
            'INSERT INTO akun_siswa (siswa_id, password_hash, is_active) VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE is_active = VALUES(is_active)'
        );
        $stmt2->execute([$siswaId, $defaultHash, $isActive]);
    }
    json_out(['ok' => true]);
}

if ($action === 'activate_siswa_batch' && $method === 'POST') {
    require_admin();
    $siswaIds = is_array($input['siswa_ids'] ?? null) ? $input['siswa_ids'] : [];
    $isActive = !empty($input['is_active']) ? 1 : 0;
    $password = trim((string)($input['password'] ?? ''));
    if (count($siswaIds) === 0) {
        json_out(['ok' => false, 'error' => 'Pilih minimal satu siswa terlebih dahulu.'], 400);
    }

    $stmtSelect = $pdo->prepare('SELECT nis FROM siswa WHERE id = ? LIMIT 1');
    $stmtUpsertWithPass = $pdo->prepare(
        'INSERT INTO akun_siswa (siswa_id, password_hash, is_active) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), is_active = VALUES(is_active)'
    );
    $stmtUpsertKeep = $pdo->prepare(
        'INSERT INTO akun_siswa (siswa_id, password_hash, is_active) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE is_active = VALUES(is_active)'
    );

    foreach ($siswaIds as $sid) {
        $sidStr = trim((string)$sid);
        if ($sidStr === '') continue;
        if ($password !== '') {
            $stmtUpsertWithPass->execute([$sidStr, password_hash($password, PASSWORD_BCRYPT), $isActive]);
        } else {
            $stmtSelect->execute([$sidStr]);
            $row = $stmtSelect->fetch();
            $def = str_pad((string)($row['nis'] ?? '123456'), 6, '0');
            $stmtUpsertKeep->execute([$sidStr, password_hash($def, PASSWORD_BCRYPT), $isActive]);
        }
    }
    json_out(['ok' => true, 'count' => count($siswaIds)]);
}

if ($action === 'save_appearance' && $method === 'POST') {
    require_admin();
    $cfgJson = json_encode($input['appearance'] ?? [], JSON_UNESCAPED_UNICODE);
    $stmt = $pdo->prepare(
        'INSERT INTO pengaturan_tampilan (id, config_json) VALUES (1, ?)
         ON DUPLICATE KEY UPDATE config_json = VALUES(config_json)'
    );
    $stmt->execute([$cfgJson]);
    json_out(['ok' => true]);
}

if ($action === 'export_json' && $method === 'GET') {
    require_admin();
    $data = [
        'app' => 'WaliKu-PHP-MySQL',
        'exportedAt' => date('c'),
        'kelasList' => $pdo->query('SELECT * FROM kelas')->fetchAll(),
        'siswaList' => $pdo->query('SELECT * FROM siswa')->fetchAll(),
        'transaksiKasList' => $pdo->query('SELECT * FROM transaksi_kas')->fetchAll(),
        'absensiList' => $pdo->query('SELECT * FROM absensi')->fetchAll(),
    ];
    header('Content-Disposition: attachment; filename="waliku-mysql-backup-' . date('Y-m-d') . '.json"');
    json_out($data);
}

json_out(['ok' => false, 'error' => 'Endpoint API tidak ditemukan.'], 404);
