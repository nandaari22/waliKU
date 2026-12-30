import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  FileSpreadsheet,
  Upload,
  Download,
  AlertCircle,
  CheckCircle2,
  X,
} from 'lucide-react';
import { Gender, Kelas, Siswa, StudentStatus } from '../types/models';
import { Modal } from './Modal';

export interface ParsedSiswaRow {
  rowNum: number;
  nis: string;
  nisn: string;
  nama: string;
  jenisKelamin: Gender;
  tempatLahir: string;
  tanggalLahir: string;
  namaOrtu: string;
  noHpOrtu: string;
  jabatanKelas: string;
  alamat: string;
  status: StudentStatus;
  error?: string;
  isDuplicateNis?: boolean;
}

interface ImportSiswaExcelModalProps {
  open: boolean;
  onClose: () => void;
  kelas: Kelas;
  existingSiswa: Siswa[];
  onConfirmImport: (rows: ParsedSiswaRow[], updateExisting: boolean) => void;
}

const MAX_EXCEL_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function normalizeHeader(h: unknown): string {
  return String(h ?? '')
    .trim()
    .toLowerCase()
    .replace(/[._-]+/g, ' ')
    .replace(/\s+/g, ' ');
}

function toCleanString(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number') {
    // Avoid scientific notation for NISN / phone numbers
    return Number.isInteger(val) ? String(val) : String(val).trim();
  }
  return String(val).trim();
}

function parseGender(val: unknown): Gender {
  const s = toCleanString(val).toLowerCase();
  if (s === 'p' || s.startsWith('peremp') || s.startsWith('wanita') || s === 'f') {
    return 'P';
  }
  return 'L';
}

function parseStatus(val: unknown): StudentStatus {
  const s = toCleanString(val).toLowerCase();
  if (s === 'pindah') return 'Pindah';
  if (s === 'mutasi') return 'Mutasi';
  return 'Aktif';
}

function parseExcelDate(val: unknown): string {
  if (val === null || val === undefined || val === '') return '';
  if (typeof val === 'number' && Number.isFinite(val)) {
    const decoded = XLSX.SSF.parse_date_code(val);
    if (decoded && decoded.y && decoded.m && decoded.d) {
      return `${decoded.y}-${String(decoded.m).padStart(2, '0')}-${String(decoded.d).padStart(
        2,
        '0'
      )}`;
    }
  }
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const dmy = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/);
  if (dmy) {
    const d = dmy[1].padStart(2, '0');
    const m = dmy[2].padStart(2, '0');
    return `${dmy[3]}-${m}-${d}`;
  }
  return '';
}

function pickField(record: Record<string, unknown>, aliases: string[]): unknown {
  for (const alias of aliases) {
    if (alias in record && record[alias] !== undefined && record[alias] !== '') {
      return record[alias];
    }
  }
  return '';
}

