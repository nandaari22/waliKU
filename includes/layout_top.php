<?php
/**
 * Shared Header & Sidebar Layout for WaliKu PHP + MySQL
 * Synchronized with React theme & appearance settings from MySQL (pengaturan_tampilan)
 */
$primary = sanitize_hex_color((string)($appearance['primaryColor'] ?? '#0d9488'), '#0d9488');
$secondary = sanitize_hex_color((string)($appearance['secondaryColor'] ?? '#2563eb'), '#2563eb');
$sidebarBg = sanitize_hex_color((string)($appearance['sidebarBg'] ?? '#0f2928'), '#0f2928');
$visibleMenus = is_array($appearance['visibleMenus'] ?? null) ? $appearance['visibleMenus'] : [];
$menuStyles = is_array($appearance['menuStyles'] ?? null) ? $appearance['menuStyles'] : default_menu_styles();
$activeMenuStyle = $menuStyles[$activeMenu] ?? null;

$flash = pull_flash();
$isAdminUser = is_admin();

$mainMenus = [
    ['key' => 'dashboard', 'label' => $menuStyles['dashboard']['label'] ?? 'Dashboard'],
    ['key' => 'data-kelas', 'label' => $menuStyles['data-kelas']['label'] ?? 'Data Kelas'],
    ['key' => 'data-siswa', 'label' => $menuStyles['data-siswa']['label'] ?? 'Data Siswa'],
    ['key' => 'khas-kelas', 'label' => $menuStyles['khas-kelas']['label'] ?? 'Khas Kelas'],
    ['key' => 'absensi', 'label' => $menuStyles['absensi']['label'] ?? 'Absensi'],
];

$adminMenus = [
    ['key' => 'administrator', 'label' => 'Kelola Akun', 'from' => '#10b981', 'to' => '#059669'],
    ['key' => 'seting-tampilan', 'label' => 'Seting Tampilan', 'from' => '#8b5cf6', 'to' => '#7c3aed'],
    ['key' => 'backup-restore', 'label' => 'Backup & Restore', 'from' => '#0ea5e9', 'to' => '#0284c7'],
];

$themeVars = waliku_theme_style_vars($appearance);
$effectiveCardStyle = ($activeMenuStyle && ($activeMenuStyle['cardStyle'] ?? 'global') !== 'global')
    ? $activeMenuStyle['cardStyle']
    : ($appearance['cardStyle'] ?? 'soft');

$bgImageUrl = !empty($appearance['bgImagePath']) ? 'uploads/' . rawurlencode($appearance['bgImagePath']) : '';
$sidebarImageUrl = !empty($appearance['sidebarBgImagePath'])
    ? 'uploads/' . rawurlencode($appearance['sidebarBgImagePath'])
    : (($appearance['bgType'] === 'image' && $bgImageUrl !== '' && !empty($appearance['bgApplyToSidebar'])) ? $bgImageUrl : '');
$schoolLogoUrl = !empty($appearance['schoolLogoPath']) ? 'uploads/' . rawurlencode($appearance['schoolLogoPath']) : '';
$websiteLogoUrl = !empty($appearance['websiteLogoPath']) ? 'uploads/' . rawurlencode($appearance['websiteLogoPath']) : '';

$headerTitle = $activeMenuStyle ? ($activeMenuStyle['label'] ?: $menuTitle) : $menuTitle;
$headerSubtitle = $activeMenuStyle ? (string)($activeMenuStyle['subtitle'] ?? '') : '';

