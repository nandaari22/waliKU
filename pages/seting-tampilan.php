<?php
/**
 * Menu: Seting Tampilan (/pages/seting-tampilan.php)
 */
if (!defined('WALIKU_APP')) {
    header('Location: ../index.php?menu=seting-tampilan');
    exit;
}
require_admin_page();

$presets = waliku_theme_presets();
$tablePresets = waliku_table_color_presets();
$activeSubTab = trim((string)($_GET['subtab'] ?? ($_POST['subtab'] ?? 'warna')));
if (!in_array($activeSubTab, ['warna', 'animasi', 'background', 'tabel-menu'], true)) {
    $activeSubTab = 'warna';
}

function handle_appearance_upload(string $fieldName, string $prefix, string $currentFile): string {
    if (empty($_FILES[$fieldName]['name']) || !is_uploaded_file($_FILES[$fieldName]['tmp_name'])) {
        return $currentFile;
    }
    $allowed = ['png', 'jpg', 'jpeg', 'webp'];
    $ext = strtolower(pathinfo((string)$_FILES[$fieldName]['name'], PATHINFO_EXTENSION));
    if (!in_array($ext, $allowed, true) || (int)$_FILES[$fieldName]['size'] > 4 * 1024 * 1024) {
        return $currentFile;
    }
    if (!is_dir(UPLOAD_DIR)) {
        @mkdir(UPLOAD_DIR, 0755, true);
    }
    $newName = 'appearance_' . $prefix . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
    if (@move_uploaded_file($_FILES[$fieldName]['tmp_name'], UPLOAD_DIR . '/' . $newName)) {
        if ($currentFile !== '' && str_starts_with($currentFile, 'appearance_') && is_file(UPLOAD_DIR . '/' . basename($currentFile))) {
            @unlink(UPLOAD_DIR . '/' . basename($currentFile));
        }
        return $newName;
    }
    return $currentFile;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $op = trim((string)($_POST['op'] ?? 'save'));

    if ($op === 'reset') {
        $next = default_appearance();
    } elseif (str_starts_with($op, 'apply_preset:')) {
        $pid = substr($op, 13);
        $next = $appearance;
        if (isset($presets[$pid])) {
            $p = $presets[$pid];
            $next['themePreset'] = $pid;
            $next['primaryColor'] = $p['primaryColor'];
            $next['secondaryColor'] = $p['secondaryColor'];
            $next['sidebarBg'] = $p['sidebarBg'];
            $next['bgBaseColor'] = $p['bgBaseColor'];
        }
    } elseif (str_starts_with($op, 'apply_table_preset:')) {
        $tid = substr($op, 19);
        $next = $appearance;
        if (isset($tablePresets[$tid])) {
            foreach (['tableHeaderBg', 'tableHeaderText', 'tableBodyBg', 'tableRowHoverBg', 'tableBorderColor', 'tableTextColor'] as $tk) {
                $next[$tk] = $tablePresets[$tid][$tk];
            }
        }
    } else {
        $next = $appearance;

        if (!empty($_POST['clear_bg_image']) && !empty($next['bgImagePath'])) {
            @unlink(UPLOAD_DIR . '/' . basename($next['bgImagePath']));
            $next['bgImagePath'] = '';
            if (($next['bgType'] ?? '') === 'image') $next['bgType'] = 'gradient';
        }
        if (!empty($_POST['clear_sidebar_image']) && !empty($next['sidebarBgImagePath'])) {
            @unlink(UPLOAD_DIR . '/' . basename($next['sidebarBgImagePath']));
            $next['sidebarBgImagePath'] = '';
            if (($next['sidebarBgType'] ?? '') === 'image') $next['sidebarBgType'] = 'gradient';
        }
        if (!empty($_POST['clear_school_logo']) && !empty($next['schoolLogoPath'])) {
            @unlink(UPLOAD_DIR . '/' . basename($next['schoolLogoPath']));
            $next['schoolLogoPath'] = '';
        }
        if (!empty($_POST['clear_website_logo']) && !empty($next['websiteLogoPath'])) {
            @unlink(UPLOAD_DIR . '/' . basename($next['websiteLogoPath']));
            $next['websiteLogoPath'] = '';
        }

        $next['bgImagePath'] = handle_appearance_upload('bg_image_file', 'bg', (string)($next['bgImagePath'] ?? ''));
        $next['sidebarBgImagePath'] = handle_appearance_upload('sidebar_image_file', 'sidebar', (string)($next['sidebarBgImagePath'] ?? ''));
        $next['schoolLogoPath'] = handle_appearance_upload('school_logo_file', 'school_logo', (string)($next['schoolLogoPath'] ?? ''));
        $next['websiteLogoPath'] = handle_appearance_upload('website_logo_file', 'web_logo', (string)($next['websiteLogoPath'] ?? ''));

        $postedFields = [
            'primaryColor', 'secondaryColor', 'sidebarBg', 'bgBaseColor', 'cardStyle',
            'colorAnim', 'colorAnimSpeed', 'buttonAnim', 'buttonRadius',
            'iconAnimTrigger', 'iconIdleAnim', 'iconTouchAnim', 'iconColorMode',
            'bgType', 'bgAmbientOpacity', 'bgImageFit', 'bgOverlayOpacity', 'bgBlur',
            'sidebarBgType', 'sidebarBgImageFit', 'sidebarBgOverlayOpacity', 'sidebarBgBlur',
            'tableDensity', 'tableBorder', 'tableHeaderBg', 'tableHeaderText',
            'tableBodyBg', 'tableRowHoverBg', 'tableBorderColor', 'tableTextColor',
        ];
        foreach ($postedFields as $fk) {
            if (array_key_exists($fk, $_POST)) {
                $next[$fk] = $_POST[$fk];
            }
        }
        if (array_key_exists('has_bg_flags', $_POST)) {
            $next['bgApplyToSidebar'] = !empty($_POST['bgApplyToSidebar']);
        }
        if (array_key_exists('has_table_flags', $_POST)) {
            $next['tableStriped'] = !empty($_POST['tableStriped']);
            $next['visibleMenus'] = [
                'dashboard' => !empty($_POST['vis_dashboard']),
                'data-kelas' => !empty($_POST['vis_data_kelas']),
                'data-siswa' => !empty($_POST['vis_data_siswa']),
                'khas-kelas' => !empty($_POST['vis_khas_kelas']),
                'absensi' => !empty($_POST['vis_absensi']),
            ];
            if (is_array($_POST['menuStyles'] ?? null)) {
                foreach ($_POST['menuStyles'] as $mk => $mv) {
                    if (!isset($next['menuStyles'][$mk]) || !is_array($mv)) continue;
                    $next['menuStyles'][$mk]['label'] = trim((string)($mv['label'] ?? $next['menuStyles'][$mk]['label']));
                    $next['menuStyles'][$mk]['subtitle'] = trim((string)($mv['subtitle'] ?? $next['menuStyles'][$mk]['subtitle']));
                    $next['menuStyles'][$mk]['accentFrom'] = (string)($mv['accentFrom'] ?? $next['menuStyles'][$mk]['accentFrom']);
                    $next['menuStyles'][$mk]['accentTo'] = (string)($mv['accentTo'] ?? $next['menuStyles'][$mk]['accentTo']);
                    $next['menuStyles'][$mk]['bgColor'] = (string)($mv['bgColor'] ?? $next['menuStyles'][$mk]['bgColor']);
                    $next['menuStyles'][$mk]['cardStyle'] = (string)($mv['cardStyle'] ?? 'global');
                    $next['menuStyles'][$mk]['useCustomBg'] = !empty($mv['useCustomBg']);
                    $next['menuStyles'][$mk]['showHeaderBanner'] = !empty($mv['showHeaderBanner']);
                }
            }
        }
        $next = normalize_appearance($next);
    }

    $pdo->prepare(
        'INSERT INTO pengaturan_tampilan (id, config_json) VALUES (1, ?)
         ON DUPLICATE KEY UPDATE config_json = VALUES(config_json)'
    )->execute([json_encode($next, JSON_UNESCAPED_UNICODE)]);

    set_flash($op === 'reset' ? 'Tampilan dikembalikan ke pengaturan awal.' : 'Pengaturan tampilan tersimpan ke MySQL dan langsung aktif.');
    redirect_menu('seting-tampilan', ['subtab' => $activeSubTab]);
}

