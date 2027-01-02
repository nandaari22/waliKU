import {
  AppearanceSettings,
  CustomizableMenuKey,
  MenuCustomStyle,
} from '../types/models';

const STORAGE_KEY = 'waliku_appearance_v1';

export const CUSTOM_BG_BLOB_ID = 'appearance_custom_bg';
export const CUSTOM_SIDEBAR_BG_BLOB_ID = 'appearance_custom_sidebar_bg';
export const SCHOOL_LOGO_BLOB_ID = 'brand_school_logo';
export const WEBSITE_LOGO_BLOB_ID = 'brand_website_logo';

export interface ThemePreset {
  id: string;
  label: string;
  primaryColor: string;
  secondaryColor: string;
  sidebarBg: string;
  bgBaseColor: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'teal-cerah',
    label: 'Teal Cerah',
    primaryColor: '#0d9488',
    secondaryColor: '#2563eb',
    sidebarBg: '#0f2928',
    bgBaseColor: '#f3f7fb',
  },
  {
    id: 'biru-samudra',
    label: 'Biru Samudra',
    primaryColor: '#2563eb',
    secondaryColor: '#06b6d4',
    sidebarBg: '#0f1f3d',
    bgBaseColor: '#f0f6ff',
  },
  {
    id: 'hijau-segar',
    label: 'Hijau Segar',
    primaryColor: '#059669',
    secondaryColor: '#84cc16',
    sidebarBg: '#0d2b20',
    bgBaseColor: '#f1faf5',
  },
  {
    id: 'senja-hangat',
    label: 'Senja Hangat',
    primaryColor: '#ea580c',
    secondaryColor: '#e11d48',
    sidebarBg: '#2e1918',
    bgBaseColor: '#fff7f2',
  },
  {
    id: 'ungu-kreatif',
    label: 'Ungu Kreatif',
    primaryColor: '#7c3aed',
    secondaryColor: '#ec4899',
    sidebarBg: '#21153b',
    bgBaseColor: '#f7f4ff',
  },
  {
    id: 'koral-manis',
    label: 'Koral Manis',
    primaryColor: '#e11d48',
    secondaryColor: '#f59e0b',
    sidebarBg: '#2d1522',
    bgBaseColor: '#fff5f7',
  },
];

export const SIDEBAR_SWATCHES = [
  { label: 'Emerald Gelap', color: '#0f2928' },
  { label: 'Navy Samudra', color: '#0f1f3d' },
  { label: 'Hutan Gelap', color: '#0d2b20' },
  { label: 'Indigo Malam', color: '#21153b' },
  { label: 'Merlot Hangat', color: '#2e1918' },
  { label: 'Slate Elegan', color: '#18181b' },
];

export const BG_BASE_SWATCHES = [
  { label: 'Langit Lembut', color: '#f3f7fb' },
  { label: 'Putih Bersih', color: '#ffffff' },
  { label: 'Mint Pastel', color: '#f1faf5' },
  { label: 'Biru Pastel', color: '#eff6ff' },
  { label: 'Krem Hangat', color: '#fffaf2' },
  { label: 'Lavender Tipis', color: '#f6f3ff' },
];

export const DEFAULT_TABLE_COLORS = {
  tableHeaderBg: '#f8fafc',
  tableHeaderText: '#64748b',
  tableBodyBg: '#ffffff',
  tableRowHoverBg: '#f1f5f9',
  tableBorderColor: '#e2e8f0',
  tableTextColor: '#0f172a',
};

export interface TableColorPreset {
  id: string;
  label: string;
  tableHeaderBg: string;
  tableHeaderText: string;
  tableBodyBg: string;
  tableRowHoverBg: string;
  tableBorderColor: string;
  tableTextColor: string;
}

