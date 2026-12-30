import { useCallback, useEffect, useMemo, useState } from 'react';
import { LogOut, Menu } from 'lucide-react';
import {
  AbsensiRecord,
  AppState,
  AppearanceSettings,
  Kelas,
  MenuKey,
  PembayaranKas,
  Siswa,
  TransaksiKas,
} from './types/models';
import {
  loadAppState,
  saveAppState,
} from './lib/storage';
import {
  CUSTOM_BG_BLOB_ID,
  CUSTOM_SIDEBAR_BG_BLOB_ID,
  DEFAULT_APPEARANCE,
  SCHOOL_LOGO_BLOB_ID,
  WEBSITE_LOGO_BLOB_ID,
  applyAppearanceToDocument,
  loadAppearance,
  saveAppearance,
} from './lib/appearance';
import { deleteDocumentBlob, getDocumentBlob } from './lib/documentStore';
import { generateId } from './lib/format';
import {
  AuthSession,
  changeAdminPassword,
  changeStudentPassword,
} from './lib/auth';
import { Sidebar } from './components/Sidebar';
import { LoginPage } from './components/LoginPage';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { Toast, ToastMessage } from './components/Toast';
import { DocumentPreviewModal } from './components/DocumentPreviewModal';
import { DashboardView } from './views/DashboardView';
import { DataKelasView } from './views/DataKelasView';
import { DataSiswaView } from './views/DataSiswaView';
import { ParsedSiswaRow } from './components/ImportSiswaExcelModal';
import { KhasKelasView } from './views/KhasKelasView';
import { AbsensiView } from './views/AbsensiView';
import { SetingTampilanView } from './views/SetingTampilanView';
import { BackupRestoreView } from './views/BackupRestoreView';
import { AdministratorView } from './views/AdministratorView';