$sidebarBgType = $appearance['sidebarBgType'] ?? 'gradient';
$sidebarInlineStyle = 'background-color:' . e($sidebarBg) . ';';
if ($sidebarBgType === 'dots') {
    $sidebarInlineStyle .= 'background-image:radial-gradient(' . waliku_hex_to_rgba($primary, 0.25) . ' 1.25px, transparent 1.25px);background-size:18px 18px;';
} elseif ($sidebarBgType === 'grid') {
    $sidebarInlineStyle .= 'background-image:linear-gradient(to right,' . waliku_hex_to_rgba($secondary, 0.16) . ' 1px,transparent 1px),linear-gradient(to bottom,' . waliku_hex_to_rgba($secondary, 0.16) . ' 1px,transparent 1px);background-size:24px 24px;';
}
?>
<!doctype html>
<html
  lang="id"
  style="<?= e($themeVars) ?>"
  data-color-anim="<?= e($appearance['colorAnim'] ?? 'flow') ?>"
  data-btn-anim="<?= e($appearance['buttonAnim'] ?? 'shine') ?>"
  data-icon-anim="<?= e($appearance['iconAnim'] ?? 'float') ?>"
  data-icon-anim-trigger="<?= e($appearance['iconAnimTrigger'] ?? 'hover') ?>"
  data-icon-idle="<?= e($appearance['iconIdleAnim'] ?? 'float') ?>"
  data-icon-touch="<?= e($appearance['iconTouchAnim'] ?? 'bounce') ?>"
  data-icon-color="<?= e($appearance['iconColorMode'] ?? 'default') ?>"
  data-bg-type="<?= e($appearance['bgType'] ?? 'gradient') ?>"
  data-card-style="<?= e($appearance['cardStyle'] ?? 'soft') ?>"
>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title><?= e($headerTitle) ?> — WaliKu (PHP + MySQL)</title>
  <?php if ($websiteLogoUrl !== ''): ?>
    <link rel="icon" href="<?= e($websiteLogoUrl) ?>" />
  <?php endif; ?>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="assets/waliku.css" />
  <script src="assets/xlsx.full.min.js" defer></script>
  <style>
    <?php
      $density = $appearance['tableDensity'] ?? 'normal';
      $padY = $density === 'compact' ? '0.45rem' : ($density === 'relaxed' ? '0.9rem' : '0.68rem');
    ?>
    table.waliku-table thead, table.app-table thead {
      background-color: var(--table-header-bg) !important;
      border-bottom: 1px solid var(--table-border-color) !important;
    }
    table.waliku-table thead th, table.app-table thead th {
      color: var(--table-header-text) !important;
      background-color: var(--table-header-bg) !important;
      border-color: var(--table-border-color) !important;
    }
    table.waliku-table tbody, table.app-table tbody {
      background-color: var(--table-body-bg);
      color: var(--table-text-color);
    }
    table.waliku-table tbody tr:hover, table.app-table tbody tr:hover {
      background-color: var(--table-row-hover-bg) !important;
    }
    table.waliku-table th, table.waliku-table td,
    table.app-table th, table.app-table td {
      padding-top: <?= $padY ?>;
      padding-bottom: <?= $padY ?>;
      border-color: var(--table-border-color);
    }
    <?php if (($appearance['tableBorder'] ?? 'horizontal') === 'grid'): ?>
    table.waliku-table th, table.waliku-table td,
    table.app-table th, table.app-table td { border: 1px solid var(--table-border-color) !important; }
    <?php elseif (($appearance['tableBorder'] ?? 'horizontal') === 'none'): ?>
    table.waliku-table tr, table.waliku-table td, table.waliku-table th,
    table.app-table tr, table.app-table td, table.app-table th { border: none !important; }
    <?php endif; ?>
    <?php if (!empty($appearance['tableStriped'])): ?>
    table.waliku-table tbody tr:nth-child(even),
    table.app-table tbody tr:nth-child(even) { background-color: var(--table-row-hover-bg); }
    <?php endif; ?>
    .btn-primary, .btn-indigo, .btn-emerald, .btn-rose, .btn-secondary {
      border-radius: var(--btn-radius);
    }
  </style>
