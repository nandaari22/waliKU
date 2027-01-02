-- =========================================================
-- WaliKu - Ekspor Database MySQL Siap Pakai
-- Kompatibel dengan phpMyAdmin, MySQL 5.7+ / 8.0+ / MariaDB
-- (XAMPP / Laragon / cPanel / Shared Hosting)
-- Catatan: Buat atau pilih database (mis. walikU) di phpMyAdmin
--          terlebih dahulu sebelum mengimpor file ini.
-- =========================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS `kelas` (
  `id` VARCHAR(64) NOT NULL,
  `nama_kelas` VARCHAR(100) NOT NULL,
  `tingkat` VARCHAR(32) NOT NULL DEFAULT 'X',
  `jurusan` VARCHAR(100) NOT NULL DEFAULT '',
  `tahun_ajaran` VARCHAR(32) NOT NULL DEFAULT '2026/2027',
  `semester` ENUM('Ganjil','Genap') NOT NULL DEFAULT 'Ganjil',
  `nama_wali_kelas` VARCHAR(150) NOT NULL DEFAULT '',
  `nip_wali_kelas` VARCHAR(64) NOT NULL DEFAULT '',
  `nama_sekolah` VARCHAR(180) NOT NULL DEFAULT '',
  `ruang_kelas` VARCHAR(100) NOT NULL DEFAULT '',
  `iuran_kas_bulanan` INT NOT NULL DEFAULT 25000,
  `kkm_default` INT NOT NULL DEFAULT 75,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `mata_pelajaran` (
  `id` VARCHAR(64) NOT NULL,
  `kelas_id` VARCHAR(64) NOT NULL,
  `kode` VARCHAR(32) NOT NULL,
  `nama` VARCHAR(120) NOT NULL,
  `kkm` INT NOT NULL DEFAULT 75,
  PRIMARY KEY (`id`),
  KEY `idx_mapel_kelas` (`kelas_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `siswa` (
  `id` VARCHAR(64) NOT NULL,
  `kelas_id` VARCHAR(64) NOT NULL,
  `nis` VARCHAR(50) NOT NULL,
  `nisn` VARCHAR(50) NOT NULL DEFAULT '',
  `nama` VARCHAR(160) NOT NULL,
  `jenis_kelamin` ENUM('L','P') NOT NULL DEFAULT 'L',
  `tempat_lahir` VARCHAR(100) NOT NULL DEFAULT '',
  `tanggal_lahir` VARCHAR(32) NOT NULL DEFAULT '',
  `nama_ortu` VARCHAR(160) NOT NULL DEFAULT '',
  `no_hp_ortu` VARCHAR(50) NOT NULL DEFAULT '',
  `jabatan_kelas` VARCHAR(80) NOT NULL DEFAULT 'Anggota',
  `alamat` TEXT NULL,
  `status` ENUM('Aktif','Pindah','Mutasi') NOT NULL DEFAULT 'Aktif',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_siswa_kelas` (`kelas_id`),
  KEY `idx_siswa_nis` (`nis`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `nilai_siswa` (
  `id` VARCHAR(64) NOT NULL,
  `kelas_id` VARCHAR(64) NOT NULL,
  `siswa_id` VARCHAR(64) NOT NULL,
  `mapel_id` VARCHAR(64) NOT NULL,
  `semester` ENUM('Ganjil','Genap') NOT NULL DEFAULT 'Ganjil',
  `tugas` DECIMAL(5,2) NULL,
  `uts` DECIMAL(5,2) NULL,
  `uas` DECIMAL(5,2) NULL,
  `catatan` TEXT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_nilai_kelas_siswa` (`kelas_id`, `siswa_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `transaksi_kas` (
  `id` VARCHAR(64) NOT NULL,
  `kelas_id` VARCHAR(64) NOT NULL,
  `bulan` CHAR(7) NOT NULL,
  `tanggal` DATE NOT NULL,
  `tipe` ENUM('Pemasukan','Pengeluaran') NOT NULL,
  `kategori` VARCHAR(100) NOT NULL DEFAULT 'Kelas',
  `siswa_id` VARCHAR(64) NULL,
  `siswa_nama` VARCHAR(160) NULL,
  `deskripsi` TEXT NOT NULL,
  `nominal` BIGINT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_kas_kelas_bulan` (`kelas_id`, `bulan`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `absensi` (
  `id` VARCHAR(64) NOT NULL,
  `kelas_id` VARCHAR(64) NOT NULL,
  `siswa_id` VARCHAR(64) NOT NULL,
  `tanggal` DATE NOT NULL,
  `status` ENUM('Sakit','Izin','Alpha') NOT NULL DEFAULT 'Sakit',
  `keterangan` TEXT NULL,
  `bukti_file_name` VARCHAR(255) NULL,
  `bukti_mime_type` VARCHAR(120) NULL,
  `bukti_size` INT NULL,
  `drive_file_url` VARCHAR(512) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_abs_kelas_tgl` (`kelas_id`, `tanggal`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `akun_admin` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(64) NOT NULL,
  `display_name` VARCHAR(150) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_akun_admin_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `akun_siswa` (
  `siswa_id` VARCHAR(64) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 0,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`siswa_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `pengaturan_tampilan` (
  `id` INT NOT NULL DEFAULT 1,
  `config_json` LONGTEXT NOT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `akun_admin` (`username`, `display_name`, `password_hash`) VALUES ('admin', 'Nanda Ari Kusuma, S.Pd.', 'sha256:c0ce663a0f6752315e7e6921cb75ebeedecf190e7925c53786f68273b105591c') ON DUPLICATE KEY UPDATE `display_name` = VALUES(`display_name`);

-- Data Kelas
INSERT INTO `kelas` (`id`, `nama_kelas`, `tingkat`, `jurusan`, `tahun_ajaran`, `semester`, `nama_wali_kelas`, `nip_wali_kelas`, `nama_sekolah`, `ruang_kelas`, `iuran_kas_bulanan`, `kkm_default`) VALUES ('kls_x_ipa_1', 'X IPA 1', 'X', 'MIPA', '2026/2027', 'Ganjil', 'Nanda Ari Kusuma, S.Pd.', '19890412 201503 1 004', 'SMA Negeri 1 Nusantara', 'Gedung B · Ruang 204', 25000, 75) ON DUPLICATE KEY UPDATE `nama_kelas` = VALUES(`nama_kelas`);

-- Data Mata Pelajaran
INSERT INTO `mata_pelajaran` (`id`, `kelas_id`, `kode`, `nama`, `kkm`) VALUES ('mpl_mat', 'kls_x_ipa_1', 'MAT', 'Matematika', 75) ON DUPLICATE KEY UPDATE `nama` = VALUES(`nama`);
INSERT INTO `mata_pelajaran` (`id`, `kelas_id`, `kode`, `nama`, `kkm`) VALUES ('mpl_ind', 'kls_x_ipa_1', 'IND', 'Bahasa Indonesia', 75) ON DUPLICATE KEY UPDATE `nama` = VALUES(`nama`);
INSERT INTO `mata_pelajaran` (`id`, `kelas_id`, `kode`, `nama`, `kkm`) VALUES ('mpl_ing', 'kls_x_ipa_1', 'ING', 'Bahasa Inggris', 75) ON DUPLICATE KEY UPDATE `nama` = VALUES(`nama`);
INSERT INTO `mata_pelajaran` (`id`, `kelas_id`, `kode`, `nama`, `kkm`) VALUES ('mpl_fis', 'kls_x_ipa_1', 'FIS', 'Fisika', 75) ON DUPLICATE KEY UPDATE `nama` = VALUES(`nama`);
INSERT INTO `mata_pelajaran` (`id`, `kelas_id`, `kode`, `nama`, `kkm`) VALUES ('mpl_kim', 'kls_x_ipa_1', 'KIM', 'Kimia', 75) ON DUPLICATE KEY UPDATE `nama` = VALUES(`nama`);
INSERT INTO `mata_pelajaran` (`id`, `kelas_id`, `kode`, `nama`, `kkm`) VALUES ('mpl_bio', 'kls_x_ipa_1', 'BIO', 'Biologi', 75) ON DUPLICATE KEY UPDATE `nama` = VALUES(`nama`);

-- Data Siswa
INSERT INTO `siswa` (`id`, `kelas_id`, `nis`, `nisn`, `nama`, `jenis_kelamin`, `tempat_lahir`, `tanggal_lahir`, `nama_ortu`, `no_hp_ortu`, `jabatan_kelas`, `alamat`, `status`) VALUES ('sis_01', 'kls_x_ipa_1', '261001', '0104829101', 'Aditya Pratama Wijaya', 'L', 'Bandung', '2010-03-14', 'Hendra Wijaya', '0812-3456-7801', 'Ketua Kelas', 'Jl. Melati No. 12, Bandung', 'Aktif') ON DUPLICATE KEY UPDATE `nama` = VALUES(`nama`);
INSERT INTO `siswa` (`id`, `kelas_id`, `nis`, `nisn`, `nama`, `jenis_kelamin`, `tempat_lahir`, `tanggal_lahir`, `nama_ortu`, `no_hp_ortu`, `jabatan_kelas`, `alamat`, `status`) VALUES ('sis_02', 'kls_x_ipa_1', '261002', '0104829102', 'Aulia Rahmadhani', 'P', 'Surabaya', '2010-07-22', 'Siti Aminah', '0813-2209-4412', 'Sekretaris', 'Jl. Cempaka Raya No. 8, Bandung', 'Aktif') ON DUPLICATE KEY UPDATE `nama` = VALUES(`nama`);
INSERT INTO `siswa` (`id`, `kelas_id`, `nis`, `nisn`, `nama`, `jenis_kelamin`, `tempat_lahir`, `tanggal_lahir`, `nama_ortu`, `no_hp_ortu`, `jabatan_kelas`, `alamat`, `status`) VALUES ('sis_03', 'kls_x_ipa_1', '261003', '0104829103', 'Bagas Saputra', 'L', 'Yogyakarta', '2010-01-05', 'Bambang Sutrisno', '0856-7890-1123', 'Anggota', 'Jl. Anggrek Blok C No. 4', 'Aktif') ON DUPLICATE KEY UPDATE `nama` = VALUES(`nama`);
INSERT INTO `siswa` (`id`, `kelas_id`, `nis`, `nisn`, `nama`, `jenis_kelamin`, `tempat_lahir`, `tanggal_lahir`, `nama_ortu`, `no_hp_ortu`, `jabatan_kelas`, `alamat`, `status`) VALUES ('sis_04', 'kls_x_ipa_1', '261004', '0104829104', 'Citra Lestari Putri', 'P', 'Bandung', '2010-11-18', 'Agus Setiawan', '0812-8877-3304', 'Bendahara', 'Komp. Griya Asri No. 19', 'Aktif') ON DUPLICATE KEY UPDATE `nama` = VALUES(`nama`);
INSERT INTO `siswa` (`id`, `kelas_id`, `nis`, `nisn`, `nama`, `jenis_kelamin`, `tempat_lahir`, `tanggal_lahir`, `nama_ortu`, `no_hp_ortu`, `jabatan_kelas`, `alamat`, `status`) VALUES ('sis_05', 'kls_x_ipa_1', '261005', '0104829105', 'Dimas Arya Nugroho', 'L', 'Semarang', '2010-05-30', 'Rudi Nugroho', '0821-5544-9905', 'Wakil Ketua', 'Jl. Kenanga Timur No. 7', 'Aktif') ON DUPLICATE KEY UPDATE `nama` = VALUES(`nama`);
INSERT INTO `siswa` (`id`, `kelas_id`, `nis`, `nisn`, `nama`, `jenis_kelamin`, `tempat_lahir`, `tanggal_lahir`, `nama_ortu`, `no_hp_ortu`, `jabatan_kelas`, `alamat`, `status`) VALUES ('sis_06', 'kls_x_ipa_1', '261006', '0104829106', 'Fajar Hidayatullah', 'L', 'Garut', '2010-09-09', 'Deden Hidayat', '0857-6611-2206', 'Anggota', 'Jl. Dahlia No. 25', 'Aktif') ON DUPLICATE KEY UPDATE `nama` = VALUES(`nama`);
INSERT INTO `siswa` (`id`, `kelas_id`, `nis`, `nisn`, `nama`, `jenis_kelamin`, `tempat_lahir`, `tanggal_lahir`, `nama_ortu`, `no_hp_ortu`, `jabatan_kelas`, `alamat`, `status`) VALUES ('sis_07', 'kls_x_ipa_1', '261007', '0104829107', 'Gita Savitri Dewi', 'P', 'Bandung', '2010-04-02', 'Wahyudi', '0813-9090-1707', 'Seksi Kebersihan', 'Jl. Flamboyan No. 3', 'Aktif') ON DUPLICATE KEY UPDATE `nama` = VALUES(`nama`);
INSERT INTO `siswa` (`id`, `kelas_id`, `nis`, `nisn`, `nama`, `jenis_kelamin`, `tempat_lahir`, `tanggal_lahir`, `nama_ortu`, `no_hp_ortu`, `jabatan_kelas`, `alamat`, `status`) VALUES ('sis_08', 'kls_x_ipa_1', '261008', '0104829108', 'Keisha Maharani', 'P', 'Jakarta', '2010-08-27', 'Rina Kusuma', '0812-4040-8808', 'Seksi Pendidikan', 'Jl. Teratai No. 14', 'Aktif') ON DUPLICATE KEY UPDATE `nama` = VALUES(`nama`);
INSERT INTO `siswa` (`id`, `kelas_id`, `nis`, `nisn`, `nama`, `jenis_kelamin`, `tempat_lahir`, `tanggal_lahir`, `nama_ortu`, `no_hp_ortu`, `jabatan_kelas`, `alamat`, `status`) VALUES ('sis_09', 'kls_x_ipa_1', '261009', '0104829109', 'Muhammad Rizky Fadillah', 'L', 'Cimahi', '2010-02-11', 'Fadli Rahman', '0815-3322-7709', 'Seksi Keamanan', 'Jl. Mawar No. 6, Cimahi', 'Aktif') ON DUPLICATE KEY UPDATE `nama` = VALUES(`nama`);
INSERT INTO `siswa` (`id`, `kelas_id`, `nis`, `nisn`, `nama`, `jenis_kelamin`, `tempat_lahir`, `tanggal_lahir`, `nama_ortu`, `no_hp_ortu`, `jabatan_kelas`, `alamat`, `status`) VALUES ('sis_10', 'kls_x_ipa_1', '261010', '0104829110', 'Nadia Kartika Sari', 'P', 'Bandung', '2010-12-03', 'Teguh Santoso', '0818-7171-6010', 'Anggota', 'Jl. Sakura No. 21', 'Aktif') ON DUPLICATE KEY UPDATE `nama` = VALUES(`nama`);
INSERT INTO `siswa` (`id`, `kelas_id`, `nis`, `nisn`, `nama`, `jenis_kelamin`, `tempat_lahir`, `tanggal_lahir`, `nama_ortu`, `no_hp_ortu`, `jabatan_kelas`, `alamat`, `status`) VALUES ('sis_11', 'kls_x_ipa_1', '261011', '0104829111', 'Raka Mahendra', 'L', 'Tasikmalaya', '2010-06-15', 'Yusuf Mahendra', '0822-1919-4511', 'Seksi Olahraga', 'Jl. Bougenville No. 9', 'Aktif') ON DUPLICATE KEY UPDATE `nama` = VALUES(`nama`);
INSERT INTO `siswa` (`id`, `kelas_id`, `nis`, `nisn`, `nama`, `jenis_kelamin`, `tempat_lahir`, `tanggal_lahir`, `nama_ortu`, `no_hp_ortu`, `jabatan_kelas`, `alamat`, `status`) VALUES ('sis_12', 'kls_x_ipa_1', '261012', '0104829112', 'Salsa Bila Khairunnisa', 'P', 'Bandung', '2010-10-20', 'Ahmad Fauzi', '0813-8181-5212', 'Anggota', 'Jl. Kamboja No. 16', 'Aktif') ON DUPLICATE KEY UPDATE `nama` = VALUES(`nama`);

-- Status Aktivasi Akun Siswa
INSERT INTO `akun_siswa` (`siswa_id`, `password_hash`, `is_active`) VALUES ('sis_01', 'sha256:c0ce663a0f6752315e7e6921cb75ebeedecf190e7925c53786f68273b105591c', 0) ON DUPLICATE KEY UPDATE `is_active` = VALUES(`is_active`);
INSERT INTO `akun_siswa` (`siswa_id`, `password_hash`, `is_active`) VALUES ('sis_02', 'sha256:c0ce663a0f6752315e7e6921cb75ebeedecf190e7925c53786f68273b105591c', 0) ON DUPLICATE KEY UPDATE `is_active` = VALUES(`is_active`);
INSERT INTO `akun_siswa` (`siswa_id`, `password_hash`, `is_active`) VALUES ('sis_03', 'sha256:c0ce663a0f6752315e7e6921cb75ebeedecf190e7925c53786f68273b105591c', 0) ON DUPLICATE KEY UPDATE `is_active` = VALUES(`is_active`);
INSERT INTO `akun_siswa` (`siswa_id`, `password_hash`, `is_active`) VALUES ('sis_04', 'sha256:c0ce663a0f6752315e7e6921cb75ebeedecf190e7925c53786f68273b105591c', 0) ON DUPLICATE KEY UPDATE `is_active` = VALUES(`is_active`);
INSERT INTO `akun_siswa` (`siswa_id`, `password_hash`, `is_active`) VALUES ('sis_05', 'sha256:c0ce663a0f6752315e7e6921cb75ebeedecf190e7925c53786f68273b105591c', 0) ON DUPLICATE KEY UPDATE `is_active` = VALUES(`is_active`);
INSERT INTO `akun_siswa` (`siswa_id`, `password_hash`, `is_active`) VALUES ('sis_06', 'sha256:c0ce663a0f6752315e7e6921cb75ebeedecf190e7925c53786f68273b105591c', 0) ON DUPLICATE KEY UPDATE `is_active` = VALUES(`is_active`);
INSERT INTO `akun_siswa` (`siswa_id`, `password_hash`, `is_active`) VALUES ('sis_07', 'sha256:c0ce663a0f6752315e7e6921cb75ebeedecf190e7925c53786f68273b105591c', 0) ON DUPLICATE KEY UPDATE `is_active` = VALUES(`is_active`);
INSERT INTO `akun_siswa` (`siswa_id`, `password_hash`, `is_active`) VALUES ('sis_08', 'sha256:c0ce663a0f6752315e7e6921cb75ebeedecf190e7925c53786f68273b105591c', 0) ON DUPLICATE KEY UPDATE `is_active` = VALUES(`is_active`);
INSERT INTO `akun_siswa` (`siswa_id`, `password_hash`, `is_active`) VALUES ('sis_09', 'sha256:c0ce663a0f6752315e7e6921cb75ebeedecf190e7925c53786f68273b105591c', 0) ON DUPLICATE KEY UPDATE `is_active` = VALUES(`is_active`);
INSERT INTO `akun_siswa` (`siswa_id`, `password_hash`, `is_active`) VALUES ('sis_10', 'sha256:c0ce663a0f6752315e7e6921cb75ebeedecf190e7925c53786f68273b105591c', 0) ON DUPLICATE KEY UPDATE `is_active` = VALUES(`is_active`);
INSERT INTO `akun_siswa` (`siswa_id`, `password_hash`, `is_active`) VALUES ('sis_11', 'sha256:c0ce663a0f6752315e7e6921cb75ebeedecf190e7925c53786f68273b105591c', 0) ON DUPLICATE KEY UPDATE `is_active` = VALUES(`is_active`);
INSERT INTO `akun_siswa` (`siswa_id`, `password_hash`, `is_active`) VALUES ('sis_12', 'sha256:c0ce663a0f6752315e7e6921cb75ebeedecf190e7925c53786f68273b105591c', 0) ON DUPLICATE KEY UPDATE `is_active` = VALUES(`is_active`);

-- Data Nilai Siswa
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_01_mpl_mat', 'kls_x_ipa_1', 'sis_01', 'mpl_mat', 'Ganjil', 86, 84, 88, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_01_mpl_ind', 'kls_x_ipa_1', 'sis_01', 'mpl_ind', 'Ganjil', 82, 80, 85, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_01_mpl_ing', 'kls_x_ipa_1', 'sis_01', 'mpl_ing', 'Ganjil', 88, 86, 90, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_01_mpl_fis', 'kls_x_ipa_1', 'sis_01', 'mpl_fis', 'Ganjil', 84, 79, 82, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_01_mpl_kim', 'kls_x_ipa_1', 'sis_01', 'mpl_kim', 'Ganjil', 80, 78, 81, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_01_mpl_bio', 'kls_x_ipa_1', 'sis_01', 'mpl_bio', 'Ganjil', 85, 84, 87, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_02_mpl_mat', 'kls_x_ipa_1', 'sis_02', 'mpl_mat', 'Ganjil', 92, 90, 94, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_02_mpl_ind', 'kls_x_ipa_1', 'sis_02', 'mpl_ind', 'Ganjil', 91, 89, 93, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_02_mpl_ing', 'kls_x_ipa_1', 'sis_02', 'mpl_ing', 'Ganjil', 89, 91, 92, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_02_mpl_fis', 'kls_x_ipa_1', 'sis_02', 'mpl_fis', 'Ganjil', 87, 85, 89, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_02_mpl_kim', 'kls_x_ipa_1', 'sis_02', 'mpl_kim', 'Ganjil', 88, 86, 90, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_02_mpl_bio', 'kls_x_ipa_1', 'sis_02', 'mpl_bio', 'Ganjil', 93, 92, 95, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_03_mpl_mat', 'kls_x_ipa_1', 'sis_03', 'mpl_mat', 'Ganjil', 72, 68, 70, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_03_mpl_ind', 'kls_x_ipa_1', 'sis_03', 'mpl_ind', 'Ganjil', 76, 74, 75, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_03_mpl_ing', 'kls_x_ipa_1', 'sis_03', 'mpl_ing', 'Ganjil', 70, 69, 71, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_03_mpl_fis', 'kls_x_ipa_1', 'sis_03', 'mpl_fis', 'Ganjil', 68, 66, 72, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_03_mpl_kim', 'kls_x_ipa_1', 'sis_03', 'mpl_kim', 'Ganjil', 72, 70, 71, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_03_mpl_bio', 'kls_x_ipa_1', 'sis_03', 'mpl_bio', 'Ganjil', 75, 74, 76, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_04_mpl_mat', 'kls_x_ipa_1', 'sis_04', 'mpl_mat', 'Ganjil', 88, 86, 89, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_04_mpl_ind', 'kls_x_ipa_1', 'sis_04', 'mpl_ind', 'Ganjil', 90, 88, 91, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_04_mpl_ing', 'kls_x_ipa_1', 'sis_04', 'mpl_ing', 'Ganjil', 86, 85, 87, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_04_mpl_fis', 'kls_x_ipa_1', 'sis_04', 'mpl_fis', 'Ganjil', 84, 82, 85, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_04_mpl_kim', 'kls_x_ipa_1', 'sis_04', 'mpl_kim', 'Ganjil', 85, 83, 86, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_04_mpl_bio', 'kls_x_ipa_1', 'sis_04', 'mpl_bio', 'Ganjil', 89, 88, 90, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_05_mpl_mat', 'kls_x_ipa_1', 'sis_05', 'mpl_mat', 'Ganjil', 78, 76, 80, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_05_mpl_ind', 'kls_x_ipa_1', 'sis_05', 'mpl_ind', 'Ganjil', 80, 79, 81, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_05_mpl_ing', 'kls_x_ipa_1', 'sis_05', 'mpl_ing', 'Ganjil', 75, 74, 77, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_05_mpl_fis', 'kls_x_ipa_1', 'sis_05', 'mpl_fis', 'Ganjil', 79, 76, 78, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_05_mpl_kim', 'kls_x_ipa_1', 'sis_05', 'mpl_kim', 'Ganjil', 76, 75, 77, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_05_mpl_bio', 'kls_x_ipa_1', 'sis_05', 'mpl_bio', 'Ganjil', 78, 77, 79, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_06_mpl_mat', 'kls_x_ipa_1', 'sis_06', 'mpl_mat', 'Ganjil', 70, 65, 68, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_06_mpl_ind', 'kls_x_ipa_1', 'sis_06', 'mpl_ind', 'Ganjil', 74, 72, 70, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_06_mpl_ing', 'kls_x_ipa_1', 'sis_06', 'mpl_ing', 'Ganjil', 68, 67, 70, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_06_mpl_fis', 'kls_x_ipa_1', 'sis_06', 'mpl_fis', 'Ganjil', 72, 68, 69, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_06_mpl_kim', 'kls_x_ipa_1', 'sis_06', 'mpl_kim', 'Ganjil', 70, 69, 72, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_06_mpl_bio', 'kls_x_ipa_1', 'sis_06', 'mpl_bio', 'Ganjil', 73, 71, 74, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_07_mpl_mat', 'kls_x_ipa_1', 'sis_07', 'mpl_mat', 'Ganjil', 90, 88, 92, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_07_mpl_ind', 'kls_x_ipa_1', 'sis_07', 'mpl_ind', 'Ganjil', 89, 87, 90, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_07_mpl_ing', 'kls_x_ipa_1', 'sis_07', 'mpl_ing', 'Ganjil', 91, 90, 93, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_07_mpl_fis', 'kls_x_ipa_1', 'sis_07', 'mpl_fis', 'Ganjil', 85, 84, 87, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_07_mpl_kim', 'kls_x_ipa_1', 'sis_07', 'mpl_kim', 'Ganjil', 87, 86, 88, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_07_mpl_bio', 'kls_x_ipa_1', 'sis_07', 'mpl_bio', 'Ganjil', 90, 89, 92, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_08_mpl_mat', 'kls_x_ipa_1', 'sis_08', 'mpl_mat', 'Ganjil', 84, 82, 85, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_08_mpl_ind', 'kls_x_ipa_1', 'sis_08', 'mpl_ind', 'Ganjil', 86, 85, 88, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_08_mpl_ing', 'kls_x_ipa_1', 'sis_08', 'mpl_ing', 'Ganjil', 85, 84, 87, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_08_mpl_fis', 'kls_x_ipa_1', 'sis_08', 'mpl_fis', 'Ganjil', 80, 78, 82, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_08_mpl_kim', 'kls_x_ipa_1', 'sis_08', 'mpl_kim', 'Ganjil', 82, 81, 83, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_08_mpl_bio', 'kls_x_ipa_1', 'sis_08', 'mpl_bio', 'Ganjil', 86, 84, 88, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_09_mpl_mat', 'kls_x_ipa_1', 'sis_09', 'mpl_mat', 'Ganjil', 81, 79, 83, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_09_mpl_ind', 'kls_x_ipa_1', 'sis_09', 'mpl_ind', 'Ganjil', 79, 77, 80, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_09_mpl_ing', 'kls_x_ipa_1', 'sis_09', 'mpl_ing', 'Ganjil', 82, 80, 84, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_09_mpl_fis', 'kls_x_ipa_1', 'sis_09', 'mpl_fis', 'Ganjil', 83, 82, 85, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_09_mpl_kim', 'kls_x_ipa_1', 'sis_09', 'mpl_kim', 'Ganjil', 79, 78, 80, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_09_mpl_bio', 'kls_x_ipa_1', 'sis_09', 'mpl_bio', 'Ganjil', 80, 79, 82, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_10_mpl_mat', 'kls_x_ipa_1', 'sis_10', 'mpl_mat', 'Ganjil', 94, 93, 95, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_10_mpl_ind', 'kls_x_ipa_1', 'sis_10', 'mpl_ind', 'Ganjil', 92, 91, 94, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_10_mpl_ing', 'kls_x_ipa_1', 'sis_10', 'mpl_ing', 'Ganjil', 90, 89, 91, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_10_mpl_fis', 'kls_x_ipa_1', 'sis_10', 'mpl_fis', 'Ganjil', 89, 88, 90, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_10_mpl_kim', 'kls_x_ipa_1', 'sis_10', 'mpl_kim', 'Ganjil', 91, 90, 92, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_10_mpl_bio', 'kls_x_ipa_1', 'sis_10', 'mpl_bio', 'Ganjil', 93, 92, 94, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_11_mpl_mat', 'kls_x_ipa_1', 'sis_11', 'mpl_mat', 'Ganjil', 76, 75, 78, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_11_mpl_ind', 'kls_x_ipa_1', 'sis_11', 'mpl_ind', 'Ganjil', 78, 76, 79, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_11_mpl_ing', 'kls_x_ipa_1', 'sis_11', 'mpl_ing', 'Ganjil', 74, 72, 75, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_11_mpl_fis', 'kls_x_ipa_1', 'sis_11', 'mpl_fis', 'Ganjil', 75, 73, 77, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_11_mpl_kim', 'kls_x_ipa_1', 'sis_11', 'mpl_kim', 'Ganjil', 77, 75, 78, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_11_mpl_bio', 'kls_x_ipa_1', 'sis_11', 'mpl_bio', 'Ganjil', 76, 74, 77, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_12_mpl_mat', 'kls_x_ipa_1', 'sis_12', 'mpl_mat', 'Ganjil', 85, 83, 86, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_12_mpl_ind', 'kls_x_ipa_1', 'sis_12', 'mpl_ind', 'Ganjil', 87, 86, 88, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_12_mpl_ing', 'kls_x_ipa_1', 'sis_12', 'mpl_ing', 'Ganjil', 84, 82, 85, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_12_mpl_fis', 'kls_x_ipa_1', 'sis_12', 'mpl_fis', 'Ganjil', 81, 80, 83, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_12_mpl_kim', 'kls_x_ipa_1', 'sis_12', 'mpl_kim', 'Ganjil', 83, 82, 85, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);
INSERT INTO `nilai_siswa` (`id`, `kelas_id`, `siswa_id`, `mapel_id`, `semester`, `tugas`, `uts`, `uas`, `catatan`) VALUES ('nil_sis_12_mpl_bio', 'kls_x_ipa_1', 'sis_12', 'mpl_bio', 'Ganjil', 88, 87, 89, NULL) ON DUPLICATE KEY UPDATE `uas` = VALUES(`uas`);

-- Data Transaksi Kas Kelas
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-11_sis_01', 'kls_x_ipa_1', '2026-11', '2026-11-05', 'Pemasukan', 'Kelas', 'sis_01', 'Aditya Pratama Wijaya', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-11_sis_02', 'kls_x_ipa_1', '2026-11', '2026-11-06', 'Pemasukan', 'Kelas', 'sis_02', 'Aulia Rahmadhani', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-11_sis_03', 'kls_x_ipa_1', '2026-11', '2026-11-07', 'Pemasukan', 'Kelas', 'sis_03', 'Bagas Saputra', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-11_sis_04', 'kls_x_ipa_1', '2026-11', '2026-11-08', 'Pemasukan', 'Kelas', 'sis_04', 'Citra Lestari Putri', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-11_sis_05', 'kls_x_ipa_1', '2026-11', '2026-11-09', 'Pemasukan', 'Kelas', 'sis_05', 'Dimas Arya Nugroho', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-11_sis_06', 'kls_x_ipa_1', '2026-11', '2026-11-10', 'Pemasukan', 'Kelas', 'sis_06', 'Fajar Hidayatullah', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-11_sis_07', 'kls_x_ipa_1', '2026-11', '2026-11-11', 'Pemasukan', 'Kelas', 'sis_07', 'Gita Savitri Dewi', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-11_sis_08', 'kls_x_ipa_1', '2026-11', '2026-11-12', 'Pemasukan', 'Kelas', 'sis_08', 'Keisha Maharani', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-11_sis_09', 'kls_x_ipa_1', '2026-11', '2026-11-13', 'Pemasukan', 'Kelas', 'sis_09', 'Muhammad Rizky Fadillah', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-11_sis_10', 'kls_x_ipa_1', '2026-11', '2026-11-14', 'Pemasukan', 'Kelas', 'sis_10', 'Nadia Kartika Sari', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-11_sis_11', 'kls_x_ipa_1', '2026-11', '2026-11-15', 'Pemasukan', 'Kelas', 'sis_11', 'Raka Mahendra', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-11_sis_12', 'kls_x_ipa_1', '2026-11', '2026-11-16', 'Pemasukan', 'Kelas', 'sis_12', 'Salsa Bila Khairunnisa', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-12_sis_01_1', 'kls_x_ipa_1', '2026-12', '2026-12-05', 'Pemasukan', 'Kelas', 'sis_01', 'Aditya Pratama Wijaya', 'Pembayaran kas tahap 1', 15000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-12_sis_01_2', 'kls_x_ipa_1', '2026-12', '2026-12-18', 'Pemasukan', 'Kelas', 'sis_01', 'Aditya Pratama Wijaya', 'Pelunasan kas bulan ini', 10000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-12_sis_02', 'kls_x_ipa_1', '2026-12', '2026-12-05', 'Pemasukan', 'Kelas', 'sis_02', 'Aulia Rahmadhani', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-12_sis_03_1', 'kls_x_ipa_1', '2026-12', '2026-12-14', 'Pemasukan', 'Kelas', 'sis_03', 'Bagas Saputra', 'Cicilan kas tahap 1', 15000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-12_sis_04', 'kls_x_ipa_1', '2026-12', '2026-12-07', 'Pemasukan', 'Kelas', 'sis_04', 'Citra Lestari Putri', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-12_sis_05', 'kls_x_ipa_1', '2026-12', '2026-12-08', 'Pemasukan', 'Kelas', 'sis_05', 'Dimas Arya Nugroho', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-12_sis_07', 'kls_x_ipa_1', '2026-12', '2026-12-10', 'Pemasukan', 'Kelas', 'sis_07', 'Gita Savitri Dewi', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-12_sis_08', 'kls_x_ipa_1', '2026-12', '2026-12-11', 'Pemasukan', 'Kelas', 'sis_08', 'Keisha Maharani', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-12_sis_09', 'kls_x_ipa_1', '2026-12', '2026-12-12', 'Pemasukan', 'Kelas', 'sis_09', 'Muhammad Rizky Fadillah', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-12_sis_10', 'kls_x_ipa_1', '2026-12', '2026-12-13', 'Pemasukan', 'Kelas', 'sis_10', 'Nadia Kartika Sari', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-12_sis_11', 'kls_x_ipa_1', '2026-12', '2026-12-14', 'Pemasukan', 'Kelas', 'sis_11', 'Raka Mahendra', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2026-12_sis_12', 'kls_x_ipa_1', '2026-12', '2026-12-15', 'Pemasukan', 'Kelas', 'sis_12', 'Salsa Bila Khairunnisa', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2027-01_sis_01', 'kls_x_ipa_1', '2027-01', '2027-01-03', 'Pemasukan', 'Kelas', 'sis_01', 'Aditya Pratama Wijaya', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2027-01_sis_02_1', 'kls_x_ipa_1', '2027-01', '2027-01-04', 'Pemasukan', 'Kelas', 'sis_02', 'Aulia Rahmadhani', 'Setoran kas minggu 1', 12500) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2027-01_sis_02_2', 'kls_x_ipa_1', '2027-01', '2027-01-16', 'Pemasukan', 'Kelas', 'sis_02', 'Aulia Rahmadhani', 'Pelunasan kas minggu 3', 12500) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2027-01_sis_04_1', 'kls_x_ipa_1', '2027-01', '2027-01-04', 'Pemasukan', 'Kelas', 'sis_04', 'Citra Lestari Putri', 'Setoran kas minggu 1', 12500) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2027-01_sis_04_2', 'kls_x_ipa_1', '2027-01', '2027-01-16', 'Pemasukan', 'Kelas', 'sis_04', 'Citra Lestari Putri', 'Pelunasan kas minggu 3', 12500) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2027-01_sis_05_1', 'kls_x_ipa_1', '2027-01', '2027-01-11', 'Pemasukan', 'Kelas', 'sis_05', 'Dimas Arya Nugroho', 'Cicilan kas pertama', 15000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2027-01_sis_07', 'kls_x_ipa_1', '2027-01', '2027-01-09', 'Pemasukan', 'Kelas', 'sis_07', 'Gita Savitri Dewi', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2027-01_sis_08', 'kls_x_ipa_1', '2027-01', '2027-01-10', 'Pemasukan', 'Kelas', 'sis_08', 'Keisha Maharani', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2027-01_sis_09', 'kls_x_ipa_1', '2027-01', '2027-01-11', 'Pemasukan', 'Kelas', 'sis_09', 'Muhammad Rizky Fadillah', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2027-01_sis_10', 'kls_x_ipa_1', '2027-01', '2027-01-12', 'Pemasukan', 'Kelas', 'sis_10', 'Nadia Kartika Sari', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_kas_2027-01_sis_12', 'kls_x_ipa_1', '2027-01', '2027-01-14', 'Pemasukan', 'Kelas', 'sis_12', 'Salsa Bila Khairunnisa', 'Iuran kas bulanan', 25000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_01', 'kls_x_ipa_1', '2026-11', '2026-11-10', 'Pengeluaran', 'Perlengkapan Kelas', NULL, NULL, 'Spidol papan tulis (4 pcs) dan penghapus', 52000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_02', 'kls_x_ipa_1', '2026-11', '2026-11-18', 'Pengeluaran', 'Kebersihan', NULL, NULL, 'Cairan pembersih lantai dan tisu kelas', 45000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_03', 'kls_x_ipa_1', '2026-12', '2026-12-09', 'Pengeluaran', 'Fotokopi & Modul', NULL, NULL, 'Fotokopi lembar latihan Matematika & Fisika', 68000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_04', 'kls_x_ipa_1', '2026-12', '2026-12-21', 'Pemasukan', 'Donasi / Lainnya', NULL, NULL, 'Sisa anggaran kegiatan lomba kebersihan', 50000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_05', 'kls_x_ipa_1', '2027-01', '2027-01-08', 'Pengeluaran', 'Perlengkapan Kelas', NULL, NULL, 'Tinta isi ulang spidol & kertas karton mading', 64000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);
INSERT INTO `transaksi_kas` (`id`, `kelas_id`, `bulan`, `tanggal`, `tipe`, `kategori`, `siswa_id`, `siswa_nama`, `deskripsi`, `nominal`) VALUES ('trx_06', 'kls_x_ipa_1', '2027-01', '2027-01-15', 'Pengeluaran', 'Sosial Kelas', NULL, NULL, 'Bingkisan menjenguk teman sekelas yang sakit', 55000) ON DUPLICATE KEY UPDATE `nominal` = VALUES(`nominal`);

-- Data Absensi Siswa
INSERT INTO `absensi` (`id`, `kelas_id`, `siswa_id`, `tanggal`, `status`, `keterangan`, `bukti_file_name`, `bukti_mime_type`, `bukti_size`, `drive_file_url`) VALUES ('abs_01', 'kls_x_ipa_1', 'sis_03', '2027-01-04', 'Alpha', 'Tidak hadir tanpa keterangan, sudah dihubungi orang tua', NULL, NULL, NULL, NULL) ON DUPLICATE KEY UPDATE `status` = VALUES(`status`);
INSERT INTO `absensi` (`id`, `kelas_id`, `siswa_id`, `tanggal`, `status`, `keterangan`, `bukti_file_name`, `bukti_mime_type`, `bukti_size`, `drive_file_url`) VALUES ('abs_02', 'kls_x_ipa_1', 'sis_06', '2027-01-07', 'Sakit', 'Demam tinggi, menunggu unggahan surat keterangan dokter', NULL, NULL, NULL, NULL) ON DUPLICATE KEY UPDATE `status` = VALUES(`status`);
INSERT INTO `absensi` (`id`, `kelas_id`, `siswa_id`, `tanggal`, `status`, `keterangan`, `bukti_file_name`, `bukti_mime_type`, `bukti_size`, `drive_file_url`) VALUES ('abs_03', 'kls_x_ipa_1', 'sis_03', '2027-01-12', 'Alpha', 'Belum ada konfirmasi dari wali siswa', NULL, NULL, NULL, NULL) ON DUPLICATE KEY UPDATE `status` = VALUES(`status`);
INSERT INTO `absensi` (`id`, `kelas_id`, `siswa_id`, `tanggal`, `status`, `keterangan`, `bukti_file_name`, `bukti_mime_type`, `bukti_size`, `drive_file_url`) VALUES ('abs_04', 'kls_x_ipa_1', 'sis_11', '2027-01-14', 'Izin', 'Mengikuti lomba olimpiade tingkat kota bersama pembina', NULL, NULL, NULL, NULL) ON DUPLICATE KEY UPDATE `status` = VALUES(`status`);
INSERT INTO `absensi` (`id`, `kelas_id`, `siswa_id`, `tanggal`, `status`, `keterangan`, `bukti_file_name`, `bukti_mime_type`, `bukti_size`, `drive_file_url`) VALUES ('abs_05', 'kls_x_ipa_1', 'sis_08', '2026-12-19', 'Sakit', 'Istirahat karena radang tenggorokan', NULL, NULL, NULL, NULL) ON DUPLICATE KEY UPDATE `status` = VALUES(`status`);
INSERT INTO `absensi` (`id`, `kelas_id`, `siswa_id`, `tanggal`, `status`, `keterangan`, `bukti_file_name`, `bukti_mime_type`, `bukti_size`, `drive_file_url`) VALUES ('abs_06', 'kls_x_ipa_1', 'sis_05', '2026-12-11', 'Izin', 'Acara keluarga di luar kota', NULL, NULL, NULL, NULL) ON DUPLICATE KEY UPDATE `status` = VALUES(`status`);
INSERT INTO `absensi` (`id`, `kelas_id`, `siswa_id`, `tanggal`, `status`, `keterangan`, `bukti_file_name`, `bukti_mime_type`, `bukti_size`, `drive_file_url`) VALUES ('abs_07', 'kls_x_ipa_1', 'sis_06', '2026-11-15', 'Alpha', 'Tidak hadir jam pertama hingga selesai', NULL, NULL, NULL, NULL) ON DUPLICATE KEY UPDATE `status` = VALUES(`status`);

-- Pengaturan Tampilan WaliKu
INSERT INTO `pengaturan_tampilan` (`id`, `config_json`) VALUES (1, '{"themePreset":"teal-cerah","primaryColor":"#0d9488","secondaryColor":"#2563eb","sidebarBg":"#0f2928","cardStyle":"soft","colorAnim":"flow","colorAnimSpeed":"normal","buttonAnim":"shine","buttonRadius":"medium","iconAnim":"float","iconAnimTrigger":"hover","iconIdleAnim":"float","iconTouchAnim":"bounce","iconColorMode":"default","attendanceChartType":"bar","cashChartType":"area","barCornerStyle":"rounded","showChartGrid":true,"bgType":"gradient","bgBaseColor":"#f3f7fb","bgAmbientOpacity":65,"bgImageFit":"cover","bgApplyToSidebar":true,"bgOverlayOpacity":35,"bgBlur":0,"sidebarBgType":"gradient","sidebarBgImageFit":"cover","sidebarBgOverlayOpacity":55,"sidebarBgBlur":0,"tableDensity":"normal","tableBorder":"horizontal","tableStriped":false,"tableColoredHeader":false,"tableHeaderBg":"#f8fafc","tableHeaderText":"#64748b","tableBodyBg":"#ffffff","tableRowHoverBg":"#f1f5f9","tableBorderColor":"#e2e8f0","tableTextColor":"#0f172a","visibleMenus":{"dashboard":true,"data-kelas":true,"data-siswa":true,"khas-kelas":true,"absensi":true},"visibleColumns":{"siswa":{"no":true,"nis":true,"nisn":true,"profil":true,"lp":true,"jabatan":true,"status":true,"aksi":true},"iuran":{"no":true,"nis":true,"dibayar":true,"status":true,"tglTerakhir":true,"aksi":true},"arusKas":{"tanggal":true,"tipe":true,"kategori":true,"keterangan":true,"nominal":true,"aksi":true},"absensi":{"tanggal":true,"status":true,"keterangan":true,"bukti":true,"aksi":true}},"menuStyles":{"dashboard":{"label":"Dashboard","subtitle":"Ringkasan kelas, statistik ketidakhadiran, dan saldo kas terkini","accentFrom":"#14b8a6","accentTo":"#0d9488","useCustomBg":false,"bgColor":"#f0fdfa","cardStyle":"global","showHeaderBanner":false},"data-kelas":{"label":"Data Kelas","subtitle":"Profil kelas, wali kelas, tahun ajaran, dan nominal iuran kas","accentFrom":"#3b82f6","accentTo":"#2563eb","useCustomBg":false,"bgColor":"#eff6ff","cardStyle":"global","showHeaderBanner":false},"data-siswa":{"label":"Data Siswa","subtitle":"Daftar siswa lengkap, NIS/NISN, foto profil, dan jabatan kelas","accentFrom":"#06b6d4","accentTo":"#0891b2","useCustomBg":false,"bgColor":"#ecfeff","cardStyle":"global","showHeaderBanner":false},"khas-kelas":{"label":"Khas Kelas","subtitle":"Rekap iuran kas siswa, arus kas tambahan, dan laporan bulanan","accentFrom":"#10b981","accentTo":"#059669","useCustomBg":false,"bgColor":"#ecfdf5","cardStyle":"global","showHeaderBanner":false},"absensi":{"label":"Absensi","subtitle":"Catatan ketidakhadiran Sakit, Izin, dan Alpha beserta bukti dokumen","accentFrom":"#f59e0b","accentTo":"#d97706","useCustomBg":false,"bgColor":"#fffbeb","cardStyle":"global","showHeaderBanner":false}}}') ON DUPLICATE KEY UPDATE `config_json` = VALUES(`config_json`);

SET FOREIGN_KEY_CHECKS = 1;
COMMIT;