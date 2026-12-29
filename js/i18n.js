'use strict';
/* ================= Jam WIB dan bahasa (ID / EN) =================
   Bahasa: teks sumber aplikasi adalah bahasa Indonesia. Saat EN aktif, setiap teks yang cocok persis dengan
   kamus (js/i18n-en.js) atau salah satu pola diganti setelah halaman digambar. Teks yang belum ada di kamus
   tetap Indonesia. Memilih ID menggambar ulang halaman dari sumber, jadi tidak ada yang perlu dikembalikan.
   Jam: dihitung dari UTC+7 (Asia/Jakarta tidak memakai jam musim panas), diperbarui tiap detik hanya pada node teksnya. */

/* ---------- jam ---------- */
const DAY_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const DAY_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function wibNow(now = Date.now()) {
  const d = new Date(now + 7 * 3600000);
  return { h: d.getUTCHours(), m: d.getUTCMinutes(), s: d.getUTCSeconds(), wd: d.getUTCDay(), day: d.getUTCDate(), mo: d.getUTCMonth(), y: d.getUTCFullYear() };
}
function clockText(kind, now) {
  const t = wibNow(now);
  if (kind === 'hm') return `${pad(t.h)}:${pad(t.m)}`;
  if (kind === 'hms') return `${pad(t.h)}:${pad(t.m)}:${pad(t.s)}`;
  if (kind === 'date') return LANG === 'en' ? `${DAY_EN[t.wd].slice(0, 3)}, ${t.day} ${MONTHS_EN[t.mo].slice(0, 3)} ${t.y}` : `${DAY_ID[t.wd]}, ${t.day} ${MONTHS[t.mo].slice(0, 3)} ${t.y}`;
  if (kind === 'datel') return LANG === 'en' ? `${DAY_EN[t.wd]}, ${t.day} ${MONTHS_EN[t.mo]} ${t.y}` : `${DAY_ID[t.wd]}, ${t.day} ${MONTHS[t.mo]} ${t.y}`;
  return '';
}
/* chip jam: kind "full" = jam + tanggal, "hm" = jam saja tanpa detik */
function clockChip(cls = '', kind = 'full') {
  return `<span class="clk ${cls}" translate="no"><i class="clk-i">${ic('clock', 15)}</i><b class="num" data-clock="${kind === 'hm' ? 'hm' : 'hms'}">${clockText(kind === 'hm' ? 'hm' : 'hms')}</b><em>WIB</em>${kind === 'full' ? `<span class="clk-d" data-clock="date">${clockText('date')}</span>` : ''}</span>`;
}
setInterval(() => {
  if (document.hidden) return;
  document.querySelectorAll('[data-clock]').forEach(e => { const v = clockText(e.dataset.clock); if (e.textContent !== v) e.textContent = v; });
}, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) document.querySelectorAll('[data-clock]').forEach(e => { e.textContent = clockText(e.dataset.clock); }); });

/* ---------- bahasa ---------- */
function setLang(l) { LANG = l === 'en' ? 'en' : 'id'; store.set(LANGKEY, LANG); document.documentElement.setAttribute('lang', LANG); }
document.documentElement.setAttribute('lang', LANG);
const langSw = (cls = '') => `<div class="lang ${cls}" role="group" aria-label="Bahasa"><i class="lang-i">${ic('globe', 15)}</i><button type="button" data-act="lang" data-l="id" aria-pressed="${LANG === 'id'}" aria-label="Bahasa Indonesia" translate="no">ID</button><button type="button" data-act="lang" data-l="en" aria-pressed="${LANG === 'en'}" aria-label="English" translate="no">EN</button></div>`;
ACT.lang = el => { if (el.dataset.l === LANG) return; setLang(el.dataset.l); paint({ keep: true }); };

const TR_ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
const TR_SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1 };
function trStr(s) {
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s); const core = m[2]; if (!core || core.length > 400) return s;
  let t = (typeof EN_DICT === 'object' && Object.prototype.hasOwnProperty.call(EN_DICT, core)) ? EN_DICT[core] : null;
  if (t == null && typeof EN_PAT === 'object') for (const [re, fn] of EN_PAT) { const r = re.exec(core); if (r) { t = typeof fn === 'function' ? fn(...r.slice(1)) : core.replace(re, fn); break; } }
  if (t == null && core.indexOf(' • ') > 0) { const parts = core.split(' • '); let hit = false; const out = parts.map(x => { const y = trStr(x); if (y !== x) hit = true; return y; }); if (hit) t = out.join(' • '); }
  return t == null ? s : m[1] + t + m[3];
}
function trAttrs(n) { for (const a of TR_ATTRS) { if (n.hasAttribute(a)) { const v = n.getAttribute(a), t = trStr(v); if (t !== v) n.setAttribute(a, t); } } }
function trNode(n) {
  if (n.nodeType === 3) { const v = trStr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; return; }
  if (n.nodeType !== 1 || TR_SKIP[n.tagName] || n.getAttribute('translate') === 'no') return;
  trAttrs(n);
  for (let c = n.firstChild; c; c = c.nextSibling) trNode(c);
}
const _trMO = new MutationObserver(recs => {
  if (LANG !== 'en') return;
  for (const r of recs) {
    if (r.type === 'childList') r.addedNodes.forEach(n => { if (n.isConnected !== false) trNode(n); });
    else if (r.type === 'characterData') { if (!(r.target.parentElement && r.target.parentElement.closest('[translate=no],textarea,script,style'))) trNode(r.target); }
    else if (r.type === 'attributes') { if (!r.target.closest('[translate=no]')) trAttrs(r.target); }
  }
  _trMO.takeRecords();
});
_trMO.observe(document.body || document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: TR_ATTRS });
