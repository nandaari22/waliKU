import { useState } from 'react';
import {
  LayoutDashboard,
  School,
  Users,
  Wallet,
  ClipboardX,
  Eye,
  EyeOff,
  RotateCcw,
  Plus,
  Search,
  Paperclip,
  Pencil,
  Trash2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import {
  AppearanceSettings,
  AttendanceChartType,
  CardStyle,
  CashChartType,
  CustomizableMenuKey,
  MenuCustomStyle,
  VisibleMenusConfig,
} from '../types/models';
import {
  BG_BASE_SWATCHES,
  DEFAULT_MENU_STYLES,
  getBarRadius,
  hexToRgba,
} from '../lib/appearance';

interface SubMenuCustomizerProps {
  draft: AppearanceSettings;
  customBgPreviewUrl: string | null;
  customSidebarBgPreviewUrl: string | null;
  onUpdateDraft: (next: AppearanceSettings) => void;
  onToggleMenu: (key: keyof VisibleMenusConfig) => void;
  onNotify: (text: string, tone?: 'success' | 'error') => void;
}

const MENU_META: Array<{
  key: CustomizableMenuKey;
  defaultLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  { key: 'dashboard', defaultLabel: 'Dashboard', icon: LayoutDashboard },
  { key: 'data-kelas', defaultLabel: 'Data Kelas', icon: School },
  { key: 'data-siswa', defaultLabel: 'Data Siswa', icon: Users },
  { key: 'khas-kelas', defaultLabel: 'Khas Kelas', icon: Wallet },
  { key: 'absensi', defaultLabel: 'Absensi', icon: ClipboardX },
];

const ACCENT_PRESETS: Array<[string, string, string]> = [
  ['Teal', '#14b8a6', '#0d9488'],
  ['Biru', '#3b82f6', '#2563eb'],
  ['Cyan', '#06b6d4', '#0891b2'],
  ['Emerald', '#10b981', '#059669'],
  ['Amber', '#f59e0b', '#d97706'],
  ['Ungu', '#8b5cf6', '#7c3aed'],
  ['Rose', '#f43f5e', '#e11d48'],
];

const PREVIEW_CHART_DATA = [
  { label: 'Sep', Sakit: 2, Izin: 1, Alpha: 0, Saldo: 420 },
  { label: 'Okt', Sakit: 3, Izin: 2, Alpha: 1, Saldo: 580 },
  { label: 'Nov', Sakit: 1, Izin: 2, Alpha: 0, Saldo: 740 },
  { label: 'Des', Sakit: 2, Izin: 1, Alpha: 1, Saldo: 910 },
];

export function SubMenuCustomizer({
  draft,
  customBgPreviewUrl,
  customSidebarBgPreviewUrl,
  onUpdateDraft,
  onToggleMenu,
  onNotify,
}: SubMenuCustomizerProps) {
  const [selectedMenu, setSelectedMenu] = useState<CustomizableMenuKey>('dashboard');
  const [previewKasTab, setPreviewKasTab] = useState<'iuran' | 'arus-kas'>('iuran');

  const style = draft.menuStyles[selectedMenu];
  const isVisible = draft.visibleMenus[selectedMenu];
  const displayLabel = style.label.trim() || DEFAULT_MENU_STYLES[selectedMenu].label;
  const barRadius = getBarRadius(draft.barCornerStyle);
  const hBarRadius = getBarRadius(draft.barCornerStyle, true);

  const patchMenuStyle = <K extends keyof MenuCustomStyle>(
    key: K,
    value: MenuCustomStyle[K]
  ) => {
    onUpdateDraft({
      ...draft,
      menuStyles: {
        ...draft.menuStyles,
        [selectedMenu]: {
          ...draft.menuStyles[selectedMenu],
          [key]: value,
        },
      },
    });
  };

  const resetCurrentMenu = () => {
    onUpdateDraft({
      ...draft,
      visibleMenus: {
        ...draft.visibleMenus,
        [selectedMenu]: true,
      },
      menuStyles: {
        ...draft.menuStyles,
        [selectedMenu]: { ...DEFAULT_MENU_STYLES[selectedMenu] },
      },
    });
    onNotify(`Tampilan menu "${DEFAULT_MENU_STYLES[selectedMenu].label}" direset.`);
  };

  const effectiveCardStyle =
    style.cardStyle === 'global' ? draft.cardStyle : style.cardStyle;

  // Mini sidebar appearance matching actual Sidebar.tsx
  const sbType = draft.sidebarBgType;
  const sbImgUrl =
    sbType === 'image'
      ? customSidebarBgPreviewUrl
      : draft.bgType === 'image' && customBgPreviewUrl && draft.bgApplyToSidebar !== false
        ? customBgPreviewUrl
        : null;
  const sbFit = sbType === 'image' ? draft.sidebarBgImageFit : draft.bgImageFit;
  const sbBlur = sbType === 'image' ? draft.sidebarBgBlur : draft.bgBlur;
  const sbAlpha =
    sbType === 'image'
      ? draft.sidebarBgOverlayOpacity / 100
      : Math.max(0.4, Math.min(0.88, 0.45 + (draft.bgOverlayOpacity / 100) * 0.45));

  const siswaCols = draft.visibleColumns.siswa;
  const iuranCols = draft.visibleColumns.iuran;
  const arusCols = draft.visibleColumns.arusKas;
  const absensiCols = draft.visibleColumns.absensi;

  const kpiClass =
    effectiveCardStyle === 'clean'
      ? 'bg-white border border-[#E2E8F0]'
      : effectiveCardStyle === 'bold'
        ? 'bg-white border-[1.5px] border-[#CBD5E1] shadow-md'
        : 'border border-transparent shadow-xs';

  return (
    <div className="view-enter space-y-5">
      {/* Selector Row of All Sub Menu Buttons */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm">
        <div>
          <h3 className="text-base font-semibold text-[#0F172A]">
            Pilih Sub Menu untuk Kustomisasi Penuh
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Klik salah satu tombol sub menu di bawah untuk menampilkan pratinjau penuh sekaligus mengatur nama, warna, background, gaya kartu, dan isinya sendiri
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {MENU_META.map(({ key, defaultLabel, icon: Icon }) => {
            const ms = draft.menuStyles[key];
            const active = selectedMenu === key;
            const visible = draft.visibleMenus[key];
            const label = ms.label.trim() || defaultLabel;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedMenu(key)}
                style={
                  active
                    ? {
                        backgroundImage: `linear-gradient(120deg, ${ms.accentFrom}, ${ms.accentTo})`,
                        boxShadow: `0 6px 16px -6px ${hexToRgba(ms.accentTo, 0.55)}`,
                      }
                    : undefined
                }
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border whitespace-nowrap shrink-0 transition-all ${
                  active
                    ? 'text-white border-transparent'
                    : visible
                      ? 'bg-[#F8FAFC] text-[#334155] border-[#CBD5E1] hover:bg-white hover:border-[#94A3B8]'
                      : 'bg-[#F8FAFC] text-[#94A3B8] border-dashed border-[#CBD5E1]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
                {!visible && <EyeOff className="w-3.5 h-3.5 shrink-0 opacity-80" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Two-column Studio: Controls (Left) + Full Live Preview (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT: Full Customization Panel for Selected Menu */}
        <div className="xl:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 space-y-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h4 className="text-base font-bold text-[#0F172A] truncate">
                Atur {displayLabel}
              </h4>
              <p className="text-xs text-[#64748B] mt-0.5">
                Perubahan langsung tampil di pratinjau kanan
              </p>
            </div>
            <button
              type="button"
              onClick={resetCurrentMenu}
              className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#475569] bg-white border border-[#CBD5E1] hover:bg-[#F8FAFC] rounded-lg whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Menu
            </button>
          </div>

          {/* Visibilitas di Sidebar */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
            <div>
              <p className="text-xs font-semibold text-[#0F172A]">Tampil di Menu Navigasi</p>
              <p className="text-[11px] text-[#64748B]">
                {isVisible ? 'Menu aktif di sidebar' : 'Menu disembunyikan dari sidebar'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onToggleMenu(selectedMenu)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 ${
                isVisible
                  ? 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                  : 'btn-primary border-transparent'
              }`}
            >
              {isVisible ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  Sembunyikan
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  Tampilkan
                </>
              )}
            </button>
          </div>

          {/* Label & Subjudul */}
          <div className="space-y-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#475569]">Nama / Label Menu</span>
              <input
                type="text"
                value={style.label}
                maxLength={32}
                placeholder={DEFAULT_MENU_STYLES[selectedMenu].label}
                onChange={(e) => patchMenuStyle('label', e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-xl text-[#0F172A]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#475569]">Deskripsi / Subjudul Banner</span>
              <input
                type="text"
                value={style.subtitle}
                maxLength={120}
                onChange={(e) => patchMenuStyle('subtitle', e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-xl text-[#334155]"
              />
            </label>
          </div>

          {/* Banner Header Berwarna */}
          <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#F1F5F9]">
            <div>
              <p className="text-xs font-semibold text-[#0F172A]">Banner Header Berwarna</p>
              <p className="text-[11px] text-[#64748B]">Tampilkan judul gradasi di atas halaman</p>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => patchMenuStyle('showHeaderBanner', true)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap ${
                  style.showHeaderBanner
                    ? 'btn-primary border-transparent'
                    : 'bg-white text-[#475569] border-[#CBD5E1]'
                }`}
              >
                Aktif
              </button>
              <button
                type="button"
                onClick={() => patchMenuStyle('showHeaderBanner', false)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap ${
                  !style.showHeaderBanner
                    ? 'btn-primary border-transparent'
                    : 'bg-white text-[#475569] border-[#CBD5E1]'
                }`}
              >
                Mati
              </button>
            </div>
          </div>

          {/* Warna Aksen Menu */}
          <div className="space-y-2.5 pt-3 border-t border-[#F1F5F9]">
            <p className="text-xs font-semibold text-[#0F172A]">Warna Aksen Menu</p>
            <div className="flex flex-wrap gap-1.5">
              {ACCENT_PRESETS.map(([name, from, to]) => {
                const selected =
                  style.accentFrom.toLowerCase() === from.toLowerCase() &&
                  style.accentTo.toLowerCase() === to.toLowerCase();
                return (
                  <button
                    key={name}
                    type="button"
                    title={name}
                    onClick={() =>
                      onUpdateDraft({
                        ...draft,
                        menuStyles: {
                          ...draft.menuStyles,
                          [selectedMenu]: {
                            ...style,
                            accentFrom: from,
                            accentTo: to,
                          },
                        },
                      })
                    }
                    className={`w-7 h-7 rounded-lg border-2 ${
                      selected ? 'border-[#0F172A] scale-110' : 'border-white shadow-xs'
                    }`}
                    style={{ backgroundImage: `linear-gradient(135deg, ${from}, ${to})` }}
                  />
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="flex items-center justify-between gap-2 p-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                <div>
                  <span className="block text-[11px] font-semibold text-[#475569]">Warna Awal</span>
                  <span className="block text-[10px] font-mono text-[#64748B]">
                    {style.accentFrom.toUpperCase()}
                  </span>
                </div>
                <input
                  type="color"
                  value={style.accentFrom}
                  onChange={(e) => patchMenuStyle('accentFrom', e.target.value)}
                  className="w-8 h-8 rounded border border-[#CBD5E1] cursor-pointer bg-white p-0.5"
                />
              </label>
              <label className="flex items-center justify-between gap-2 p-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                <div>
                  <span className="block text-[11px] font-semibold text-[#475569]">Warna Akhir</span>
                  <span className="block text-[10px] font-mono text-[#64748B]">
                    {style.accentTo.toUpperCase()}
                  </span>
                </div>
                <input
                  type="color"
                  value={style.accentTo}
                  onChange={(e) => patchMenuStyle('accentTo', e.target.value)}
                  className="w-8 h-8 rounded border border-[#CBD5E1] cursor-pointer bg-white p-0.5"
                />
              </label>
            </div>
          </div>

          {/* Background Khusus Menu */}
          <div className="space-y-2.5 pt-3 border-t border-[#F1F5F9]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#0F172A]">Background Halaman Menu Ini</p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => patchMenuStyle('useCustomBg', false)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border whitespace-nowrap ${
                    !style.useCustomBg
                      ? 'btn-primary border-transparent'
                      : 'bg-white text-[#475569] border-[#CBD5E1]'
                  }`}
                >
                  Ikuti Global
                </button>
                <button
                  type="button"
                  onClick={() => patchMenuStyle('useCustomBg', true)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border whitespace-nowrap ${
                    style.useCustomBg
                      ? 'btn-primary border-transparent'
                      : 'bg-white text-[#475569] border-[#CBD5E1]'
                  }`}
                >
                  Warna Khusus
                </button>
              </div>
            </div>
            {style.useCustomBg && (
              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap gap-1.5">
                  {BG_BASE_SWATCHES.map((sw) => (
                    <button
                      key={sw.color}
                      type="button"
                      title={sw.label}
                      onClick={() => patchMenuStyle('bgColor', sw.color)}
                      className={`w-6 h-6 rounded-md border-2 ${
                        style.bgColor.toLowerCase() === sw.color.toLowerCase()
                          ? 'border-[#0F172A] scale-110'
                          : 'border-[#CBD5E1]'
                      }`}
                      style={{ backgroundColor: sw.color }}
                    />
                  ))}
                </div>
                <input
                  type="color"
                  value={style.bgColor}
                  onChange={(e) => patchMenuStyle('bgColor', e.target.value)}
                  className="w-9 h-7 rounded border border-[#CBD5E1] cursor-pointer bg-white p-0.5 shrink-0"
                />
              </div>
            )}
          </div>

          {/* Gaya Kartu Menu */}
          <div className="space-y-2 pt-3 border-t border-[#F1F5F9]">
            <p className="text-xs font-semibold text-[#0F172A]">Gaya Kartu Ringkasan</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(
                [
                  ['global', 'Global'],
                  ['soft', 'Lembut'],
                  ['clean', 'Bersih'],
                  ['bold', 'Tegas'],
                ] as Array<['global' | CardStyle, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => patchMenuStyle('cardStyle', id)}
                  className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border whitespace-nowrap ${
                    style.cardStyle === id
                      ? 'btn-indigo border-transparent'
                      : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Menu-Specific Settings */}
          {selectedMenu === 'dashboard' && (
            <div className="space-y-3 pt-3 border-t border-[#F1F5F9]">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#0F172A]">Bentuk Grafik Ketidakhadiran</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['bar', 'Batang'],
                      ['line', 'Garis'],
                      ['area', 'Area'],
                      ['horizontal-bar', 'Horizontal'],
                    ] as Array<[AttendanceChartType, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onUpdateDraft({ ...draft, attendanceChartType: id })}
                      className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border ${
                        draft.attendanceChartType === id
                          ? 'btn-primary border-transparent'
                          : 'bg-white text-[#475569] border-[#CBD5E1]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#0F172A]">Bentuk Grafik Saldo Kas</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['area', 'Area'],
                      ['line', 'Garis'],
                      ['bar', 'Batang'],
                    ] as Array<[CashChartType, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onUpdateDraft({ ...draft, cashChartType: id })}
                      className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border ${
                        draft.cashChartType === id
                          ? 'btn-primary border-transparent'
                          : 'bg-white text-[#475569] border-[#CBD5E1]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Full Live Preview Window of Selected Menu */}
        <div className="xl:col-span-7 xl:sticky xl:top-24 space-y-3">
          <div className="rounded-2xl border border-[#CBD5E1] overflow-hidden shadow-md bg-white">
            {/* Browser/App Mini Top Bar */}
            <div className="flex items-center justify-between px-4 py-2 bg-[#F8FAFC] border-b border-[#E2E8F0]">
              <p className="text-xs font-semibold text-[#334155]">
                Pratinjau Penuh: <span className="text-[#0F172A]">{displayLabel}</span>
              </p>
              <span className="text-[11px] text-[#64748B]">
                {style.useCustomBg ? 'Background khusus' : 'Mengikuti background global'}
              </span>
            </div>

            <div className="flex min-h-[430px]">
              {/* Live Mini Sidebar */}
              <div
                className="hidden sm:flex relative w-40 shrink-0 flex-col p-3 gap-2 text-white overflow-hidden border-r border-white/10"
                style={{ backgroundColor: draft.sidebarBg }}
              >
                {(sbType === 'dots' || sbType === 'grid') && (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      backgroundImage:
                        sbType === 'dots'
                          ? 'radial-gradient(rgba(255,255,255,0.2) 1.2px, transparent 1.2px)'
                          : 'linear-gradient(to right, rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.1) 1px, transparent 1px)',
                      backgroundSize: sbType === 'dots' ? '14px 14px' : '20px 20px',
                    }}
                  />
                )}
                {sbImgUrl && (
                  <>
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        backgroundImage: `url("${sbImgUrl}")`,
                        backgroundSize:
                          sbFit === 'contain' ? 'contain' : sbFit === 'tile' ? '96px auto' : 'cover',
                        backgroundPosition: sbFit === 'tile' ? 'top left' : 'center',
                        backgroundRepeat: sbFit === 'tile' ? 'repeat' : 'no-repeat',
                        filter: sbBlur > 0 ? `blur(${sbBlur}px)` : undefined,
                        transform: sbBlur > 0 ? 'scale(1.06)' : undefined,
                      }}
                    />
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{ backgroundColor: hexToRgba(draft.sidebarBg, sbAlpha) }}
                    />
                  </>
                )}

                <div className="relative z-10 flex items-center gap-2 pb-2 border-b border-white/10">
                  <div
                    className="w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold text-white"
                    style={{
                      backgroundImage: `linear-gradient(135deg, ${draft.primaryColor}, ${draft.secondaryColor})`,
                    }}
                  >
                    W
                  </div>
                  <span className="text-xs font-bold">WaliKu</span>
                </div>

                <div className="relative z-10 space-y-1 pt-1">
                  {MENU_META.map(({ key, defaultLabel, icon: Icon }) => {
                    const ms = draft.menuStyles[key];
                    const active = key === selectedMenu;
                    const vis = draft.visibleMenus[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSelectedMenu(key)}
                        style={
                          active
                            ? {
                                backgroundImage: `linear-gradient(90deg, ${ms.accentFrom}, ${ms.accentTo})`,
                              }
                            : undefined
                        }
                        className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11px] font-medium text-left transition-colors ${
                          active
                            ? 'text-white shadow-sm'
                            : vis
                              ? 'text-white/75 hover:bg-white/10'
                              : 'text-white/35 line-through'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{ms.label.trim() || defaultLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Mini Main Viewport */}
              <div className="relative flex-1 min-w-0 flex flex-col overflow-hidden">
                {/* Preview Background */}
                {style.useCustomBg ? (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{ backgroundColor: style.bgColor }}
                  />
                ) : draft.bgType === 'image' && customBgPreviewUrl ? (
                  <>
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        backgroundImage: `url("${customBgPreviewUrl}")`,
                        backgroundSize:
                          draft.bgImageFit === 'contain'
                            ? 'contain'
                            : draft.bgImageFit === 'tile'
                              ? '140px auto'
                              : 'cover',
                        backgroundPosition: draft.bgImageFit === 'tile' ? 'top left' : 'center',
                        backgroundRepeat: draft.bgImageFit === 'tile' ? 'repeat' : 'no-repeat',
                        filter: draft.bgBlur > 0 ? `blur(${draft.bgBlur}px)` : undefined,
                        transform: draft.bgBlur > 0 ? 'scale(1.06)' : undefined,
                      }}
                    />
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        backgroundColor: draft.bgBaseColor,
                        opacity: draft.bgOverlayOpacity / 100,
                      }}
                    />
                  </>
                ) : (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      backgroundColor: draft.bgBaseColor,
                      backgroundImage:
                        draft.bgType === 'solid' || draft.bgType === 'image'
                          ? 'none'
                          : draft.bgType === 'dots'
                            ? 'radial-gradient(var(--bg-pattern-dot) 1.5px, transparent 1.5px)'
                            : draft.bgType === 'grid'
                              ? 'linear-gradient(to right, var(--bg-pattern-grid) 1px, transparent 1px), linear-gradient(to bottom, var(--bg-pattern-grid) 1px, transparent 1px)'
                              : 'radial-gradient(at 0% 0%, var(--bg-ambient-1) 0px, transparent 55%), radial-gradient(at 100% 100%, var(--bg-ambient-2) 0px, transparent 55%)',
                      backgroundSize:
                        draft.bgType === 'dots'
                          ? '18px 18px'
                          : draft.bgType === 'grid'
                            ? '24px 24px'
                            : '100% 100%',
                    }}
                  />
                )}

                {/* Mini Top Header */}
                <div className="relative z-10 h-11 bg-white/85 backdrop-blur-sm border-b border-[#E2E8F0] px-4 flex items-center justify-between">
                  <div
                    className="absolute inset-x-0 top-0 h-[2.5px]"
                    style={{
                      backgroundImage: `linear-gradient(90deg, ${style.accentFrom}, ${style.accentTo})`,
                    }}
                  />
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="font-medium" style={{ color: style.accentFrom }}>
                      X-A
                    </span>
                    <span className="text-[#CBD5E1]">/</span>
                    <span className="font-bold text-[#0F172A]">{displayLabel}</span>
                  </div>
                  <span className="text-[10px] text-[#64748B]">Semester Ganjil</span>
                </div>

                {/* Preview Body */}
                <div className="relative z-10 p-4 space-y-3.5 overflow-x-auto flex-1">
                  {style.showHeaderBanner && (
                    <div
                      className="rounded-xl p-3.5 text-white shadow-sm"
                      style={{
                        backgroundImage: `linear-gradient(120deg, ${style.accentFrom}, ${style.accentTo})`,
                      }}
                    >
                      <p className="text-[10px] text-white/80">Kelas X-A · Semester Ganjil</p>
                      <p className="text-sm font-bold leading-snug">{displayLabel}</p>
                      {style.subtitle && (
                        <p className="text-[11px] text-white/85 mt-0.5">{style.subtitle}</p>
                      )}
                    </div>
                  )}

                  {/* Full Preview: DASHBOARD */}
                  {selectedMenu === 'dashboard' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          { label: 'Total Siswa', val: '28', bg: 'linear-gradient(135deg,#ecfeff,#cffafe)' },
                          { label: 'Saldo Kas', val: 'Rp910rb', bg: 'linear-gradient(135deg,#ecfdf5,#d1fae5)' },
                          { label: 'Sakit / Izin', val: '3', bg: 'linear-gradient(135deg,#fffbeb,#fef3c7)' },
                          { label: 'Alpha', val: '1', bg: 'linear-gradient(135deg,#fff1f2,#ffe4e6)' },
                        ].map((k) => (
                          <div
                            key={k.label}
                            className={`rounded-xl p-2.5 ${kpiClass}`}
                            style={
                              effectiveCardStyle !== 'clean'
                                ? { backgroundImage: k.bg }
                                : undefined
                            }
                          >
                            <p className="text-[10px] text-[#475569]">{k.label}</p>
                            <p className="text-sm font-bold text-[#0F172A] tabular-nums mt-0.5">
                              {k.val}
                            </p>
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <div className="bg-white/95 border border-[#E2E8F0] rounded-xl p-3">
                          <p className="text-[11px] font-semibold text-[#0F172A] mb-2">
                            Ketidakhadiran
                          </p>
                          <div className="h-[125px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              {draft.attendanceChartType === 'line' ? (
                                <LineChart data={PREVIEW_CHART_DATA} margin={{ top: 4, right: 4, left: -26, bottom: 0 }}>
                                  {draft.showChartGrid && <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />}
                                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                  <Line type="monotone" dataKey="Sakit" stroke="#d97706" strokeWidth={2} dot={{ r: 2.5 }} />
                                  <Line type="monotone" dataKey="Izin" stroke={draft.secondaryColor} strokeWidth={2} dot={{ r: 2.5 }} />
                                  <Line type="monotone" dataKey="Alpha" stroke="#dc2626" strokeWidth={2} dot={{ r: 2.5 }} />
                                </LineChart>
                              ) : draft.attendanceChartType === 'area' ? (
                                <AreaChart data={PREVIEW_CHART_DATA} margin={{ top: 4, right: 4, left: -26, bottom: 0 }}>
                                  {draft.showChartGrid && <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />}
                                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                  <Area type="monotone" dataKey="Sakit" stroke="#d97706" fill="#d97706" fillOpacity={0.2} />
                                  <Area type="monotone" dataKey="Izin" stroke={draft.secondaryColor} fill={draft.secondaryColor} fillOpacity={0.2} />
                                </AreaChart>
                              ) : draft.attendanceChartType === 'horizontal-bar' ? (
                                <BarChart data={PREVIEW_CHART_DATA} layout="vertical" margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                                  {draft.showChartGrid && <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />}
                                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                  <YAxis type="category" dataKey="label" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} width={28} />
                                  <Bar dataKey="Sakit" fill="#d97706" radius={hBarRadius} maxBarSize={10} />
                                  <Bar dataKey="Izin" fill={draft.secondaryColor} radius={hBarRadius} maxBarSize={10} />
                                </BarChart>
                              ) : (
                                <BarChart data={PREVIEW_CHART_DATA} margin={{ top: 4, right: 4, left: -26, bottom: 0 }}>
                                  {draft.showChartGrid && <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />}
                                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                  <Bar dataKey="Sakit" fill="#d97706" radius={barRadius} maxBarSize={16} />
                                  <Bar dataKey="Izin" fill={draft.secondaryColor} radius={barRadius} maxBarSize={16} />
                                  <Bar dataKey="Alpha" fill="#dc2626" radius={barRadius} maxBarSize={16} />
                                </BarChart>
                              )}
                            </ResponsiveContainer>
                          </div>
                        </div>
                        <div className="bg-white/95 border border-[#E2E8F0] rounded-xl p-3">
                          <p className="text-[11px] font-semibold text-[#0F172A] mb-2">
                            Saldo Kas Kelas
                          </p>
                          <div className="h-[125px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              {draft.cashChartType === 'line' ? (
                                <LineChart data={PREVIEW_CHART_DATA} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                                  {draft.showChartGrid && <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />}
                                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                  <YAxis tick={{ fontSize: 9, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                  <Line type="monotone" dataKey="Saldo" stroke={style.accentFrom} strokeWidth={2.5} dot={{ r: 3 }} />
                                </LineChart>
                              ) : draft.cashChartType === 'bar' ? (
                                <BarChart data={PREVIEW_CHART_DATA} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                                  {draft.showChartGrid && <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />}
                                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                  <YAxis tick={{ fontSize: 9, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                  <Bar dataKey="Saldo" fill={style.accentFrom} radius={barRadius} maxBarSize={24} />
                                </BarChart>
                              ) : (
                                <AreaChart data={PREVIEW_CHART_DATA} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                                  {draft.showChartGrid && <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />}
                                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                  <YAxis tick={{ fontSize: 9, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                  <Area type="monotone" dataKey="Saldo" stroke={style.accentFrom} fill={style.accentFrom} fillOpacity={0.22} strokeWidth={2} />
                                </AreaChart>
                              )}
                            </ResponsiveContainer>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Full Preview: DATA KELAS */}
                  {selectedMenu === 'data-kelas' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-[#0F172A]">Daftar Kelas</p>
                        <span
                          className="btn-primary inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold"
                          style={{
                            backgroundImage: `linear-gradient(120deg, ${style.accentFrom}, ${style.accentTo})`,
                          }}
                        >
                          <Plus className="w-3 h-3" />
                          Tambah Kelas
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {[
                          { nama: 'X-A · IPA', wali: 'Budi Santoso, S.Pd', ruang: 'R.201', kas: 'Rp25.000/bln' },
                          { nama: 'XI-B · IPS', wali: 'Ratna Sari, M.Pd', ruang: 'R.104', kas: 'Rp20.000/bln' },
                        ].map((k, idx) => (
                          <div
                            key={k.nama}
                            className={`rounded-xl p-3 space-y-2 ${
                              effectiveCardStyle === 'clean'
                                ? 'bg-white border border-[#E2E8F0]'
                                : 'bg-white border border-[#CBD5E1] shadow-xs'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <p className="text-xs font-bold text-[#0F172A]">{k.nama}</p>
                              {idx === 0 && (
                                <span
                                  className="text-[10px] font-semibold"
                                  style={{ color: style.accentTo }}
                                >
                                  Aktif
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#475569] space-y-0.5">
                              <p>Wali Kelas: {k.wali}</p>
                              <p>Ruang: {k.ruang} · Iuran: {k.kas}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Full Preview: DATA SISWA */}
                  {selectedMenu === 'data-siswa' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-[#CBD5E1] rounded-lg text-[11px] text-[#94A3B8]">
                          <Search className="w-3 h-3" />
                          Cari siswa...
                        </div>
                        <span
                          className="btn-primary inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold"
                          style={{
                            backgroundImage: `linear-gradient(120deg, ${style.accentFrom}, ${style.accentTo})`,
                          }}
                        >
                          <Plus className="w-3 h-3" />
                          Tambah Siswa
                        </span>
                      </div>
                      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-x-auto">
                        <table className="app-table w-full text-xs">
                          <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-left text-[11px] text-[#64748B]">
                            <tr>
                              {siswaCols.no && <th className="px-2.5 py-2 text-center">No</th>}
                              {siswaCols.nis && <th className="px-2.5 py-2">NIS</th>}
                              {siswaCols.nisn && <th className="px-2.5 py-2">NISN</th>}
                              <th className="px-2.5 py-2">Nama Lengkap</th>
                              {siswaCols.profil && <th className="px-2.5 py-2 text-center">Profil</th>}
                              {siswaCols.lp && <th className="px-2.5 py-2 text-center">L/P</th>}
                              {siswaCols.jabatan && <th className="px-2.5 py-2">Jabatan</th>}
                              {siswaCols.status && <th className="px-2.5 py-2">Status</th>}
                              {siswaCols.aksi && <th className="px-2.5 py-2 text-right">Aksi</th>}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F1F5F9]">
                            {[
                              { nis: '102401', nisn: '0081234', nama: 'Ahmad Fauzi', lp: 'L', jab: 'Ketua Kelas', st: 'Aktif' },
                              { nis: '102402', nisn: '0081235', nama: 'Siti Rahma', lp: 'P', jab: 'Bendahara', st: 'Aktif' },
                              { nis: '102403', nisn: '0081236', nama: 'Rizky Pratama', lp: 'L', jab: 'Anggota', st: 'Aktif' },
                            ].map((r, i) => (
                              <tr key={r.nis}>
                                {siswaCols.no && <td className="px-2.5 py-2 text-center font-mono text-[11px]">{i + 1}</td>}
                                {siswaCols.nis && <td className="px-2.5 py-2 font-mono text-[11px] text-[#0E7490]">{r.nis}</td>}
                                {siswaCols.nisn && <td className="px-2.5 py-2 font-mono text-[11px] text-[#475569]">{r.nisn}</td>}
                                <td className="px-2.5 py-2 font-medium text-[#0F172A] whitespace-nowrap">{r.nama}</td>
                                {siswaCols.profil && (
                                  <td className="px-2.5 py-2 text-center">
                                    <span className="inline-flex w-6 h-6 rounded-md bg-cyan-100 text-cyan-800 items-center justify-center text-[9px] font-bold">
                                      {r.nama[0]}
                                    </span>
                                  </td>
                                )}
                                {siswaCols.lp && <td className="px-2.5 py-2 text-center">{r.lp}</td>}
                                {siswaCols.jabatan && <td className="px-2.5 py-2 text-[11px] whitespace-nowrap">{r.jab}</td>}
                                {siswaCols.status && <td className="px-2.5 py-2 text-[11px] font-semibold text-[#059669]">{r.st}</td>}
                                {siswaCols.aksi && (
                                  <td className="px-2.5 py-2 text-right whitespace-nowrap text-[#64748B]">
                                    <Pencil className="inline w-3 h-3 mr-1" />
                                    <Trash2 className="inline w-3 h-3" />
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Full Preview: KHAS KELAS */}
                  {selectedMenu === 'khas-kelas' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: 'Saldo Kas', val: 'Rp910rb', bg: 'linear-gradient(135deg,#ecfdf5,#d1fae5)' },
                          { label: 'Pemasukan', val: 'Rp1.15jt', bg: 'linear-gradient(135deg,#eff6ff,#dbeafe)' },
                          { label: 'Pengeluaran', val: 'Rp240rb', bg: 'linear-gradient(135deg,#fff1f2,#ffe4e6)' },
                        ].map((k) => (
                          <div
                            key={k.label}
                            className={`rounded-xl p-2.5 ${kpiClass}`}
                            style={
                              effectiveCardStyle !== 'clean'
                                ? { backgroundImage: k.bg }
                                : undefined
                            }
                          >
                            <p className="text-[10px] text-[#475569]">{k.label}</p>
                            <p className="text-xs font-bold text-[#0F172A] tabular-nums mt-0.5">
                              {k.val}
                            </p>
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewKasTab('iuran')}
                          style={
                            previewKasTab === 'iuran'
                              ? { backgroundImage: `linear-gradient(120deg, ${style.accentFrom}, ${style.accentTo})` }
                              : undefined
                          }
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border ${
                            previewKasTab === 'iuran'
                              ? 'text-white border-transparent'
                              : 'bg-white text-[#475569] border-[#CBD5E1]'
                          }`}
                        >
                          Iuran Kas Siswa
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewKasTab('arus-kas')}
                          style={
                            previewKasTab === 'arus-kas'
                              ? { backgroundImage: `linear-gradient(120deg, ${style.accentFrom}, ${style.accentTo})` }
                              : undefined
                          }
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border ${
                            previewKasTab === 'arus-kas'
                              ? 'text-white border-transparent'
                              : 'bg-white text-[#475569] border-[#CBD5E1]'
                          }`}
                        >
                          Arus Kas Tambahan
                        </button>
                      </div>
                      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-x-auto">
                        {previewKasTab === 'iuran' ? (
                          <table className="app-table w-full text-xs">
                            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-left text-[11px] text-[#64748B]">
                              <tr>
                                {iuranCols.no && <th className="px-2.5 py-2 text-center">No</th>}
                                {iuranCols.nis && <th className="px-2.5 py-2">NIS</th>}
                                <th className="px-2.5 py-2">Siswa</th>
                                {iuranCols.dibayar && <th className="px-2.5 py-2 text-right">Dibayar</th>}
                                {iuranCols.status && <th className="px-2.5 py-2">Status</th>}
                                {iuranCols.tglTerakhir && <th className="px-2.5 py-2">Tgl Terakhir</th>}
                                {iuranCols.aksi && <th className="px-2.5 py-2">Aksi</th>}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F1F5F9]">
                              {[
                                { nis: '102401', nama: 'Ahmad Fauzi', nom: 'Rp25.000', cnt: '1× pembayaran', tgl: '12 Des', lunas: true },
                                { nis: '102402', nama: 'Siti Rahma', nom: 'Rp0', cnt: '0× pembayaran', tgl: '—', lunas: false },
                              ].map((r, i) => (
                                <tr key={r.nis}>
                                  {iuranCols.no && <td className="px-2.5 py-2 text-center font-mono text-[11px]">{i + 1}</td>}
                                  {iuranCols.nis && <td className="px-2.5 py-2 font-mono text-[11px]">{r.nis}</td>}
                                  <td className="px-2.5 py-2 font-medium whitespace-nowrap">{r.nama}</td>
                                  {iuranCols.dibayar && <td className="px-2.5 py-2 text-right font-mono tabular-nums">{r.nom}</td>}
                                  {iuranCols.status && <td className="px-2.5 py-2 whitespace-nowrap">{r.cnt}</td>}
                                  {iuranCols.tglTerakhir && <td className="px-2.5 py-2 whitespace-nowrap text-[#64748B]">{r.tgl}</td>}
                                  {iuranCols.aksi && (
                                    <td className={`px-2.5 py-2 font-semibold whitespace-nowrap ${r.lunas ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
                                      {r.lunas ? 'Lunas' : 'Belum Lunas'}
                                    </td>
                                  )}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : (
                          <table className="app-table w-full text-xs">
                            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-left text-[11px] text-[#64748B]">
                              <tr>
                                {arusCols.tanggal && <th className="px-2.5 py-2">Tanggal</th>}
                                {arusCols.tipe && <th className="px-2.5 py-2">Tipe</th>}
                                {arusCols.kategori && <th className="px-2.5 py-2">Kategori</th>}
                                {arusCols.keterangan && <th className="px-2.5 py-2">Keterangan</th>}
                                {arusCols.nominal && <th className="px-2.5 py-2 text-right">Nominal</th>}
                                {arusCols.aksi && <th className="px-2.5 py-2 text-right">Aksi</th>}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F1F5F9]">
                              {[
                                { tgl: '12 Des', tipe: 'Pemasukan', kat: 'Kelas', ket: 'Iuran kas Desember', nom: '+Rp25.000', plus: true },
                                { tgl: '14 Des', tipe: 'Pengeluaran', kat: 'Kebersihan', ket: 'Sapu & pel', nom: '-Rp35.000', plus: false },
                              ].map((r, i) => (
                                <tr key={i}>
                                  {arusCols.tanggal && <td className="px-2.5 py-2 whitespace-nowrap text-[#475569]">{r.tgl}</td>}
                                  {arusCols.tipe && <td className={`px-2.5 py-2 font-semibold ${r.plus ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>{r.tipe}</td>}
                                  {arusCols.kategori && <td className="px-2.5 py-2">{r.kat}</td>}
                                  {arusCols.keterangan && <td className="px-2.5 py-2 font-medium">{r.ket}</td>}
                                  {arusCols.nominal && <td className={`px-2.5 py-2 text-right font-mono font-semibold whitespace-nowrap ${r.plus ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>{r.nom}</td>}
                                  {arusCols.aksi && (
                                    <td className="px-2.5 py-2 text-right whitespace-nowrap text-[#64748B]">
                                      <Pencil className="inline w-3 h-3 mr-1" />
                                      <Trash2 className="inline w-3 h-3" />
                                    </td>
                                  )}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Full Preview: ABSENSI */}
                  {selectedMenu === 'absensi' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: 'Sakit', val: '2', bg: 'linear-gradient(135deg,#fffbeb,#fef3c7)' },
                          { label: 'Izin', val: '1', bg: 'linear-gradient(135deg,#eff6ff,#dbeafe)' },
                          { label: 'Alpha', val: '0', bg: 'linear-gradient(135deg,#fff1f2,#ffe4e6)' },
                        ].map((k) => (
                          <div
                            key={k.label}
                            className={`rounded-xl p-2.5 ${kpiClass}`}
                            style={
                              effectiveCardStyle !== 'clean'
                                ? { backgroundImage: k.bg }
                                : undefined
                            }
                          >
                            <p className="text-[10px] text-[#475569]">{k.label}</p>
                            <p className="text-sm font-bold text-[#0F172A] tabular-nums mt-0.5">
                              {k.val}
                            </p>
                          </div>
                        ))}
                      </div>
                      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-x-auto">
                        <table className="app-table w-full text-xs">
                          <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-left text-[11px] text-[#64748B]">
                            <tr>
                              {absensiCols.tanggal && <th className="px-2.5 py-2">Tanggal</th>}
                              <th className="px-2.5 py-2">Siswa</th>
                              {absensiCols.status && <th className="px-2.5 py-2">Status</th>}
                              {absensiCols.keterangan && <th className="px-2.5 py-2">Keterangan</th>}
                              {absensiCols.bukti && <th className="px-2.5 py-2">Bukti</th>}
                              {absensiCols.aksi && <th className="px-2.5 py-2 text-right">Aksi</th>}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F1F5F9]">
                            {[
                              { tgl: '10 Des', nama: 'Ahmad Fauzi', st: 'Sakit', ket: 'Demam ringan', doc: true },
                              { tgl: '12 Des', nama: 'Siti Rahma', st: 'Izin', ket: 'Acara keluarga', doc: false },
                            ].map((r, i) => (
                              <tr key={i}>
                                {absensiCols.tanggal && <td className="px-2.5 py-2 whitespace-nowrap">{r.tgl}</td>}
                                <td className="px-2.5 py-2 font-medium whitespace-nowrap">{r.nama}</td>
                                {absensiCols.status && (
                                  <td className={`px-2.5 py-2 font-semibold ${r.st === 'Sakit' ? 'text-[#B45309]' : 'text-[#1D4ED8]'}`}>
                                    {r.st}
                                  </td>
                                )}
                                {absensiCols.keterangan && <td className="px-2.5 py-2 text-[#475569]">{r.ket}</td>}
                                {absensiCols.bukti && (
                                  <td className="px-2.5 py-2 whitespace-nowrap">
                                    {r.doc ? (
                                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F766E]">
                                        <Paperclip className="w-3 h-3" /> surat.jpg
                                      </span>
                                    ) : (
                                      <span className="text-[11px] text-[#94A3B8]">—</span>
                                    )}
                                  </td>
                                )}
                                {absensiCols.aksi && (
                                  <td className="px-2.5 py-2 text-right whitespace-nowrap text-[#64748B]">
                                    <Pencil className="inline w-3 h-3 mr-1" />
                                    <Trash2 className="inline w-3 h-3" />
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <p className="text-xs text-[#64748B] px-1">
            Klik tombol sub menu mana saja di bagian atas atau di sidebar pratinjau untuk berpindah dan menyesuaikan tampilan tiap menu.
          </p>
        </div>
      </div>
    </div>
  );
}
