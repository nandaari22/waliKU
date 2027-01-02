import { useEffect } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'success' | 'error';
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 3200);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;
  const isError = toast.tone === 'error';

  return (
    <div
      className="toast-enter fixed bottom-[74px] lg:bottom-5 left-3 right-3 sm:left-auto sm:right-5 z-[60] sm:max-w-sm no-print"
      role="status"
      aria-live="polite"
    >
      <div
        className={`flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium ${
          isError
            ? 'bg-[#FFE4E6] border-[#FDA4AF] text-[#9F1239]'
            : 'bg-gradient-to-r from-[#0F766E] to-[#0D9488] border-[#0F766E] text-white'
        }`}
      >
        {isError ? (
          <AlertCircle className="w-4 h-4 shrink-0 text-[#E11D48]" />
        ) : (
          <CheckCircle2 className="w-4 h-4 shrink-0 text-[#A7F3D0]" />
        )}
        <span className="flex-1 leading-snug">{toast.text}</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup notifikasi"
          className={`btn-icon p-1 rounded ${
            isError ? 'hover:bg-[#FECDD3]' : 'hover:bg-white/15'
          }`}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