$vis = $appearance['visibleMenus'] ?? [];
$msAll = $appearance['menuStyles'] ?? default_menu_styles();
?>

<div class="space-y-5 sm:space-y-6">
  <!-- Sub-tab Seting Tampilan -->
  <section class="bg-white rounded-2xl border border-slate-200 p-3 sm:p-4 flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar">
    <?php
      $subTabs = [
          'warna' => 'Warna & Logo',
          'animasi' => 'Animasi & Tombol',
          'background' => 'Background & Sidebar',
          'tabel-menu' => 'Tabel & Sub Menu',
      ];
    ?>
    <?php foreach ($subTabs as $sk => $sl): ?>
      <a
        href="index.php?menu=seting-tampilan&subtab=<?= e($sk) ?>"
        class="px-3.5 py-2 min-h-[40px] inline-flex items-center text-xs font-bold rounded-xl whitespace-nowrap shrink-0 transition-colors <?= $activeSubTab === $sk ? 'btn-primary text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200' ?>"
      >
        <?= e($sl) ?>
      </a>
    <?php endforeach; ?>
  </section>

  <form method="post" action="index.php?menu=seting-tampilan&subtab=<?= e($activeSubTab) ?>" enctype="multipart/form-data" class="space-y-5 sm:space-y-6">
    <?= csrf_field() ?>
    <input type="hidden" name="subtab" value="<?= e($activeSubTab) ?>" />

    <?php if ($activeSubTab === 'warna'): ?>
      <!-- Preset Tema -->
      <section class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 theme-kpi-card">
        <div>
          <h2 class="text-base font-bold text-slate-900">Preset Tema Warna WaliKu</h2>
          <p class="text-xs text-slate-500">Pilih tema cepat untuk warna utama, sekunder, latar sidebar, dan dasar halaman.</p>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <?php foreach ($presets as $pid => $p): ?>
            <button
              type="submit"
              name="op"
              value="apply_preset:<?= e($pid) ?>"
              class="p-3 rounded-xl border text-left transition-all <?= ($appearance['themePreset'] ?? '') === $pid ? 'border-teal-600 ring-2 ring-teal-500/20 bg-teal-50/40' : 'border-slate-200 hover:border-slate-300 bg-white' ?>"
            >
              <div class="flex items-center gap-1.5 mb-2">
                <span class="w-4 h-4 rounded-full border border-black/10" style="background:<?= e($p['primaryColor']) ?>"></span>
                <span class="w-4 h-4 rounded-full border border-black/10" style="background:<?= e($p['secondaryColor']) ?>"></span>
                <span class="w-4 h-4 rounded-full border border-black/10" style="background:<?= e($p['sidebarBg']) ?>"></span>
              </div>
              <p class="text-xs font-bold text-slate-800 truncate"><?= e($p['label']) ?></p>
            </button>
          <?php endforeach; ?>
        </div>
      </section>

      <!-- Warna Kustom & Gaya Kartu -->
      <section class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 theme-kpi-card">
        <h2 class="text-base font-bold text-slate-900">Warna Kustom &amp; Gaya Kartu</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div class="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
            <div><p class="text-xs font-bold text-slate-800">Warna Utama</p><p class="text-[11px] font-mono text-slate-500"><?= e($appearance['primaryColor']) ?></p></div>
            <input type="color" name="primaryColor" value="<?= e($appearance['primaryColor']) ?>" class="w-11 h-9 rounded cursor-pointer border" />
          </div>
          <div class="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
            <div><p class="text-xs font-bold text-slate-800">Warna Sekunder</p><p class="text-[11px] font-mono text-slate-500"><?= e($appearance['secondaryColor']) ?></p></div>
            <input type="color" name="secondaryColor" value="<?= e($appearance['secondaryColor']) ?>" class="w-11 h-9 rounded cursor-pointer border" />
          </div>
          <div class="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
            <div><p class="text-xs font-bold text-slate-800">Latar Sidebar</p><p class="text-[11px] font-mono text-slate-500"><?= e($appearance['sidebarBg']) ?></p></div>
            <input type="color" name="sidebarBg" value="<?= e($appearance['sidebarBg']) ?>" class="w-11 h-9 rounded cursor-pointer border" />
          </div>
          <div class="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
            <div><p class="text-xs font-bold text-slate-800">Dasar Halaman</p><p class="text-[11px] font-mono text-slate-500"><?= e($appearance['bgBaseColor']) ?></p></div>
            <input type="color" name="bgBaseColor" value="<?= e($appearance['bgBaseColor']) ?>" class="w-11 h-9 rounded cursor-pointer border" />
          </div>
        </div>
        <div class="max-w-xs">
          <label class="block text-xs font-semibold text-slate-700 mb-1">Gaya Kartu (KPI &amp; Panel)</label>
          <select name="cardStyle" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl">
            <option value="soft" <?= $appearance['cardStyle'] === 'soft' ? 'selected' : '' ?>>Lembut (Soft)</option>
            <option value="clean" <?= $appearance['cardStyle'] === 'clean' ? 'selected' : '' ?>>Bersih Minimalis (Clean)</option>
            <option value="bold" <?= $appearance['cardStyle'] === 'bold' ? 'selected' : '' ?>>Tegas Berbayang (Bold)</option>
          </select>
        </div>
      </section>

      <!-- Logo Sekolah & Logo Website -->
      <section class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 theme-kpi-card">
        <div>
          <h2 class="text-base font-bold text-slate-900">Logo Sekolah &amp; Logo Website</h2>
          <p class="text-xs text-slate-500">Disimpan di server hosting sehingga tampil seragam di semua perangkat.</p>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="p-4 rounded-xl border border-slate-200 space-y-3">
            <div class="flex items-center justify-between">
              <p class="text-xs font-bold text-slate-800">Logo Sekolah</p>
              <?php if (!empty($appearance['schoolLogoPath'])): ?>
                <label class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 cursor-pointer">
                  <input type="checkbox" name="clear_school_logo" value="1" /> Hapus logo
                </label>
              <?php endif; ?>
            </div>
            <?php if (!empty($appearance['schoolLogoPath'])): ?>
              <img src="uploads/<?= e(rawurlencode($appearance['schoolLogoPath'])) ?>" alt="Logo Sekolah" class="h-14 w-14 object-contain rounded-lg border p-1 bg-slate-50" />
            <?php endif; ?>
            <input type="file" name="school_logo_file" accept=".png,.jpg,.jpeg,.webp" class="w-full text-xs text-slate-600" />
          </div>
          <div class="p-4 rounded-xl border border-slate-200 space-y-3">
            <div class="flex items-center justify-between">
              <p class="text-xs font-bold text-slate-800">Logo Website / Favicon</p>
              <?php if (!empty($appearance['websiteLogoPath'])): ?>
                <label class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 cursor-pointer">
                  <input type="checkbox" name="clear_website_logo" value="1" /> Hapus logo
                </label>
              <?php endif; ?>
            </div>
            <?php if (!empty($appearance['websiteLogoPath'])): ?>
              <img src="uploads/<?= e(rawurlencode($appearance['websiteLogoPath'])) ?>" alt="Logo Website" class="h-14 w-14 object-cover rounded-lg border p-1 bg-slate-50" />
            <?php endif; ?>
            <input type="file" name="website_logo_file" accept=".png,.jpg,.jpeg,.webp" class="w-full text-xs text-slate-600" />
          </div>
        </div>
      </section>

    <?php elseif ($activeSubTab === 'animasi'): ?>
      <section class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-5 theme-kpi-card">
        <h2 class="text-base font-bold text-slate-900">Animasi Warna, Tombol &amp; Ikon</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Animasi Warna Ambient</label>
            <select name="colorAnim" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl">
              <option value="flow" <?= $appearance['colorAnim'] === 'flow' ? 'selected' : '' ?>>Mengalir (Flow)</option>
              <option value="shimmer" <?= $appearance['colorAnim'] === 'shimmer' ? 'selected' : '' ?>>Kilau (Shimmer)</option>
              <option value="pulse" <?= $appearance['colorAnim'] === 'pulse' ? 'selected' : '' ?>>Denyut (Pulse)</option>
              <option value="none" <?= $appearance['colorAnim'] === 'none' ? 'selected' : '' ?>>Statis (Nonaktif)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kecepatan Warna</label>
            <select name="colorAnimSpeed" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl">
              <option value="slow" <?= $appearance['colorAnimSpeed'] === 'slow' ? 'selected' : '' ?>>Lambat</option>
              <option value="normal" <?= $appearance['colorAnimSpeed'] === 'normal' ? 'selected' : '' ?>>Normal</option>
              <option value="fast" <?= $appearance['colorAnimSpeed'] === 'fast' ? 'selected' : '' ?>>Cepat</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Animasi Tombol</label>
            <select name="buttonAnim" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl">
              <option value="shine" <?= $appearance['buttonAnim'] === 'shine' ? 'selected' : '' ?>>Kilau Angkat (Shine)</option>
              <option value="smooth" <?= $appearance['buttonAnim'] === 'smooth' ? 'selected' : '' ?>>Halus (Smooth)</option>
              <option value="bounce" <?= $appearance['buttonAnim'] === 'bounce' ? 'selected' : '' ?>>Memantul (Bounce)</option>
              <option value="pulse" <?= $appearance['buttonAnim'] === 'pulse' ? 'selected' : '' ?>>Berdenyut (Pulse)</option>
              <option value="minimal" <?= $appearance['buttonAnim'] === 'minimal' ? 'selected' : '' ?>>Minimal</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Sudut Tombol</label>
            <select name="buttonRadius" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl">
              <option value="sharp" <?= $appearance['buttonRadius'] === 'sharp' ? 'selected' : '' ?>>Tegas (6px)</option>
              <option value="medium" <?= $appearance['buttonRadius'] === 'medium' ? 'selected' : '' ?>>Modern (12px)</option>
              <option value="pill" <?= $appearance['buttonRadius'] === 'pill' ? 'selected' : '' ?>>Kapsul (Pill)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Gerak Ikon Saat Diam</label>
            <select name="iconIdleAnim" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl">
              <?php foreach (['none' => 'Diam', 'float' => 'Mengambang', 'pulse' => 'Denyut', 'bounce' => 'Memantul', 'wiggle' => 'Bergoyang', 'swing' => 'Berayun', 'pop' => 'Pop', 'spin' => 'Berputar'] as $ik => $il): ?>
                <option value="<?= e($ik) ?>" <?= $appearance['iconIdleAnim'] === $ik ? 'selected' : '' ?>><?= e($il) ?></option>
              <?php endforeach; ?>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Gerak Ikon Saat Disentuh</label>
            <select name="iconTouchAnim" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl">
              <?php foreach (['none' => 'Diam', 'bounce' => 'Memantul', 'float' => 'Mengambang', 'pulse' => 'Denyut', 'wiggle' => 'Bergoyang', 'swing' => 'Berayun', 'pop' => 'Pop', 'spin' => 'Berputar'] as $ik => $il): ?>
                <option value="<?= e($ik) ?>" <?= $appearance['iconTouchAnim'] === $ik ? 'selected' : '' ?>><?= e($il) ?></option>
              <?php endforeach; ?>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Warna Ikon</label>
            <select name="iconColorMode" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl">
              <option value="default" <?= $appearance['iconColorMode'] === 'default' ? 'selected' : '' ?>>Standar Tema</option>
              <option value="rainbow" <?= $appearance['iconColorMode'] === 'rainbow' ? 'selected' : '' ?>>Pelangi (Rainbow)</option>
              <option value="neon" <?= $appearance['iconColorMode'] === 'neon' ? 'selected' : '' ?>>Neon Cerah</option>
              <option value="pastel" <?= $appearance['iconColorMode'] === 'pastel' ? 'selected' : '' ?>>Pastel Lembut</option>
              <option value="sunset" <?= $appearance['iconColorMode'] === 'sunset' ? 'selected' : '' ?>>Senja (Sunset)</option>
              <option value="ocean" <?= $appearance['iconColorMode'] === 'ocean' ? 'selected' : '' ?>>Samudra (Ocean)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Pemicu Warna Ikon</label>
            <select name="iconAnimTrigger" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl">
              <option value="hover" <?= $appearance['iconAnimTrigger'] === 'hover' ? 'selected' : '' ?>>Saat Disentuh (Hover)</option>
              <option value="always" <?= $appearance['iconAnimTrigger'] === 'always' ? 'selected' : '' ?>>Selalu Aktif</option>
            </select>
          </div>
        </div>
      </section>

    <?php elseif ($activeSubTab === 'background'): ?>
      <input type="hidden" name="has_bg_flags" value="1" />
      <section class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-5 theme-kpi-card">
        <h2 class="text-base font-bold text-slate-900">Latar Belakang Halaman &amp; Sidebar</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Jenis Background Halaman</label>
            <select name="bgType" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl">
              <option value="gradient" <?= $appearance['bgType'] === 'gradient' ? 'selected' : '' ?>>Gradasi Ambient</option>
              <option value="dots" <?= $appearance['bgType'] === 'dots' ? 'selected' : '' ?>>Pola Titik (Dots)</option>
              <option value="grid" <?= $appearance['bgType'] === 'grid' ? 'selected' : '' ?>>Kotak Halus (Grid)</option>
              <option value="solid" <?= $appearance['bgType'] === 'solid' ? 'selected' : '' ?>>Warna Polos</option>
              <option value="image" <?= $appearance['bgType'] === 'image' ? 'selected' : '' ?>>Gambar Kustom</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Intensitas Ambient (0–100%)</label>
            <input type="number" name="bgAmbientOpacity" min="0" max="100" value="<?= (int)$appearance['bgAmbientOpacity'] ?>" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl tabular-nums" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Jenis Background Sidebar</label>
            <select name="sidebarBgType" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl">
              <option value="gradient" <?= $appearance['sidebarBgType'] === 'gradient' ? 'selected' : '' ?>>Gradasi Tema</option>
              <option value="solid" <?= $appearance['sidebarBgType'] === 'solid' ? 'selected' : '' ?>>Warna Polos</option>
              <option value="dots" <?= $appearance['sidebarBgType'] === 'dots' ? 'selected' : '' ?>>Pola Titik (Dots)</option>
              <option value="grid" <?= $appearance['sidebarBgType'] === 'grid' ? 'selected' : '' ?>>Kotak (Grid)</option>
              <option value="image" <?= $appearance['sidebarBgType'] === 'image' ? 'selected' : '' ?>>Gambar Kustom</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Mode Gambar Latar</label>
            <select name="bgImageFit" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl">
              <option value="cover" <?= $appearance['bgImageFit'] === 'cover' ? 'selected' : '' ?>>Penuhi Layar (Cover)</option>
              <option value="contain" <?= $appearance['bgImageFit'] === 'contain' ? 'selected' : '' ?>>Muat Penuh (Contain)</option>
              <option value="tile" <?= $appearance['bgImageFit'] === 'tile' ? 'selected' : '' ?>>Ubin Berulang (Tile)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Lapisan Putih Latar (%)</label>
            <input type="number" name="bgOverlayOpacity" min="0" max="90" value="<?= (int)$appearance['bgOverlayOpacity'] ?>" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl tabular-nums" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Blur Latar (0–16 px)</label>
            <input type="number" name="bgBlur" min="0" max="16" value="<?= (int)$appearance['bgBlur'] ?>" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl tabular-nums" />
          </div>
          <div class="sm:col-span-2 flex items-end pb-2">
            <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input type="checkbox" name="bgApplyToSidebar" value="1" <?= !empty($appearance['bgApplyToSidebar']) ? 'checked' : '' ?> />
              Terapkan gambar latar halaman ke Sidebar jika Sidebar pakai gambar halaman
            </label>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div class="p-4 rounded-xl border border-slate-200 space-y-2.5">
            <div class="flex items-center justify-between">
              <p class="text-xs font-bold text-slate-800">Unggah Gambar Background Halaman</p>
              <?php if (!empty($appearance['bgImagePath'])): ?>
                <label class="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 cursor-pointer">
                  <input type="checkbox" name="clear_bg_image" value="1" /> Hapus
                </label>
              <?php endif; ?>
            </div>
            <?php if (!empty($appearance['bgImagePath'])): ?>
              <img src="uploads/<?= e(rawurlencode($appearance['bgImagePath'])) ?>" alt="Background" class="h-20 w-full object-cover rounded-lg border" />
            <?php endif; ?>
            <input type="file" name="bg_image_file" accept=".png,.jpg,.jpeg,.webp" class="w-full text-xs text-slate-600" />
          </div>
          <div class="p-4 rounded-xl border border-slate-200 space-y-2.5">
            <div class="flex items-center justify-between">
              <p class="text-xs font-bold text-slate-800">Unggah Gambar Background Sidebar</p>
              <?php if (!empty($appearance['sidebarBgImagePath'])): ?>
                <label class="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 cursor-pointer">
                  <input type="checkbox" name="clear_sidebar_image" value="1" /> Hapus
                </label>
              <?php endif; ?>
            </div>
            <?php if (!empty($appearance['sidebarBgImagePath'])): ?>
              <img src="uploads/<?= e(rawurlencode($appearance['sidebarBgImagePath'])) ?>" alt="Sidebar BG" class="h-20 w-full object-cover rounded-lg border" />
            <?php endif; ?>
            <input type="file" name="sidebar_image_file" accept=".png,.jpg,.jpeg,.webp" class="w-full text-xs text-slate-600" />
          </div>
        </div>
      </section>

    <?php else: ?>
      <input type="hidden" name="has_table_flags" value="1" />
      <!-- Preset & Warna Tabel -->
      <section class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 theme-kpi-card">
        <div>
          <h2 class="text-base font-bold text-slate-900">Warna &amp; Gaya Tabel Data</h2>
          <p class="text-xs text-slate-500">Pilih preset warna tabel atau atur sendiri warna header, baris, sorot, dan garis pemisah.</p>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <?php foreach ($tablePresets as $tid => $tp): ?>
            <button
              type="submit"
              name="op"
              value="apply_table_preset:<?= e($tid) ?>"
              class="p-3 rounded-xl border border-slate-200 hover:border-slate-300 text-left bg-white"
            >
              <div class="h-3 rounded mb-2 border border-black/10" style="background:<?= e($tp['tableHeaderBg']) ?>"></div>
              <p class="text-xs font-bold text-slate-800 truncate"><?= e($tp['label']) ?></p>
            </button>
          <?php endforeach; ?>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <?php
            $tColorLabels = [
                'tableHeaderBg' => 'Latar Header Tabel',
                'tableHeaderText' => 'Teks Header Tabel',
                'tableBodyBg' => 'Latar Baris Isi',
                'tableRowHoverBg' => 'Sorot Baris (Hover)',
                'tableBorderColor' => 'Garis Pemisah',
                'tableTextColor' => 'Teks Isi Tabel',
            ];
          ?>
          <?php foreach ($tColorLabels as $tk => $tl): ?>
            <div class="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
              <div><p class="text-xs font-bold text-slate-800"><?= e($tl) ?></p><p class="text-[11px] font-mono text-slate-500"><?= e($appearance[$tk]) ?></p></div>
              <input type="color" name="<?= e($tk) ?>" value="<?= e($appearance[$tk]) ?>" class="w-10 h-9 rounded cursor-pointer border" />
            </div>
          <?php endforeach; ?>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kerapatan Baris</label>
            <select name="tableDensity" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl">
              <option value="compact" <?= $appearance['tableDensity'] === 'compact' ? 'selected' : '' ?>>Padat (Compact)</option>
              <option value="normal" <?= $appearance['tableDensity'] === 'normal' ? 'selected' : '' ?>>Normal</option>
              <option value="relaxed" <?= $appearance['tableDensity'] === 'relaxed' ? 'selected' : '' ?>>Lega (Relaxed)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Gaya Garis Tabel</label>
            <select name="tableBorder" class="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl">
              <option value="horizontal" <?= $appearance['tableBorder'] === 'horizontal' ? 'selected' : '' ?>>Garis Horizontal</option>
              <option value="grid" <?= $appearance['tableBorder'] === 'grid' ? 'selected' : '' ?>>Kotak Penuh (Grid)</option>
              <option value="none" <?= $appearance['tableBorder'] === 'none' ? 'selected' : '' ?>>Minimalis</option>
            </select>
          </div>
          <div class="flex items-end pb-2">
            <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input type="checkbox" name="tableStriped" value="1" <?= !empty($appearance['tableStriped']) ? 'checked' : '' ?> />
              Warna Baris Selang-Seling (Zebra)
            </label>
          </div>
        </div>
      </section>

      <!-- Visibilitas Menu Utama -->
      <section class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 theme-kpi-card">
        <h2 class="text-base font-bold text-slate-900">Tampilkan Menu Utama di Sidebar</h2>
        <div class="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3 text-xs font-semibold text-slate-700">
          <label class="flex items-center gap-2 p-3 min-h-[44px] rounded-xl border border-slate-200 cursor-pointer">
            <input type="checkbox" name="vis_dashboard" value="1" class="w-4 h-4" <?= ($vis['dashboard'] ?? true) ? 'checked' : '' ?> /> Dashboard
          </label>
          <label class="flex items-center gap-2 p-3 min-h-[44px] rounded-xl border border-slate-200 cursor-pointer">
            <input type="checkbox" name="vis_data_kelas" value="1" class="w-4 h-4" <?= ($vis['data-kelas'] ?? true) ? 'checked' : '' ?> /> Data Kelas
          </label>
          <label class="flex items-center gap-2 p-3 min-h-[44px] rounded-xl border border-slate-200 cursor-pointer">
            <input type="checkbox" name="vis_data_siswa" value="1" class="w-4 h-4" <?= ($vis['data-siswa'] ?? true) ? 'checked' : '' ?> /> Data Siswa
          </label>
          <label class="flex items-center gap-2 p-3 min-h-[44px] rounded-xl border border-slate-200 cursor-pointer">
            <input type="checkbox" name="vis_khas_kelas" value="1" class="w-4 h-4" <?= ($vis['khas-kelas'] ?? true) ? 'checked' : '' ?> /> Khas Kelas
          </label>
          <label class="flex items-center gap-2 p-3 min-h-[44px] rounded-xl border border-slate-200 cursor-pointer col-span-2 sm:col-span-1">
            <input type="checkbox" name="vis_absensi" value="1" class="w-4 h-4" <?= ($vis['absensi'] ?? true) ? 'checked' : '' ?> /> Absensi
          </label>
        </div>
      </section>

      <!-- Kustomisasi Per Sub Menu -->
      <section class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 theme-kpi-card">
        <div>
          <h2 class="text-base font-bold text-slate-900">Kustomisasi Tampilan per Menu</h2>
          <p class="text-xs text-slate-500">Atur label menu, subjudul banner, gradasi warna aktif, dan latar khusus tiap menu.</p>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <?php foreach ($msAll as $mk => $mv): ?>
            <div class="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-bold uppercase tracking-wider text-slate-500"><?= e($mk) ?></span>
                <label class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input type="checkbox" name="menuStyles[<?= e($mk) ?>][showHeaderBanner]" value="1" <?= !empty($mv['showHeaderBanner']) ? 'checked' : '' ?> /> Banner Header
                </label>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-[11px] font-semibold text-slate-600 mb-1">Nama Menu</label>
                  <input type="text" name="menuStyles[<?= e($mk) ?>][label]" value="<?= e($mv['label']) ?>" class="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold text-slate-600 mb-1">Gaya Kartu Menu</label>
                  <select name="menuStyles[<?= e($mk) ?>][cardStyle]" class="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white">
                    <option value="global" <?= ($mv['cardStyle'] ?? 'global') === 'global' ? 'selected' : '' ?>>Ikuti Global</option>
                    <option value="soft" <?= ($mv['cardStyle'] ?? '') === 'soft' ? 'selected' : '' ?>>Soft</option>
                    <option value="clean" <?= ($mv['cardStyle'] ?? '') === 'clean' ? 'selected' : '' ?>>Clean</option>
                    <option value="bold" <?= ($mv['cardStyle'] ?? '') === 'bold' ? 'selected' : '' ?>>Bold</option>
                  </select>
                </div>
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Subjudul Banner</label>
                <input type="text" name="menuStyles[<?= e($mk) ?>][subtitle]" value="<?= e($mv['subtitle']) ?>" class="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white" />
              </div>
              <div class="flex flex-wrap items-center gap-3 pt-1">
                <label class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                  Aksen 1 <input type="color" name="menuStyles[<?= e($mk) ?>][accentFrom]" value="<?= e($mv['accentFrom']) ?>" class="w-8 h-7 rounded border cursor-pointer" />
                </label>
                <label class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                  Aksen 2 <input type="color" name="menuStyles[<?= e($mk) ?>][accentTo]" value="<?= e($mv['accentTo']) ?>" class="w-8 h-7 rounded border cursor-pointer" />
                </label>
                <label class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer">
                  <input type="checkbox" name="menuStyles[<?= e($mk) ?>][useCustomBg]" value="1" <?= !empty($mv['useCustomBg']) ? 'checked' : '' ?> /> Latar Khusus
                </label>
                <input type="color" name="menuStyles[<?= e($mk) ?>][bgColor]" value="<?= e($mv['bgColor']) ?>" class="w-8 h-7 rounded border cursor-pointer" />
              </div>
            </div>
          <?php endforeach; ?>
        </div>
      </section>
    <?php endif; ?>

    <div class="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
      <button type="submit" name="op" value="reset" class="btn-secondary w-full sm:w-auto px-4 py-2.5 min-h-[44px] bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">
        Reset ke Default
      </button>
      <button type="submit" name="op" value="save" class="btn-primary w-full sm:w-auto px-5 py-2.5 min-h-[44px] text-xs font-bold">
        Simpan Pengaturan Tampilan
      </button>
    </div>
  </form>
</div>