const MENU_TITLES: Record<MenuKey, string> = {
  dashboard: 'Dashboard',
  'data-kelas': 'Data Kelas',
  'data-siswa': 'Data Siswa',
  'khas-kelas': 'Khas Kelas',
  absensi: 'Absensi',
  administrator: 'Administrator',
  'backup-restore': 'Backup & Restore',
  'seting-tampilan': 'Seting Tampilan',
};

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [appearance, setAppearance] = useState<AppearanceSettings>(() => loadAppearance());
  const [previewAppearance, setPreviewAppearance] = useState<AppearanceSettings | null>(null);
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const [customSidebarBgUrl, setCustomSidebarBgUrl] = useState<string | null>(null);
  const [schoolLogoUrl, setSchoolLogoUrl] = useState<string | null>(null);
  const [websiteLogoUrl, setWebsiteLogoUrl] = useState<string | null>(null);
  const [activeMenu, setActiveMenu] = useState<MenuKey>('dashboard');
  const [session, setSession] = useState<AuthSession | null>(null);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [previewRecord, setPreviewRecord] = useState<AbsensiRecord | null>(null);

  const activeAppearance = previewAppearance ?? appearance;

  // Persist every state update to localStorage
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Apply active appearance (committed or live preview) to document
  useEffect(() => {
    applyAppearanceToDocument(activeAppearance);
  }, [activeAppearance]);

  // Persist only committed appearance settings to localStorage
  useEffect(() => {
    saveAppearance(appearance);
  }, [appearance]);

  // Load saved custom background & brand logo blobs from IndexedDB on mount
  useEffect(() => {
    let activeUrl: string | null = null;
    let activeSidebarUrl: string | null = null;
    let activeSchoolLogoUrl: string | null = null;
    let activeWebsiteLogoUrl: string | null = null;
    let cancelled = false;
    getDocumentBlob(CUSTOM_BG_BLOB_ID)
      .then((blob) => {
        if (cancelled || !blob) return;
        activeUrl = URL.createObjectURL(blob);
        setCustomBgUrl(activeUrl);
      })
      .catch(() => {});
    getDocumentBlob(CUSTOM_SIDEBAR_BG_BLOB_ID)
      .then((blob) => {
        if (cancelled || !blob) return;
        activeSidebarUrl = URL.createObjectURL(blob);
        setCustomSidebarBgUrl(activeSidebarUrl);
      })
      .catch(() => {});
    getDocumentBlob(SCHOOL_LOGO_BLOB_ID)
      .then((blob) => {
        if (cancelled || !blob) return;
        activeSchoolLogoUrl = URL.createObjectURL(blob);
        setSchoolLogoUrl(activeSchoolLogoUrl);
      })
      .catch(() => {});
    getDocumentBlob(WEBSITE_LOGO_BLOB_ID)
      .then((blob) => {
        if (cancelled || !blob) return;
        activeWebsiteLogoUrl = URL.createObjectURL(blob);
        setWebsiteLogoUrl(activeWebsiteLogoUrl);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (activeUrl) URL.revokeObjectURL(activeUrl);
      if (activeSidebarUrl) URL.revokeObjectURL(activeSidebarUrl);
      if (activeSchoolLogoUrl) URL.revokeObjectURL(activeSchoolLogoUrl);
      if (activeWebsiteLogoUrl) URL.revokeObjectURL(activeWebsiteLogoUrl);
    };
  }, []);

  // Sync browser tab favicon with uploaded website logo
  useEffect(() => {
    const linkId = 'waliku-dynamic-favicon';
    const existing = document.getElementById(linkId) as HTMLLinkElement | null;
    if (!websiteLogoUrl) {
      if (existing) existing.remove();
      return;
    }
    const link = existing ?? document.createElement('link');
    link.id = linkId;
    link.rel = 'icon';
    link.href = websiteLogoUrl;
    if (!existing) document.head.appendChild(link);
  }, [websiteLogoUrl]);

  const notify = useCallback((text: string, tone: 'success' | 'error' = 'success') => {
    setToast({ id: generateId('toast'), text, tone });
  }, []);

  const handleSelectMenu = useCallback(
    (menu: MenuKey) => {
      const isAdminOnly =
        menu === 'administrator' ||
        menu === 'seting-tampilan' ||
        menu === 'backup-restore';
      if (isAdminOnly && session?.role !== 'admin') {
        notify('Menu Administrator hanya tersedia untuk akun Admin.', 'error');
        return;
      }
      if (activeMenu === 'seting-tampilan' && menu !== 'seting-tampilan') {
        setPreviewAppearance(null);
      }
      setActiveMenu(menu);
    },
    [activeMenu, session?.role, notify]
  );

  const activeKelas = useMemo(
    () => state.kelasList.find((k) => k.id === state.activeKelasId) ?? state.kelasList[0],
    [state.kelasList, state.activeKelasId]
  );

  // Slice data for active class
  const kelasSiswa = useMemo(
    () => state.siswaList.filter((s) => s.kelasId === activeKelas.id),
    [state.siswaList, activeKelas.id]
  );
  const kelasMapel = useMemo(
    () => state.mapelList.filter((m) => m.kelasId === activeKelas.id),
    [state.mapelList, activeKelas.id]
  );
  const kelasNilai = useMemo(
    () => state.nilaiList.filter((n) => n.kelasId === activeKelas.id),
    [state.nilaiList, activeKelas.id]
  );
  const kelasPembayaran = useMemo(
    () => state.pembayaranKasList.filter((p) => p.kelasId === activeKelas.id),
    [state.pembayaranKasList, activeKelas.id]
  );
  const kelasTransaksi = useMemo(
    () => state.transaksiKasList.filter((t) => t.kelasId === activeKelas.id),
    [state.transaksiKasList, activeKelas.id]
  );
  const kelasAbsensi = useMemo(
    () => state.absensiList.filter((a) => a.kelasId === activeKelas.id),
    [state.absensiList, activeKelas.id]
  );

  const studentCountByKelas = useMemo(() => {
    const counts: Record<string, number> = {};
    state.siswaList.forEach((s) => {
      if (s.status === 'Aktif') {
        counts[s.kelasId] = (counts[s.kelasId] ?? 0) + 1;
      }
    });
    return counts;
  }, [state.siswaList]);

  // Handlers: Kelas & Mapel
  const handleSelectKelas = (kelasId: string) => {
    setState((prev) => ({ ...prev, activeKelasId: kelasId }));
  };

  const handleSaveKelas = (kelas: Kelas, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      activeKelasId: isNew ? kelas.id : prev.activeKelasId,
      kelasList: isNew
        ? [...prev.kelasList, kelas]
        : prev.kelasList.map((k) => (k.id === kelas.id ? kelas : k)),
    }));
    notify(isNew ? `Kelas ${kelas.namaKelas} berhasil ditambahkan.` : `Data kelas ${kelas.namaKelas} diperbarui.`);
  };

  const handleDeleteKelas = (id: string) => {
    if (session?.role !== 'admin') {
      notify('Akun siswa tidak memiliki izin untuk menghapus data.', 'error');
      return;
    }
    setState((prev) => {
      if (prev.kelasList.length <= 1) return prev;
      const nextKelas = prev.kelasList.filter((k) => k.id !== id);
      return {
        ...prev,
        activeKelasId: prev.activeKelasId === id ? nextKelas[0].id : prev.activeKelasId,
        kelasList: nextKelas,
        mapelList: prev.mapelList.filter((m) => m.kelasId !== id),
        siswaList: prev.siswaList.filter((s) => s.kelasId !== id),
        nilaiList: prev.nilaiList.filter((n) => n.kelasId !== id),
        pembayaranKasList: prev.pembayaranKasList.filter((p) => p.kelasId !== id),
        transaksiKasList: prev.transaksiKasList.filter((t) => t.kelasId !== id),
        absensiList: prev.absensiList.filter((a) => a.kelasId !== id),
      };
    });
    notify('Kelas berhasil dihapus.');
  };

  // Handlers: Siswa & Nilai
  const handleSaveSiswa = (siswa: Siswa, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      siswaList: isNew
        ? [...prev.siswaList, siswa]
        : prev.siswaList.map((s) => (s.id === siswa.id ? siswa : s)),
    }));
    notify(isNew ? `Siswa ${siswa.nama} berhasil ditambahkan.` : `Data siswa ${siswa.nama} diperbarui.`);
  };

  const handleImportSiswa = (rows: ParsedSiswaRow[], updateExisting: boolean) => {
    const nextList = [...state.siswaList];
    const nowIso = new Date().toISOString();
    let addedCount = 0;
    let updatedCount = 0;

    rows.forEach((row) => {
      const nisKey = row.nis.trim().toLowerCase();
      const existingIdx = nextList.findIndex(
        (s) => s.kelasId === activeKelas.id && s.nis.trim().toLowerCase() === nisKey
      );
      if (existingIdx !== -1) {
        if (updateExisting) {
          const cur = nextList[existingIdx];
          nextList[existingIdx] = {
            ...cur,
            nisn: row.nisn || cur.nisn,
            nama: row.nama,
            jenisKelamin: row.jenisKelamin,
            tempatLahir: row.tempatLahir || cur.tempatLahir,
            tanggalLahir: row.tanggalLahir || cur.tanggalLahir,
            namaOrtu: row.namaOrtu || cur.namaOrtu,
            noHpOrtu: row.noHpOrtu || cur.noHpOrtu,
            jabatanKelas: row.jabatanKelas || cur.jabatanKelas,
            alamat: row.alamat || cur.alamat,
            status: row.status,
          };
          updatedCount += 1;
        }
      } else {
        nextList.push({
          id: generateId('sis'),
          kelasId: activeKelas.id,
          nis: row.nis,
          nisn: row.nisn,
          nama: row.nama,
          jenisKelamin: row.jenisKelamin,
          tempatLahir: row.tempatLahir,
          tanggalLahir: row.tanggalLahir,
          namaOrtu: row.namaOrtu,
          noHpOrtu: row.noHpOrtu,
          jabatanKelas: row.jabatanKelas || 'Anggota',
          alamat: row.alamat,
          status: row.status,
          createdAt: nowIso,
        });
        addedCount += 1;
      }
    });

    setState((prev) => ({ ...prev, siswaList: nextList }));

    const parts: string[] = [];
    if (addedCount > 0) parts.push(`${addedCount} siswa ditambahkan`);
    if (updatedCount > 0) parts.push(`${updatedCount} siswa diperbarui`);
    notify(
      parts.length > 0
        ? `Impor Excel berhasil: ${parts.join(', ')}.`
        : 'Tidak ada data siswa baru yang diimpor.'
    );
  };

  const handleDeleteSiswa = (id: string) => {
    if (session?.role !== 'admin') {
      notify('Akun siswa tidak memiliki izin untuk menghapus data.', 'error');
      return;
    }
    setState((prev) => ({
      ...prev,
      siswaList: prev.siswaList.filter((s) => s.id !== id),
      nilaiList: prev.nilaiList.filter((n) => n.siswaId !== id),
      pembayaranKasList: prev.pembayaranKasList.filter((p) => p.siswaId !== id),
      absensiList: prev.absensiList.filter((a) => a.siswaId !== id),
    }));
    notify('Data siswa dihapus.');
  };

  // Handlers: Khas Kelas
  const handleSavePembayaran = (payment: PembayaranKas) => {
    setState((prev) => {
      const idx = prev.pembayaranKasList.findIndex(
        (p) => p.siswaId === payment.siswaId && p.bulan === payment.bulan
      );
      if (idx === -1) {
        return { ...prev, pembayaranKasList: [...prev.pembayaranKasList, payment] };
      }
      const next = [...prev.pembayaranKasList];
      next[idx] = payment;
      return { ...prev, pembayaranKasList: next };
    });
    notify('Pembayaran kas siswa tersimpan.');
  };

  const handleDeletePembayaran = (id: string) => {
    if (session?.role !== 'admin') {
      notify('Akun siswa tidak memiliki izin untuk menghapus data.', 'error');
      return;
    }
    setState((prev) => ({
      ...prev,
      pembayaranKasList: prev.pembayaranKasList.filter((p) => p.id !== id),
    }));
    notify('Catatan pembayaran dihapus.');
  };

  const handleSaveTransaksi = (trx: TransaksiKas, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      transaksiKasList: isNew
        ? [...prev.transaksiKasList, trx]
        : prev.transaksiKasList.map((t) => (t.id === trx.id ? trx : t)),
    }));
    notify(isNew ? `Transaksi ${trx.tipe.toLowerCase()} dicatat.` : 'Transaksi kas diperbarui.');
  };

  const handleDeleteTransaksi = (id: string) => {
    if (session?.role !== 'admin') {
      notify('Akun siswa tidak memiliki izin untuk menghapus data.', 'error');
      return;
    }
    setState((prev) => ({
      ...prev,
      transaksiKasList: prev.transaksiKasList.filter((t) => t.id !== id),
    }));
    notify('Transaksi kas dihapus.');
  };

  const handleClearPembayaranBulan = (bulan: string) => {
    if (session?.role !== 'admin') {
      notify('Akun siswa tidak memiliki izin untuk menghapus data.', 'error');
      return;
    }
    setState((prev) => ({
      ...prev,
      pembayaranKasList: prev.pembayaranKasList.filter(
        (p) => !(p.kelasId === activeKelas.id && p.bulan === bulan)
      ),
      transaksiKasList: prev.transaksiKasList.filter(
        (t) =>
          !(
            t.kelasId === activeKelas.id &&
            t.bulan === bulan &&
            t.tipe === 'Pemasukan' &&
            t.kategori === 'Kelas'
          )
      ),
    }));
    notify('Semua pembayaran iuran kelas pada bulan terpilih telah dihapus.');
  };

  const handleClearTransaksiBulan = (bulan: string) => {
    if (session?.role !== 'admin') {
      notify('Akun siswa tidak memiliki izin untuk menghapus data.', 'error');
      return;
    }
    setState((prev) => ({
      ...prev,
      transaksiKasList: prev.transaksiKasList.filter(
        (t) => !(t.kelasId === activeKelas.id && t.bulan === bulan)
      ),
    }));
    notify('Semua transaksi arus kas pada bulan terpilih telah dihapus.');
  };

  const handleClearAllKasBulan = (bulan: string) => {
    if (session?.role !== 'admin') {
      notify('Akun siswa tidak memiliki izin untuk menghapus data.', 'error');
      return;
    }
    setState((prev) => ({
      ...prev,
      pembayaranKasList: prev.pembayaranKasList.filter(
        (p) => !(p.kelasId === activeKelas.id && p.bulan === bulan)
      ),
      transaksiKasList: prev.transaksiKasList.filter(
        (t) => !(t.kelasId === activeKelas.id && t.bulan === bulan)
      ),
    }));
    notify('Semua data kas pada bulan terpilih telah dihapus.');
  };

  // Handlers: Absensi
  const handleSaveAbsensi = (record: AbsensiRecord, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      absensiList: isNew
        ? [record, ...prev.absensiList]
        : prev.absensiList.map((a) => (a.id === record.id ? record : a)),
    }));
    notify(isNew ? `Catatan ${record.status} berhasil disimpan.` : 'Catatan absensi diperbarui.');
  };

  const handleDeleteAbsensi = (id: string) => {
    if (session?.role !== 'admin') {
      notify('Akun siswa tidak memiliki izin untuk menghapus data.', 'error');
      return;
    }
    setState((prev) => ({
      ...prev,
      absensiList: prev.absensiList.filter((a) => a.id !== id),
    }));
    notify('Catatan absensi dihapus.');
  };

  const previewStudent = previewRecord
    ? state.siswaList.find((s) => s.id === previewRecord.siswaId)
    : undefined;

  const handleCustomBgChanged = (url: string | null) => {
    setCustomBgUrl((prev) => {
      if (prev && prev !== url) URL.revokeObjectURL(prev);
      return url;
    });
  };

  const handleCustomSidebarBgChanged = (url: string | null) => {
    setCustomSidebarBgUrl((prev) => {
      if (prev && prev !== url) URL.revokeObjectURL(prev);
      return url;
    });
  };

  const handleSchoolLogoChanged = (url: string | null) => {
    setSchoolLogoUrl((prev) => {
      if (prev && prev !== url) URL.revokeObjectURL(prev);
      return url;
    });
  };

  const handleWebsiteLogoChanged = (url: string | null) => {
    setWebsiteLogoUrl((prev) => {
      if (prev && prev !== url) URL.revokeObjectURL(prev);
      return url;
    });
  };

  const handleSaveAppearance = (next: AppearanceSettings) => {
    setAppearance(next);
    setPreviewAppearance(null);
    if (
      activeMenu !== 'seting-tampilan' &&
      activeMenu !== 'backup-restore' &&
      activeMenu !== 'administrator' &&
      next.visibleMenus[activeMenu] === false
    ) {
      setActiveMenu('seting-tampilan');
    }
    notify('Pengaturan tampilan berhasil disimpan.');
  };

  const handleCancelAppearance = () => {
    setPreviewAppearance(null);
    notify('Perubahan tampilan dibatalkan.');
  };

  const handleResetAppearance = async () => {
    await deleteDocumentBlob(CUSTOM_BG_BLOB_ID).catch(() => {});
    await deleteDocumentBlob(CUSTOM_SIDEBAR_BG_BLOB_ID).catch(() => {});
    handleCustomBgChanged(null);
    handleCustomSidebarBgChanged(null);
    setPreviewAppearance(null);
    setAppearance({ ...DEFAULT_APPEARANCE });
    notify('Tampilan dikembalikan ke pengaturan default.');
  };

  const handleLogout = useCallback(() => {
    setSession(null);
    setPreviewAppearance(null);
    setPreviewRecord(null);
    setChangePasswordOpen(false);
    setMobileMenuOpen(false);
    setActiveMenu('dashboard');
  }, []);

  const handleLoginSuccess = useCallback(
    (nextSession: AuthSession) => {
      setSession(nextSession);
      setActiveMenu('dashboard');
      notify(`Selamat datang, ${nextSession.displayName}.`);
    },
    [notify]
  );

  // Logged-out view: Login Page for Admin & Siswa
  if (!session) {
    return (
      <>
        <LoginPage
          kelasList={state.kelasList}
          siswaList={state.siswaList}
          appearance={activeAppearance}
          customBgUrl={customBgUrl}
          schoolLogoUrl={schoolLogoUrl}
          websiteLogoUrl={websiteLogoUrl}
          onLoginSuccess={handleLoginSuccess}
        />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  const isAdmin = session.role === 'admin';
  const canDelete = isAdmin;
  const effectiveActiveMenu: MenuKey =
    !isAdmin &&
    (activeMenu === 'administrator' ||
      activeMenu === 'seting-tampilan' ||
      activeMenu === 'backup-restore')
      ? 'dashboard'
      : activeMenu;

  const activeMenuStyle =
    effectiveActiveMenu !== 'seting-tampilan' &&
    effectiveActiveMenu !== 'backup-restore' &&
    effectiveActiveMenu !== 'administrator'
      ? activeAppearance.menuStyles?.[effectiveActiveMenu]
      : undefined;
  const activeMenuTitle =
    activeMenuStyle?.label?.trim() || MENU_TITLES[effectiveActiveMenu];

  return (
    <div className="min-h-screen flex text-[#0F172A] relative isolate">
      {/* Live Customizable Background Layer */}
      <div
        className="app-bg-layer no-print"
        aria-hidden="true"
        style={
          activeMenuStyle?.useCustomBg
            ? {
                backgroundColor: activeMenuStyle.bgColor,
                backgroundImage: 'none',
              }
            : undefined
        }
      >
        {!activeMenuStyle?.useCustomBg && activeAppearance.bgType === 'image' && customBgUrl && (
          <>
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: `url("${customBgUrl}")`,
                backgroundSize:
                  activeAppearance.bgImageFit === 'contain'
                    ? 'contain'
                    : activeAppearance.bgImageFit === 'tile'
                      ? '240px auto'
                      : 'cover',
                backgroundPosition:
                  activeAppearance.bgImageFit === 'tile' ? 'top left' : 'center',
                backgroundRepeat:
                  activeAppearance.bgImageFit === 'tile' ? 'repeat' : 'no-repeat',
                filter:
                  activeAppearance.bgBlur > 0
                    ? `blur(${activeAppearance.bgBlur}px)`
                    : undefined,
                transform:
                  activeAppearance.bgBlur > 0 ? 'scale(1.06)' : undefined,
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                backgroundColor: activeAppearance.bgBaseColor,
                opacity: activeAppearance.bgOverlayOpacity / 100,
              }}
            />
          </>
        )}
      </div>

      <Sidebar
        activeMenu={effectiveActiveMenu}
        onSelectMenu={handleSelectMenu}
        kelasList={state.kelasList}
        activeKelas={activeKelas}
        onSelectKelas={handleSelectKelas}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        visibleMenus={activeAppearance.visibleMenus}
        appearance={activeAppearance}
        customBgUrl={customBgUrl}
        customSidebarBgUrl={customSidebarBgUrl}
        schoolLogoUrl={schoolLogoUrl}
        websiteLogoUrl={websiteLogoUrl}
        userRole={session.role}
        accountName={session.displayName}
        onOpenChangePassword={() => setChangePasswordOpen(true)}
        onLogout={handleLogout}
      />

      <div className="flex-1 min-w-0 flex flex-col relative z-10">
        {/* Clean Frosted Colorful Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/85 backdrop-blur-md border-b border-[#E2E8F0]/90 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div
            aria-hidden="true"
            className="app-ambient-bar absolute inset-x-0 top-0 h-[3px]"
          />
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden btn-icon p-2 -ml-2 text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 rounded-lg shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="text-sm font-medium hidden sm:inline whitespace-nowrap"
                style={{
                  color: activeMenuStyle?.accentFrom || activeAppearance.primaryColor,
                }}
              >
                {activeKelas.namaKelas}
              </span>
              <span className="text-[#CBD5E1] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="text-base sm:text-lg font-bold text-[#0F172A] tracking-tight truncate">
                {activeMenuTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <p className="text-xs font-medium text-[#475569] hidden md:block whitespace-nowrap shrink-0">
              Semester {activeKelas.semester} · TA {activeKelas.tahunAjaran}
            </p>
            <button
              type="button"
              onClick={handleLogout}
              className="btn-danger inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <div
            key={activeMenu}
            className="view-enter space-y-5"
            data-menu-card-style={
              activeMenuStyle && activeMenuStyle.cardStyle !== 'global'
                ? activeMenuStyle.cardStyle
                : undefined
            }
          >
            {activeMenuStyle?.showHeaderBanner && (
              <div
                className="rounded-2xl p-5 sm:p-6 text-white shadow-sm no-print"
                style={{
                  backgroundImage: `linear-gradient(120deg, ${activeMenuStyle.accentFrom}, ${activeMenuStyle.accentTo})`,
                }}
              >
                <p className="text-xs font-medium text-white/80">
                  Kelas {activeKelas.namaKelas} · Semester {activeKelas.semester}
                </p>
                <h2 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight">
                  {activeMenuTitle}
                </h2>
                {activeMenuStyle.subtitle && (
                  <p className="mt-1 text-sm text-white/85 max-w-2xl">
                    {activeMenuStyle.subtitle}
                  </p>
                )}
              </div>
            )}
            {effectiveActiveMenu === 'dashboard' && (
              <DashboardView
                kelas={activeKelas}
                siswaList={kelasSiswa}
                mapelList={kelasMapel}
                nilaiList={kelasNilai}
                pembayaranKasList={kelasPembayaran}
                transaksiKasList={kelasTransaksi}
                absensiList={kelasAbsensi}
                onNavigate={handleSelectMenu}
                onPreviewDocument={setPreviewRecord}
                appearance={activeAppearance}
              />
            )}

            {effectiveActiveMenu === 'data-kelas' && (
              <DataKelasView
                kelasList={state.kelasList}
                activeKelasId={activeKelas.id}
                studentCountByKelas={studentCountByKelas}
                onSelectKelas={handleSelectKelas}
                onSaveKelas={handleSaveKelas}
                onDeleteKelas={handleDeleteKelas}
                canDelete={canDelete}
              />
            )}

            {effectiveActiveMenu === 'data-siswa' && (
              <DataSiswaView
                kelas={activeKelas}
                siswaList={kelasSiswa}
                onSaveSiswa={handleSaveSiswa}
                onImportSiswa={handleImportSiswa}
                onDeleteSiswa={handleDeleteSiswa}
                onNotify={notify}
                appearance={activeAppearance}
                canDelete={canDelete}
              />
            )}

            {effectiveActiveMenu === 'khas-kelas' && (
              <KhasKelasView
                kelas={activeKelas}
                siswaList={kelasSiswa}
                pembayaranKasList={kelasPembayaran}
                transaksiKasList={kelasTransaksi}
                onSavePembayaran={handleSavePembayaran}
                onDeletePembayaran={handleDeletePembayaran}
                onSaveTransaksi={handleSaveTransaksi}
                onDeleteTransaksi={handleDeleteTransaksi}
                onClearPembayaranBulan={handleClearPembayaranBulan}
                onClearTransaksiBulan={handleClearTransaksiBulan}
                onClearAllKasBulan={handleClearAllKasBulan}
                appearance={activeAppearance}
                canDelete={canDelete}
              />
            )}

            {effectiveActiveMenu === 'absensi' && (
              <AbsensiView
                kelas={activeKelas}
                siswaList={kelasSiswa}
                absensiList={kelasAbsensi}
                onSaveAbsensi={handleSaveAbsensi}
                onDeleteAbsensi={handleDeleteAbsensi}
                onPreviewDocument={setPreviewRecord}
                onNotify={notify}
                appearance={activeAppearance}
                canDelete={canDelete}
              />
            )}

            {isAdmin && effectiveActiveMenu === 'administrator' && (
              <AdministratorView
                adminUsername={session.username || 'admin'}
                kelasList={state.kelasList}
                siswaList={state.siswaList}
                schoolLogoUrl={schoolLogoUrl}
                websiteLogoUrl={websiteLogoUrl}
                onSchoolLogoChanged={handleSchoolLogoChanged}
                onWebsiteLogoChanged={handleWebsiteLogoChanged}
                onOpenChangePassword={() => setChangePasswordOpen(true)}
                onNotify={notify}
              />
            )}

            {isAdmin && effectiveActiveMenu === 'backup-restore' && (
              <BackupRestoreView
                state={state}
                appearance={activeAppearance}
                onRestoreState={(nextState) => setState(nextState)}
                onRestoreAppearance={(nextAppearance) => {
                  setPreviewAppearance(null);
                  setAppearance(nextAppearance);
                }}
                onNotify={notify}
              />
            )}

            {isAdmin && effectiveActiveMenu === 'seting-tampilan' && (
              <SetingTampilanView
                settings={appearance}
                customBgPreviewUrl={customBgUrl}
                customSidebarBgPreviewUrl={customSidebarBgUrl}
                onPreview={setPreviewAppearance}
                onSave={handleSaveAppearance}
                onCancel={handleCancelAppearance}
                onReset={handleResetAppearance}
                onCustomBgChanged={handleCustomBgChanged}
                onCustomSidebarBgChanged={handleCustomSidebarBgChanged}
                onNotify={notify}
              />
            )}
          </div>
        </main>
      </div>

      {/* Document Preview Modal */}
      <DocumentPreviewModal
        open={Boolean(previewRecord)}
        onClose={() => setPreviewRecord(null)}
        meta={previewRecord?.buktiDokumen ?? null}
        studentName={previewStudent?.nama}
        dateIso={previewRecord?.tanggal}
      />

      <ChangePasswordModal
        open={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
        accountLabel={
          isAdmin
            ? `Akun Admin · ${session.username || 'wali kelas'}`
            : `Akun Siswa · NIS ${session.username || ''}`
        }
        onSubmit={(cur, next) =>
          isAdmin
            ? changeAdminPassword(cur, next)
            : changeStudentPassword(session.siswaId || '', cur, next)
        }
        onSuccess={() =>
          notify(
            isAdmin
              ? 'Password admin berhasil diperbarui.'
              : 'Password akun siswa berhasil diperbarui.'
          )
        }
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
