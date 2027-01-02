export type MenuKey =
  | 'dashboard'
  | 'data-kelas'
  | 'data-siswa'
  | 'khas-kelas'
  | 'absensi'
  | 'administrator'
  | 'backup-restore'
  | 'seting-tampilan';

export type AttendanceStatus = 'Sakit' | 'Izin' | 'Alpha';

export type StudentStatus = 'Aktif' | 'Pindah' | 'Mutasi';

export type Gender = 'L' | 'P';

export type PaymentMethod = 'Tunai' | 'Transfer';

export type TransactionType = 'Pemasukan' | 'Pengeluaran';

export interface Kelas {
  id: string;
  namaKelas: string;
  tingkat: string;
  jurusan: string;
  tahunAjaran: string;
  semester: 'Ganjil' | 'Genap';
  namaWaliKelas: string;
  nipWaliKelas: string;
  namaSekolah: string;
  ruangKelas: string;
  iuranKasBulanan: number;
  kkmDefault: number;
  createdAt: string;
}

export interface MataPelajaran {
  id: string;
  kelasId: string;
  kode: string;
  nama: string;
  kkm: number;
}

export interface Siswa {
  id: string;
  kelasId: string;
  nis: string;
  nisn: string;
  nama: string;
  jenisKelamin: Gender;
  tempatLahir: string;
  tanggalLahir: string;
  namaOrtu: string;
  noHpOrtu: string;
  jabatanKelas: string;
  fotoUrl?: string;
  fotoMeta?: BuktiDokumenMeta;
  alamat: string;
  status: StudentStatus;
  createdAt: string;
}

export interface NilaiSiswa {
  id: string;
  kelasId: string;
  siswaId: string;
  mapelId: string;
  semester: 'Ganjil' | 'Genap';
  tugas: number | null;
  uts: number | null;
  uas: number | null;
  catatan?: string;
  updatedAt: string;
}

export interface PembayaranKas {
  id: string;
  kelasId: string;
  siswaId: string;
  /** Format YYYY-MM */
  bulan: string;
  nominal: number;
  targetNominal: number;
  tanggalBayar: string;
  metode: PaymentMethod;
  catatan?: string;
  updatedAt: string;
}

export interface TransaksiKas {
  id: string;
  kelasId: string;
  /** Format YYYY-MM */
  bulan: string;
  tanggal: string;
  tipe: TransactionType;
  kategori: string;
  siswaId?: string;
  siswaNama?: string;
  deskripsi: string;
  nominal: number;
  createdAt: string;
}

export interface BuktiDokumenMeta {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
  driveFileId?: string;
  driveFileUrl?: string;
  driveSyncedAt?: string;
}

export interface AbsensiRecord {
  id: string;
  kelasId: string;
  siswaId: string;
  /** Format YYYY-MM-DD */
  tanggal: string;
  status: AttendanceStatus;
  keterangan: string;
  buktiDokumen?: BuktiDokumenMeta;
  createdAt: string;
  updatedAt: string;
}

export interface AppState {
  activeKelasId: string;
  kelasList: Kelas[];
  mapelList: MataPelajaran[];
  siswaList: Siswa[];
  nilaiList: NilaiSiswa[];
  pembayaranKasList: PembayaranKas[];
  transaksiKasList: TransaksiKas[];
  absensiList: AbsensiRecord[];
}

export type ColorAnimMode = 'none' | 'flow' | 'shimmer' | 'pulse';
export type AnimSpeed = 'slow' | 'normal' | 'fast';
export type ButtonAnimMode = 'smooth' | 'bounce' | 'shine' | 'pulse' | 'minimal';
export type ButtonRadius = 'sharp' | 'medium' | 'pill';
export type IconAnimMode =
  | 'none'
  | 'bounce'
  | 'pulse'
  | 'float'
  | 'wiggle'
  | 'spin'
  | 'swing'
  | 'pop';
