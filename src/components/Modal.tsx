import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<ModalProps['size']>, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  size = 'md',
  children,
  footer,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className="backdrop-enter absolute inset-0 bg-[#0F172A]/45 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        className={`modal-enter relative z-10 w-full ${SIZE_CLASSES[size]} max-h-[92dvh] sm:max-h-[90vh] flex flex-col bg-white border border-[#E2E8F0] rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden`}
      >
        <div className="modal-accent-bar h-1 w-full shrink-0" />
        <div className="sm:hidden flex justify-center pt-2 pb-0.5 shrink-0" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-[#CBD5E1]" />
        </div>
        <div className="flex items-start justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#E2E8F0] shrink-0">
          <div className="min-w-0">
            <h2
              id="modal-title"
              className="text-base sm:text-lg font-semibold text-[#0F172A] tracking-tight truncate"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs sm:text-sm text-[#64748B] truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela"
            className="btn-icon min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-2 -mr-2 text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-xl shrink-0"
          >
            <X className="w-5 h-5 sm:w-4 sm:h-4" />
          </button>
        </div>
        <div className="px-4 sm:px-6 py-4 sm:py-5 overflow-y-auto flex-1 overscroll-contain">
          {children}
        </div>
        {footer && (
          <div className="flex flex-wrap-reverse sm:flex-nowrap items-center justify-end gap-2 sm:gap-2.5 px-4 sm:px-6 py-3.5 sm:py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] pb-safe shrink-0 [&>button]:min-h-[44px] sm:[&>button]:min-h-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
