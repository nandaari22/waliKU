import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Palette,
  Sparkles,
  MousePointerClick,
  BarChart3,
  Image as ImageIcon,
  LayoutGrid,
  Table2,
  RotateCcw,
  Upload,
  Trash2,
  Check,
  Save,
  Undo2,
  Wand2,
  Star,
  Heart,
  Bell,
  RefreshCw,
  Move,
  Zap,
} from 'lucide-react';
import { SubMenuCustomizer } from '../components/SubMenuCustomizer';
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
  Tooltip,
} from 'recharts';
import {
  AnimSpeed,
  AppearanceSettings,
  AttendanceChartType,
  BackgroundFit,
  BackgroundType,
  BarCornerStyle,
  ButtonAnimMode,
  ButtonRadius,
  CardStyle,
  CashChartType,
  ColorAnimMode,
  IconAnimMode,
  IconAnimTrigger,
  IconColorMode,
  VisibleMenusConfig,
} from '../types/models';
import {
  BG_BASE_SWATCHES,
  CUSTOM_BG_BLOB_ID,
  CUSTOM_SIDEBAR_BG_BLOB_ID,
  DEFAULT_TABLE_COLORS,
  SIDEBAR_SWATCHES,
  TABLE_COLOR_PRESETS,
  THEME_PRESETS,
  getBarRadius,
  hexToRgba,
} from '../lib/appearance';
import {
  MAX_DOCUMENT_SIZE_BYTES,
  deleteDocumentBlob,
  saveDocumentBlob,
} from '../lib/documentStore';

type SettingSubTab =
  | 'warna'
  | 'animasi-warna'
  | 'animasi-tombol'
  | 'animasi-icon'
  | 'statistik'
  | 'background'
  | 'sub-menu'
  | 'tabel-kolom';

interface SetingTampilanViewProps {
  settings: AppearanceSettings;
  customBgPreviewUrl: string | null;
  customSidebarBgPreviewUrl: string | null;
  onPreview: (next: AppearanceSettings) => void;
  onSave: (next: AppearanceSettings) => void;
  onCancel: () => void;
  onReset: () => void;
  onCustomBgChanged: (url: string | null, fileName?: string) => void;
  onCustomSidebarBgChanged: (url: string | null, fileName?: string) => void;
  onNotify: (text: string, tone?: 'success' | 'error') => void;
}

const PREVIEW_DATA = [
  { label: 'Agt', Sakit: 2, Izin: 1, Alpha: 0, Saldo: 350 },
  { label: 'Sep', Sakit: 1, Izin: 2, Alpha: 1, Saldo: 520 },
  { label: 'Okt', Sakit: 3, Izin: 1, Alpha: 0, Saldo: 610 },
  { label: 'Nov', Sakit: 2, Izin: 3, Alpha: 1, Saldo: 780 },
  { label: 'Des', Sakit: 1, Izin: 2, Alpha: 0, Saldo: 940 },
];

const SUB_TABS: Array<{
  key: SettingSubTab;
  label: string;
  icon: typeof Palette;
}> = [
  { key: 'warna', label: 'Warna', icon: Palette },
  { key: 'animasi-warna', label: 'Animasi Warna', icon: Sparkles },
  { key: 'animasi-tombol', label: 'Animasi Tombol', icon: MousePointerClick },
  { key: 'animasi-icon', label: 'Animasi Icon', icon: Wand2 },
  { key: 'statistik', label: 'Bentuk Statistik', icon: BarChart3 },
  { key: 'background', label: 'Background', icon: ImageIcon },
  { key: 'sub-menu', label: 'Sub Menu', icon: LayoutGrid },
  { key: 'tabel-kolom', label: 'Warna Tabel', icon: Table2 },
];

const TABLE_COLOR_FIELDS: Array<{
  key: keyof typeof DEFAULT_TABLE_COLORS;
  label: string;
  desc: string;
}> = [
  { key: 'tableHeaderBg', label: 'Latar Header Tabel', desc: 'Warna bagian atas / judul kolom' },
  { key: 'tableHeaderText', label: 'Teks Header Tabel', desc: 'Warna tulisan judul kolom' },
  { key: 'tableBodyBg', label: 'Latar Baris Isi', desc: 'Warna dasar baris data' },
  { key: 'tableRowHoverBg', label: 'Sorot Baris (Hover)', desc: 'Warna saat kursor menyentuh baris' },
  { key: 'tableBorderColor', label: 'Garis Pemisah', desc: 'Warna garis batas antar baris' },
  { key: 'tableTextColor', label: 'Teks Isi Tabel', desc: 'Warna utama tulisan isi data' },
];

const ICON_ANIM_OPTIONS: Array<{
  id: IconAnimMode;
  label: string;
  idleDesc: string;
  touchDesc: string;
  icon: typeof Star;
  demoClass: string;
}> = [
  {
    id: 'none',
    label: 'Diam / Berhenti',
    idleDesc: 'Icon tenang tanpa bergerak',
    touchDesc: 'Icon berhenti saat disentuh',
    icon: Star,
    demoClass: '',
  },
  {
    id: 'float',
    label: 'Mengambang',
    idleDesc: 'Melayang naik-turun lembut',
    touchDesc: 'Melayang halus saat disentuh',
    icon: Sparkles,
    demoClass: 'icon-demo-float',
  },
  {
    id: 'pulse',
    label: 'Denyut Halus',
    idleDesc: 'Membesar-mengecil perlahan',
    touchDesc: 'Berdenyut lembut saat disentuh',
    icon: Heart,
    demoClass: 'icon-demo-pulse',
  },
  {
    id: 'bounce',
    label: 'Memantul',
    idleDesc: 'Pantulan ringan ceria',
    touchDesc: 'Memantul cepat saat disentuh',
    icon: Bell,
    demoClass: 'icon-demo-bounce',
  },
  {
    id: 'wiggle',
    label: 'Bergoyang',
    idleDesc: 'Goyangan ke kiri dan kanan',
    touchDesc: 'Bergoyang lincah saat disentuh',
    icon: Wand2,
    demoClass: 'icon-demo-wiggle',
  },
  {
    id: 'swing',
    label: 'Berayun',
    idleDesc: 'Ayunan bandul menyamping',
    touchDesc: 'Berayun gesit saat disentuh',
    icon: Move,
    demoClass: 'icon-demo-swing',
  },
  {
    id: 'pop',
    label: 'Pop Muncul',
    idleDesc: 'Membesar ritmis menonjol',
    touchDesc: 'Membesar tegas saat disentuh',
    icon: Zap,
    demoClass: 'icon-demo-pop',
  },
  {
    id: 'spin',
    label: 'Putar Halus',
    idleDesc: 'Berputar pelan memutar',
    touchDesc: 'Berputar cepat saat disentuh',
    icon: RefreshCw,
    demoClass: 'icon-demo-spin',
  },
];

