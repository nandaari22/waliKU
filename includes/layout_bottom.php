      </main>
    </div>
  </div>

  <!-- Modal Ganti Password (Bottom-Sheet di HP) -->
  <div id="modal-ganti-password" class="hidden fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/50 backdrop-blur-[2px] no-print">
    <div class="bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-xl w-full max-w-md max-h-[92dvh] overflow-y-auto p-5 sm:p-6 space-y-4 pb-safe modal-enter">
      <div class="h-1 w-full rounded-full modal-accent-bar"></div>
      <div class="sm:hidden flex justify-center -mt-1">
        <span class="w-10 h-1 rounded-full bg-slate-300"></span>
      </div>
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-base font-bold text-slate-900">Ubah Password Akun</h3>
        <button type="button" onclick="document.getElementById('modal-ganti-password').classList.add('hidden')" class="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800" aria-label="Tutup modal">✕</button>
      </div>
      <form method="post" action="ganti-password.php" class="space-y-3">
        <?= csrf_field() ?>
        <input type="hidden" name="return_menu" value="<?= e($activeMenu) ?>" />
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Password Saat Ini</label>
          <input type="password" name="current_password" required class="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Password Baru (min. 6 karakter)</label>
          <input type="password" name="new_password" required minlength="6" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Konfirmasi Password Baru</label>
          <input type="password" name="confirm_password" required minlength="6" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl" />
        </div>
        <div class="flex flex-wrap-reverse sm:flex-nowrap justify-end gap-2 pt-2">
          <button type="button" onclick="document.getElementById('modal-ganti-password').classList.add('hidden')" class="btn-secondary flex-1 sm:flex-initial px-4 py-2.5 min-h-[44px] text-xs font-semibold text-slate-600 bg-slate-100">Batal</button>
          <button type="submit" class="btn-primary flex-1 sm:flex-initial px-4 py-2.5 min-h-[44px] text-xs font-bold">Simpan Password</button>
        </div>
      </form>
    </div>
  </div>
</body>
</html>
