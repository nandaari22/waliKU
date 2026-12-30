import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import { Modal } from './Modal';

interface ChangePasswordModalProps {
  open: boolean;
  onClose: () => void;
  accountLabel: string;
  onSubmit: (currentPassword: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  onSuccess: () => void;
}

export function ChangePasswordModal({
  open,
  onClose,
  accountLabel,
  onSubmit,
  onSuccess,
}: ChangePasswordModalProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleClose = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowPass(false);
    setError('');
    onClose();
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!currentPassword) {
      setError('Password saat ini wajib diisi.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Konfirmasi password baru tidak sama.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await onSubmit(currentPassword, newPassword);
      if (!result.ok) {
        setError(result.error || 'Gagal mengganti password.');
        return;
      }
      handleClose();
      onSuccess();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Ganti Password"
      subtitle={accountLabel}
      size="sm"
      footer={
        <>
          <button
            type="button"
            disabled={submitting}
            onClick={handleClose}
            className="btn-secondary px-4 py-2 text-sm font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-xl"
          >
            Batal
          </button>
          <button
            type="submit"
            form="form-change-password"
            disabled={submitting}
            className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold disabled:opacity-60 rounded-xl"
          >
            <KeyRound className="w-4 h-4" />
            {submitting ? 'Menyimpan...' : 'Simpan Password'}
          </button>
        </>
      }
    >
      <form id="form-change-password" onSubmit={handleFormSubmit} className="space-y-4">
        {error && (
          <p className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3 py-2">
            {error}
          </p>
        )}

        <div>
          <label className="block text-xs font-medium text-[#475569] mb-1">
            Password Saat Ini
          </label>
          <div className="relative">
            <input
              type={showPass ? 'text' : 'password'}
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full pl-3 pr-10 py-2 text-sm border border-[#CBD5E1] rounded-xl"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
              className="btn-icon absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A] rounded-lg"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#475569] mb-1">
            Password Baru (min. 6 karakter)
          </label>
          <input
            type={showPass ? 'text' : 'password'}
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#475569] mb-1">
            Ulangi Password Baru
          </label>
          <input
            type={showPass ? 'text' : 'password'}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl"
          />
        </div>
      </form>
    </Modal>
  );
}
