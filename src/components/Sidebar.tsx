import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  School,
  Users,
  Wallet,
  ClipboardX,
  ShieldCheck,
  DatabaseBackup,
  Palette,
  X,
  ChevronDown,
  LogOut,
  KeyRound,
} from 'lucide-react';
import { AppearanceSettings, Kelas, MenuKey, VisibleMenusConfig } from '../types/models';
import { UserRole } from '../lib/auth';
import { hexToRgba } from '../lib/appearance';

interface SidebarProps {
  activeMenu: MenuKey;
  onSelectMenu: (menu: MenuKey) => void;
  kelasList: Kelas[];
  activeKelas: Kelas;
  onSelectKelas: (kelasId: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  visibleMenus?: VisibleMenusConfig;
  appearance?: AppearanceSettings;
  customBgUrl?: string | null;
  customSidebarBgUrl?: string | null;
  schoolLogoUrl?: string | null;
  websiteLogoUrl?: string | null;
  userRole?: UserRole;
  accountName?: string;
  onOpenChangePassword?: () => void;
  onLogout?: () => void;
}

const MENU_ITEMS: Array<{
  key: MenuKey;
  label: string;
  icon: typeof LayoutDashboard;
  activeClass: string;
  iconActiveBg: string;
}> = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    activeClass:
      'bg-gradient-to-r from-[#14B8A6] to-[#0D9488] text-white shadow-md shadow-[#0D9488]/30',
    iconActiveBg: 'text-white',
  },
  {
    key: 'data-kelas',
    label: 'Data Kelas',
    icon: School,
    activeClass:
      'bg-gradient-to-r from-[#3B82F6] to-[#2563EB] text-white shadow-md shadow-[#2563EB]/30',
    iconActiveBg: 'text-white',
  },
  {
    key: 'data-siswa',
    label: 'Data Siswa',
    icon: Users,
    activeClass:
      'bg-gradient-to-r from-[#06B6D4] to-[#0891B2] text-white shadow-md shadow-[#0891B2]/30',
    iconActiveBg: 'text-white',
  },
  {
    key: 'khas-kelas',
    label: 'Khas Kelas',
    icon: Wallet,
    activeClass:
      'bg-gradient-to-r from-[#10B981] to-[#059669] text-white shadow-md shadow-[#059669]/30',
    iconActiveBg: 'text-white',
  },
  {
    key: 'absensi',
    label: 'Absensi',
    icon: ClipboardX,
    activeClass:
      'bg-gradient-to-r from-[#F59E0B] to-[#D97706] text-white shadow-md shadow-[#D97706]/30',
    iconActiveBg: 'text-white',
  },
];

const ADMIN_MENU_ITEMS: Array<{
  key: 'administrator' | 'seting-tampilan' | 'backup-restore';
  label: string;
  icon: typeof ShieldCheck;
  activeClass: string;
  iconActiveBg: string;
}> = [
  {
    key: 'administrator',
    label: 'Kelola Akun',
    icon: ShieldCheck,
    activeClass:
      'bg-gradient-to-r from-[#10B981] to-[#059669] text-white shadow-md shadow-[#059669]/30',
    iconActiveBg: 'text-white',
  },
  {
    key: 'seting-tampilan',
    label: 'Seting Tampilan',
    icon: Palette,
    activeClass:
      'bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/30',
    iconActiveBg: 'text-white',
  },
  {
    key: 'backup-restore',
    label: 'Backup & Restore',
    icon: DatabaseBackup,
    activeClass:
      'bg-gradient-to-r from-[#0EA5E9] to-[#0284C7] text-white shadow-md shadow-[#0284C7]/30',
    iconActiveBg: 'text-white',
  },
];

