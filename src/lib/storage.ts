import {
  AbsensiRecord,
  AppState,
  Kelas,
  MataPelajaran,
  NilaiSiswa,
  PembayaranKas,
  Siswa,
  TransaksiKas,
} from '../types/models';
import { getCurrentMonthKey, shiftMonthKey } from './format';

const STORAGE_KEY = 'waliku_state_v1';

export function createInitialSeedState(): AppState {
  const nowIso = new Date().toISOString();
  const currentMonth = getCurrentMonthKey();
  const prevMonth = shiftMonthKey(currentMonth, -1);
  const twoMonthsAgo = shiftMonthKey(currentMonth, -2);

  const kelasId = 'kls_x_ipa_1';

  const kelasList: Kelas[] = [
    {
      id: kelasId,
      namaKelas: 'X IPA 1',
      tingkat: 'X',
      jurusan: 'MIPA',
      tahunAjaran: '2026/2027',
      semester: 'Ganjil',
      namaWaliKelas: 'Nanda Ari Kusuma, S.Pd.',
      nipWaliKelas: '19890412 201503 1 004',
      namaSekolah: 'SMA Negeri 1 Nusantara',
      ruangKelas: 'Gedung B · Ruang 204',
      iuranKasBulanan: 25000,
      kkmDefault: 75,
      createdAt: nowIso,
    },
  ];

  const mapelList: MataPelajaran[] = [
    { id: 'mpl_mat', kelasId, kode: 'MAT', nama: 'Matematika', kkm: 75 },
    { id: 'mpl_ind', kelasId, kode: 'IND', nama: 'Bahasa Indonesia', kkm: 75 },
    { id: 'mpl_ing', kelasId, kode: 'ING', nama: 'Bahasa Inggris', kkm: 75 },
    { id: 'mpl_fis', kelasId, kode: 'FIS', nama: 'Fisika', kkm: 75 },
    { id: 'mpl_kim', kelasId, kode: 'KIM', nama: 'Kimia', kkm: 75 },
    { id: 'mpl_bio', kelasId, kode: 'BIO', nama: 'Biologi', kkm: 75 },
  ];

  const siswaRaw: Array<Omit<Siswa, 'kelasId' | 'status' | 'createdAt'>> = [
    {
      id: 'sis_01',
      nis: '261001',
      nisn: '0104829101',
      nama: 'Aditya Pratama Wijaya',
      jenisKelamin: 'L',
      tempatLahir: 'Bandung',
      tanggalLahir: '2010-03-14',
      namaOrtu: 'Hendra Wijaya',
      noHpOrtu: '0812-3456-7801',
      jabatanKelas: 'Ketua Kelas',
      fotoUrl: '/src/assets/images/siswa_putra_satu_1798626038074.jpg',
      alamat: 'Jl. Melati No. 12, Bandung',
    },
    {
      id: 'sis_02',
      nis: '261002',
      nisn: '0104829102',
      nama: 'Aulia Rahmadhani',
      jenisKelamin: 'P',
      tempatLahir: 'Surabaya',
      tanggalLahir: '2010-07-22',
      namaOrtu: 'Siti Aminah',
      noHpOrtu: '0813-2209-4412',
      jabatanKelas: 'Sekretaris',
      fotoUrl: '/src/assets/images/siswa_putri_satu_1798626037720.jpg',
      alamat: 'Jl. Cempaka Raya No. 8, Bandung',
    },
    {
      id: 'sis_03',
      nis: '261003',
      nisn: '0104829103',
      nama: 'Bagas Saputra',
      jenisKelamin: 'L',
      tempatLahir: 'Yogyakarta',
      tanggalLahir: '2010-01-05',
      namaOrtu: 'Bambang Sutrisno',
      noHpOrtu: '0856-7890-1123',
      jabatanKelas: 'Anggota',
      fotoUrl: '/src/assets/images/siswa_putra_dua_1798626039769.jpg',
      alamat: 'Jl. Anggrek Blok C No. 4',
    },
    {
      id: 'sis_04',
      nis: '261004',
      nisn: '0104829104',
      nama: 'Citra Lestari Putri',
      jenisKelamin: 'P',
      tempatLahir: 'Bandung',
      tanggalLahir: '2010-11-18',
      namaOrtu: 'Agus Setiawan',
      noHpOrtu: '0812-8877-3304',
      jabatanKelas: 'Bendahara',
      fotoUrl: '/src/assets/images/siswa_putri_dua_1798626037824.jpg',
      alamat: 'Komp. Griya Asri No. 19',
    },
    {
      id: 'sis_05',
      nis: '261005',
      nisn: '0104829105',
      nama: 'Dimas Arya Nugroho',
      jenisKelamin: 'L',
      tempatLahir: 'Semarang',
      tanggalLahir: '2010-05-30',
      namaOrtu: 'Rudi Nugroho',
      noHpOrtu: '0821-5544-9905',
      jabatanKelas: 'Wakil Ketua',
      fotoUrl: '/src/assets/images/siswa_putra_tiga_1798626039265.jpg',
      alamat: 'Jl. Kenanga Timur No. 7',
    },
    {
      id: 'sis_06',
      nis: '261006',
      nisn: '0104829106',
      nama: 'Fajar Hidayatullah',
      jenisKelamin: 'L',
      tempatLahir: 'Garut',
      tanggalLahir: '2010-09-09',
      namaOrtu: 'Deden Hidayat',
      noHpOrtu: '0857-6611-2206',
      jabatanKelas: 'Anggota',
      alamat: 'Jl. Dahlia No. 25',
    },
    {
      id: 'sis_07',
      nis: '261007',
      nisn: '0104829107',
      nama: 'Gita Savitri Dewi',
      jenisKelamin: 'P',
      tempatLahir: 'Bandung',
      tanggalLahir: '2010-04-02',
      namaOrtu: 'Wahyudi',
      noHpOrtu: '0813-9090-1707',
      jabatanKelas: 'Seksi Kebersihan',
      fotoUrl: '/src/assets/images/siswa_putri_tiga_1798626038977.jpg',
      alamat: 'Jl. Flamboyan No. 3',
    },
    {
      id: 'sis_08',
      nis: '261008',
      nisn: '0104829108',
      nama: 'Keisha Maharani',
      jenisKelamin: 'P',
      tempatLahir: 'Jakarta',
      tanggalLahir: '2010-08-27',
      namaOrtu: 'Rina Kusuma',
      noHpOrtu: '0812-4040-8808',
      jabatanKelas: 'Seksi Pendidikan',
      alamat: 'Jl. Teratai No. 14',
    },
    {
      id: 'sis_09',
      nis: '261009',
      nisn: '0104829109',
      nama: 'Muhammad Rizky Fadillah',
      jenisKelamin: 'L',
      tempatLahir: 'Cimahi',
      tanggalLahir: '2010-02-11',
      namaOrtu: 'Fadli Rahman',
      noHpOrtu: '0815-3322-7709',
      jabatanKelas: 'Seksi Keamanan',
      alamat: 'Jl. Mawar No. 6, Cimahi',
    },
    {
      id: 'sis_10',
      nis: '261010',
      nisn: '0104829110',
      nama: 'Nadia Kartika Sari',
      jenisKelamin: 'P',
      tempatLahir: 'Bandung',
      tanggalLahir: '2010-12-03',
      namaOrtu: 'Teguh Santoso',
      noHpOrtu: '0818-7171-6010',
      jabatanKelas: 'Anggota',
      alamat: 'Jl. Sakura No. 21',
    },
    {
      id: 'sis_11',
      nis: '261011',
      nisn: '0104829111',
      nama: 'Raka Mahendra',
      jenisKelamin: 'L',
      tempatLahir: 'Tasikmalaya',
      tanggalLahir: '2010-06-15',
      namaOrtu: 'Yusuf Mahendra',
      noHpOrtu: '0822-1919-4511',
      jabatanKelas: 'Seksi Olahraga',
      alamat: 'Jl. Bougenville No. 9',
    },
    {
      id: 'sis_12',
      nis: '261012',
      nisn: '0104829112',
      nama: 'Salsa Bila Khairunnisa',
      jenisKelamin: 'P',
      tempatLahir: 'Bandung',
      tanggalLahir: '2010-10-20',
      namaOrtu: 'Ahmad Fauzi',
      noHpOrtu: '0813-8181-5212',
      jabatanKelas: 'Anggota',
      alamat: 'Jl. Kamboja No. 16',
    },
  ];

  const siswaList: Siswa[] = siswaRaw.map((s) => ({
    ...s,
    kelasId,
    status: 'Aktif',
    createdAt: nowIso,
  }));

  const scoreSeeds: Record<string, [number, number, number][]> = {
    sis_01: [[86, 84, 88], [82, 80, 85], [88, 86, 90], [84, 79, 82], [80, 78, 81], [85, 84, 87]],
    sis_02: [[92, 90, 94], [91, 89, 93], [89, 91, 92], [87, 85, 89], [88, 86, 90], [93, 92, 95]],
    sis_03: [[72, 68, 70], [76, 74, 75], [70, 69, 71], [68, 66, 72], [72, 70, 71], [75, 74, 76]],
    sis_04: [[88, 86, 89], [90, 88, 91], [86, 85, 87], [84, 82, 85], [85, 83, 86], [89, 88, 90]],
    sis_05: [[78, 76, 80], [80, 79, 81], [75, 74, 77], [79, 76, 78], [76, 75, 77], [78, 77, 79]],
    sis_06: [[70, 65, 68], [74, 72, 70], [68, 67, 70], [72, 68, 69], [70, 69, 72], [73, 71, 74]],
    sis_07: [[90, 88, 92], [89, 87, 90], [91, 90, 93], [85, 84, 87], [87, 86, 88], [90, 89, 92]],
    sis_08: [[84, 82, 85], [86, 85, 88], [85, 84, 87], [80, 78, 82], [82, 81, 83], [86, 84, 88]],
    sis_09: [[81, 79, 83], [79, 77, 80], [82, 80, 84], [83, 82, 85], [79, 78, 80], [80, 79, 82]],
    sis_10: [[94, 93, 95], [92, 91, 94], [90, 89, 91], [89, 88, 90], [91, 90, 92], [93, 92, 94]],
    sis_11: [[76, 75, 78], [78, 76, 79], [74, 72, 75], [75, 73, 77], [77, 75, 78], [76, 74, 77]],
    sis_12: [[85, 83, 86], [87, 86, 88], [84, 82, 85], [81, 80, 83], [83, 82, 85], [88, 87, 89]],
  };

  const nilaiList: NilaiSiswa[] = [];
  siswaList.forEach((s) => {
    const scores = scoreSeeds[s.id];
    if (!scores) return;
    mapelList.forEach((m, idx) => {
      const [tugas, uts, uas] = scores[idx];
      nilaiList.push({
        id: `nil_${s.id}_${m.id}`,
        kelasId,
        siswaId: s.id,
        mapelId: m.id,
        semester: 'Ganjil',
        tugas,
        uts,
        uas,
        updatedAt: nowIso,
      });
    });
  });

  const pembayaranKasList: PembayaranKas[] = [];
  const transaksiKasList: TransaksiKas[] = [];

  // Two months ago: all paid in Arus Kas Tambahan (kategori Kelas)
  siswaList.forEach((s, idx) => {
    transaksiKasList.push({
      id: `trx_kas_${twoMonthsAgo}_${s.id}`,
      kelasId,
      bulan: twoMonthsAgo,
      tanggal: `${twoMonthsAgo}-${String(Math.min(5 + idx, 25)).padStart(2, '0')}`,
      tipe: 'Pemasukan',
      kategori: 'Kelas',
      siswaId: s.id,
      siswaNama: s.nama,
      deskripsi: 'Iuran kas bulanan',
      nominal: 25000,
      createdAt: nowIso,
    });
  });

  // Previous month: 10 paid (1 student paid 2x), 1 partial, 1 unpaid
  siswaList.forEach((s, idx) => {
    if (idx === 5) return;
    if (idx === 2) {
      transaksiKasList.push({
        id: `trx_kas_${prevMonth}_${s.id}_1`,
        kelasId,
        bulan: prevMonth,
        tanggal: `${prevMonth}-14`,
        tipe: 'Pemasukan',
        kategori: 'Kelas',
        siswaId: s.id,
        siswaNama: s.nama,
        deskripsi: 'Cicilan kas tahap 1',
        nominal: 15000,
        createdAt: nowIso,
      });
      return;
    }
    if (idx === 0) {
      transaksiKasList.push(
        {
          id: `trx_kas_${prevMonth}_${s.id}_1`,
          kelasId,
          bulan: prevMonth,
          tanggal: `${prevMonth}-05`,
          tipe: 'Pemasukan',
          kategori: 'Kelas',
          siswaId: s.id,
          siswaNama: s.nama,
          deskripsi: 'Pembayaran kas tahap 1',
          nominal: 15000,
          createdAt: nowIso,
        },
        {
          id: `trx_kas_${prevMonth}_${s.id}_2`,
          kelasId,
          bulan: prevMonth,
          tanggal: `${prevMonth}-18`,
          tipe: 'Pemasukan',
          kategori: 'Kelas',
          siswaId: s.id,
          siswaNama: s.nama,
          deskripsi: 'Pelunasan kas bulan ini',
          nominal: 10000,
          createdAt: nowIso,
        }
      );
      return;
    }
    transaksiKasList.push({
      id: `trx_kas_${prevMonth}_${s.id}`,
      kelasId,
      bulan: prevMonth,
      tanggal: `${prevMonth}-${String(Math.min(4 + idx, 22)).padStart(2, '0')}`,
      tipe: 'Pemasukan',
      kategori: 'Kelas',
      siswaId: s.id,
      siswaNama: s.nama,
      deskripsi: 'Iuran kas bulanan',
      nominal: 25000,
      createdAt: nowIso,
    });
  });

  // Current month: 8 paid (2 students paid 2x), 1 partial, 3 unpaid
  siswaList.forEach((s, idx) => {
    if (idx === 2 || idx === 5 || idx === 10) return;
    if (idx === 4) {
      transaksiKasList.push({
        id: `trx_kas_${currentMonth}_${s.id}_1`,
        kelasId,
        bulan: currentMonth,
        tanggal: `${currentMonth}-11`,
        tipe: 'Pemasukan',
        kategori: 'Kelas',
        siswaId: s.id,
        siswaNama: s.nama,
        deskripsi: 'Cicilan kas pertama',
        nominal: 15000,
        createdAt: nowIso,
      });
      return;
    }
    if (idx === 1 || idx === 3) {
      transaksiKasList.push(
        {
          id: `trx_kas_${currentMonth}_${s.id}_1`,
          kelasId,
          bulan: currentMonth,
          tanggal: `${currentMonth}-04`,
          tipe: 'Pemasukan',
          kategori: 'Kelas',
          siswaId: s.id,
          siswaNama: s.nama,
          deskripsi: 'Setoran kas minggu 1',
          nominal: 12500,
          createdAt: nowIso,
        },
        {
          id: `trx_kas_${currentMonth}_${s.id}_2`,
          kelasId,
          bulan: currentMonth,
          tanggal: `${currentMonth}-16`,
          tipe: 'Pemasukan',
          kategori: 'Kelas',
          siswaId: s.id,
          siswaNama: s.nama,
          deskripsi: 'Pelunasan kas minggu 3',
          nominal: 12500,
          createdAt: nowIso,
        }
      );
      return;
    }
    transaksiKasList.push({
      id: `trx_kas_${currentMonth}_${s.id}`,
      kelasId,
      bulan: currentMonth,
      tanggal: `${currentMonth}-${String(Math.min(3 + idx, 20)).padStart(2, '0')}`,
      tipe: 'Pemasukan',
      kategori: 'Kelas',
      siswaId: s.id,
      siswaNama: s.nama,
      deskripsi: 'Iuran kas bulanan',
      nominal: 25000,
      createdAt: nowIso,
    });
  });

  transaksiKasList.push(
    {
      id: 'trx_01',
      kelasId,
      bulan: twoMonthsAgo,
      tanggal: `${twoMonthsAgo}-10`,
      tipe: 'Pengeluaran',
      kategori: 'Perlengkapan Kelas',
      deskripsi: 'Spidol papan tulis (4 pcs) dan penghapus',
      nominal: 52000,
      createdAt: nowIso,
    },
    {
      id: 'trx_02',
      kelasId,
      bulan: twoMonthsAgo,
      tanggal: `${twoMonthsAgo}-18`,
      tipe: 'Pengeluaran',
      kategori: 'Kebersihan',
      deskripsi: 'Cairan pembersih lantai dan tisu kelas',
      nominal: 45000,
      createdAt: nowIso,
    },
    {
      id: 'trx_03',
      kelasId,
      bulan: prevMonth,
      tanggal: `${prevMonth}-09`,
      tipe: 'Pengeluaran',
      kategori: 'Fotokopi & Modul',
      deskripsi: 'Fotokopi lembar latihan Matematika & Fisika',
      nominal: 68000,
      createdAt: nowIso,
    },
    {
      id: 'trx_04',
      kelasId,
      bulan: prevMonth,
      tanggal: `${prevMonth}-21`,
      tipe: 'Pemasukan',
      kategori: 'Donasi / Lainnya',
      deskripsi: 'Sisa anggaran kegiatan lomba kebersihan',
      nominal: 50000,
      createdAt: nowIso,
    },
    {
      id: 'trx_05',
      kelasId,
      bulan: currentMonth,
      tanggal: `${currentMonth}-08`,
      tipe: 'Pengeluaran',
      kategori: 'Perlengkapan Kelas',
      deskripsi: 'Tinta isi ulang spidol & kertas karton mading',
      nominal: 64000,
      createdAt: nowIso,
    },
    {
      id: 'trx_06',
      kelasId,
      bulan: currentMonth,
      tanggal: `${currentMonth}-15`,
      tipe: 'Pengeluaran',
      kategori: 'Sosial Kelas',
      deskripsi: 'Bingkisan menjenguk teman sekelas yang sakit',
      nominal: 55000,
      createdAt: nowIso,
    }
  );

  const absensiList: AbsensiRecord[] = [
    {
      id: 'abs_01',
      kelasId,
      siswaId: 'sis_03',
      tanggal: `${currentMonth}-04`,
      status: 'Alpha',
      keterangan: 'Tidak hadir tanpa keterangan, sudah dihubungi orang tua',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'abs_02',
      kelasId,
      siswaId: 'sis_06',
      tanggal: `${currentMonth}-07`,
      status: 'Sakit',
      keterangan: 'Demam tinggi, menunggu unggahan surat keterangan dokter',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'abs_03',
      kelasId,
      siswaId: 'sis_03',
      tanggal: `${currentMonth}-12`,
      status: 'Alpha',
      keterangan: 'Belum ada konfirmasi dari wali siswa',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'abs_04',
      kelasId,
      siswaId: 'sis_11',
      tanggal: `${currentMonth}-14`,
      status: 'Izin',
      keterangan: 'Mengikuti lomba olimpiade tingkat kota bersama pembina',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'abs_05',
      kelasId,
      siswaId: 'sis_08',
      tanggal: `${prevMonth}-19`,
      status: 'Sakit',
      keterangan: 'Istirahat karena radang tenggorokan',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'abs_06',
      kelasId,
      siswaId: 'sis_05',
      tanggal: `${prevMonth}-11`,
      status: 'Izin',
      keterangan: 'Acara keluarga di luar kota',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'abs_07',
      kelasId,
      siswaId: 'sis_06',
      tanggal: `${twoMonthsAgo}-15`,
      status: 'Alpha',
      keterangan: 'Tidak hadir jam pertama hingga selesai',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  return {
    activeKelasId: kelasId,
    kelasList,
    mapelList,
    siswaList,
    nilaiList,
    pembayaranKasList,
    transaksiKasList,
    absensiList,
  };
}

const DEFAULT_JABATAN_MAP: Record<string, string> = {
  sis_01: 'Ketua Kelas',
  sis_02: 'Sekretaris',
  sis_04: 'Bendahara',
  sis_05: 'Wakil Ketua',
  sis_07: 'Seksi Kebersihan',
  sis_08: 'Seksi Pendidikan',
  sis_09: 'Seksi Keamanan',
  sis_11: 'Seksi Olahraga',
};

const DEFAULT_FOTO_MAP: Record<string, string> = {
  sis_01: '/src/assets/images/siswa_putra_satu_1798626038074.jpg',
  sis_02: '/src/assets/images/siswa_putri_satu_1798626037720.jpg',
  sis_03: '/src/assets/images/siswa_putra_dua_1798626039769.jpg',
  sis_04: '/src/assets/images/siswa_putri_dua_1798626037824.jpg',
  sis_05: '/src/assets/images/siswa_putra_tiga_1798626039265.jpg',
  sis_07: '/src/assets/images/siswa_putri_tiga_1798626038977.jpg',
};

function getDefaultJabatanById(id: string): string {
  return DEFAULT_JABATAN_MAP[id] || 'Anggota';
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSeedState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || !Array.isArray(parsed.kelasList) || parsed.kelasList.length === 0) {
      return createInitialSeedState();
    }
    const rawSiswaList: Siswa[] = Array.isArray(parsed.siswaList)
      ? parsed.siswaList.map((s) => ({
          ...s,
          jabatanKelas: s.jabatanKelas || getDefaultJabatanById(s.id),
          fotoUrl: s.fotoUrl || DEFAULT_FOTO_MAP[s.id],
        }))
      : [];
    const rawPembayaran: PembayaranKas[] = Array.isArray(parsed.pembayaranKasList)
      ? parsed.pembayaranKasList
      : [];
    let rawTransaksi: TransaksiKas[] = Array.isArray(parsed.transaksiKasList)
      ? parsed.transaksiKasList
      : [];

    // Migrate legacy pembayaranKasList entries into transaksiKasList (kategori: 'Kelas') once
    let migratedPembayaran: PembayaranKas[] = rawPembayaran;
    if (rawPembayaran.length > 0) {
      const siswaNameMap = new Map(rawSiswaList.map((s) => [s.id, s.nama]));
      const converted: TransaksiKas[] = rawPembayaran.map((p) => ({
        id: `mig_${p.id}`,
        kelasId: p.kelasId,
        bulan: p.bulan,
        tanggal: p.tanggalBayar || `${p.bulan}-01`,
        tipe: 'Pemasukan',
        kategori: 'Kelas',
        siswaId: p.siswaId,
        siswaNama: siswaNameMap.get(p.siswaId),
        deskripsi: p.catatan?.trim() || 'Iuran kas bulanan',
        nominal: p.nominal,
        createdAt: p.updatedAt || new Date().toISOString(),
      }));
      rawTransaksi = [...rawTransaksi, ...converted];
      migratedPembayaran = [];
    }

    return {
      activeKelasId: parsed.activeKelasId || parsed.kelasList[0].id,
      kelasList: parsed.kelasList,
      mapelList: Array.isArray(parsed.mapelList) ? parsed.mapelList : [],
      siswaList: rawSiswaList,
      nilaiList: Array.isArray(parsed.nilaiList) ? parsed.nilaiList : [],
      pembayaranKasList: migratedPembayaran,
      transaksiKasList: rawTransaksi,
      absensiList: Array.isArray(parsed.absensiList) ? parsed.absensiList : [],
    };
  } catch {
    return createInitialSeedState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Gagal menyimpan data lokal:', err);
  }
}