export type IconAnimTrigger = 'always' | 'hover';
export type IconColorMode = 'default' | 'rainbow' | 'neon' | 'pastel' | 'sunset' | 'ocean';
export type CardStyle = 'soft' | 'clean' | 'bold';
export type AttendanceChartType = 'bar' | 'line' | 'area' | 'horizontal-bar';
export type CashChartType = 'area' | 'line' | 'bar';
export type BarCornerStyle = 'sharp' | 'rounded' | 'capsule';
export type BackgroundType = 'gradient' | 'solid' | 'dots' | 'grid' | 'image';
export type BackgroundFit = 'cover' | 'contain' | 'tile';
export type TableDensity = 'compact' | 'normal' | 'relaxed';
export type TableBorderStyle = 'horizontal' | 'grid' | 'none';

export type CustomizableMenuKey = Exclude<
  MenuKey,
  'seting-tampilan' | 'backup-restore' | 'administrator'
>;

export interface MenuCustomStyle {
  label: string;
  subtitle: string;
  accentFrom: string;
  accentTo: string;
  useCustomBg: boolean;
  bgColor: string;
  cardStyle: 'global' | CardStyle;
  showHeaderBanner: boolean;
}

export interface VisibleMenusConfig {
  dashboard: boolean;
  'data-kelas': boolean;
  'data-siswa': boolean;
  'khas-kelas': boolean;
  absensi: boolean;
}

export interface VisibleColumnsConfig {
  siswa: {
    no: boolean;
    nis: boolean;
    nisn: boolean;
    profil: boolean;
    lp: boolean;
    jabatan: boolean;
    status: boolean;
    aksi: boolean;
  };
  iuran: {
    no: boolean;
    nis: boolean;
    dibayar: boolean;
    status: boolean;
    tglTerakhir: boolean;
    aksi: boolean;
  };
  arusKas: {
    tanggal: boolean;
    tipe: boolean;
    kategori: boolean;
    keterangan: boolean;
    nominal: boolean;
    aksi: boolean;
  };
  absensi: {
    tanggal: boolean;
    status: boolean;
    keterangan: boolean;
    bukti: boolean;
    aksi: boolean;
  };
}

export interface AppearanceSettings {
  themePreset: string;
  primaryColor: string;
  secondaryColor: string;
  sidebarBg: string;
  cardStyle: CardStyle;
  colorAnim: ColorAnimMode;
  colorAnimSpeed: AnimSpeed;
  buttonAnim: ButtonAnimMode;
  buttonRadius: ButtonRadius;
  iconAnim: IconAnimMode;
  iconAnimTrigger: IconAnimTrigger;
  iconIdleAnim: IconAnimMode;
  iconTouchAnim: IconAnimMode;
  iconColorMode: IconColorMode;
  attendanceChartType: AttendanceChartType;
  cashChartType: CashChartType;
  barCornerStyle: BarCornerStyle;
  showChartGrid: boolean;
  bgType: BackgroundType;
  bgBaseColor: string;
  bgAmbientOpacity: number; // 0..100
  bgImageId?: string;
  bgImageName?: string;
  bgImageFit: BackgroundFit;
  bgApplyToSidebar: boolean;
  bgOverlayOpacity: number; // 0..90
  bgBlur: number; // 0..16
  sidebarBgType: BackgroundType;
  sidebarBgImageId?: string;
  sidebarBgImageName?: string;
  sidebarBgImageFit: BackgroundFit;
  sidebarBgOverlayOpacity: number; // 0..90
  sidebarBgBlur: number; // 0..16
  tableDensity: TableDensity;
  tableBorder: TableBorderStyle;
  tableStriped: boolean;
  tableColoredHeader: boolean;
  tableHeaderBg: string;
  tableHeaderText: string;
  tableBodyBg: string;
  tableRowHoverBg: string;
  tableBorderColor: string;
  tableTextColor: string;
  visibleMenus: VisibleMenusConfig;
  visibleColumns: VisibleColumnsConfig;
  menuStyles: Record<CustomizableMenuKey, MenuCustomStyle>;
}
