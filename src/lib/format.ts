import { NilaiSiswa } from '../types/models';

const NAMA_BULAN = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const NAMA_BULAN_PENDEK = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const date = new Date(Number(yStr), Number(mStr) - 1 + deltaMonths, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function formatBulanTahun(monthKey: string, short = false): string {
  if (!monthKey || !monthKey.includes('-')) return monthKey;
  const [yStr, mStr] = monthKey.split('-');
  const monthIdx = Number(mStr) - 1;
  const label = short ? NAMA_BULAN_PENDEK[monthIdx] : NAMA_BULAN[monthIdx];
  return label ? `${label} ${yStr}` : monthKey;
}

export function formatTanggal(dateIso: string): string {
  if (!dateIso || !dateIso.includes('-')) return dateIso;
  const [y, m, d] = dateIso.split('-').map(Number);
  if (!y || !m || !d) return dateIso;
  return `${d} ${NAMA_BULAN[m - 1] ?? m} ${y}`;
}

export function formatTanggalPendek(dateIso: string): string {
  if (!dateIso || !dateIso.includes('-')) return dateIso;
  const [y, m, d] = dateIso.split('-').map(Number);
  if (!y || !m || !d) return dateIso;
  return `${d} ${NAMA_BULAN_PENDEK[m - 1] ?? m} ${y}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function computeNilaiAkhir(nilai?: Pick<NilaiSiswa, 'tugas' | 'uts' | 'uas'> | null): number | null {
  if (!nilai) return null;
  const { tugas, uts, uas } = nilai;
  if (tugas === null && uts === null && uas === null) return null;
  // Bobot standar: 30% Tugas, 30% UTS, 40% UAS (dinormalisasi bila sebagian kosong)
  let totalWeight = 0;
  let weightedSum = 0;
  if (tugas !== null && !Number.isNaN(tugas)) {
    weightedSum += tugas * 0.3;
    totalWeight += 0.3;
  }
  if (uts !== null && !Number.isNaN(uts)) {
    weightedSum += uts * 0.3;
    totalWeight += 0.3;
  }
  if (uas !== null && !Number.isNaN(uas)) {
    weightedSum += uas * 0.4;
    totalWeight += 0.4;
  }
  if (totalWeight === 0) return null;
  return Math.round((weightedSum / totalWeight) * 10) / 10;
}

export function getPredikat(score: number | null, kkm: number): {
  grade: string;
  label: string;
  isTuntas: boolean;
} {
  if (score === null) {
    return { grade: '—', label: 'Belum dinilai', isTuntas: false };
  }
  if (score >= 90) return { grade: 'A', label: 'Sangat Baik', isTuntas: true };
  if (score >= Math.max(80, kkm + 5)) return { grade: 'B', label: 'Baik', isTuntas: true };
  if (score >= kkm) return { grade: 'C', label: 'Cukup', isTuntas: true };
  return { grade: 'D', label: 'Perlu Remedial', isTuntas: false };
}

export function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes(';')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][]): void {
  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
