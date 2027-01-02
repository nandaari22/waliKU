import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  GraduationCap,
  Eye,
  EyeOff,
  LogIn,
  KeyRound,
  ArrowLeft,
  CheckCircle2,
  BookOpen,
  Wallet,
  ClipboardCheck,
} from 'lucide-react';
import { AppearanceSettings, Kelas, Siswa } from '../types/models';
import {
  AuthSession,
  getAdminUsername,
  hasAdminAccount,
  hasStudentPassword,
  setupAdminAccount,
  setupStudentPassword,
  verifyAdminLogin,
  verifyStudentLogin,
} from '../lib/auth';

interface LoginPageProps {
  kelasList: Kelas[];
  siswaList: Siswa[];
  appearance: AppearanceSettings;
  customBgUrl: string | null;
  schoolLogoUrl?: string | null;
  websiteLogoUrl?: string | null;
  onLoginSuccess: (session: AuthSession) => void;
}

type RoleTab = 'admin' | 'siswa';
type SiswaStep = 'nis' | 'login' | 'activate';

export function LoginPage({
  kelasList,
  siswaList,
  appearance,
  customBgUrl,
  schoolLogoUrl,
  websiteLogoUrl,
  onLoginSuccess,
}: LoginPageProps) {
  const [roleTab, setRoleTab] = useState<RoleTab>('admin');
  const [adminReady, setAdminReady] = useState<boolean>(() => hasAdminAccount());

  // Admin fields
  const [adminUsername, setAdminUsername] = useState<string>(() => getAdminUsername() || '');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [showAdminPass, setShowAdminPass] = useState(false);

  // Student fields
  const [siswaStep, setSiswaStep] = useState<SiswaStep>('nis');
  const [nisInput, setNisInput] = useState('');
  const [matchedSiswa, setMatchedSiswa] = useState<Siswa | null>(null);
  const [verifyDob, setVerifyDob] = useState('');
  const [verifyFirstName, setVerifyFirstName] = useState('');
  const [siswaPassword, setSiswaPassword] = useState('');
  const [siswaConfirmPassword, setSiswaConfirmPassword] = useState('');
  const [showSiswaPass, setShowSiswaPass] = useState(false);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const activeKelas = kelasList[0];
  const matchedKelas = useMemo(
    () =>
      matchedSiswa
        ? kelasList.find((k) => k.id === matchedSiswa.kelasId) ?? activeKelas
        : null,
    [matchedSiswa, kelasList, activeKelas]
  );

  const switchRole = (next: RoleTab) => {
    setRoleTab(next);
    setError('');
    setAdminPassword('');
    setAdminConfirmPassword('');
    setSiswaPassword('');
    setSiswaConfirmPassword('');
  };

  const resetSiswaFlow = () => {
    setSiswaStep('nis');
    setMatchedSiswa(null);
    setVerifyDob('');
    setVerifyFirstName('');
    setSiswaPassword('');
    setSiswaConfirmPassword('');
    setError('');
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!adminUsername.trim()) {
      setError('Username admin wajib diisi.');
      return;
    }
    if (!adminPassword) {
      setError('Password admin wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      if (!adminReady) {
        if (adminPassword.length < 6) {
          setError('Password admin minimal 6 karakter.');
          return;
        }
        if (adminPassword !== adminConfirmPassword) {
          setError('Konfirmasi password tidak cocok.');
          return;
        }
        const setupRes = await setupAdminAccount(adminUsername, adminPassword);
        if (!setupRes.ok) {
          setError(setupRes.error || 'Gagal mengaktifkan akun admin.');
          return;
        }
        setAdminReady(true);
        onLoginSuccess({
          role: 'admin',
          displayName: activeKelas?.namaWaliKelas || adminUsername.trim(),
          username: adminUsername.trim().toLowerCase(),
        });
        return;
      }

      const loginRes = await verifyAdminLogin(adminUsername, adminPassword);
      if (!loginRes.ok) {
        setError(loginRes.error || 'Username atau password salah.');
        return;
      }
      onLoginSuccess({
        role: 'admin',
        displayName: activeKelas?.namaWaliKelas || adminUsername.trim(),
        username: adminUsername.trim().toLowerCase(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckNis = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanNis = nisInput.trim().toLowerCase();
    if (!cleanNis) {
      setError('Masukkan NIS siswa terlebih dahulu.');
      return;
    }
    const found = siswaList.find((s) => s.nis.trim().toLowerCase() === cleanNis);
    if (!found) {
      setError('NIS tidak ditemukan. Periksa kembali NIS Anda atau hubungi wali kelas.');
      return;
    }
    setMatchedSiswa(found);
    setSiswaPassword('');
    setSiswaConfirmPassword('');
    setVerifyDob('');
    setVerifyFirstName('');
    setSiswaStep(hasStudentPassword(found.id) ? 'login' : 'activate');
  };

  const handleSiswaAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchedSiswa) return;
    setError('');
    setSubmitting(true);
    try {
      if (siswaStep === 'activate') {
        if (matchedSiswa.tanggalLahir) {
          if (verifyDob !== matchedSiswa.tanggalLahir) {
            setError('Tanggal lahir tidak sesuai dengan data siswa.');
            return;
          }
        } else {
          const expectedFirst = matchedSiswa.nama.trim().split(/\s+/)[0].toLowerCase();
          if (verifyFirstName.trim().toLowerCase() !== expectedFirst) {
            setError('Nama depan tidak sesuai dengan data siswa.');
            return;
          }
        }
        if (siswaPassword.length < 6) {
          setError('Password minimal 6 karakter.');
          return;
        }
        if (siswaPassword !== siswaConfirmPassword) {
          setError('Konfirmasi password tidak cocok.');
          return;
        }
        const setupRes = await setupStudentPassword(matchedSiswa.id, siswaPassword);
        if (!setupRes.ok) {
          setError(setupRes.error || 'Gagal mengaktifkan akun siswa.');
          return;
        }
        onLoginSuccess({
          role: 'siswa',
          displayName: matchedSiswa.nama,
          username: matchedSiswa.nis,
          siswaId: matchedSiswa.id,
          kelasId: matchedSiswa.kelasId,
        });
        return;
      }

      if (!siswaPassword) {
        setError('Masukkan password akun siswa Anda.');
        return;
      }
      const loginRes = await verifyStudentLogin(matchedSiswa.id, siswaPassword);
      if (!loginRes.ok) {
        setError(loginRes.error || 'Password siswa tidak sesuai.');
        return;
      }
      onLoginSuccess({
        role: 'siswa',
        displayName: matchedSiswa.nama,
        username: matchedSiswa.nis,
        siswaId: matchedSiswa.id,
        kelasId: matchedSiswa.kelasId,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-3 sm:p-8 relative isolate overflow-x-hidden">
      {/* Live Animated Color Aurora Backdrop */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden no-print" aria-hidden="true">
        {appearance.bgType === 'image' && customBgUrl ? (
          <>
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: `url("${customBgUrl}")`,
                backgroundSize:
                  appearance.bgImageFit === 'contain'
                    ? 'contain'
                    : appearance.bgImageFit === 'tile'
                      ? '240px auto'
                      : 'cover',
                backgroundPosition:
                  appearance.bgImageFit === 'tile' ? 'top left' : 'center',
                backgroundRepeat:
                  appearance.bgImageFit === 'tile' ? 'repeat' : 'no-repeat',
                filter:
                  appearance.bgBlur > 0 ? `blur(${appearance.bgBlur}px)` : undefined,
                transform: appearance.bgBlur > 0 ? 'scale(1.06)' : undefined,
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                backgroundColor: appearance.bgBaseColor,
                opacity: Math.max(0.28, appearance.bgOverlayOpacity / 100),
              }}
            />
          </>
        ) : (
          <div className="login-aurora-canvas absolute inset-0" />
        )}

        {/* Animated Color Aura Ribbons (GPU-composited transform & opacity) */}
        <div className="login-orb-1 absolute -top-28 -left-24 w-[460px] h-[460px] rounded-full blur-3xl" />
        <div className="login-orb-2 absolute -top-20 -right-24 w-[440px] h-[440px] rounded-full blur-3xl" />
        <div className="login-orb-3 absolute -bottom-32 left-1/3 w-[480px] h-[480px] rounded-full blur-3xl" />
      </div>

      {/* Main Centered Split Card with Animated Prism Color Rim */}
      <div className="relative z-10 w-full max-w-[980px] p-[2px] rounded-[22px] sm:rounded-[26px] login-prism-border shadow-2xl shadow-black/35 modal-enter">
        <div className="w-full grid grid-cols-1 md:grid-cols-12 rounded-[20px] sm:rounded-[24px] overflow-hidden bg-white">
          {/* Left Animated Color Brand Panel */}
          <div className="md:col-span-5 relative overflow-hidden p-5 sm:p-8 text-white flex flex-col justify-between gap-4 sm:gap-7 login-brand-panel">
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-20 pointer-events-none"
              style={{
                backgroundImage:
                  'radial-gradient(rgba(255,255,255,0.28) 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }}
            />
            <div
              aria-hidden="true"
              className="login-orb-1 absolute -top-20 -right-20 w-56 h-56 rounded-full pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="login-orb-3 absolute -bottom-20 -left-16 w-52 h-52 rounded-full pointer-events-none"
            />

            <div className="relative z-10 space-y-6">
              <div className="flex items-center gap-3">
                {websiteLogoUrl ? (
                  <div className="w-11 h-11 rounded-xl bg-white/95 p-1 flex items-center justify-center shadow-md shrink-0 overflow-hidden">
                    <img
                      src={websiteLogoUrl}
                      alt="Logo website"
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-display font-bold text-lg shadow-md shrink-0 border border-white/25"
                    style={{
                      backgroundImage: `linear-gradient(135deg, ${appearance.primaryColor}, ${appearance.secondaryColor})`,
                    }}
                  >
                    W
                  </div>
                )}
                {schoolLogoUrl && (
                  <>
                    <span className="h-7 w-px bg-white/25 shrink-0" aria-hidden="true" />
                    <div className="w-11 h-11 rounded-xl bg-white/95 p-1 flex items-center justify-center shadow-md shrink-0 overflow-hidden">
                      <img
                        src={schoolLogoUrl}
                        alt="Logo sekolah"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  </>
                )}
                <div className="min-w-0">
                  <p className="font-display text-xl font-bold tracking-tight leading-none text-white">
                    WaliKu
                  </p>
                  <p className="text-xs text-white/80 mt-1 truncate">
                    {activeKelas?.namaSekolah || 'Administrasi Kelas'}
                  </p>
                </div>
              </div>

              <div className="h-[3px] w-20 rounded-full login-rainbow-bar" />

              <div>
                <h1
                  className="font-display text-xl sm:text-[26px] font-bold leading-snug tracking-tight text-white"
                  style={{ textWrap: 'balance' }}
                >
                  Ruang masuk wali kelas &amp; siswa
                </h1>
                <p className="hidden sm:block mt-2.5 text-sm text-white/85 leading-relaxed">
                  Kelola rombongan belajar, iuran kas bulanan, serta catatan ketidakhadiran dalam satu tempat yang rapi dan berwarna.
                </p>
              </div>
            </div>

            {/* Real Data Summary + Role Capabilities */}
            <div className="relative z-10 space-y-4 sm:space-y-5">
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3 py-2.5 sm:py-3.5 border-y border-white/20">
                <div>
                  <p className="text-[11px] text-white/75">Kelas</p>
                  <p className="mt-0.5 font-mono text-base sm:text-lg font-bold text-white tabular-nums">
                    {kelasList.length}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-white/75">Siswa</p>
                  <p className="mt-0.5 font-mono text-base sm:text-lg font-bold text-white tabular-nums">
                    {siswaList.length}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-white/75">Semester</p>
                  <p className="mt-0.5 text-xs sm:text-sm font-bold text-white truncate">
                    {activeKelas?.semester || 'Ganjil'}
                  </p>
                </div>
              </div>

              <ul className="hidden sm:block space-y-2.5 text-xs text-white/90">
                <li className="flex items-center gap-2.5">
                  <BookOpen className="w-4 h-4 shrink-0 text-[#99F6E4]" />
                  <span>Admin mengelola kelas, siswa, kas, absensi &amp; tampilan</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Wallet className="w-4 h-4 shrink-0 text-[#BAE6FD]" />
                  <span>Siswa dapat membuka semua menu utama tanpa hak hapus data</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <ClipboardCheck className="w-4 h-4 shrink-0 text-[#FDE68A]" />
                  <span>Riwayat Sakit, Izin &amp; Alpha lengkap dengan bukti</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="md:col-span-7 relative p-5 sm:p-10 flex flex-col justify-center bg-white">
            <div aria-hidden="true" className="login-rainbow-bar absolute inset-x-0 top-0 h-[3px]" />

            {/* Role Switcher */}
            <div
              className="grid grid-cols-2 gap-1.5 p-1.5 bg-[#F1F5F9] border border-[#E2E8F0] rounded-2xl mb-5 sm:mb-6"
              role="tablist"
              aria-label="Pilih jenis akun"
            >
              <button
                type="button"
                role="tab"
                aria-selected={roleTab === 'admin'}
                onClick={() => switchRole('admin')}
                className={`min-h-[44px] inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-xl whitespace-nowrap shrink-0 ${
                  roleTab === 'admin'
                    ? 'btn-primary shadow-sm'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                Akun Admin
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={roleTab === 'siswa'}
                onClick={() => switchRole('siswa')}
                className={`min-h-[44px] inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-xl whitespace-nowrap shrink-0 ${
                  roleTab === 'siswa'
                    ? 'btn-indigo shadow-sm'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <GraduationCap className="w-4 h-4 shrink-0" />
                Akun Siswa
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 px-3.5 py-2.5 rounded-xl text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA]"
              >
                {error}
              </div>
            )}

          {/* ADMIN TAB */}
          {roleTab === 'admin' && (
            <form onSubmit={handleAdminSubmit} className="space-y-4 view-enter">
              <div>
                <h2 className="text-xl font-bold text-[#0F172A]">
                  {adminReady ? 'Masuk sebagai Admin' : 'Aktifkan Akun Admin'}
                </h2>
                <p className="text-sm text-[#64748B] mt-0.5">
                  {adminReady
                    ? 'Masukkan username dan password wali kelas Anda'
                    : 'Buat username dan password admin pertama kali untuk mengamankan aplikasi'}
                </p>
              </div>

              <div>
                <label
                  htmlFor="admin-username"
                  className="block text-xs font-semibold text-[#475569] mb-1.5"
                >
                  Username Admin
                </label>
                <input
                  id="admin-username"
                  type="text"
                  autoComplete="username"
                  placeholder="Contoh: walikelas"
                  value={adminUsername}
                  onChange={(e) => setAdminUsername(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl bg-white"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-[#475569] mb-1.5"
                >
                  Password {!adminReady && '(min. 6 karakter)'}
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showAdminPass ? 'text' : 'password'}
                    autoComplete={adminReady ? 'current-password' : 'new-password'}
                    placeholder="Masukkan password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="w-full pl-3.5 pr-11 py-2.5 text-sm border border-[#CBD5E1] rounded-xl bg-white"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPass((v) => !v)}
                    aria-label={showAdminPass ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="btn-icon absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A] rounded-lg"
                  >
                    {showAdminPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {!adminReady && (
                <div>
                  <label
                    htmlFor="admin-confirm-password"
                    className="block text-xs font-semibold text-[#475569] mb-1.5"
                  >
                    Ulangi Password Admin
                  </label>
                  <input
                    id="admin-confirm-password"
                    type={showAdminPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Konfirmasi password"
                    value={adminConfirmPassword}
                    onChange={(e) => setAdminConfirmPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl bg-white"
                    required
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full min-h-[46px] inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold disabled:opacity-60 mt-2"
              >
                {adminReady ? <LogIn className="w-4 h-4" /> : <KeyRound className="w-4 h-4" />}
                {submitting
                  ? 'Memproses...'
                  : adminReady
                    ? 'Masuk ke Dashboard'
                    : 'Buat Akun & Masuk'}
              </button>
            </form>
          )}

          {/* SISWA TAB */}
          {roleTab === 'siswa' && siswaStep === 'nis' && (
            <form onSubmit={handleCheckNis} className="space-y-4 view-enter">
              <div>
                <h2 className="text-xl font-bold text-[#0F172A]">Masuk sebagai Siswa</h2>
                <p className="text-sm text-[#64748B] mt-0.5">
                  Masukkan NIS terdaftar untuk melihat iuran kas dan catatan absensi Anda
                </p>
              </div>

              <div>
                <label
                  htmlFor="siswa-nis"
                  className="block text-xs font-semibold text-[#475569] mb-1.5"
                >
                  Nomor Induk Siswa (NIS)
                </label>
                <input
                  id="siswa-nis"
                  type="text"
                  autoComplete="username"
                  placeholder="Contoh: 261001"
                  value={nisInput}
                  onChange={(e) => setNisInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl bg-white font-mono"
                  required
                />
              </div>

              <button
                type="submit"
                className="btn-indigo w-full min-h-[46px] inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold mt-2"
              >
                <LogIn className="w-4 h-4" />
                Lanjutkan
              </button>
            </form>
          )}

          {roleTab === 'siswa' && siswaStep !== 'nis' && matchedSiswa && (
            <form onSubmit={handleSiswaAuthSubmit} className="space-y-4 view-enter">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-[#0F172A]">
                    {siswaStep === 'activate' ? 'Aktivasi Akun Siswa' : 'Masukkan Password'}
                  </h2>
                  <p className="text-sm text-[#64748B] mt-0.5">
                    NIS <span className="font-mono font-semibold text-[#0F172A]">{matchedSiswa.nis}</span>
                    {matchedKelas ? ` · ${matchedKelas.namaKelas}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetSiswaFlow}
                  className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#475569] bg-white border border-[#CBD5E1] rounded-lg whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Ganti NIS
                </button>
              </div>

              {siswaStep === 'activate' ? (
                <>
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#1E40AF]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Login pertama terdeteksi. Verifikasi data diri dan buat password Anda.</span>
                  </div>

                  {matchedSiswa.tanggalLahir ? (
                    <div>
                      <label
                        htmlFor="siswa-dob"
                        className="block text-xs font-semibold text-[#475569] mb-1.5"
                      >
                        Verifikasi Tanggal Lahir
                      </label>
                      <input
                        id="siswa-dob"
                        type="date"
                        value={verifyDob}
                        onChange={(e) => setVerifyDob(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl bg-white"
                        required
                      />
                    </div>
                  ) : (
                    <div>
                      <label
                        htmlFor="siswa-firstname"
                        className="block text-xs font-semibold text-[#475569] mb-1.5"
                      >
                        Verifikasi Nama Depan Siswa
                      </label>
                      <input
                        id="siswa-firstname"
                        type="text"
                        placeholder="Masukkan kata pertama nama Anda"
                        value={verifyFirstName}
                        onChange={(e) => setVerifyFirstName(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl bg-white"
                        required
                      />
                    </div>
                  )}
                </>
              ) : (
                <p className="text-xs text-[#475569] px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  Akun siswa terdaftar ditemukan. Masukkan password Anda untuk melanjutkan.
                </p>
              )}

              <div>
                <label
                  htmlFor="siswa-password"
                  className="block text-xs font-semibold text-[#475569] mb-1.5"
                >
                  Password {siswaStep === 'activate' && '(min. 6 karakter)'}
                </label>
                <div className="relative">
                  <input
                    id="siswa-password"
                    type={showSiswaPass ? 'text' : 'password'}
                    autoComplete={siswaStep === 'activate' ? 'new-password' : 'current-password'}
                    placeholder="Masukkan password"
                    value={siswaPassword}
                    onChange={(e) => setSiswaPassword(e.target.value)}
                    className="w-full pl-3.5 pr-11 py-2.5 text-sm border border-[#CBD5E1] rounded-xl bg-white"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowSiswaPass((v) => !v)}
                    aria-label={showSiswaPass ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="btn-icon absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A] rounded-lg"
                  >
                    {showSiswaPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {siswaStep === 'activate' && (
                <div>
                  <label
                    htmlFor="siswa-confirm-password"
                    className="block text-xs font-semibold text-[#475569] mb-1.5"
                  >
                    Ulangi Password
                  </label>
                  <input
                    id="siswa-confirm-password"
                    type={showSiswaPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Konfirmasi password"
                    value={siswaConfirmPassword}
                    onChange={(e) => setSiswaConfirmPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl bg-white"
                    required
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-indigo w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold disabled:opacity-60 mt-2"
              >
                {siswaStep === 'activate' ? (
                  <KeyRound className="w-4 h-4" />
                ) : (
                  <LogIn className="w-4 h-4" />
                )}
                {submitting
                  ? 'Memproses...'
                  : siswaStep === 'activate'
                    ? 'Aktifkan & Masuk'
                    : 'Masuk Portal Siswa'}
              </button>
            </form>
          )}

            <p className="mt-6 text-[11px] text-[#64748B] text-center">
              Autentikasi tersimpan lokal di browser perangkat ini dengan hash terenkripsi.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