export function ImportSiswaExcelModal({
  open,
  onClose,
  kelas,
  existingSiswa,
  onConfirmImport,
}: ImportSiswaExcelModalProps) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [rows, setRows] = useState<ParsedSiswaRow[]>([]);
  const [updateExisting, setUpdateExisting] = useState(false);
  const [parseError, setParseError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const existingNisSet = useMemo(
    () => new Set(existingSiswa.map((s) => s.nis.trim().toLowerCase())),
    [existingSiswa]
  );

  const resetState = () => {
    setFileName(null);
    setRows([]);
    setParseError('');
    setDragActive(false);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleDownloadTemplate = () => {
    const templateRows = [
      {
        NIS: '261101',
        NISN: '0105551101',
        'Nama Lengkap': 'Contoh Siswa Satu',
        'L/P': 'L',
        'Jabatan di Kelas': 'Anggota',
        'Tempat Lahir': 'Bandung',
        'Tanggal Lahir': '2010-05-14',
        'Nama Orang Tua': 'Bapak Hendra',
        'No HP Ortu': '081234567890',
        Alamat: 'Jl. Merdeka No. 10',
        Status: 'Aktif',
      },
      {
        NIS: '261102',
        NISN: '0105551102',
        'Nama Lengkap': 'Contoh Siswi Dua',
        'L/P': 'P',
        'Jabatan di Kelas': 'Sekretaris',
        'Tempat Lahir': 'Jakarta',
        'Tanggal Lahir': '2010-08-22',
        'Nama Orang Tua': 'Ibu Sari',
        'No HP Ortu': '085612345678',
        Alamat: 'Jl. Sudirman No. 5',
        Status: 'Aktif',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(templateRows);
    ws['!cols'] = [
      { wch: 12 },
      { wch: 14 },
      { wch: 24 },
      { wch: 6 },
      { wch: 18 },
      { wch: 15 },
      { wch: 14 },
      { wch: 18 },
      { wch: 16 },
      { wch: 24 },
      { wch: 10 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Data Siswa');
    XLSX.writeFile(wb, `template-data-siswa-${kelas.namaKelas.replace(/\s+/g, '-').toLowerCase()}.xlsx`);
  };

  const handleFile = async (file: File | null | undefined) => {
    if (!file) return;
    setParseError('');
    setRows([]);
    setFileName(null);

    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.xlsx') && !lower.endsWith('.xls') && !lower.endsWith('.csv')) {
      setParseError('Format file harus .xlsx, .xls, atau .csv.');
      return;
    }
    if (file.size > MAX_EXCEL_SIZE_BYTES) {
      setParseError('Ukuran file maksimal 5 MB.');
      return;
    }

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        setParseError('File Excel tidak memiliki lembar kerja (sheet).');
        return;
      }
      const sheet = workbook.Sheets[firstSheetName];
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
        header: 1,
        defval: '',
        blankrows: false,
      });

      if (matrix.length < 2) {
        setParseError('File kosong atau hanya berisi baris header.');
        return;
      }

      const headers = (matrix[0] ?? []).map(normalizeHeader);
      const parsed: ParsedSiswaRow[] = [];
      const seenNisInFile = new Set<string>();

      for (let i = 1; i < matrix.length; i++) {
        const line = matrix[i] ?? [];
        const hasAnyContent = line.some((cell) => toCleanString(cell) !== '');
        if (!hasAnyContent) continue;

        const record: Record<string, unknown> = {};
        headers.forEach((h, colIdx) => {
          if (h) record[h] = line[colIdx];
        });

        const nis = toCleanString(
          pickField(record, ['nis', 'no induk', 'nomor induk', 'nis siswa'])
        );
        const nisn = toCleanString(pickField(record, ['nisn']));
        const nama = toCleanString(
          pickField(record, ['nama lengkap', 'nama', 'nama siswa', 'nama peserta didik'])
        );
        const jkRaw = pickField(record, ['l/p', 'lp', 'jk', 'jenis kelamin', 'kelamin', 'gender']);
        const jabatanKelas =
          toCleanString(
            pickField(record, ['jabatan di kelas', 'jabatan kelas', 'jabatan'])
          ) || 'Anggota';
        const tempatLahir = toCleanString(
          pickField(record, ['tempat lahir', 'tmp lahir', 'kota lahir'])
        );
        const tanggalLahir = parseExcelDate(
          pickField(record, ['tanggal lahir', 'tgl lahir', 'lahir'])
        );
        const namaOrtu = toCleanString(
          pickField(record, [
            'nama orang tua',
            'nama ortu',
            'orang tua',
            'orang tua / wali',
            'nama wali',
            'wali',
          ])
        );
        const noHpOrtu = toCleanString(
          pickField(record, ['no hp ortu', 'no hp', 'hp ortu', 'no telp', 'telepon', 'whatsapp', 'wa'])
        );
        const alamat = toCleanString(pickField(record, ['alamat', 'alamat rumah', 'alamat siswa']));
        const status = parseStatus(pickField(record, ['status', 'status siswa']));

        const nisKey = nis.toLowerCase();
        let error: string | undefined;
        let isDuplicateNis = false;

        if (!nis || !nama) {
          error = 'NIS dan Nama Lengkap wajib diisi';
        } else if (seenNisInFile.has(nisKey)) {
          error = 'NIS duplikat di dalam file';
        } else {
          seenNisInFile.add(nisKey);
          if (existingNisSet.has(nisKey)) {
            isDuplicateNis = true;
          }
        }

        parsed.push({
          rowNum: i + 1,
          nis,
          nisn,
          nama,
          jenisKelamin: parseGender(jkRaw),
          tempatLahir,
          tanggalLahir,
          namaOrtu,
          noHpOrtu,
          jabatanKelas,
          alamat,
          status,
          error,
          isDuplicateNis,
        });
      }

      if (parsed.length === 0) {
        setParseError('Tidak ditemukan baris data siswa pada file tersebut.');
        return;
      }

      setFileName(file.name);
      setRows(parsed);
    } catch {
      setParseError('Gagal membaca file Excel. Pastikan file tidak rusak atau terkunci password.');
    }
  };

  const summary = useMemo(() => {
    let newCount = 0;
    let dupCount = 0;
    let invalidCount = 0;
    rows.forEach((r) => {
      if (r.error) invalidCount += 1;
      else if (r.isDuplicateNis) dupCount += 1;
      else newCount += 1;
    });
    const willImportCount = newCount + (updateExisting ? dupCount : 0);
    return { newCount, dupCount, invalidCount, willImportCount };
  }, [rows, updateExisting]);

  const handleConfirm = () => {
    const validRows = rows.filter((r) => {
      if (r.error) return false;
      if (r.isDuplicateNis && !updateExisting) return false;
      return true;
    });
    if (validRows.length === 0) return;
    onConfirmImport(validRows, updateExisting);
    handleClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Impor Data Siswa dari Excel"
      subtitle={`Kelas ${kelas.namaKelas} · Mendukung format .xlsx, .xls, dan .csv`}
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={handleClose}
            className="btn-secondary px-4 py-2 text-sm font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-xl"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={summary.willImportCount === 0}
            onClick={handleConfirm}
            className="btn-emerald inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold disabled:opacity-50 rounded-xl"
          >
            <Upload className="w-4 h-4" />
            Impor {summary.willImportCount > 0 ? `${summary.willImportCount} Siswa` : 'Sekarang'}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Template Download Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0]">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileSpreadsheet className="w-5 h-5 text-[#059669] shrink-0" />
            <div className="text-xs text-[#065F46]">
              <p className="font-semibold">Belum punya format kolom yang sesuai?</p>
              <p className="opacity-85">
                Unduh template Excel lalu isi data siswa kelas {kelas.namaKelas}.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#047857] bg-white border border-[#6EE7B7] hover:bg-[#D1FAE5]/40 rounded-lg whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh Template
          </button>
        </div>

        {/* Upload Dropzone */}
        {!fileName && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              handleFile(e.dataTransfer.files?.[0]);
            }}
            className={`rounded-2xl border-2 border-dashed p-7 text-center transition-colors ${
              dragActive
                ? 'border-[#059669] bg-[#ECFDF5]'
                : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#6EE7B7]'
            }`}
          >
            <FileSpreadsheet className="w-9 h-9 text-[#059669] mx-auto mb-2.5" />
            <p className="text-sm font-semibold text-[#0F172A]">
              Tarik &amp; lepas file Excel (.xlsx / .xls / .csv) di sini
            </p>
            <p className="text-xs text-[#64748B] mt-1 mb-4">
              Maksimal 5 MB · Kolom wajib: NIS dan Nama Lengkap
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              Pilih File Excel
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => {
                handleFile(e.target.files?.[0]);
                e.target.value = '';
              }}
              className="hidden"
            />
          </div>
        )}

        {parseError && (
          <div className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{parseError}</span>
          </div>
        )}

        {/* Parsed Preview */}
        {fileName && rows.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="flex items-center gap-2 min-w-0 text-xs">
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
                <span className="font-semibold text-[#0F172A] truncate">{fileName}</span>
                <span className="text-[#64748B] font-mono tabular-nums shrink-0">
                  ({summary.newCount} baru · {summary.dupCount} duplikat NIS · {summary.invalidCount}{' '}
                  tidak valid)
                </span>
              </div>
              <button
                type="button"
                onClick={resetState}
                aria-label="Ganti file Excel"
                className="btn-icon p-1 text-[#64748B] hover:text-[#B91C1C] rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {summary.dupCount > 0 && (
              <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] text-xs text-[#92400E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={updateExisting}
                  onChange={(e) => setUpdateExisting(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#D97706] shrink-0"
                />
                <span>
                  Perbarui data siswa jika <strong>NIS sudah ada</strong> di kelas ini (jika tidak
                  dicentang, NIS duplikat akan dilewati).
                </span>
              </label>
            )}

            <div className="rounded-xl border border-[#E2E8F0] overflow-hidden max-h-64 overflow-y-auto overflow-x-auto">
              <table className="app-table w-full text-xs">
                <thead className="sticky top-0 z-10 border-b text-left font-semibold">
                  <tr>
                    <th className="px-3 py-2 w-12 text-center">Brs</th>
                    <th className="px-3 py-2 w-24">NIS</th>
                    <th className="px-3 py-2">Nama Lengkap</th>
                    <th className="px-3 py-2 w-12 text-center">L/P</th>
                    <th className="px-3 py-2">Jabatan</th>
                    <th className="px-3 py-2 w-32">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {rows.map((r) => (
                    <tr key={`${r.rowNum}-${r.nis}`}>
                      <td className="px-3 py-2 text-center font-mono tabular-nums opacity-70">
                        {r.rowNum}
                      </td>
                      <td className="px-3 py-2 font-mono font-semibold tabular-nums whitespace-nowrap">
                        {r.nis || '—'}
                      </td>
                      <td className="px-3 py-2 font-medium">{r.nama || '—'}</td>
                      <td className="px-3 py-2 text-center font-semibold">{r.jenisKelamin}</td>
                      <td className="px-3 py-2">{r.jabatanKelas}</td>
                      <td className="px-3 py-2 whitespace-nowrap font-semibold">
                        {r.error ? (
                          <span className="text-[#B91C1C]">{r.error}</span>
                        ) : r.isDuplicateNis ? (
                          <span className="text-[#B45309]">
                            {updateExisting ? 'Akan diperbarui' : 'Dilewati (NIS ada)'}
                          </span>
                        ) : (
                          <span className="text-[#059669]">Siap diimpor</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