</head>
<body class="text-slate-900 min-h-screen antialiased relative">
  <!-- Dynamic App Background Layer (Synced with Seting Tampilan) -->
  <div class="app-bg-layer no-print" style="<?= ($activeMenuStyle && !empty($activeMenuStyle['useCustomBg'])) ? 'background-color:' . e($activeMenuStyle['bgColor']) . ';background-image:none;' : '' ?>">
    <?php if (($appearance['bgType'] ?? 'gradient') === 'image' && $bgImageUrl !== '' && !($activeMenuStyle && !empty($activeMenuStyle['useCustomBg']))): ?>
      <?php
        $bgSize = ($appearance['bgImageFit'] ?? 'cover') === 'tile' ? 'auto' : (($appearance['bgImageFit'] ?? 'cover') === 'contain' ? 'contain' : 'cover');
        $bgRepeat = ($appearance['bgImageFit'] ?? 'cover') === 'tile' ? 'repeat' : 'no-repeat';
      ?>
      <div
        class="absolute inset-0"
        style="background-image:url('<?= e($bgImageUrl) ?>');background-size:<?= $bgSize ?>;background-repeat:<?= $bgRepeat ?>;background-position:center;filter:blur(<?= (int)($appearance['bgBlur'] ?? 0) ?>px);transform:scale(<?= ((int)($appearance['bgBlur'] ?? 0) > 0) ? '1.05' : '1' ?>)"
      ></div>
      <div class="absolute inset-0" style="background-color:rgba(248,250,252,<?= number_format(((int)($appearance['bgOverlayOpacity'] ?? 35)) / 100, 2) ?>)"></div>
    <?php endif; ?>
  </div>

  <div class="relative z-10 min-h-screen flex" data-menu-card-style="<?= e($effectiveCardStyle) ?>">
    <!-- Desktop Sidebar -->
    <aside
      class="hidden lg:flex w-[256px] shrink-0 h-screen sticky top-0 flex-col text-white border-r border-white/10 no-print relative overflow-hidden <?= $sidebarBgType === 'gradient' ? 'sidebar-surface' : '' ?>"
      style="<?= $sidebarBgType !== 'gradient' ? $sidebarInlineStyle : '' ?>"
    >
      <?php if ($sidebarImageUrl !== '' && ($sidebarBgType === 'image' || !empty($appearance['bgApplyToSidebar']))): ?>
        <?php
          $sbFit = $sidebarBgType === 'image' ? ($appearance['sidebarBgImageFit'] ?? 'cover') : ($appearance['bgImageFit'] ?? 'cover');
          $sbSize = $sbFit === 'tile' ? 'auto' : ($sbFit === 'contain' ? 'contain' : 'cover');
          $sbRepeat = $sbFit === 'tile' ? 'repeat' : 'no-repeat';
          $sbBlur = $sidebarBgType === 'image' ? (int)($appearance['sidebarBgBlur'] ?? 0) : (int)($appearance['bgBlur'] ?? 0);
          $sbOverlay = $sidebarBgType === 'image' ? (int)($appearance['sidebarBgOverlayOpacity'] ?? 55) : max(45, (int)($appearance['bgOverlayOpacity'] ?? 35));
        ?>
        <div class="absolute inset-0 pointer-events-none" style="background-image:url('<?= e($sidebarImageUrl) ?>');background-size:<?= $sbSize ?>;background-repeat:<?= $sbRepeat ?>;background-position:center;filter:blur(<?= $sbBlur ?>px)"></div>
        <div class="absolute inset-0 pointer-events-none" style="background-color:<?= e($sidebarBg) ?>;opacity:<?= number_format($sbOverlay / 100, 2) ?>"></div>
      <?php endif; ?>

      <div class="relative z-10 flex flex-col h-full">
        <div class="h-16 px-5 border-b border-white/10 flex items-center gap-2.5 shrink-0">
          <?php if ($websiteLogoUrl !== ''): ?>
            <img src="<?= e($websiteLogoUrl) ?>" alt="Logo" class="w-8 h-8 rounded-lg object-cover bg-white/15 shrink-0" />
          <?php else: ?>
            <div class="w-8 h-8 rounded-lg flex items-center justify-center font-extrabold text-sm text-white shrink-0" style="background: linear-gradient(135deg, <?= e($primary) ?>, <?= e($secondary) ?>);">W</div>
          <?php endif; ?>
          <span class="font-bold text-lg tracking-tight whitespace-nowrap shrink-0">WaliKu</span>
          <?php if ($schoolLogoUrl !== ''): ?>
            <img src="<?= e($schoolLogoUrl) ?>" alt="Logo Sekolah" class="ml-auto w-7 h-7 rounded-md object-contain bg-white/90 p-0.5 shrink-0" />
          <?php endif; ?>
        </div>

        <div class="px-4 pt-4 pb-2 shrink-0">
          <label class="block text-xs font-medium text-teal-200/80 mb-1.5">Kelas Aktif</label>
          <select
            onchange="window.location='index.php?menu=<?= e($activeMenu) ?>&set_kelas='+encodeURIComponent(this.value)"
            class="w-full bg-white/10 border border-white/15 rounded-lg px-3 py-2 text-sm font-medium text-white focus:outline-none"
          >
            <?php foreach ($kelasList as $k): ?>
              <option value="<?= e($k['id']) ?>" class="text-slate-900 bg-white" <?= ($activeKelas && $k['id'] === $activeKelas['id']) ? 'selected' : '' ?>>
                <?= e($k['nama_kelas']) ?> · <?= e($k['semester']) ?>
              </option>
            <?php endforeach; ?>
          </select>
          <?php if ($activeKelas): ?>
            <p class="mt-1.5 text-xs text-white/60 truncate">TA <?= e($activeKelas['tahun_ajaran']) ?> · <?= e($activeKelas['jurusan'] ?: 'Umum') ?></p>
          <?php endif; ?>
        </div>

        <nav class="flex-1 px-3 py-3 space-y-1 overflow-y-auto no-scrollbar">
          <?php foreach ($mainMenus as $m): ?>
            <?php if (($visibleMenus[$m['key']] ?? true) === false) continue; ?>
            <?php
              $isAct = $activeMenu === $m['key'];
              $ms = $menuStyles[$m['key']] ?? ['accentFrom' => $primary, 'accentTo' => $secondary];
            ?>
            <a
              href="index.php?menu=<?= e($m['key']) ?>"
              class="nav-item flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 <?= $isAct ? 'text-white shadow-md' : 'text-white/75 hover:text-white hover:bg-white/10' ?>"
              style="<?= $isAct ? 'background: linear-gradient(90deg, ' . e($ms['accentFrom']) . ', ' . e($ms['accentTo']) . ');' : '' ?>"
            >
              <?= waliku_svg_icon($m['key'], 'w-[18px] h-[18px] shrink-0') ?>
              <span><?= e($m['label']) ?></span>
            </a>
          <?php endforeach; ?>

          <?php if ($isAdminUser): ?>
            <div class="pt-3 mt-3 border-t border-white/10 space-y-1">
              <p class="px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-teal-200/80">Administrator</p>
              <?php foreach ($adminMenus as $am): ?>
                <?php $isAct = $activeMenu === $am['key']; ?>
                <a
                  href="index.php?menu=<?= e($am['key']) ?>"
                  class="nav-item flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 <?= $isAct ? 'text-white shadow-md' : 'text-white/75 hover:text-white hover:bg-white/10' ?>"
                  style="<?= $isAct ? 'background: linear-gradient(90deg, ' . e($am['from']) . ', ' . e($am['to']) . ');' : '' ?>"
                >
                  <?= waliku_svg_icon($am['key'], 'w-[18px] h-[18px] shrink-0') ?>
                  <span><?= e($am['label']) ?></span>
                </a>
              <?php endforeach; ?>
            </div>
          <?php endif; ?>
        </nav>

        <div class="p-4 border-t border-white/10 bg-black/20 space-y-3 shrink-0">
          <div class="min-w-0">
            <p class="text-sm font-semibold text-white truncate"><?= e($currentUser['displayName'] ?? 'Pengguna') ?></p>
            <p class="text-xs text-white/65 truncate"><?= $isAdminUser ? 'Admin / Wali Kelas' : 'Akun Siswa · Tanpa Hapus' ?></p>
          </div>
          <div class="flex items-center gap-1.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onclick="document.getElementById('modal-ganti-password').classList.remove('hidden')"
              class="flex-1 py-1.5 px-2 rounded-lg text-[11px] font-semibold text-white/85 bg-white/10 hover:bg-white/20 whitespace-nowrap"
            >
              Password
            </button>
            <form method="post" action="logout.php" class="flex-1">
              <?= csrf_field() ?>
              <button
                type="submit"
                class="w-full py-1.5 px-2 rounded-lg text-[11px] font-semibold text-rose-200 bg-rose-500/20 hover:bg-rose-500/35 whitespace-nowrap"
              >
                Keluar
              </button>
            </form>
          </div>
        </div>
      </div>
    </aside>

    <!-- Main Column -->
    <div class="flex-1 min-w-0 flex flex-col">
      <header class="relative lg:sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200 no-print">
        <div class="h-[3px] w-full app-ambient-bar"></div>
        <div class="h-14 sm:h-16 px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onclick="document.getElementById('mobile-drawer').classList.toggle('hidden')"
              class="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-700 text-lg active:scale-95"
              aria-label="Buka menu"
            >
              ☰
            </button>
            <?php if ($schoolLogoUrl !== ''): ?>
              <img src="<?= e($schoolLogoUrl) ?>" alt="Logo Sekolah" class="hidden sm:block w-8 h-8 rounded-lg object-contain border border-slate-200 bg-white p-0.5 shrink-0" />
            <?php endif; ?>
            <div class="min-w-0">
              <h1 class="text-base sm:text-lg font-bold text-slate-900 truncate leading-tight"><?= e($headerTitle) ?></h1>
              <?php if ($activeKelas): ?>
                <p class="text-[11px] sm:text-xs text-slate-500 truncate"><?= e($activeKelas['nama_kelas']) ?><span class="hidden sm:inline"> · <?= e($activeKelas['nama_sekolah'] ?: 'WaliKu') ?></span></p>
              <?php endif; ?>
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <span class="hidden sm:inline text-xs font-medium text-slate-600"><?= e($currentUser['displayName'] ?? '') ?></span>
            <form method="post" action="logout.php">
              <?= csrf_field() ?>
              <button type="submit" class="px-3 py-2 min-h-[40px] text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl whitespace-nowrap shrink-0">
                Keluar
              </button>
            </form>
          </div>
        </div>
      </header>

      <!-- Mobile Navigation Drawer -->
      <div id="mobile-drawer" class="hidden fixed inset-0 z-50 lg:hidden no-print">
        <div class="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onclick="document.getElementById('mobile-drawer').classList.add('hidden')"></div>
        <aside class="relative z-10 w-[272px] max-w-[85vw] h-full text-white p-4 flex flex-col gap-3 overflow-y-auto no-scrollbar shadow-2xl sidebar-surface" style="<?= $sidebarBgType !== 'gradient' ? $sidebarInlineStyle : '' ?>">
          <div class="flex items-center justify-between pb-3 border-b border-white/10">
            <div class="flex items-center gap-2.5">
              <?php if ($websiteLogoUrl !== ''): ?>
                <img src="<?= e($websiteLogoUrl) ?>" alt="Logo" class="w-8 h-8 rounded-lg object-cover bg-white/15 shrink-0" />
              <?php else: ?>
                <div class="w-8 h-8 rounded-lg flex items-center justify-center font-extrabold text-sm text-white shrink-0" style="background: linear-gradient(135deg, <?= e($primary) ?>, <?= e($secondary) ?>);">W</div>
              <?php endif; ?>
              <span class="font-bold text-lg">WaliKu</span>
            </div>
            <button type="button" onclick="document.getElementById('mobile-drawer').classList.add('hidden')" class="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-white/80 hover:bg-white/10" aria-label="Tutup menu">✕</button>
          </div>
          <div>
            <label class="block text-[11px] font-medium text-teal-200/80 mb-1">Kelas Aktif</label>
            <select
              onchange="window.location='index.php?menu=<?= e($activeMenu) ?>&set_kelas='+encodeURIComponent(this.value)"
              class="w-full bg-white/10 border border-white/20 rounded-xl px-3 py-2 text-sm font-medium text-white"
            >
              <?php foreach ($kelasList as $k): ?>
                <option value="<?= e($k['id']) ?>" class="text-slate-900 bg-white" <?= ($activeKelas && $k['id'] === $activeKelas['id']) ? 'selected' : '' ?>>
                  <?= e($k['nama_kelas']) ?> · <?= e($k['semester']) ?>
                </option>
              <?php endforeach; ?>
            </select>
          </div>
          <div class="flex-1 space-y-1">
            <?php foreach ($mainMenus as $m): ?>
              <?php if (($visibleMenus[$m['key']] ?? true) === false) continue; ?>
              <?php
                $isAct = $activeMenu === $m['key'];
                $ms = $menuStyles[$m['key']] ?? ['accentFrom' => $primary, 'accentTo' => $secondary];
              ?>
              <a
                href="index.php?menu=<?= e($m['key']) ?>"
                class="nav-item flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm <?= $isAct ? 'font-bold text-white shadow-sm' : 'text-white/80 hover:bg-white/10' ?>"
                style="<?= $isAct ? 'background: linear-gradient(90deg, ' . e($ms['accentFrom']) . ', ' . e($ms['accentTo']) . ');' : '' ?>"
              >
                <?= waliku_svg_icon($m['key'], 'w-4 h-4 shrink-0') ?>
                <span><?= e($m['label']) ?></span>
              </a>
            <?php endforeach; ?>
            <?php if ($isAdminUser): ?>
              <p class="pt-3 text-xs font-bold uppercase text-teal-200/80 px-3">Administrator</p>
              <?php foreach ($adminMenus as $am): ?>
                <?php $isAct = $activeMenu === $am['key']; ?>
                <a
                  href="index.php?menu=<?= e($am['key']) ?>"
                  class="nav-item flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm <?= $isAct ? 'font-bold text-white shadow-sm' : 'text-white/80 hover:bg-white/10' ?>"
                  style="<?= $isAct ? 'background: linear-gradient(90deg, ' . e($am['from']) . ', ' . e($am['to']) . ');' : '' ?>"
                >
                  <?= waliku_svg_icon($am['key'], 'w-4 h-4 shrink-0') ?>
                  <span><?= e($am['label']) ?></span>
                </a>
              <?php endforeach; ?>
            <?php endif; ?>
          </div>
          <div class="pt-3 border-t border-white/10 space-y-2.5">
            <div class="min-w-0">
              <p class="text-sm font-semibold text-white truncate"><?= e($currentUser['displayName'] ?? 'Pengguna') ?></p>
              <p class="text-xs text-white/65 truncate"><?= $isAdminUser ? 'Admin / Wali Kelas' : 'Akun Siswa · Tanpa Hapus' ?></p>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                onclick="document.getElementById('mobile-drawer').classList.add('hidden'); document.getElementById('modal-ganti-password').classList.remove('hidden');"
                class="flex-1 py-2.5 px-3 min-h-[42px] rounded-xl text-xs font-semibold text-white bg-white/10 hover:bg-white/20 whitespace-nowrap"
              >
                Password
              </button>
              <form method="post" action="logout.php" class="flex-1">
                <?= csrf_field() ?>
                <button type="submit" class="w-full py-2.5 px-3 min-h-[42px] rounded-xl text-xs font-semibold text-rose-200 bg-rose-500/20 hover:bg-rose-500/35 whitespace-nowrap">
                  Keluar
                </button>
              </form>
            </div>
          </div>
        </aside>
      </div>

      <main class="flex-1 p-3.5 sm:p-6 lg:p-8 pb-6 lg:pb-8 max-w-[1400px] w-full mx-auto space-y-5 sm:space-y-6 view-enter">
        <?php if ($activeMenuStyle && !empty($activeMenuStyle['showHeaderBanner'])): ?>
          <div
            class="rounded-2xl p-4 sm:p-5 text-white shadow-sm no-print"
            style="background: linear-gradient(120deg, <?= e($activeMenuStyle['accentFrom']) ?>, <?= e($activeMenuStyle['accentTo']) ?>);"
          >
            <h2 class="text-base sm:text-lg font-extrabold"><?= e($headerTitle) ?></h2>
            <?php if ($headerSubtitle !== ''): ?>
              <p class="text-xs sm:text-sm text-white/90 mt-1"><?= e($headerSubtitle) ?></p>
            <?php endif; ?>
          </div>
        <?php endif; ?>

        <?php if ($flash): ?>
          <div class="toast-enter p-3.5 rounded-xl border text-xs sm:text-sm font-semibold no-print <?= $flash['tone'] === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800' ?>">
            <?= e($flash['message']) ?>
          </div>
        <?php endif; ?>