export function Sidebar({
  activeMenu,
  onSelectMenu,
  kelasList,
  activeKelas,
  onSelectKelas,
  mobileOpen,
  onCloseMobile,
  visibleMenus,
  appearance,
  customBgUrl,
  customSidebarBgUrl,
  schoolLogoUrl,
  websiteLogoUrl,
  userRole = 'admin',
  accountName,
  onOpenChangePassword,
  onLogout,
}: SidebarProps) {
  const isAdminMenuActive =
    activeMenu === 'administrator' ||
    activeMenu === 'seting-tampilan' ||
    activeMenu === 'backup-restore';
  const [adminGroupOpen, setAdminGroupOpen] = useState(true);

  useEffect(() => {
    if (isAdminMenuActive) {
      setAdminGroupOpen(true);
    }
  }, [isAdminMenuActive]);
  const sidebarBgType = appearance?.sidebarBgType ?? 'gradient';
  const sidebarBgHex = appearance?.sidebarBg ?? '#0f2928';
  const sidebarImgUrl =
    sidebarBgType === 'image'
      ? customSidebarBgUrl || null
      : appearance?.bgType === 'image' &&
          customBgUrl &&
          appearance.bgApplyToSidebar !== false
        ? customBgUrl
        : null;
  const showBgImage = Boolean(sidebarImgUrl);
  const bgFit =
    sidebarBgType === 'image'
      ? (appearance?.sidebarBgImageFit ?? 'cover')
      : (appearance?.bgImageFit ?? 'cover');
  const bgBlur =
    sidebarBgType === 'image'
      ? (appearance?.sidebarBgBlur ?? 0)
      : (appearance?.bgBlur ?? 0);
  const sidebarOverlayAlpha =
    sidebarBgType === 'image'
      ? (appearance?.sidebarBgOverlayOpacity ?? 55) / 100
      : Math.max(0.4, Math.min(0.88, 0.45 + ((appearance?.bgOverlayOpacity ?? 35) / 100) * 0.45));

  const menuItems = MENU_ITEMS.filter(
    (item) =>
      item.key === 'seting-tampilan' ||
      item.key === 'backup-restore' ||
      item.key === 'administrator' ||
      !visibleMenus ||
      visibleMenus[item.key] !== false
  );
  const teacherInitials =
    (activeKelas.namaWaliKelas || 'WK')
      .split(/\s+/)
      .filter((p) => !p.includes('.'))
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'WK';

  const content = (
    <div
      className={`${
        sidebarBgType === 'solid' ? '' : 'sidebar-surface'
      } relative overflow-hidden flex flex-col h-full text-white border-r border-white/10`}
      style={
        sidebarBgType === 'solid' ? { backgroundColor: sidebarBgHex } : undefined
      }
    >
      {/* Independent Sidebar Pattern Overlay (dots / grid) */}
      {(sidebarBgType === 'dots' || sidebarBgType === 'grid') && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              sidebarBgType === 'dots'
                ? 'radial-gradient(rgba(255,255,255,0.18) 1.5px, transparent 1.5px)'
                : 'linear-gradient(to right, rgba(255,255,255,0.10) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.10) 1px, transparent 1px)',
            backgroundSize: sidebarBgType === 'dots' ? '18px 18px' : '26px 26px',
          }}
        />
      )}

      {/* Independent Sidebar Image Background */}
      {showBgImage && sidebarImgUrl && (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: `url("${sidebarImgUrl}")`,
              backgroundSize:
                bgFit === 'contain' ? 'contain' : bgFit === 'tile' ? '180px auto' : 'cover',
              backgroundPosition: bgFit === 'tile' ? 'top left' : 'center',
              backgroundRepeat: bgFit === 'tile' ? 'repeat' : 'no-repeat',
              filter: bgBlur > 0 ? `blur(${bgBlur}px)` : undefined,
              transform: bgBlur > 0 ? 'scale(1.06)' : undefined,
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: `linear-gradient(180deg, ${hexToRgba(
                sidebarBgHex,
                sidebarOverlayAlpha
              )} 0%, ${hexToRgba(sidebarBgHex, Math.min(0.95, sidebarOverlayAlpha + 0.08))} 100%)`,
            }}
          />
        </>
      )}

      {/* Brand Wordmark */}
      <div className="relative z-10 flex items-center justify-between h-16 px-5 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          {websiteLogoUrl ? (
            <div className="w-8 h-8 rounded-lg bg-white/95 p-0.5 flex items-center justify-center shadow-sm shrink-0 overflow-hidden">
              <img
                src={websiteLogoUrl}
                alt="Logo website"
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-display font-bold text-sm shadow-sm shrink-0"
              style={{
                backgroundImage:
                  'linear-gradient(135deg, var(--accent-primary-light), var(--accent-secondary))',
              }}
            >
              W
            </div>
          )}
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            WaliKu
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu"
          className="lg:hidden btn-icon min-w-[44px] min-h-[44px] flex items-center justify-center p-2 -mr-2 text-white/70 hover:text-white hover:bg-white/10 rounded-xl"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Active Class Switcher */}
      <div className="relative z-10 px-4 pt-4 pb-2 shrink-0">
        <label
          htmlFor="kelas-switcher"
          className="block text-xs font-medium text-[#99F6E4]/80 mb-1.5 px-1"
        >
          Kelas aktif
        </label>
        <div className="relative">
          <select
            id="kelas-switcher"
            value={activeKelas.id}
            onChange={(e) => onSelectKelas(e.target.value)}
            className="w-full appearance-none bg-white/10 border border-white/15 rounded-lg pl-3 pr-9 py-2 text-sm font-medium text-white hover:bg-white/15 hover:border-white/25 transition-colors"
          >
            {kelasList.map((k) => (
              <option key={k.id} value={k.id} className="text-[#0F172A] bg-white">
                {k.namaKelas} · {k.semester}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[#99F6E4] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
        </div>
        <p className="mt-1.5 px-1 text-xs text-white/60 truncate">
          TA {activeKelas.tahunAjaran} · {activeKelas.jurusan}
        </p>
      </div>

      {/* Primary Navigation */}
      <nav className="relative z-10 flex-1 px-3 py-3 space-y-1 overflow-y-auto no-scrollbar" aria-label="Menu utama">
        {menuItems.map(({ key, label, icon: Icon, activeClass, iconActiveBg }) => {
          const isActive = activeMenu === key;
          const customStyle =
            key !== 'seting-tampilan' &&
            key !== 'backup-restore' &&
            key !== 'administrator'
              ? appearance?.menuStyles?.[key]
              : undefined;
          const displayLabel = customStyle?.label?.trim() || label;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                onSelectMenu(key);
                onCloseMobile();
              }}
              aria-current={isActive ? 'page' : undefined}
              style={
                isActive && customStyle
                  ? {
                      backgroundImage: `linear-gradient(90deg, ${customStyle.accentFrom}, ${customStyle.accentTo})`,
                      boxShadow: `0 6px 16px -6px ${hexToRgba(customStyle.accentTo, 0.55)}`,
                    }
                  : undefined
              }
              className={`nav-item group w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 ${
                isActive
                  ? customStyle
                    ? 'text-white shadow-md'
                    : activeClass
                  : 'text-white/75 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-110 ${
                  isActive ? iconActiveBg : 'text-[#99F6E4]/80 group-hover:text-white'
                }`}
              />
              <span className="truncate">{displayLabel}</span>
            </button>
          );
        })}

        {/* Admin-Only Administrator Group */}
        {userRole === 'admin' && (
          <div className="pt-3 mt-3 border-t border-white/10 space-y-1">
            <button
              type="button"
              onClick={() => setAdminGroupOpen((prev) => !prev)}
              aria-expanded={adminGroupOpen}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold uppercase tracking-wider text-[#99F6E4]/85 hover:text-white hover:bg-white/10 transition-colors"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Administrator</span>
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                  adminGroupOpen ? 'rotate-0' : '-rotate-90'
                }`}
              />
            </button>

            {adminGroupOpen && (
              <div className="space-y-1 pl-2">
                {ADMIN_MENU_ITEMS.map(({ key, label, icon: Icon, activeClass, iconActiveBg }) => {
                  const isActive = activeMenu === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        onSelectMenu(key);
                        onCloseMobile();
                      }}
                      aria-current={isActive ? 'page' : undefined}
                      className={`nav-item group w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 ${
                        isActive
                          ? activeClass
                          : 'text-white/75 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-110 ${
                          isActive ? iconActiveBg : 'text-[#99F6E4]/80 group-hover:text-white'
                        }`}
                      />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </nav>

      {/* Quiet User Footer */}
      <div className="relative z-10 p-4 border-t border-white/10 shrink-0 bg-black/15 space-y-3">
        <div className="flex items-center gap-3">
          {schoolLogoUrl ? (
            <div className="w-9 h-9 rounded-lg bg-white/95 p-0.5 flex items-center justify-center shadow-sm shrink-0 overflow-hidden">
              <img
                src={schoolLogoUrl}
                alt="Logo sekolah"
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#F59E0B] to-[#EA580C] text-white flex items-center justify-center text-xs font-bold shadow-sm shrink-0">
              {userRole === 'siswa'
                ? (accountName || 'SW')
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((p) => p[0]?.toUpperCase() ?? '')
                    .join('') || 'SW'
                : teacherInitials}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">
              {userRole === 'siswa'
                ? accountName || 'Siswa'
                : activeKelas.namaWaliKelas || 'Wali Kelas'}
            </p>
            <p className="text-xs text-white/60 truncate">
              {userRole === 'siswa'
                ? 'Akun Siswa · Tanpa Hapus'
                : activeKelas.namaSekolah || 'Sekolah'}
            </p>
          </div>
        </div>
        {(onOpenChangePassword || onLogout) && (
          <div className="flex items-center gap-1.5 pt-2 border-t border-white/10">
            {onOpenChangePassword && (
              <button
                type="button"
                onClick={onOpenChangePassword}
                className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold text-white/85 bg-white/10 hover:bg-white/18 hover:text-white whitespace-nowrap"
              >
                <KeyRound className="w-3.5 h-3.5 shrink-0" />
                Password
              </button>
            )}
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold text-[#FECACA] bg-[#E11D48]/20 hover:bg-[#E11D48]/35 hover:text-white whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                Keluar
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[252px] shrink-0 h-screen sticky top-0 z-20 no-print">
        {content}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="backdrop-enter absolute inset-0 bg-[#0F172A]/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="modal-enter relative z-10 w-[272px] max-w-[85vw] h-full shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
