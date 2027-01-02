=========================================================
WaliKu - Struktur Aplikasi PHP 8 + MySQL (Root Siap Hosting)
(XAMPP / Laragon / cPanel / Shared Hosting)
=========================================================

Struktur File PHP di Root:
1. .htaccess                -> Prioritas index.php atas index.html & proteksi file sensitif
2. index.php                -> Router utama aplikasi
3. database.php             -> Konfigurasi koneksi MySQL ($db['default'], hostname/username/password/database)
4. config.php               -> Loader database.php, koneksi PDO MySQL, sesi, CSRF, anti-blank error handler
5. login.php / logout.php   -> Halaman masuk Admin & Siswa
6. ganti-password.php       -> Proses ubah password akun
7. download-bukti.php       -> Penyaji file bukti absensi (terproteksi)
8. api.php                  -> Endpoint ekspor JSON & API pendukung
9. walikU.sql               -> Struktur tabel MySQL + data awal lengkap
10. assets/
   - waliku.css             -> Stylesheet Tailwind & tema WaliKu terkompilasi lokal (tanpa CDN)
   - xlsx.full.min.js       -> Library impor Excel lokal (tanpa CDN)
11. includes/
   - layout_top.php         -> Header, Sidebar, pemilih kelas & menu
   - layout_bottom.php      -> Footer & modal ganti password
12. pages/ (1 file PHP per menu)
   - dashboard.php          -> Menu Dashboard
   - data-kelas.php         -> Menu Data Kelas & Mata Pelajaran
   - data-siswa.php         -> Menu Data Siswa (CRUD, impor Excel, ekspor CSV)
   - khas-kelas.php         -> Menu Khas Kelas (Iuran, Arus Kas, Laporan)
   - absensi.php            -> Menu Absensi & Bukti Surat/Foto + Drive Bridge
   - administrator.php      -> Menu Administrator · Kelola Akun (khusus Admin)
   - backup-restore.php     -> Menu Backup & Restore JSON + Drive Bridge (khusus Admin)
   - seting-tampilan.php    -> Menu Seting Tampilan (khusus Admin)

Langkah Instalasi di XAMPP / Laragon / cPanel:
1. Unggah seluruh file & folder di root (termasuk assets/, includes/, pages/, uploads/) ke htdocs/waliku/ (XAMPP) atau public_html/ (cPanel/Hosting).
2. Buat database MySQL (misal walikU), klik/pilih database tersebut di phpMyAdmin, lalu impor file walikU.sql lewat menu Impor.
3. Sesuaikan hostname, username, password, dan database di file database.php.
4. Pastikan folder uploads/ dapat ditulisi oleh PHP (izin 755/775).
5. Akses domain melalui browser (login default Admin: admin / waliku123).