export const TABLE_COLOR_PRESETS: TableColorPreset[] = [
  {
    id: 'standar',
    label: 'Standar Bersih',
    ...DEFAULT_TABLE_COLORS,
  },
  {
    id: 'teal',
    label: 'Teal Segar',
    tableHeaderBg: '#0d9488',
    tableHeaderText: '#ffffff',
    tableBodyBg: '#ffffff',
    tableRowHoverBg: '#f0fdfa',
    tableBorderColor: '#ccfbf1',
    tableTextColor: '#0f172a',
  },
  {
    id: 'biru',
    label: 'Biru Modern',
    tableHeaderBg: '#1d4ed8',
    tableHeaderText: '#ffffff',
    tableBodyBg: '#ffffff',
    tableRowHoverBg: '#eff6ff',
    tableBorderColor: '#dbeafe',
    tableTextColor: '#0f172a',
  },
  {
    id: 'emerald',
    label: 'Hijau Lembut',
    tableHeaderBg: '#ecfdf5',
    tableHeaderText: '#065f46',
    tableBodyBg: '#ffffff',
    tableRowHoverBg: '#d1fae5',
    tableBorderColor: '#a7f3d0',
    tableTextColor: '#064e3b',
  },
  {
    id: 'amber',
    label: 'Amber Hangat',
    tableHeaderBg: '#fef3c7',
    tableHeaderText: '#92400e',
    tableBodyBg: '#fffdf7',
    tableRowHoverBg: '#fef3c7',
    tableBorderColor: '#fde68a',
    tableTextColor: '#451a03',
  },
  {
    id: 'ungu',
    label: 'Ungu Elegan',
    tableHeaderBg: '#6d28d9',
    tableHeaderText: '#ffffff',
    tableBodyBg: '#ffffff',
    tableRowHoverBg: '#f5f3ff',
    tableBorderColor: '#ede9fe',
    tableTextColor: '#1e1b4b',
  },
];

export const DEFAULT_MENU_STYLES: Record<CustomizableMenuKey, MenuCustomStyle> = {
  dashboard: {
    label: 'Dashboard',
    subtitle: 'Ringkasan kelas, statistik ketidakhadiran, dan saldo kas terkini',
    accentFrom: '#14b8a6',
    accentTo: '#0d9488',
    useCustomBg: false,
    bgColor: '#f0fdfa',
    cardStyle: 'global',
    showHeaderBanner: false,
  },
  'data-kelas': {
    label: 'Data Kelas',
    subtitle: 'Profil kelas, wali kelas, tahun ajaran, dan nominal iuran kas',
    accentFrom: '#3b82f6',
    accentTo: '#2563eb',
    useCustomBg: false,
    bgColor: '#eff6ff',
    cardStyle: 'global',
    showHeaderBanner: false,
  },
  'data-siswa': {
    label: 'Data Siswa',
    subtitle: 'Daftar siswa lengkap, NIS/NISN, foto profil, dan jabatan kelas',
    accentFrom: '#06b6d4',
    accentTo: '#0891b2',
    useCustomBg: false,
    bgColor: '#ecfeff',
    cardStyle: 'global',
    showHeaderBanner: false,
  },
  'khas-kelas': {
    label: 'Khas Kelas',
    subtitle: 'Rekap iuran kas siswa, arus kas tambahan, dan laporan bulanan',
    accentFrom: '#10b981',
    accentTo: '#059669',
    useCustomBg: false,
    bgColor: '#ecfdf5',
    cardStyle: 'global',
    showHeaderBanner: false,
  },
  absensi: {
    label: 'Absensi',
    subtitle: 'Catatan ketidakhadiran Sakit, Izin, dan Alpha beserta bukti dokumen',
    accentFrom: '#f59e0b',
    accentTo: '#d97706',
    useCustomBg: false,
    bgColor: '#fffbeb',
    cardStyle: 'global',
    showHeaderBanner: false,
  },
};

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  themePreset: 'teal-cerah',
  primaryColor: '#0d9488',
  secondaryColor: '#2563eb',
  sidebarBg: '#0f2928',
  cardStyle: 'soft',
  colorAnim: 'flow',
  colorAnimSpeed: 'normal',
  buttonAnim: 'shine',
  buttonRadius: 'medium',
  iconAnim: 'float',
  iconAnimTrigger: 'hover',
  iconIdleAnim: 'float',
  iconTouchAnim: 'bounce',
  iconColorMode: 'default',
  attendanceChartType: 'bar',
  cashChartType: 'area',
  barCornerStyle: 'rounded',
  showChartGrid: true,
  bgType: 'gradient',
  bgBaseColor: '#f3f7fb',
  bgAmbientOpacity: 65,
  bgImageFit: 'cover',
  bgApplyToSidebar: true,
  bgOverlayOpacity: 35,
  bgBlur: 0,
  sidebarBgType: 'gradient',
  sidebarBgImageFit: 'cover',
  sidebarBgOverlayOpacity: 55,
  sidebarBgBlur: 0,
  tableDensity: 'normal',
  tableBorder: 'horizontal',
  tableStriped: false,
  tableColoredHeader: false,
  ...DEFAULT_TABLE_COLORS,
  visibleMenus: {
    dashboard: true,
    'data-kelas': true,
    'data-siswa': true,
    'khas-kelas': true,
    absensi: true,
  },
  visibleColumns: {
    siswa: {
      no: true,
      nis: true,
      nisn: true,
      profil: true,
      lp: true,
      jabatan: true,
      status: true,
      aksi: true,
    },
    iuran: {
      no: true,
      nis: true,
      dibayar: true,
      status: true,
      tglTerakhir: true,
      aksi: true,
    },
    arusKas: {
      tanggal: true,
      tipe: true,
      kategori: true,
      keterangan: true,
      nominal: true,
      aksi: true,
    },
    absensi: {
      tanggal: true,
      status: true,
      keterangan: true,
      bukti: true,
      aksi: true,
    },
  },
  menuStyles: DEFAULT_MENU_STYLES,
};