export function SetingTampilanView({
  settings,
  customBgPreviewUrl,
  customSidebarBgPreviewUrl,
  onPreview,
  onSave,
  onCancel,
  onReset,
  onCustomBgChanged,
  onCustomSidebarBgChanged,
  onNotify,
}: SetingTampilanViewProps) {
  const [activeTab, setActiveTab] = useState<SettingSubTab>('warna');
  const [draft, setDraft] = useState<AppearanceSettings>(settings);
  const [demoClicks, setDemoClicks] = useState(0);
  const [uploadingBg, setUploadingBg] = useState(false);
  const [bgDragActive, setBgDragActive] = useState(false);
  const [uploadingSidebarBg, setUploadingSidebarBg] = useState(false);
  const [sidebarBgDragActive, setSidebarBgDragActive] = useState(false);
  const bgFileInputRef = useRef<HTMLInputElement>(null);
  const sidebarBgFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(settings),
    [draft, settings]
  );

  const updateDraft = (next: AppearanceSettings) => {
    setDraft(next);
    onPreview(next);
  };

  const patch = <K extends keyof AppearanceSettings>(key: K, value: AppearanceSettings[K]) => {
    updateDraft({ ...draft, [key]: value });
  };

  const applyPreset = (presetId: string) => {
    const preset = THEME_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    updateDraft({
      ...draft,
      themePreset: preset.id,
      primaryColor: preset.primaryColor,
      secondaryColor: preset.secondaryColor,
      sidebarBg: preset.sidebarBg,
      bgBaseColor: draft.bgType === 'image' ? draft.bgBaseColor : preset.bgBaseColor,
    });
  };

  const toggleMenu = (key: keyof VisibleMenusConfig) => {
    const current = draft.visibleMenus;
    const nextVal = !current[key];
    const nextMenus = { ...current, [key]: nextVal };
    const visibleCount = Object.values(nextMenus).filter(Boolean).length;
    if (visibleCount === 0) {
      onNotify('Minimal satu sub menu utama harus tetap ditampilkan.', 'error');
      return;
    }
    patch('visibleMenus', nextMenus);
  };

  const handleUploadBg = async (file: File | null | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Pilih file gambar (JPG, PNG, WEBP, atau GIF) untuk background.', 'error');
      return;
    }
    if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
      onNotify('Ukuran gambar background maksimal 5 MB.', 'error');
      return;
    }
    setUploadingBg(true);
    try {
      const url = URL.createObjectURL(file);
      onCustomBgChanged(url, file.name);
      updateDraft({
        ...draft,
        bgType: 'image',
        bgImageId: CUSTOM_BG_BLOB_ID,
        bgImageName: file.name,
      });
      try {
        await saveDocumentBlob(CUSTOM_BG_BLOB_ID, file);
        onNotify('Gambar background dimuat. Klik Simpan Pengaturan untuk menyimpan.');
      } catch {
        onNotify('Gambar ditampilkan sementara (gagal disimpan permanen di browser).', 'error');
      }
    } finally {
      setUploadingBg(false);
    }
  };

  const handleRemoveBg = async () => {
    await deleteDocumentBlob(CUSTOM_BG_BLOB_ID).catch(() => {});
    onCustomBgChanged(null);
    updateDraft({
      ...draft,
      bgType: 'gradient',
      bgImageId: undefined,
      bgImageName: undefined,
    });
    onNotify('Gambar background halaman utama dihapus. Klik Simpan Pengaturan untuk menyimpan.');
  };

  const handleUploadSidebarBg = async (file: File | null | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Pilih file gambar (JPG, PNG, WEBP, atau GIF) untuk sidebar.', 'error');
      return;
    }
    if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
      onNotify('Ukuran gambar background sidebar maksimal 5 MB.', 'error');
      return;
    }
    setUploadingSidebarBg(true);
    try {
      const url = URL.createObjectURL(file);
      onCustomSidebarBgChanged(url, file.name);
      updateDraft({
        ...draft,
        sidebarBgType: 'image',
        sidebarBgImageId: CUSTOM_SIDEBAR_BG_BLOB_ID,
        sidebarBgImageName: file.name,
      });
      try {
        await saveDocumentBlob(CUSTOM_SIDEBAR_BG_BLOB_ID, file);
        onNotify('Gambar background menu navigasi dimuat. Klik Simpan Pengaturan untuk menyimpan.');
      } catch {
        onNotify('Gambar sidebar ditampilkan sementara (gagal disimpan permanen di browser).', 'error');
      }
    } finally {
      setUploadingSidebarBg(false);
    }
  };

  const handleRemoveSidebarBg = async () => {
    await deleteDocumentBlob(CUSTOM_SIDEBAR_BG_BLOB_ID).catch(() => {});
    onCustomSidebarBgChanged(null);
    updateDraft({
      ...draft,
      sidebarBgType: 'gradient',
      sidebarBgImageId: undefined,
      sidebarBgImageName: undefined,
    });
    onNotify('Gambar background menu navigasi dihapus. Klik Simpan Pengaturan untuk menyimpan.');
  };

  const handleCancel = () => {
    setDraft(settings);
    onCancel();
  };

  const barRadius = getBarRadius(draft.barCornerStyle);
  const hBarRadius = getBarRadius(draft.barCornerStyle, true);

  return (
    <div className={`space-y-5 ${isDirty ? 'pb-32 lg:pb-20' : ''}`}>
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#0F172A]">Seting Tampilan</h2>
          <p className="text-xs sm:text-sm text-[#64748B]">
            {isDirty
              ? 'Ada perubahan belum disimpan · Klik Simpan Pengaturan agar perubahan permanen'
              : 'Atur warna, animasi warna/tombol/icon, statistik, background, tampilan sub menu, dan warna tabel'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={onReset}
            className="btn-secondary inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[42px] text-xs sm:text-sm font-medium text-[#475569] bg-white border border-[#CBD5E1] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Default
          </button>
          {isDirty && (
            <button
              type="button"
              onClick={handleCancel}
              className="btn-secondary inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[42px] text-xs sm:text-sm font-medium text-[#475569] bg-white border border-[#CBD5E1] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
            >
              <Undo2 className="w-4 h-4" />
              Batal
            </button>
          )}
          <button
            type="button"
            disabled={!isDirty}
            onClick={() => onSave(draft)}
            className="btn-primary flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[42px] text-xs sm:text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            <Save className="w-4 h-4" />
            Simpan Pengaturan
          </button>
        </div>
      </div>

      {/* Sub-Menu Tabs */}
      <div
        className="flex items-center gap-1.5 p-1.5 bg-white/90 border border-[#E2E8F0] rounded-2xl shadow-xs overflow-x-auto no-scrollbar max-w-full"
        role="tablist"
        aria-label="Kategori seting tampilan"
      >
        {SUB_TABS.map(({ key, label, icon: Icon }) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(key)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-semibold rounded-xl whitespace-nowrap shrink-0 ${
                isActive
                  ? 'btn-primary shadow-sm'
                  : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: WARNA */}
      {activeTab === 'warna' && (
        <div className="view-enter grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Preset Themes */}
          <div className="xl:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-5 shadow-sm">
            <div>
              <h3 className="text-base font-semibold text-[#0F172A]">Preset Tema Warna</h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Pilih kombinasi warna siap pakai untuk melihat pratinjau langsung seluruh halaman
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {THEME_PRESETS.map((preset) => {
                const selected = draft.themePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className={`card-lift text-left p-3.5 rounded-xl border transition-colors ${
                      selected
                        ? 'border-[#0F172A] bg-[#F8FAFC] ring-2 ring-offset-1 ring-[#0F172A]/15'
                        : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-3">
                      <span
                        className="w-6 h-6 rounded-lg shadow-inner"
                        style={{ backgroundColor: preset.primaryColor }}
                      />
                      <span
                        className="w-6 h-6 rounded-lg shadow-inner"
                        style={{ backgroundColor: preset.secondaryColor }}
                      />
                      <span
                        className="w-6 h-6 rounded-lg shadow-inner"
                        style={{ backgroundColor: preset.sidebarBg }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-sm font-semibold text-[#0F172A] truncate">
                        {preset.label}
                      </span>
                      {selected && <Check className="w-4 h-4 text-[#0F172A] shrink-0" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-[#F1F5F9]">
              <h4 className="text-sm font-semibold text-[#0F172A] mb-3">Gaya Kartu Ringkasan</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    ['soft', 'Berwarna Lembut', 'Gradasi pastel halus pada kartu KPI'],
                    ['clean', 'Putih Bersih', 'Tampilan minimalis putih polos'],
                    ['bold', 'Kontras Tinggi', 'Bayangan tegas dan batas lebih jelas'],
                  ] as Array<[CardStyle, string, string]>
                ).map(([id, label, desc]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => patch('cardStyle', id)}
                    className={`text-left p-3.5 rounded-xl border ${
                      draft.cardStyle === id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                        : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#0F172A]">{label}</p>
                    <p className="text-xs text-[#64748B] mt-0.5">{desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Custom Color Pickers */}
          <div className="xl:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-5 shadow-sm">
            <div>
              <h3 className="text-base font-semibold text-[#0F172A]">Atur Warna Sendiri</h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Sesuaikan warna utama, sekunder, dan sidebar secara bebas
              </p>
            </div>

            <div className="space-y-4">
              <label className="flex items-center justify-between gap-4 p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                <div>
                  <span className="block text-sm font-semibold text-[#0F172A]">Warna Utama</span>
                  <span className="block text-xs font-mono text-[#64748B]">
                    {draft.primaryColor.toUpperCase()}
                  </span>
                </div>
                <input
                  type="color"
                  value={draft.primaryColor}
                  onChange={(e) =>
                    updateDraft({
                      ...draft,
                      themePreset: 'custom',
                      primaryColor: e.target.value,
                    })
                  }
                  className="w-12 h-10 rounded-lg border border-[#CBD5E1] cursor-pointer bg-white p-0.5"
                />
              </label>

              <label className="flex items-center justify-between gap-4 p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                <div>
                  <span className="block text-sm font-semibold text-[#0F172A]">Warna Sekunder</span>
                  <span className="block text-xs font-mono text-[#64748B]">
                    {draft.secondaryColor.toUpperCase()}
                  </span>
                </div>
                <input
                  type="color"
                  value={draft.secondaryColor}
                  onChange={(e) =>
                    updateDraft({
                      ...draft,
                      themePreset: 'custom',
                      secondaryColor: e.target.value,
                    })
                  }
                  className="w-12 h-10 rounded-lg border border-[#CBD5E1] cursor-pointer bg-white p-0.5"
                />
              </label>

              <div className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <span className="block text-sm font-semibold text-[#0F172A]">Warna Sidebar</span>
                    <span className="block text-xs font-mono text-[#64748B]">
                      {draft.sidebarBg.toUpperCase()}
                    </span>
                  </div>
                  <input
                    type="color"
                    value={draft.sidebarBg}
                    onChange={(e) =>
                      updateDraft({
                        ...draft,
                        themePreset: 'custom',
                        sidebarBg: e.target.value,
                      })
                    }
                    className="w-12 h-10 rounded-lg border border-[#CBD5E1] cursor-pointer bg-white p-0.5"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {SIDEBAR_SWATCHES.map((sw) => (
                    <button
                      key={sw.color}
                      type="button"
                      title={sw.label}
                      onClick={() =>
                        updateDraft({
                          ...draft,
                          themePreset: 'custom',
                          sidebarBg: sw.color,
                        })
                      }
                      className={`w-8 h-8 rounded-lg border-2 ${
                        draft.sidebarBg.toLowerCase() === sw.color.toLowerCase()
                          ? 'border-[var(--accent-primary)] scale-110'
                          : 'border-white shadow-sm'
                      }`}
                      style={{ backgroundColor: sw.color }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ANIMASI WARNA */}
      {activeTab === 'animasi-warna' && (
        <div className="view-enter bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-6 shadow-sm">
          <div>
            <h3 className="text-base font-semibold text-[#0F172A]">Pengaturan Animasi Warna</h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Mengatur gerak gradasi pada garis header atas, aksen tombol utama, dan nuansa latar belakang
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {(
              [
                ['none', 'Mati', 'Warna statis tanpa pergerakan animasi'],
                ['flow', 'Gradasi Mengalir', 'Warna berpindah halus mengikuti gradasi'],
                ['shimmer', 'Kilau Lembut', 'Efek kilau menyapu dari kiri ke kanan'],
                ['pulse', 'Napas Warna', 'Cahaya warna meredup dan terang perlahan'],
              ] as Array<[ColorAnimMode, string, string]>
            ).map(([id, label, desc]) => {
              const selected = draft.colorAnim === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => patch('colorAnim', id)}
                  className={`card-lift text-left p-4 rounded-xl border ${
                    selected
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                      : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#0F172A]">{label}</span>
                    {selected && <Check className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />}
                  </div>
                  <p className="text-xs text-[#64748B] mt-1">{desc}</p>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#F1F5F9]">
            <h4 className="text-sm font-semibold text-[#0F172A] mb-3">Kecepatan Animasi</h4>
            <div className="inline-flex flex-wrap gap-2">
              {(
                [
                  ['slow', 'Lambat'],
                  ['normal', 'Normal'],
                  ['fast', 'Cepat'],
                ] as Array<[AnimSpeed, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => patch('colorAnimSpeed', id)}
                  className={`px-4 py-2 text-sm font-semibold rounded-xl border ${
                    draft.colorAnimSpeed === id
                      ? 'btn-primary border-transparent'
                      : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Live Preview Strip */}
          <div className="rounded-2xl border border-[#E2E8F0] overflow-hidden">
            <div className="app-ambient-bar h-3 w-full" />
            <div className="p-5 flex flex-wrap items-center justify-between gap-4 bg-[#F8FAFC]">
              <div>
                <p className="text-sm font-semibold text-[#0F172A]">Pratinjau Animasi Warna</p>
                <p className="text-xs text-[#64748B]">
                  Mode aktif: <strong>{draft.colorAnim}</strong> · Kecepatan:{' '}
                  <strong>{draft.colorAnimSpeed}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNotify('Animasi warna terlihat aktif!')}
                className="btn-primary px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
              >
                Contoh Tombol Berwarna
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ANIMASI TOMBOL */}
      {activeTab === 'animasi-tombol' && (
        <div className="view-enter bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-6 shadow-sm">
          <div>
            <h3 className="text-base font-semibold text-[#0F172A]">Pengaturan Animasi Tombol</h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Pilih gaya gerak dan sudut tombol fungsi di seluruh aplikasi
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {(
              [
                ['shine', 'Angkat & Kilau', 'Tombol naik dengan kilau menyapu'],
                ['bounce', 'Memantul', 'Gerak pegas ceria saat disentuh'],
                ['pulse', 'Denyut Lembut', 'Denyutan fokus saat diarahkan'],
                ['smooth', 'Halus', 'Gerak tenang dan minimalis'],
                ['minimal', 'Minimal', 'Tanpa gerak, hanya ubah warna'],
              ] as Array<[ButtonAnimMode, string, string]>
            ).map(([id, label, desc]) => {
              const selected = draft.buttonAnim === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => patch('buttonAnim', id)}
                  className={`card-lift text-left p-3.5 rounded-xl border ${
                    selected
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                      : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-semibold text-[#0F172A]">{label}</span>
                    {selected && <Check className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />}
                  </div>
                  <p className="text-xs text-[#64748B] mt-1">{desc}</p>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#F1F5F9]">
            <h4 className="text-sm font-semibold text-[#0F172A] mb-3">Bentuk Sudut Tombol</h4>
            <div className="inline-flex flex-wrap gap-2">
              {(
                [
                  ['sharp', 'Tajam'],
                  ['medium', 'Sedang'],
                  ['pill', 'Bulat'],
                ] as Array<[ButtonRadius, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => patch('buttonRadius', id)}
                  className={`px-4 py-2 text-sm font-semibold border ${
                    draft.buttonRadius === id
                      ? 'btn-indigo border-transparent'
                      : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                  }`}
                  style={{
                    borderRadius: id === 'sharp' ? '6px' : id === 'pill' ? '9999px' : '12px',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Test Area */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#0F172A]">Uji Coba Animasi Tombol</p>
              <span className="text-xs text-[#64748B] font-mono tabular-nums">
                Diklik: {demoClicks}×
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setDemoClicks((c) => c + 1)}
                className="btn-primary px-5 py-2.5 text-sm font-semibold"
              >
                Tombol Utama
              </button>
              <button
                type="button"
                onClick={() => setDemoClicks((c) => c + 1)}
                className="btn-indigo px-5 py-2.5 text-sm font-semibold"
              >
                Tombol Sekunder
              </button>
              <button
                type="button"
                onClick={() => setDemoClicks((c) => c + 1)}
                className="btn-emerald px-5 py-2.5 text-sm font-semibold"
              >
                Simpan Data
              </button>
              <button
                type="button"
                onClick={() => setDemoClicks((c) => c + 1)}
                className="btn-rose px-5 py-2.5 text-sm font-semibold"
              >
                Hapus Data
              </button>
              <button
                type="button"
                onClick={() => setDemoClicks((c) => c + 1)}
                className="btn-secondary px-5 py-2.5 text-sm font-semibold bg-white border border-[#CBD5E1] text-[#334155]"
              >
                Tombol Biasa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB: ANIMASI ICON */}
      {activeTab === 'animasi-icon' && (
        <div className="view-enter bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-6 shadow-sm">
          <div>
            <h3 className="text-base font-semibold text-[#0F172A]">Pengaturan Animasi Icon Bergerak</h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Atur gerakan icon secara terpisah saat blok berhenti (diam) maupun saat disentuh, lengkap dengan warna-warni icon
            </p>
          </div>

          {/* 1. Animasi Saat Blok Berhenti (Idle) */}
          <div className="space-y-3">
            <div>
              <h4 className="text-sm font-semibold text-[#0F172A]">Animasi Saat Blok Berhenti</h4>
              <p className="text-xs text-[#64748B] mt-0.5">
                Gerakan icon ketika menu, tombol, atau kartu blok sedang diam (tidak disentuh)
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {ICON_ANIM_OPTIONS.map(({ id, label, idleDesc, icon: DemoIcon, demoClass }) => {
                const selected = draft.iconIdleAnim === id;
                return (
                  <button
                    key={`idle-${id}`}
                    type="button"
                    onClick={() =>
                      updateDraft({
                        ...draft,
                        iconIdleAnim: id,
                        iconAnim: id !== 'none' ? id : draft.iconTouchAnim,
                      })
                    }
                    className={`card-lift text-left p-4 rounded-xl border ${
                      selected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                        : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="w-9 h-9 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[var(--accent-primary)] shadow-xs">
                        <DemoIcon className={`w-4 h-4 icon-demo ${demoClass}`} />
                      </span>
                      {selected && <Check className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />}
                    </div>
                    <p className="text-sm font-semibold text-[#0F172A]">{label}</p>
                    <p className="text-xs text-[#64748B] mt-0.5">{idleDesc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Animasi Saat Disentuh (Hover / Tap) */}
          <div className="pt-4 border-t border-[#F1F5F9] space-y-3">
            <div>
              <h4 className="text-sm font-semibold text-[#0F172A]">Animasi Saat Disentuh</h4>
              <p className="text-xs text-[#64748B] mt-0.5">
                Gerakan icon ketika kursor diarahkan atau tombol/kartu disentuh
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {ICON_ANIM_OPTIONS.map(({ id, label, touchDesc, icon: DemoIcon, demoClass }) => {
                const selected = draft.iconTouchAnim === id;
                return (
                  <button
                    key={`touch-${id}`}
                    type="button"
                    onClick={() =>
                      updateDraft({
                        ...draft,
                        iconTouchAnim: id,
                        iconAnim: id !== 'none' ? id : draft.iconIdleAnim,
                      })
                    }
                    className={`card-lift text-left p-4 rounded-xl border ${
                      selected
                        ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary-soft)]'
                        : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="w-9 h-9 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[var(--accent-secondary)] shadow-xs">
                        <DemoIcon className={`w-4 h-4 icon-demo ${demoClass}`} />
                      </span>
                      {selected && <Check className="w-4 h-4 text-[var(--accent-secondary)] shrink-0" />}
                    </div>
                    <p className="text-sm font-semibold text-[#0F172A]">{label}</p>
                    <p className="text-xs text-[#64748B] mt-0.5">{touchDesc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-[#F1F5F9]">
            <div className="mb-3">
              <h4 className="text-sm font-semibold text-[#0F172A]">Warna-warni Icon</h4>
              <p className="text-xs text-[#64748B] mt-0.5">
                Pilih palet warna animasi yang berganti halus pada icon aplikasi
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
              {(
                [
                  [
                    'default',
                    'Warna Asli',
                    'Ikuti warna tombol & tema',
                    'linear-gradient(135deg, #94a3b8, #475569)',
                    '',
                  ],
                  [
                    'rainbow',
                    'Pelangi',
                    'Merah, kuning, hijau, biru, ungu',
                    'linear-gradient(135deg, #f43f5e, #f59e0b, #10b981, #06b6d4, #3b82f6, #a855f7)',
                    'icon-color-demo-rainbow',
                  ],
                  [
                    'neon',
                    'Neon Cerah',
                    'Kilau neon kontras tinggi',
                    'linear-gradient(135deg, #ff2a85, #facc15, #22d3ee, #a3e635)',
                    'icon-color-demo-neon',
                  ],
                  [
                    'pastel',
                    'Pastel Lembut',
                    'Gradasi warna pastel kalem',
                    'linear-gradient(135deg, #fb7185, #fdba74, #6ee7b7, #93c5fd)',
                    'icon-color-demo-pastel',
                  ],
                  [
                    'sunset',
                    'Senja Hangat',
                    'Merah muda, oranye, kuning',
                    'linear-gradient(135deg, #f43f5e, #fb923c, #facc15)',
                    'icon-color-demo-sunset',
                  ],
                  [
                    'ocean',
                    'Samudra Segar',
                    'Teal, sian, dan biru laut',
                    'linear-gradient(135deg, #14b8a6, #06b6d4, #3b82f6)',
                    'icon-color-demo-ocean',
                  ],
                ] as Array<[IconColorMode, string, string, string, string]>
              ).map(([id, label, desc, swatchBg, demoColorClass]) => {
                const selected = draft.iconColorMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => patch('iconColorMode', id)}
                    className={`card-lift text-left p-4 rounded-xl border ${
                      selected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                        : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="w-9 h-9 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center shadow-xs">
                        <Sparkles
                          className={`w-4 h-4 icon-demo ${
                            demoColorClass || 'text-[#64748B]'
                          }`}
                        />
                      </span>
                      {selected && (
                        <Check className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                      )}
                    </div>
                    <span
                      className="block h-1.5 w-full rounded-full mb-2.5"
                      style={{ backgroundImage: swatchBg }}
                    />
                    <p className="text-sm font-semibold text-[#0F172A]">{label}</p>
                    <p className="text-xs text-[#64748B] mt-0.5">{desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-[#F1F5F9]">
            <h4 className="text-sm font-semibold text-[#0F172A] mb-3">Kapan Warna-warni Icon Aktif?</h4>
            <div className="inline-flex flex-wrap gap-2">
              {(
                [
                  ['hover', 'Saat Disentuh'],
                  ['always', 'Berjalan Terus'],
                ] as Array<[IconAnimTrigger, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => patch('iconAnimTrigger', id)}
                  className={`px-4 py-2 text-sm font-semibold rounded-xl border ${
                    draft.iconAnimTrigger === id
                      ? 'btn-indigo border-transparent'
                      : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Icon Test Area */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#0F172A]">Uji Coba Animasi Icon</p>
              <span className="text-xs text-[#64748B]">
                Diam/Berhenti: <strong>{ICON_ANIM_OPTIONS.find((o) => o.id === draft.iconIdleAnim)?.label}</strong>
                {' · '}
                Saat Disentuh: <strong>{ICON_ANIM_OPTIONS.find((o) => o.id === draft.iconTouchAnim)?.label}</strong>
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  className="btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-4 h-4" />
                  Menu Utama
                </button>
                <button
                  type="button"
                  className="btn-indigo inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
                >
                  <Bell className="w-4 h-4" />
                  Notifikasi
                </button>
                <button
                  type="button"
                  className="btn-emerald inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
                >
                  <Save className="w-4 h-4" />
                  Simpan
                </button>
                <button
                  type="button"
                  className="btn-rose inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0"
                >
                  <Heart className="w-4 h-4" />
                  Favorit
                </button>
                <button
                  type="button"
                  className="btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-white border border-[#CBD5E1] text-[#334155] whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-4 h-4" />
                  Segarkan
                </button>
              </div>
              <div className="md:col-span-4 theme-kpi-card card-lift bg-white border border-[#E2E8F0] rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#0F172A]">Contoh Blok Kartu</p>
                  <p className="text-[11px] text-[#64748B]">Sentuh / arahkan kursor</p>
                </div>
                <span className="w-9 h-9 rounded-lg bg-[#ECFEFF] text-[#0891B2] flex items-center justify-center shrink-0">
                  <Wand2 className="w-4 h-4" />
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: BENTUK STATISTIK */}
      {activeTab === 'statistik' && (
        <div className="view-enter space-y-5">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            {/* Pengaturan Grafik Ketidakhadiran */}
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4 shadow-sm">
              <div>
                <h3 className="text-base font-semibold text-[#0F172A]">Grafik Ketidakhadiran</h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Pilih bentuk grafik Sakit, Izin, dan Alpha pada Dashboard
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['bar', 'Batang (Bar)'],
                    ['line', 'Garis (Line)'],
                    ['area', 'Area'],
                    ['horizontal-bar', 'Batang Horizontal'],
                  ] as Array<[AttendanceChartType, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => patch('attendanceChartType', id)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-xl border ${
                      draft.attendanceChartType === id
                        ? 'btn-primary border-transparent'
                        : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="h-[210px] w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  {draft.attendanceChartType === 'line' ? (
                    <LineChart data={PREVIEW_DATA} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                      {draft.showChartGrid && <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />}
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Line type="monotone" dataKey="Sakit" stroke="#D97706" strokeWidth={2.5} dot={{ r: 3.5 }} />
                      <Line type="monotone" dataKey="Izin" stroke={draft.secondaryColor} strokeWidth={2.5} dot={{ r: 3.5 }} />
                      <Line type="monotone" dataKey="Alpha" stroke="#DC2626" strokeWidth={2.5} dot={{ r: 3.5 }} />
                    </LineChart>
                  ) : draft.attendanceChartType === 'area' ? (
                    <AreaChart data={PREVIEW_DATA} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                      {draft.showChartGrid && <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />}
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Area type="monotone" dataKey="Sakit" stroke="#D97706" fill="#D97706" fillOpacity={0.18} />
                      <Area type="monotone" dataKey="Izin" stroke={draft.secondaryColor} fill={draft.secondaryColor} fillOpacity={0.18} />
                      <Area type="monotone" dataKey="Alpha" stroke="#DC2626" fill="#DC2626" fillOpacity={0.18} />
                    </AreaChart>
                  ) : draft.attendanceChartType === 'horizontal-bar' ? (
                    <BarChart data={PREVIEW_DATA} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 0 }}>
                      {draft.showChartGrid && <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />}
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <YAxis type="category" dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} width={34} />
                      <Tooltip />
                      <Bar dataKey="Sakit" fill="#D97706" radius={hBarRadius} maxBarSize={14} />
                      <Bar dataKey="Izin" fill={draft.secondaryColor} radius={hBarRadius} maxBarSize={14} />
                      <Bar dataKey="Alpha" fill="#DC2626" radius={hBarRadius} maxBarSize={14} />
                    </BarChart>
                  ) : (
                    <BarChart data={PREVIEW_DATA} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                      {draft.showChartGrid && <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />}
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Bar dataKey="Sakit" fill="#D97706" radius={barRadius} maxBarSize={22} />
                      <Bar dataKey="Izin" fill={draft.secondaryColor} radius={barRadius} maxBarSize={22} />
                      <Bar dataKey="Alpha" fill="#DC2626" radius={barRadius} maxBarSize={22} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>

            {/* Pengaturan Grafik Kas */}
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4 shadow-sm">
              <div>
                <h3 className="text-base font-semibold text-[#0F172A]">Grafik Saldo Kas Kelas</h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Pilih bentuk grafik perkembangan saldo kas kelas pada Dashboard
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['area', 'Area'],
                    ['line', 'Garis (Line)'],
                    ['bar', 'Batang (Bar)'],
                  ] as Array<[CashChartType, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => patch('cashChartType', id)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-xl border ${
                      draft.cashChartType === id
                        ? 'btn-primary border-transparent'
                        : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="h-[210px] w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  {draft.cashChartType === 'line' ? (
                    <LineChart data={PREVIEW_DATA} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                      {draft.showChartGrid && <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />}
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}rb`} />
                      <Tooltip />
                      <Line type="monotone" dataKey="Saldo" stroke={draft.primaryColor} strokeWidth={2.5} dot={{ r: 4 }} />
                    </LineChart>
                  ) : draft.cashChartType === 'bar' ? (
                    <BarChart data={PREVIEW_DATA} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                      {draft.showChartGrid && <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />}
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}rb`} />
                      <Tooltip />
                      <Bar dataKey="Saldo" fill={draft.primaryColor} radius={barRadius} maxBarSize={36} />
                    </BarChart>
                  ) : (
                    <AreaChart data={PREVIEW_DATA} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                      {draft.showChartGrid && <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />}
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}rb`} />
                      <Tooltip />
                      <Area type="monotone" dataKey="Saldo" stroke={draft.primaryColor} fill={draft.primaryColor} fillOpacity={0.22} strokeWidth={2.5} />
                    </AreaChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Detail Bentuk Batang & Grid */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-6 shadow-sm">
            <div className="space-y-2">
              <p className="text-sm font-semibold text-[#0F172A]">Gaya Sudut Batang</p>
              <div className="inline-flex flex-wrap gap-2">
                {(
                  [
                    ['sharp', 'Lancip'],
                    ['rounded', 'Membulat'],
                    ['capsule', 'Kapsul'],
                  ] as Array<[BarCornerStyle, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => patch('barCornerStyle', id)}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border ${
                      draft.barCornerStyle === id
                        ? 'btn-indigo border-transparent'
                        : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-semibold text-[#0F172A]">Garis Grid Grafik</p>
              <div className="inline-flex gap-2">
                <button
                  type="button"
                  onClick={() => patch('showChartGrid', true)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border ${
                    draft.showChartGrid
                      ? 'btn-primary border-transparent'
                      : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                  }`}
                >
                  Tampilkan
                </button>
                <button
                  type="button"
                  onClick={() => patch('showChartGrid', false)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border ${
                    !draft.showChartGrid
                      ? 'btn-primary border-transparent'
                      : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                  }`}
                >
                  Sembunyikan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: BACKGROUND */}
      {activeTab === 'background' && (
        <div className="view-enter grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-7 space-y-5">
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-6 shadow-sm">
              <div>
                <h3 className="text-base font-semibold text-[#0F172A]">Background Halaman Utama</h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Atur latar belakang area konten utama menggunakan warna, pola, atau gambar sendiri
                </p>
              </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {(
                [
                  ['gradient', 'Gradasi'],
                  ['solid', 'Polos'],
                  ['dots', 'Pola Titik'],
                  ['grid', 'Pola Kotak'],
                  ['image', 'Gambar'],
                ] as Array<[BackgroundType, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => patch('bgType', id)}
                  className={`px-3 py-2.5 text-xs font-semibold rounded-xl border ${
                    draft.bgType === id
                      ? 'btn-primary border-transparent'
                      : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Warna Dasar & Intensitas */}
            <div className="space-y-4 pt-4 border-t border-[#F1F5F9]">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">Warna Dasar Background</p>
                  <p className="text-xs font-mono text-[#64748B]">
                    {draft.bgBaseColor.toUpperCase()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {BG_BASE_SWATCHES.map((sw) => (
                    <button
                      key={sw.color}
                      type="button"
                      title={sw.label}
                      onClick={() => patch('bgBaseColor', sw.color)}
                      className={`w-7 h-7 rounded-lg border-2 ${
                        draft.bgBaseColor.toLowerCase() === sw.color.toLowerCase()
                          ? 'border-[var(--accent-primary)] scale-110'
                          : 'border-[#CBD5E1]'
                      }`}
                      style={{ backgroundColor: sw.color }}
                    />
                  ))}
                  <input
                    type="color"
                    value={draft.bgBaseColor}
                    onChange={(e) => patch('bgBaseColor', e.target.value)}
                    className="w-10 h-8 rounded-lg border border-[#CBD5E1] cursor-pointer bg-white p-0.5"
                  />
                </div>
              </div>

              {draft.bgType !== 'solid' && draft.bgType !== 'image' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium text-[#475569]">
                    <span>Intensitas Warna / Pola</span>
                    <span className="font-mono tabular-nums">{draft.bgAmbientOpacity}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={draft.bgAmbientOpacity}
                    onChange={(e) => patch('bgAmbientOpacity', Number(e.target.value))}
                    className="w-full accent-[#0d9488]"
                  />
                </div>
              )}
            </div>

            {/* Custom Background Image Upload */}
            <div className="space-y-4 pt-4 border-t border-[#F1F5F9]">
              <div>
                <h4 className="text-sm font-semibold text-[#0F172A]">Gambar Background Sendiri</h4>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Format JPG, PNG, WEBP, atau GIF · Maks. 5 MB · Bisa ditampilkan juga di menu navigasi (sidebar)
                </p>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setBgDragActive(true);
                }}
                onDragLeave={() => setBgDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setBgDragActive(false);
                  handleUploadBg(e.dataTransfer.files?.[0]);
                }}
                onClick={() => bgFileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    bgFileInputRef.current?.click();
                  }
                }}
                className={`flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-xl border-2 border-dashed cursor-pointer transition-colors ${
                  bgDragActive
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                    : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[var(--accent-primary)] hover:bg-[#F0FDFA]/50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[var(--accent-primary)] shrink-0 shadow-xs">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F172A] truncate">
                      {uploadingBg
                        ? 'Memuat gambar...'
                        : customBgPreviewUrl
                          ? draft.bgImageName || 'Gambar background aktif'
                          : 'Klik atau seret gambar ke sini'}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      {customBgPreviewUrl
                        ? 'Klik area ini untuk mengganti gambar'
                        : 'Otomatis diterapkan ke latar utama & menu navigasi'}
                    </p>
                  </div>
                </div>
                <span className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  {customBgPreviewUrl ? 'Ganti' : 'Pilih Gambar'}
                </span>
              </div>

              <input
                ref={bgFileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => {
                  handleUploadBg(e.target.files?.[0]);
                  e.target.value = '';
                }}
                className="hidden"
              />

              {customBgPreviewUrl && (
                <div className="space-y-4 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-[#475569]">Mode Tampilan Gambar</p>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            ['cover', 'Penuh (Cover)'],
                            ['contain', 'Pas (Contain)'],
                            ['tile', 'Berulang (Tile)'],
                          ] as Array<[BackgroundFit, string]>
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => patch('bgImageFit', id)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap ${
                              draft.bgImageFit === id
                                ? 'btn-primary border-transparent'
                                : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleRemoveBg}
                      className="btn-danger inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#E11D48] bg-white border border-[#FECDD3] whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus Gambar
                    </button>
                  </div>

                  {/* Toggle ikuti gambar utama ketika sidebar mode bukan gambar khusus */}
                  {draft.sidebarBgType !== 'image' && (
                    <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                      <div>
                        <p className="text-xs font-semibold text-[#0F172A]">
                          Ikuti Gambar Ini di Menu Navigasi (Sidebar)
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          Matikan atau pilih gambar berbeda di bagian Background Menu Navigasi di bawah
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => patch('bgApplyToSidebar', true)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap ${
                            draft.bgApplyToSidebar !== false
                              ? 'btn-primary border-transparent'
                              : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                          }`}
                        >
                          Aktif
                        </button>
                        <button
                          type="button"
                          onClick={() => patch('bgApplyToSidebar', false)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap ${
                            draft.bgApplyToSidebar === false
                              ? 'btn-primary border-transparent'
                              : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                          }`}
                        >
                          Mati
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-medium text-[#475569]">
                      <span>Opasitas Lapisan Warna (Keterbacaan Teks)</span>
                      <span className="font-mono tabular-nums">{draft.bgOverlayOpacity}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={90}
                      value={draft.bgOverlayOpacity}
                      onChange={(e) => patch('bgOverlayOpacity', Number(e.target.value))}
                      className="w-full accent-[#0d9488]"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-medium text-[#475569]">
                      <span>Blur Background</span>
                      <span className="font-mono tabular-nums">{draft.bgBlur}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={16}
                      value={draft.bgBlur}
                      onChange={(e) => patch('bgBlur', Number(e.target.value))}
                      className="w-full accent-[#0d9488]"
                    />
                  </div>
                </div>
              )}
            </div>
            </div>

            {/* Independent Sidebar Background Card */}
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-6 shadow-sm">
              <div>
                <h3 className="text-base font-semibold text-[#0F172A]">
                  Background Menu Navigasi (Sidebar)
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Atur warna, pola, atau sisipkan gambar berbeda khusus untuk panel menu navigasi kiri
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {(
                  [
                    ['gradient', 'Gradasi'],
                    ['solid', 'Polos'],
                    ['dots', 'Pola Titik'],
                    ['grid', 'Pola Kotak'],
                    ['image', 'Gambar'],
                  ] as Array<[BackgroundType, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => patch('sidebarBgType', id)}
                    className={`px-3 py-2.5 text-xs font-semibold rounded-xl border ${
                      draft.sidebarBgType === id
                        ? 'btn-indigo border-transparent'
                        : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Warna Dasar Sidebar */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#F1F5F9]">
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">Warna Dasar Sidebar</p>
                  <p className="text-xs font-mono text-[#64748B]">
                    {draft.sidebarBg.toUpperCase()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {SIDEBAR_SWATCHES.map((sw) => (
                    <button
                      key={sw.color}
                      type="button"
                      title={sw.label}
                      onClick={() =>
                        updateDraft({
                          ...draft,
                          themePreset: 'custom',
                          sidebarBg: sw.color,
                        })
                      }
                      className={`w-7 h-7 rounded-lg border-2 ${
                        draft.sidebarBg.toLowerCase() === sw.color.toLowerCase()
                          ? 'border-[var(--accent-primary)] scale-110'
                          : 'border-[#CBD5E1]'
                      }`}
                      style={{ backgroundColor: sw.color }}
                    />
                  ))}
                  <input
                    type="color"
                    value={draft.sidebarBg}
                    onChange={(e) =>
                      updateDraft({
                        ...draft,
                        themePreset: 'custom',
                        sidebarBg: e.target.value,
                      })
                    }
                    className="w-10 h-8 rounded-lg border border-[#CBD5E1] cursor-pointer bg-white p-0.5"
                  />
                </div>
              </div>

              {/* Upload Gambar Khusus Sidebar */}
              <div className="space-y-4 pt-4 border-t border-[#F1F5F9]">
                <div>
                  <h4 className="text-sm font-semibold text-[#0F172A]">
                    Gambar Khusus Menu Navigasi (Berbeda)
                  </h4>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Unggah gambar lain agar sidebar tampil beda dari background halaman utama
                  </p>
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setSidebarBgDragActive(true);
                  }}
                  onDragLeave={() => setSidebarBgDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setSidebarBgDragActive(false);
                    handleUploadSidebarBg(e.dataTransfer.files?.[0]);
                  }}
                  onClick={() => sidebarBgFileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      sidebarBgFileInputRef.current?.click();
                    }
                  }}
                  className={`flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-xl border-2 border-dashed cursor-pointer transition-colors ${
                    sidebarBgDragActive
                      ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary-soft)]'
                      : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[var(--accent-secondary)] hover:bg-[#EFF6FF]/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[var(--accent-secondary)] shrink-0 shadow-xs">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F172A] truncate">
                        {uploadingSidebarBg
                          ? 'Memuat gambar...'
                          : customSidebarBgPreviewUrl
                            ? draft.sidebarBgImageName || 'Gambar sidebar aktif'
                            : 'Klik atau seret gambar khusus sidebar'}
                      </p>
                      <p className="text-xs text-[#64748B]">
                        Format JPG, PNG, WEBP, atau GIF · Maks. 5 MB
                      </p>
                    </div>
                  </div>
                  <span className="btn-indigo inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    {customSidebarBgPreviewUrl ? 'Ganti' : 'Pilih Gambar'}
                  </span>
                </div>

                <input
                  ref={sidebarBgFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(e) => {
                    handleUploadSidebarBg(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                  className="hidden"
                />

                {customSidebarBgPreviewUrl && (
                  <div className="space-y-4 pt-1">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold text-[#475569]">Mode Tampilan Gambar</p>
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              ['cover', 'Penuh (Cover)'],
                              ['contain', 'Pas (Contain)'],
                              ['tile', 'Berulang (Tile)'],
                            ] as Array<[BackgroundFit, string]>
                          ).map(([id, label]) => (
                            <button
                              key={id}
                              type="button"
                              onClick={() => patch('sidebarBgImageFit', id)}
                              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap ${
                                draft.sidebarBgImageFit === id
                                  ? 'btn-indigo border-transparent'
                                  : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleRemoveSidebarBg}
                        className="btn-danger inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#E11D48] bg-white border border-[#FECDD3] whitespace-nowrap shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus Gambar
                      </button>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-medium text-[#475569]">
                        <span>Opasitas Lapisan Gelap (Keterbacaan Teks Putih)</span>
                        <span className="font-mono tabular-nums">
                          {draft.sidebarBgOverlayOpacity}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={90}
                        value={draft.sidebarBgOverlayOpacity}
                        onChange={(e) =>
                          patch('sidebarBgOverlayOpacity', Number(e.target.value))
                        }
                        className="w-full accent-[#2563eb]"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-medium text-[#475569]">
                        <span>Blur Background Sidebar</span>
                        <span className="font-mono tabular-nums">{draft.sidebarBgBlur}px</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={16}
                        value={draft.sidebarBgBlur}
                        onChange={(e) => patch('sidebarBgBlur', Number(e.target.value))}
                        className="w-full accent-[#2563eb]"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sticky Preview Box (Sidebar + Content Area) */}
          <div className="xl:col-span-5 xl:sticky xl:top-24 bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4 shadow-sm">
            <div>
              <h3 className="text-base font-semibold text-[#0F172A]">Pratinjau Background</h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Simulasi tampilan berbeda antara menu navigasi (kiri) dan area utama (kanan)
              </p>
            </div>
            <div className="relative h-64 rounded-xl border border-[#CBD5E1] overflow-hidden flex">
              {/* Mini Sidebar Preview (Independent) */}
              {(() => {
                const sbType = draft.sidebarBgType;
                const sbImgUrl =
                  sbType === 'image'
                    ? customSidebarBgPreviewUrl
                    : draft.bgType === 'image' &&
                        customBgPreviewUrl &&
                        draft.bgApplyToSidebar !== false
                      ? customBgPreviewUrl
                      : null;
                const sbFit =
                  sbType === 'image' ? draft.sidebarBgImageFit : draft.bgImageFit;
                const sbBlur =
                  sbType === 'image' ? draft.sidebarBgBlur : draft.bgBlur;
                const sbAlpha =
                  sbType === 'image'
                    ? draft.sidebarBgOverlayOpacity / 100
                    : Math.max(
                        0.4,
                        Math.min(0.88, 0.45 + (draft.bgOverlayOpacity / 100) * 0.45)
                      );
                return (
                  <div
                    className="relative w-28 shrink-0 border-r border-white/15 overflow-hidden flex flex-col p-2.5 gap-2"
                    style={{ backgroundColor: draft.sidebarBg }}
                  >
                    {(sbType === 'dots' || sbType === 'grid') && (
                      <div
                        className="absolute inset-0"
                        style={{
                          backgroundImage:
                            sbType === 'dots'
                              ? 'radial-gradient(rgba(255,255,255,0.22) 1.25px, transparent 1.25px)'
                              : 'linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)',
                          backgroundSize: sbType === 'dots' ? '12px 12px' : '16px 16px',
                        }}
                      />
                    )}
                    {sbImgUrl && (
                      <>
                        <div
                          className="absolute inset-0"
                          style={{
                            backgroundImage: `url("${sbImgUrl}")`,
                            backgroundSize:
                              sbFit === 'contain'
                                ? 'contain'
                                : sbFit === 'tile'
                                  ? '64px auto'
                                  : 'cover',
                            backgroundPosition:
                              sbFit === 'tile' ? 'top left' : 'center',
                            backgroundRepeat:
                              sbFit === 'tile' ? 'repeat' : 'no-repeat',
                            filter: sbBlur > 0 ? `blur(${sbBlur}px)` : undefined,
                            transform: sbBlur > 0 ? 'scale(1.08)' : undefined,
                          }}
                        />
                        <div
                          className="absolute inset-0"
                          style={{
                            backgroundColor: hexToRgba(draft.sidebarBg, sbAlpha),
                          }}
                        />
                      </>
                    )}
                    <div className="relative z-10 flex items-center gap-1.5 pb-1.5 border-b border-white/15">
                      <span
                        className="w-4 h-4 rounded shrink-0"
                        style={{ backgroundColor: draft.primaryColor }}
                      />
                      <span className="h-2 w-12 rounded bg-white/80" />
                    </div>
                    <div className="relative z-10 space-y-1.5 pt-1">
                      <span
                        className="block h-4 w-full rounded-md"
                        style={{ backgroundColor: draft.primaryColor }}
                      />
                      <span className="block h-3.5 w-full rounded-md bg-white/15" />
                      <span className="block h-3.5 w-full rounded-md bg-white/15" />
                      <span className="block h-3.5 w-full rounded-md bg-white/15" />
                    </div>
                    {sbType === 'image' && !customSidebarBgPreviewUrl && (
                      <button
                        type="button"
                        onClick={() => sidebarBgFileInputRef.current?.click()}
                        className="relative z-10 mt-auto px-1.5 py-1 rounded bg-white/90 text-[10px] font-semibold text-[#0F172A] leading-tight"
                      >
                        + Pilih gambar
                      </button>
                    )}
                  </div>
                );
              })()}

              {/* Mini Main Area Preview */}
              <div className="relative flex-1 overflow-hidden">
                {draft.bgType === 'image' && customBgPreviewUrl ? (
                  <>
                    <div
                      className="absolute inset-0"
                      style={{
                        backgroundImage: `url("${customBgPreviewUrl}")`,
                        backgroundSize:
                          draft.bgImageFit === 'contain'
                            ? 'contain'
                            : draft.bgImageFit === 'tile'
                              ? '96px auto'
                              : 'cover',
                        backgroundPosition:
                          draft.bgImageFit === 'tile' ? 'top left' : 'center',
                        backgroundRepeat:
                          draft.bgImageFit === 'tile' ? 'repeat' : 'no-repeat',
                        filter: draft.bgBlur > 0 ? `blur(${draft.bgBlur}px)` : undefined,
                        transform: draft.bgBlur > 0 ? 'scale(1.06)' : undefined,
                      }}
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        backgroundColor: draft.bgBaseColor,
                        opacity: draft.bgOverlayOpacity / 100,
                      }}
                    />
                  </>
                ) : (
                  <div
                    className="absolute inset-0"
                    style={{
                      backgroundColor: draft.bgBaseColor,
                      backgroundImage:
                        draft.bgType === 'solid' || draft.bgType === 'image'
                          ? 'none'
                          : draft.bgType === 'dots'
                            ? `radial-gradient(var(--bg-pattern-dot) 1.5px, transparent 1.5px)`
                            : draft.bgType === 'grid'
                              ? `linear-gradient(to right, var(--bg-pattern-grid) 1px, transparent 1px), linear-gradient(to bottom, var(--bg-pattern-grid) 1px, transparent 1px)`
                              : `radial-gradient(at 0% 0%, var(--bg-ambient-1) 0px, transparent 55%), radial-gradient(at 100% 100%, var(--bg-ambient-2) 0px, transparent 55%)`,
                      backgroundSize:
                        draft.bgType === 'dots'
                          ? '18px 18px'
                          : draft.bgType === 'grid'
                            ? '24px 24px'
                            : '100% 100%',
                    }}
                  />
                )}

                <div className="relative z-10 h-full p-3.5 flex flex-col justify-between">
                  {draft.bgType === 'image' && !customBgPreviewUrl ? (
                    <button
                      type="button"
                      onClick={() => bgFileInputRef.current?.click()}
                      className="m-auto px-3 py-2 rounded-xl bg-white/95 border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] shadow-sm hover:border-[var(--accent-primary)]"
                    >
                      + Klik untuk pilih gambar
                    </button>
                  ) : (
                    <>
                      <div className="bg-white/90 backdrop-blur-sm border border-white rounded-xl p-3 shadow-sm">
                        <p className="text-xs font-semibold text-[#0F172A]">Contoh Kartu Konten</p>
                        <p className="text-[11px] text-[#64748B] mt-0.5">
                          Pastikan teks tetap jelas dan nyaman dibaca.
                        </p>
                      </div>
                      <div className="flex justify-end">
                        <span className="btn-primary px-3 py-1.5 text-xs font-semibold">
                          Tombol Aktif
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="space-y-1 text-xs text-[#64748B]">
              <p className="truncate">
                Utama:{' '}
                <span className="font-medium text-[#0F172A]">
                  {draft.bgType === 'image' && draft.bgImageName
                    ? draft.bgImageName
                    : draft.bgType}
                </span>
              </p>
              <p className="truncate">
                Sidebar:{' '}
                <span className="font-medium text-[#0F172A]">
                  {draft.sidebarBgType === 'image' && draft.sidebarBgImageName
                    ? draft.sidebarBgImageName
                    : draft.sidebarBgType}
                </span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: SUB MENU (Full Per-Menu Customizer & Live Preview) */}
      {activeTab === 'sub-menu' && (
        <SubMenuCustomizer
          draft={draft}
          customBgPreviewUrl={customBgPreviewUrl}
          customSidebarBgPreviewUrl={customSidebarBgPreviewUrl}
          onUpdateDraft={updateDraft}
          onToggleMenu={toggleMenu}
          onNotify={onNotify}
        />
      )}

      {/* TAB 7: WARNA TABEL */}
      {activeTab === 'tabel-kolom' && (
        <div className="view-enter bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-[#0F172A]">Warna Tabel</h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Sesuaikan warna header, baris, sorot hover, garis batas, dan teks untuk seluruh tabel aplikasi
              </p>
            </div>
            <button
              type="button"
              onClick={() => updateDraft({ ...draft, ...DEFAULT_TABLE_COLORS })}
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#475569] bg-white border border-[#CBD5E1] hover:bg-[#F8FAFC] rounded-xl whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Warna Tabel
            </button>
          </div>

          {/* Preset Warna Tabel */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-[#475569]">Preset Warna Tabel Cepat</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {TABLE_COLOR_PRESETS.map((preset) => {
                const isSelected =
                  draft.tableHeaderBg.toLowerCase() === preset.tableHeaderBg.toLowerCase() &&
                  draft.tableHeaderText.toLowerCase() === preset.tableHeaderText.toLowerCase() &&
                  draft.tableBodyBg.toLowerCase() === preset.tableBodyBg.toLowerCase() &&
                  draft.tableRowHoverBg.toLowerCase() === preset.tableRowHoverBg.toLowerCase() &&
                  draft.tableBorderColor.toLowerCase() === preset.tableBorderColor.toLowerCase() &&
                  draft.tableTextColor.toLowerCase() === preset.tableTextColor.toLowerCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      updateDraft({
                        ...draft,
                        tableHeaderBg: preset.tableHeaderBg,
                        tableHeaderText: preset.tableHeaderText,
                        tableBodyBg: preset.tableBodyBg,
                        tableRowHoverBg: preset.tableRowHoverBg,
                        tableBorderColor: preset.tableBorderColor,
                        tableTextColor: preset.tableTextColor,
                      })
                    }
                    className={`card-lift p-2.5 rounded-xl border text-left ${
                      isSelected
                        ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary-soft)]'
                        : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div
                      className="rounded-lg overflow-hidden border mb-2"
                      style={{ borderColor: preset.tableBorderColor }}
                    >
                      <div
                        className="h-3.5 w-full"
                        style={{ backgroundColor: preset.tableHeaderBg }}
                      />
                      <div
                        className="h-3 w-full border-t"
                        style={{
                          backgroundColor: preset.tableBodyBg,
                          borderColor: preset.tableBorderColor,
                        }}
                      />
                      <div
                        className="h-3 w-full border-t"
                        style={{
                          backgroundColor: preset.tableRowHoverBg,
                          borderColor: preset.tableBorderColor,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-[#0F172A] truncate">
                        {preset.label}
                      </span>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Color Pickers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2 border-t border-[#F1F5F9]">
            {TABLE_COLOR_FIELDS.map(({ key, label, desc }) => (
              <div
                key={key}
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/60"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0F172A]">{label}</p>
                  <p className="text-[11px] text-[#64748B] mt-0.5">{desc}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="color"
                    aria-label={label}
                    value={draft[key]}
                    onChange={(e) => patch(key, e.target.value)}
                    className="w-9 h-9 rounded-lg border border-[#CBD5E1] cursor-pointer bg-white p-0.5"
                  />
                  <span className="font-mono text-[11px] text-[#475569] uppercase w-16">
                    {draft[key]}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Live Table Preview */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#475569]">Pratinjau Warna Tabel</p>
            <div
              className="rounded-xl border overflow-hidden"
              style={{ borderColor: draft.tableBorderColor }}
            >
              <div className="overflow-x-auto">
                <table className="app-table w-full text-sm">
                  <thead className="border-b text-left text-xs font-semibold">
                    <tr>
                      <th className="px-4 py-3 w-12 text-center">No</th>
                      <th className="px-4 py-3">Nama Contoh</th>
                      <th className="px-4 py-3">Kategori</th>
                      <th className="px-4 py-3 text-right">Nilai</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {[
                      { no: 1, nama: 'Budi Santoso', kat: 'Ketua Kelas', val: 'Rp25.000' },
                      { no: 2, nama: 'Siti Rahma', kat: 'Bendahara', val: 'Rp50.000' },
                      { no: 3, nama: 'Ahmad Fauzi', kat: 'Anggota', val: 'Rp25.000' },
                    ].map((row) => (
                      <tr key={row.no}>
                        <td className="px-4 py-3 text-center font-mono text-xs tabular-nums">
                          {row.no}
                        </td>
                        <td className="px-4 py-3 font-medium">{row.nama}</td>
                        <td className="px-4 py-3 text-xs opacity-80">{row.kat}</td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums">
                          {row.val}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Bottom Save Bar when Dirty */}
      {isDirty && (
        <div className="fixed bottom-[74px] lg:bottom-4 right-3 left-3 lg:left-[284px] z-20 flex justify-center pointer-events-none no-print">
          <div className="pointer-events-auto modal-enter flex flex-wrap items-center justify-between gap-3 sm:gap-4 px-4 sm:px-5 py-3 bg-[#0F172A] text-white rounded-2xl shadow-xl border border-white/10 max-w-2xl w-full">
            <span className="text-xs sm:text-sm font-medium">
              Perubahan tampilan belum disimpan
            </span>
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={handleCancel}
                className="btn-secondary px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white/85 bg-white/10 border border-white/15 hover:bg-white/20 rounded-xl whitespace-nowrap"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => onSave(draft)}
                className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                Simpan Pengaturan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
