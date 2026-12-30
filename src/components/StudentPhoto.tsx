import { useEffect, useState } from 'react';
import { getDocumentBlob } from '../lib/documentStore';
import { BuktiDokumenMeta } from '../types/models';

interface StudentPhotoProps {
  name: string;
  fotoUrl?: string;
  fotoMeta?: BuktiDokumenMeta;
  size?: 'sm' | 'lg';
  className?: string;
}

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'S'
  );
}

export function StudentPhoto({
  name,
  fotoUrl,
  fotoMeta,
  size = 'sm',
  className = '',
}: StudentPhotoProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (!fotoMeta?.id) {
      setBlobUrl(null);
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;

    getDocumentBlob(fotoMeta.id)
      .then((blob) => {
        if (cancelled || !blob) return;
        createdUrl = URL.createObjectURL(blob);
        setBlobUrl(createdUrl);
      })
      .catch(() => {
        if (!cancelled) setBlobUrl(null);
      });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [fotoMeta?.id]);

  const resolvedSrc = blobUrl || fotoUrl || null;
  const dims = size === 'lg' ? 'w-20 h-20 rounded-xl text-xl' : 'w-11 h-11 rounded-lg text-xs';

  if (resolvedSrc && !failed) {
    return (
      <img
        src={resolvedSrc}
        alt={`Foto ${name}`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${dims} object-cover object-top border border-[#E2E8F0] bg-[#F1F5F9] shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${dims} bg-[#ECF5F2] text-[#0F5C4D] border border-[#DCECE7] font-display font-semibold flex items-center justify-center shrink-0 ${className}`}
      aria-label={`Inisial ${name}`}
    >
      {getInitials(name)}
    </div>
  );
}