function clamp(num: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, num));
}

function isValidHex(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}

const VALID_ICON_ANIMS = new Set([
  'none',
  'bounce',
  'pulse',
  'float',
  'wiggle',
  'spin',
  'swing',
  'pop',
]);

function parseIconAnim(value: unknown, fallback: AppearanceSettings['iconAnim']): AppearanceSettings['iconAnim'] {
  return typeof value === 'string' && VALID_ICON_ANIMS.has(value)
    ? (value as AppearanceSettings['iconAnim'])
    : fallback;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const safe = isValidHex(hex) ? hex : '#0d9488';
  const raw = safe.slice(1);
  return {
    r: parseInt(raw.slice(0, 2), 16),
    g: parseInt(raw.slice(2, 4), 16),
    b: parseInt(raw.slice(4, 6), 16),
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

export function adjustHex(hex: string, delta: number): string {
  const { r, g, b } = hexToRgb(hex);
  const shift = (c: number) => clamp(Math.round(c + delta), 0, 255);
  return (
    '#' +
    [shift(r), shift(g), shift(b)]
      .map((c) => c.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function loadAppearance(): AppearanceSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_APPEARANCE };
    const parsed = JSON.parse(raw) as Partial<AppearanceSettings>;
    return {
      ...DEFAULT_APPEARANCE,
      ...parsed,
      primaryColor: isValidHex(parsed.primaryColor)
        ? parsed.primaryColor
        : DEFAULT_APPEARANCE.primaryColor,
      secondaryColor: isValidHex(parsed.secondaryColor)
        ? parsed.secondaryColor
        : DEFAULT_APPEARANCE.secondaryColor,
      sidebarBg: isValidHex(parsed.sidebarBg)
        ? parsed.sidebarBg
        : DEFAULT_APPEARANCE.sidebarBg,
      bgBaseColor: isValidHex(parsed.bgBaseColor)
        ? parsed.bgBaseColor
        : DEFAULT_APPEARANCE.bgBaseColor,
      bgAmbientOpacity:
        typeof parsed.bgAmbientOpacity === 'number'
          ? clamp(parsed.bgAmbientOpacity, 0, 100)
          : DEFAULT_APPEARANCE.bgAmbientOpacity,
      bgOverlayOpacity:
        typeof parsed.bgOverlayOpacity === 'number'
          ? clamp(parsed.bgOverlayOpacity, 0, 90)
          : DEFAULT_APPEARANCE.bgOverlayOpacity,
      bgImageFit:
        parsed.bgImageFit === 'contain' || parsed.bgImageFit === 'tile'
          ? parsed.bgImageFit
          : 'cover',
      bgApplyToSidebar:
        typeof parsed.bgApplyToSidebar === 'boolean'
          ? parsed.bgApplyToSidebar
          : true,
      bgBlur:
        typeof parsed.bgBlur === 'number'
          ? clamp(parsed.bgBlur, 0, 16)
          : DEFAULT_APPEARANCE.bgBlur,
      sidebarBgType:
        parsed.sidebarBgType === 'solid' ||
        parsed.sidebarBgType === 'dots' ||
        parsed.sidebarBgType === 'grid' ||
        parsed.sidebarBgType === 'image'
          ? parsed.sidebarBgType
          : 'gradient',
      sidebarBgImageFit:
        parsed.sidebarBgImageFit === 'contain' || parsed.sidebarBgImageFit === 'tile'
          ? parsed.sidebarBgImageFit
          : 'cover',
      sidebarBgOverlayOpacity:
        typeof parsed.sidebarBgOverlayOpacity === 'number'
          ? clamp(parsed.sidebarBgOverlayOpacity, 0, 90)
          : DEFAULT_APPEARANCE.sidebarBgOverlayOpacity,
      sidebarBgBlur:
        typeof parsed.sidebarBgBlur === 'number'
          ? clamp(parsed.sidebarBgBlur, 0, 16)
          : DEFAULT_APPEARANCE.sidebarBgBlur,
      iconAnim: parseIconAnim(parsed.iconAnim, DEFAULT_APPEARANCE.iconAnim),
      iconAnimTrigger:
        parsed.iconAnimTrigger === 'always' || parsed.iconAnimTrigger === 'hover'
          ? parsed.iconAnimTrigger
          : DEFAULT_APPEARANCE.iconAnimTrigger,
      iconIdleAnim: parseIconAnim(
        parsed.iconIdleAnim,
        parsed.iconAnimTrigger === 'always'
          ? parseIconAnim(parsed.iconAnim, DEFAULT_APPEARANCE.iconIdleAnim)
          : DEFAULT_APPEARANCE.iconIdleAnim
      ),
      iconTouchAnim: parseIconAnim(
        parsed.iconTouchAnim,
        parseIconAnim(parsed.iconAnim, DEFAULT_APPEARANCE.iconTouchAnim)
      ),
      iconColorMode:
        parsed.iconColorMode === 'default' ||
        parsed.iconColorMode === 'rainbow' ||
        parsed.iconColorMode === 'neon' ||
        parsed.iconColorMode === 'pastel' ||
        parsed.iconColorMode === 'sunset' ||
        parsed.iconColorMode === 'ocean'
          ? parsed.iconColorMode
          : DEFAULT_APPEARANCE.iconColorMode,
      tableHeaderBg: isValidHex(parsed.tableHeaderBg)
        ? parsed.tableHeaderBg
        : DEFAULT_TABLE_COLORS.tableHeaderBg,
      tableHeaderText: isValidHex(parsed.tableHeaderText)
        ? parsed.tableHeaderText
        : DEFAULT_TABLE_COLORS.tableHeaderText,
      tableBodyBg: isValidHex(parsed.tableBodyBg)
        ? parsed.tableBodyBg
        : DEFAULT_TABLE_COLORS.tableBodyBg,
      tableRowHoverBg: isValidHex(parsed.tableRowHoverBg)
        ? parsed.tableRowHoverBg
        : DEFAULT_TABLE_COLORS.tableRowHoverBg,
      tableBorderColor: isValidHex(parsed.tableBorderColor)
        ? parsed.tableBorderColor
        : DEFAULT_TABLE_COLORS.tableBorderColor,
      tableTextColor: isValidHex(parsed.tableTextColor)
        ? parsed.tableTextColor
        : DEFAULT_TABLE_COLORS.tableTextColor,
      visibleMenus: {
        ...DEFAULT_APPEARANCE.visibleMenus,
        ...(parsed.visibleMenus ?? {}),
      },
      // Column selector removed from Seting Tampilan: keep all columns visible
      visibleColumns: {
        siswa: { ...DEFAULT_APPEARANCE.visibleColumns.siswa },
        iuran: { ...DEFAULT_APPEARANCE.visibleColumns.iuran },
        arusKas: { ...DEFAULT_APPEARANCE.visibleColumns.arusKas },
        absensi: { ...DEFAULT_APPEARANCE.visibleColumns.absensi },
      },
      menuStyles: (
        ['dashboard', 'data-kelas', 'data-siswa', 'khas-kelas', 'absensi'] as CustomizableMenuKey[]
      ).reduce(
        (acc, key) => {
          const def = DEFAULT_MENU_STYLES[key];
          const incoming = parsed.menuStyles?.[key];
          acc[key] = {
            ...def,
            ...(incoming ?? {}),
            accentFrom: isValidHex(incoming?.accentFrom)
              ? incoming.accentFrom
              : def.accentFrom,
            accentTo: isValidHex(incoming?.accentTo)
              ? incoming.accentTo
              : def.accentTo,
            bgColor: isValidHex(incoming?.bgColor) ? incoming.bgColor : def.bgColor,
            label:
              typeof incoming?.label === 'string' && incoming.label.trim().length > 0
                ? incoming.label
                : def.label,
            subtitle:
              typeof incoming?.subtitle === 'string' ? incoming.subtitle : def.subtitle,
            useCustomBg:
              typeof incoming?.useCustomBg === 'boolean'
                ? incoming.useCustomBg
                : def.useCustomBg,
            showHeaderBanner:
              typeof incoming?.showHeaderBanner === 'boolean'
                ? incoming.showHeaderBanner
                : def.showHeaderBanner,
            cardStyle:
              incoming?.cardStyle === 'soft' ||
              incoming?.cardStyle === 'clean' ||
              incoming?.cardStyle === 'bold'
                ? incoming.cardStyle
                : 'global',
          };
          return acc;
        },
        {} as Record<CustomizableMenuKey, MenuCustomStyle>
      ),
    };
  } catch {
    return { ...DEFAULT_APPEARANCE };
  }
}

export function saveAppearance(settings: AppearanceSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function getButtonRadiusPx(radius: AppearanceSettings['buttonRadius']): string {
  if (radius === 'sharp') return '6px';
  if (radius === 'pill') return '9999px';
  return '12px';
}

export function getColorAnimDuration(speed: AppearanceSettings['colorAnimSpeed']): string {
  if (speed === 'slow') return '11s';
  if (speed === 'fast') return '3.2s';
  return '6s';
}

export function getBarRadius(
  style: AppearanceSettings['barCornerStyle'],
  horizontal = false
): [number, number, number, number] {
  if (style === 'sharp') return [0, 0, 0, 0];
  if (style === 'capsule') return horizontal ? [0, 999, 999, 0] : [999, 999, 0, 0];
  return horizontal ? [0, 5, 5, 0] : [5, 5, 0, 0];
}

export function applyAppearanceToDocument(settings: AppearanceSettings): void {
  const root = document.documentElement;
  const ambientFactor = settings.bgAmbientOpacity / 100;

  root.style.setProperty('--accent-primary', settings.primaryColor);
  root.style.setProperty('--accent-primary-dark', adjustHex(settings.primaryColor, -22));
  root.style.setProperty('--accent-primary-light', adjustHex(settings.primaryColor, 28));
  root.style.setProperty('--accent-primary-soft', hexToRgba(settings.primaryColor, 0.12));
  root.style.setProperty('--accent-primary-glow', hexToRgba(settings.primaryColor, 0.30));

  root.style.setProperty('--accent-secondary', settings.secondaryColor);
  root.style.setProperty('--accent-secondary-dark', adjustHex(settings.secondaryColor, -22));
  root.style.setProperty('--accent-secondary-soft', hexToRgba(settings.secondaryColor, 0.11));

  root.style.setProperty('--sidebar-from', settings.sidebarBg);
  root.style.setProperty('--sidebar-mid', adjustHex(settings.sidebarBg, 10));
  root.style.setProperty('--sidebar-to', adjustHex(settings.sidebarBg, -10));

  root.style.setProperty('--bg-base', settings.bgBaseColor);
  root.style.setProperty(
    '--bg-ambient-1',
    hexToRgba(settings.primaryColor, 0.18 * ambientFactor)
  );
  root.style.setProperty(
    '--bg-ambient-2',
    hexToRgba(settings.secondaryColor, 0.16 * ambientFactor)
  );
  root.style.setProperty(
    '--bg-ambient-3',
    hexToRgba(settings.primaryColor, 0.10 * ambientFactor)
  );
  root.style.setProperty('--bg-pattern-dot', hexToRgba(settings.primaryColor, 0.18 * Math.max(0.35, ambientFactor)));
  root.style.setProperty('--bg-pattern-grid', hexToRgba(settings.secondaryColor, 0.11 * Math.max(0.35, ambientFactor)));

  root.style.setProperty('--btn-radius', getButtonRadiusPx(settings.buttonRadius));
  root.style.setProperty('--color-anim-duration', getColorAnimDuration(settings.colorAnimSpeed));

  root.style.setProperty('--table-header-bg', settings.tableHeaderBg);
  root.style.setProperty('--table-header-text', settings.tableHeaderText);
  root.style.setProperty('--table-body-bg', settings.tableBodyBg);
  root.style.setProperty('--table-row-hover-bg', settings.tableRowHoverBg);
  root.style.setProperty('--table-border-color', settings.tableBorderColor);
  root.style.setProperty('--table-text-color', settings.tableTextColor);

  root.dataset.colorAnim = settings.colorAnim;
  root.dataset.btnAnim = settings.buttonAnim;
  root.dataset.iconAnim = settings.iconAnim;
  root.dataset.iconAnimTrigger = settings.iconAnimTrigger;
  root.dataset.iconIdle = settings.iconIdleAnim;
  root.dataset.iconTouch = settings.iconTouchAnim;
  root.dataset.iconColor = settings.iconColorMode;
  root.dataset.bgType = settings.bgType;
  root.dataset.cardStyle = settings.cardStyle;
}