export function exportBackupJson(state: AppState): void {
  const payload = {
    app: 'WaliKu',
    exportedAt: new Date().toISOString(),
    note: 'Berkas bukti dokumen (gambar/PDF) disimpan di IndexedDB browser terpisah.',
    data: state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `backup-waliku-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseBackupJson(rawText: string): AppState | null {
  try {
    const parsed = JSON.parse(rawText) as { data?: AppState } & Partial<AppState>;
    const candidate = parsed.data ?? parsed;
    if (!candidate || !Array.isArray(candidate.kelasList) || candidate.kelasList.length === 0) {
      return null;
    }
    return {
      activeKelasId: candidate.activeKelasId || candidate.kelasList[0].id,
      kelasList: candidate.kelasList,
      mapelList: Array.isArray(candidate.mapelList) ? candidate.mapelList : [],
      siswaList: Array.isArray(candidate.siswaList)
        ? candidate.siswaList.map((s) => ({
            ...s,
            jabatanKelas: s.jabatanKelas || 'Anggota',
          }))
        : [],
      nilaiList: Array.isArray(candidate.nilaiList) ? candidate.nilaiList : [],
      pembayaranKasList: Array.isArray(candidate.pembayaranKasList) ? candidate.pembayaranKasList : [],
      transaksiKasList: Array.isArray(candidate.transaksiKasList) ? candidate.transaksiKasList : [],
      absensiList: Array.isArray(candidate.absensiList) ? candidate.absensiList : [],
    };
  } catch {
    return null;
  }
}
