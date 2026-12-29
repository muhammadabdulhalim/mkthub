'use strict';
/* boot: pulihkan sesi bila token masih berlaku, lalu gambar halaman */
(async function boot() {
  try { loadDB(); } catch (e) { console.error(e); }
  try { await bootSession(false); } catch (e) { console.error(e); S.user = null; paint(); }
  /* peringatan sesi hampir habis */
  setInterval(() => { if (!S.user || !S.expires) return; const left = new Date(S.expires) - Date.now(); if (left > 0 && left < 5 * 60000 && !S._warned) { S._warned = true; toast('Sesi berakhir kurang dari 5 menit lagi. Simpan pekerjaan Anda.', 'warn'); } }, 30000);
})();
