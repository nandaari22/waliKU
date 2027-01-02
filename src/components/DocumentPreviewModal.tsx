import { useEffect, useState } from 'react';
import { Download, FileText, AlertCircle, ExternalLink } from 'lucide-react';
import { BuktiDokumenMeta } from '../types/models';
import { getDocumentBlob } from '../lib/documentStore';
import { formatFileSize, formatTanggal } from '../lib/format';
import { Modal } from './Modal';

interface DocumentPreviewModalProps {
  open: boolean;
  onClose: () => void;
  meta: BuktiDokumenMeta | null;
  studentName?: string;
  dateIso?: string;
}

export function DocumentPreviewModal({
  open,
  onClose,
  meta,
  studentName,
  dateIso,
}: DocumentPreviewModalProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !meta) {
      setObjectUrl(null);
      setError(null);
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;
    setLoading(true);
    setError(null);

    getDocumentBlob(meta.id)
      .then((blob) => {
        if (cancelled) return;
        if (!blob) {
          setError('Berkas dokumen tidak ditemukan di penyimpanan browser lokal ini.');
          setLoading(false);
          return;
        }
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError('Gagal memuat pratinjau dokumen bukti.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [open, meta]);

  const handleDownload = () => {
    if (!objectUrl || !meta) return;
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = meta.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const isImage = meta?.mimeType.startsWith('image/');
  const isPdf = meta?.mimeType === 'application/pdf';

  const subtitleParts = [
    studentName,
    dateIso ? formatTanggal(dateIso) : null,
    meta ? formatFileSize(meta.size) : null,
  ].filter(Boolean);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={meta?.fileName || 'Bukti Dokumen'}
      subtitle={subtitleParts.join(' · ')}
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
          >
            Tutup
          </button>
          {meta?.driveFileUrl && (
            <a
              href={meta.driveFileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] hover:bg-[#DBEAFE] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-4 h-4" />
              Buka di Drive
            </a>
          )}
          {objectUrl && (
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0F5C4D] hover:bg-[#0B463B] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              Unduh Dokumen
            </button>
          )}
        </>
      }
    >
      {loading && (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-sm text-[#64748B]">
          <div className="w-6 h-6 border-2 border-[#CBD5E1] border-t-[#0F5C4D] rounded-full animate-spin" />
          <span>Memuat pratinjau dokumen...</span>
        </div>
      )}

      {!loading && error && (
        <div className="py-12 px-4 flex flex-col items-center justify-center text-center gap-3">
          <AlertCircle className="w-8 h-8 text-[#B91C1C]" />
          <p className="text-sm font-medium text-[#0F172A]">{error}</p>
          <p className="text-xs text-[#64748B] max-w-md">
            Unggah ulang surat keterangan dokter atau surat izin pada catatan absensi terkait jika data dibuka dari perangkat berbeda.
          </p>
        </div>
      )}

      {!loading && !error && objectUrl && isImage && (
        <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3 flex items-center justify-center">
          <img
            src={objectUrl}
            alt={`Bukti dokumen ${studentName ?? ''} - ${meta?.fileName ?? ''}`}
            referrerPolicy="no-referrer"
            className="max-h-[60vh] w-auto object-contain rounded"
          />
        </div>
      )}

      {!loading && !error && objectUrl && isPdf && (
        <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg overflow-hidden">
          <iframe
            src={objectUrl}
            title={meta?.fileName ?? 'Dokumen PDF'}
            className="w-full h-[60vh]"
          />
        </div>
      )}

      {!loading && !error && objectUrl && !isImage && !isPdf && (
        <div className="py-12 px-6 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg flex flex-col items-center justify-center text-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-[#ECF5F2] text-[#0F5C4D] flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#0F172A]">{meta?.fileName}</p>
            <p className="mt-1 text-xs text-[#64748B]">
              Pratinjau langsung tidak tersedia untuk format ini. Klik tombol Unduh Dokumen untuk membuka file.
            </p>
          </div>
        </div>
      )}
    </Modal>
  );
}
