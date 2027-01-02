<?php
require_once __DIR__ . '/config.php';
require_login();

$requested = basename((string)($_GET['file'] ?? ''));
if ($requested === '' || str_contains($requested, "\0")) {
    http_response_code(400);
    exit('Nama file tidak valid.');
}

$baseDir = realpath(UPLOAD_DIR);
if ($baseDir === false) {
    http_response_code(404);
    exit('Direktori unggahan belum tersedia.');
}

$target = realpath($baseDir . DIRECTORY_SEPARATOR . $requested);
if ($target === false || !str_starts_with($target, $baseDir . DIRECTORY_SEPARATOR) || !is_file($target)) {
    http_response_code(404);
    exit('File bukti tidak ditemukan.');
}

$ext = strtolower(pathinfo($target, PATHINFO_EXTENSION));
$mimeMap = [
    'jpg' => 'image/jpeg',
    'jpeg' => 'image/jpeg',
    'png' => 'image/png',
    'webp' => 'image/webp',
    'pdf' => 'application/pdf',
    'doc' => 'application/msword',
    'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
$mime = $mimeMap[$ext] ?? 'application/octet-stream';
$disposition = in_array($ext, ['jpg', 'jpeg', 'png', 'webp', 'pdf'], true) ? 'inline' : 'attachment';

header('X-Content-Type-Options: nosniff');
header('Content-Type: ' . $mime);
header('Content-Length: ' . filesize($target));
header('Content-Disposition: ' . $disposition . '; filename="' . rawurlencode($requested) . '"');
readfile($target);
exit;
