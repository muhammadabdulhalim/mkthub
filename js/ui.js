'use strict';
/* ================= state, routes, event delegation ================= */
const S = { lg: { splash: true, tip: 0, pi: 0, next: '' }, look: null, user: null, cfg: {}, route: 'beranda', pg: {}, tok: 0, expires: null };
const ACT = {}, INPUT = {}, CHANGE = {}, SUBMIT = {}, ROUTES = {};
const PGDEF = {};
const pgs = (k, d) => { if (d) PGDEF[k] = d; const o = (S.pg[k] = S.pg[k] || {}); const df = PGDEF[k]; if (df) for (const x in df) if (!(x in o)) o[x] = Array.isArray(df[x]) ? df[x].slice() : (df[x] && typeof df[x] === 'object') ? Object.assign({}, df[x]) : df[x]; return o; };
const roleOf = () => S.user ? S.user.role : null;
const isAdmin = () => roleOf() === 'ADMIN';
function route(name, def) { ROUTES[name] = def; }

const THEMEKEY = 'g88hub.theme';
const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';
function setTheme(t) { store.set(THEMEKEY, t); document.documentElement.setAttribute('data-theme', t); }
new MutationObserver(() => { const want = store.get(THEMEKEY) === 'dark' ? 'dark' : 'light'; if (document.documentElement.getAttribute('data-theme') !== want) document.documentElement.setAttribute('data-theme', want); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
const themeSw = (cls = '') => `<button class="thsw ${cls}" data-act="theme" role="switch" aria-checked="${isDark()}" aria-label="Mode gelap"><span class="knob"></span><i class="sun">${ic('sun', 17)}</i><i class="moon">${ic('moon', 17)}</i></button>`;
ACT.theme = () => { setTheme(isDark() ? 'light' : 'dark'); paint({ keep: true }); };

/* ================= small view helpers ================= */
const pill = (t, k = '') => `<span class="pill ${k}">${esc(t)}</span>`;
const sectionH = (t, right = '') => `<div class="sec-h"><h2>${esc(t)}</h2>${right}</div>`;
const emptyHTML = (t, s = '', icon = 'folder') => `<div class="empty"><div class="art-tile">${artSVG(ART_OF[icon] || 'empty')}</div><b>${esc(t)}</b>${s ? `<span>${esc(s)}</span>` : ''}</div>`;
/* ----- gaya aplikasi: cincin progres, baris kuota, ikon menu ----- */
const SHORT = { wa: 'WA Hub', impor: 'Impor', aset: 'Brand Kit', studio: 'Studio', pipeline: 'Pipeline', laporan: 'Laporan', siswa: 'Siswa', event: 'Event', cek: 'Cek Silang', pengguna: 'Pengguna', config: 'Config', akun: 'Akun', jadwal: 'Jadwal', menu: 'Menu' };
const miTile = (r, icon, i, label, extra = '') => `<a class="mi" href="#${r}" data-act="go" data-r="${r}" ${extra}><span class="li-ic t${(i % 6) + 1}">${ic(icon, 24)}</span><span>${esc(label || SHORT[r] || r)}</span></a>`;
function ring(pct, big, small, o = {}) {
  const size = o.size || 116, sw = 11, r = (size - sw) / 2, c = 2 * Math.PI * r, p = Math.max(0, Math.min(100, Number(pct) || 0)), m = size / 2;
  return `<div class="ring" style="width:${size}px;height:${size}px" role="img" aria-label="${esc(o.label || (big + ' ' + small))}"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle class="rg-t" cx="${m}" cy="${m}" r="${r}" fill="none" stroke-width="${sw}"/>${p > 0 ? `<circle class="rg-v" cx="${m}" cy="${m}" r="${r}" fill="none" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${(c * p / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${m} ${m})"/>` : ''}</svg><div class="ring-c"><b class="num">${esc(String(big))}</b><small>${esc(small)}</small></div></div>`;
}
const qline = (label, val, pct = null, cls = '') => `<div class="ql"><div class="row"><span class="ql-l">${esc(label)}</span><b class="num">${esc(String(val))}</b></div>${pct == null ? '' : `<div class="prog ${cls}" role="progressbar" aria-valuenow="${pct}" aria-valuemax="100" aria-label="${esc(label)} ${pct} persen"><i style="width:${pct}%"></i></div>`}</div>`;
const opt = (v, label, cur) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(label ?? v)}</option>`;
function selectH(attrs, items, cur, all) { return `<select class="in sm" ${attrs}>${all != null ? opt('', all, cur) : ''}${items.map(i => Array.isArray(i) ? opt(i[0], i[1], cur) : opt(i, i, cur)).join('')}</select>`; }
const field = (label, input, cls = '') => `<div class="field ${cls}"><label>${esc(label)}</label>${input}</div>`;
const relTime = x => { if (!x) return 'belum pernah'; const d = toDate(x), m = Math.round((Date.now() - d) / 60000); if (m < 1) return 'baru saja'; if (m < 60) return m + ' menit lalu'; if (isToday(d)) return 'hari ini ' + fmtTime(d); const days = Math.round((new Date(todayKey() + 'T12:00:00') - new Date(dKey(d) + 'T12:00:00')) / 86400000); return days === 1 ? 'kemarin ' + fmtTime(d) : fmtDate(d); };
const statusPill = s => ({ 'Terkirim': pill('Terkirim', 'ok'), 'Antre': pill('Antre', 'warn'), 'Baru': pill('Baru'), 'Gagal': pill('Gagal', 'bad'), 'Opt-In': pill('Opt-In', 'ok'), 'Stop': pill('Stop', 'bad'), 'Belum': pill('Belum opt-in', 'soft'), 'Aktif': pill('Aktif', 'ok'), 'Cuti': pill('Cuti', 'soft') }[s] || pill(s));
function pager(st, total, size, pgName) {
  const pages = Math.max(1, Math.ceil(total / size)); if (pages <= 1) return '';
  return `<div class="pager"><button class="btn ghost sm" data-act="pgPage" data-pg="${pgName}" data-d="-1" ${st.page <= 1 ? 'disabled' : ''}>${ic('chev-l', 16)} Sebelumnya</button><span>Hal. ${st.page} dari ${pages}</span><button class="btn ghost sm" data-act="pgPage" data-pg="${pgName}" data-d="1" ${st.page >= pages ? 'disabled' : ''}>Berikutnya ${ic('chev-r', 16)}</button></div>`;
}
ACT.pgPage = el => { const st = S.pg[el.dataset.pg]; st.page = Math.max(1, (st.page || 1) + Number(el.dataset.d)); paint({ keep: true }); };
/* filter generik: data-pg="halaman" data-k="kunci" */
const setPg = el => { const st = pgs(el.dataset.pg); st[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; if (!el.dataset.nopage) st.page = 1; };
CHANGE.pg = el => { setPg(el); paint({ keep: true }); };
let _dt = null; INPUT.pg = el => { setPg(el); clearTimeout(_dt); _dt = setTimeout(() => paint({ keep: true }), 220); };
ACT.pgSet = el => { if (!$('#sheet').hidden) closeSheet(); const st = pgs(el.dataset.pg); st[el.dataset.k] = el.dataset.v; if (!el.dataset.nopage) st.page = 1; paint({ keep: true }); };

/* ================= toast, sheet, confirm, copy, files ================= */
function toast(msg, kind = '') {
  const box = $('#toasts'); const el = document.createElement('div'); el.className = 'toast ' + kind; el.setAttribute('role', 'status');
  el.innerHTML = `${ic(kind === 'bad' ? 'alert' : kind === 'warn' ? 'alert' : 'check-c', 18)}<span>${esc(msg)}</span>`; box.appendChild(el);
  while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => el.remove(), kind === 'bad' ? 5200 : 3300);
}
function openSheet(html, o = {}) {
  const el = $('#sheet'); el.hidden = false; el.innerHTML = `<div class="sheet-bg" data-act="closeSheet"></div><div class="sheet-panel ${o.wide ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
  document.body.classList.add('noscroll');
  setTimeout(() => { const f = $('[autofocus],input:not([type=hidden]):not([type=checkbox]),select,textarea', el); if (!el.hidden && !el.contains(document.activeElement) && f) f.focus(); }, 40);
}
function closeSheet() { const el = $('#sheet'); el.hidden = true; el.innerHTML = ''; document.body.classList.remove('noscroll'); }
ACT.closeSheet = () => { if (_confirmRes) { _confirmRes(false); _confirmRes = null; } closeSheet(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden) ACT.closeSheet(); });
let _confirmRes = null;
function confirmBox(title, text, okLabel = 'Ya, lanjutkan', danger = false) {
  return new Promise(res => { _confirmRes = res; openSheet(`<h2>${esc(title)}</h2><p class="muted">${esc(text)}</p><div class="sheet-actions"><button class="btn ghost" data-act="closeSheet">Batal</button><button class="btn ${danger ? 'danger' : ''}" data-act="confirmYes" autofocus>${esc(okLabel)}</button></div>`); });
}
ACT.confirmYes = () => { const r = _confirmRes; _confirmRes = null; closeSheet(); if (r) r(true); };
async function copyText(text, msg = 'Tersalin ke papan klip.') {
  try { await navigator.clipboard.writeText(text); toast(msg, 'ok'); return true; } catch (e) { /* lanjut ke cadangan */ }
  try { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0;top:0'; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); if (ok) { toast(msg, 'ok'); return true; } } catch (e) { /* abaikan */ }
  openSheet(`<h2>Salin manual</h2><p class="muted">Peramban menolak akses papan klip. Pilih teks di bawah lalu salin.</p><textarea class="in mono" rows="8" readonly autofocus onfocus="this.select()">${esc(text)}</textarea><div class="sheet-actions"><button class="btn" data-act="closeSheet">Tutup</button></div>`); return false;
}
ACT.copy = el => copyText(el.dataset.t || '');
async function saveFile(filename, data) {
  let dl = null; try { dl = self.claude && claude.use ? await claude.use('downloads') : null; } catch (e) { dl = null; }
  if (!dl) { if (typeof data === 'string') { openSheet(`<h2>${esc(filename)}</h2><p class="muted">Unduhan langsung tidak tersedia di tampilan ini. Salin isinya lalu simpan sebagai ${esc(filename)}.</p><textarea class="in mono" rows="10" readonly onfocus="this.select()">${esc(data.slice(0, 60000))}</textarea><div class="sheet-actions"><button class="btn gold" data-act="copy" data-t="${esc(data)}">Salin</button><button class="btn ghost" data-act="closeSheet">Tutup</button></div>`); } else toast('Unduhan tidak tersedia di tampilan ini. Buka halaman ini di peramban untuk menyimpan berkas.', 'warn'); return false; }
  try { await dl.save({ filename, data }); toast('Disimpan: ' + filename, 'ok'); return true; }
  catch (e) { const c = e && e.code; toast(c === 'declined' ? 'Unduhan dibatalkan.' : c === 'rejected_extension' ? 'Jenis berkas ini tidak bisa diunduh dari sini.' : c === 'host_unavailable' ? 'Aplikasi ini belum bisa menyimpan berkas. Buka di peramban atau komputer.' : 'Unduhan gagal: ' + ((e && e.message) || 'tidak diketahui'), c === 'declined' ? '' : 'warn'); return false; }
}
const _libs = {};
const loadScript = url => _libs[url] || (_libs[url] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = url; s.onload = res; s.onerror = () => { delete _libs[url]; rej(new Error('Pustaka tidak bisa dimuat. Periksa koneksi internet.')); }; document.head.appendChild(s); }));
const loadXLSX = async () => { if (!self.XLSX) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'); return self.XLSX; };
const loadPDF = async () => { if (!(self.jspdf && self.jspdf.jsPDF)) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'); return self.jspdf.jsPDF; };
const pickFile = (accept, multiple = false) => new Promise(res => { const i = $('#fileIn'); i.value = ''; i.accept = accept || ''; i.multiple = multiple; i.onchange = () => res([...i.files]); i.click(); });
const readText = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(new Error('Berkas tidak bisa dibaca')); r.readAsText(f); });
const readBuf = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('Berkas tidak bisa dibaca')); r.readAsArrayBuffer(f); });
const waLink = (hp, text) => `https://wa.me/${hp || ''}?text=${encodeURIComponent(text || '')}`;
async function svgToPng(svg, w, h) {
  return new Promise((res, rej) => { const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); c.toBlob(b => b ? res(b) : rej(new Error('Gagal membuat PNG')), 'image/png'); }; img.onerror = () => rej(new Error('Gagal membuat PNG')); img.src = svgURI(svg); });
}

/* ================= navigation ================= */
const ADMIN_NAV = [
  ['beranda', 'Beranda', 'home', 'Operasional'], ['wa', 'WA Hub', 'chat', 'Operasional'], ['impor', 'Pusat Impor', 'cloud', 'Operasional'], ['aset', 'Aset dan Brand Kit', 'palette', 'Operasional'],
  ['studio', 'Studio Caption', 'pen', 'Konten'], ['pipeline', 'Content Pipeline', 'kanban', 'Konten'], ['laporan', 'Auto-Report 30 Hari', 'chart', 'Konten'],
  ['siswa', 'Siswa dan Kelas', 'cap', 'Data'], ['event', 'Event dan Mitra', 'briefcase', 'Data'], ['cek', 'Cek Silang Data', 'compare', 'Data'],
  ['pengguna', 'Pengguna dan Log', 'shield', 'Sistem'], ['config', 'Config', 'sliders', 'Sistem']
];
function navItems() {
  if (isAdmin()) return ADMIN_NAV;
  const n = [['wa', 'Kirim WA', 'chat', 'Tugas'], ['aset', 'Aset', 'palette', 'Tugas'], ['studio', 'Studio Caption', 'pen', 'Tugas']];
  if (S.cfg.staff_lihat_jadwal) n.push(['jadwal', 'Jadwal Kelas', 'calendar', 'Tugas']);
  n.push(['akun', 'Akun', 'user', 'Tugas']); return n;
}
function homeRoute() { return isAdmin() ? 'beranda' : 'wa'; }
function canRoute(r) { const R = ROUTES[r]; if (!R || !S.user) return false; if (!R.roles.includes(roleOf())) return false; if (r === 'jadwal' && !S.cfg.staff_lihat_jadwal) return false; return true; }
const parseHash = () => (location.hash || '').replace(/^#/, '').split('?')[0];
ACT.go = el => goTo(el.dataset.r, el.dataset);
function goTo(r, o = {}) {
  closeSheet(); if (!canRoute(r)) r = homeRoute();
  if (o.tab) pgs(r).tab = o.tab; if (o.arg) pgs(r).arg = o.arg;
  S.route = r; try { if (parseHash() !== r) location.hash = r; } catch (e) { /* frame tanpa hash */ } paint({ top: true });
}
addEventListener('hashchange', () => { const h = parseHash(); if (S.user && h && h !== S.route && canRoute(h)) { S.route = h; paint({ top: true }); } });

function tabsHTML() {
  const t = (r, label, icon) => `<a class="tab ${S.route === r ? 'on' : ''}" href="#${r}" data-act="go" data-r="${r}" ${S.route === r ? 'aria-current="page"' : ''}><span class="tab-i">${ic(icon, 22)}</span><span>${esc(label)}</span></a>`;
  if (isAdmin()) return `<nav class="tabs" aria-label="Menu utama">${t('beranda', 'Home', 'home')}${t('wa', 'WA', 'chat')}<button class="tab mid" data-act="quick" aria-label="Aksi cepat"><span class="mid-b">${ic('plus', 28, 2.4)}</span></button>${t('siswa', 'Siswa', 'cap')}${t('menu', 'Menu', 'grid')}</nav>`;
  const items = [['wa', 'Kirim WA', 'chat'], ['aset', 'Aset', 'palette']]; if (S.cfg.staff_lihat_jadwal) items.push(['jadwal', 'Jadwal', 'calendar']); items.push(['akun', 'Akun', 'user']);
  return `<nav class="tabs" aria-label="Menu utama">${items.map(i => t(...i)).join('')}</nav>`;
}
/* sidebar desktop: grup menu berupa dropdown. Status buka/tutup disimpan per perangkat; grup berisi halaman aktif otomatis terbuka saat pindah halaman. */
const NAVKEY = 'g88hub.nav';
const NAV_GICON = { Operasional: 'zap', Konten: 'mega', Data: 'db', Sistem: 'sliders', Tugas: 'list' };
function navState() { if (!S.nav) { try { S.nav = JSON.parse(store.get(NAVKEY) || 'null') || {}; } catch (e) { S.nav = {}; } if (typeof S.nav !== 'object') S.nav = {}; } return S.nav; }
const navSave = () => store.set(NAVKEY, JSON.stringify(navState()));
function sideHTML() {
  const items = navItems(); const groups = uniq(items.map(i => i[3])); const st = navState();
  const ag = (items.find(i => i[0] === S.route) || [])[3];
  if (ag && S._navRoute !== S.route) { if (st[ag] !== true) { st[ag] = true; navSave(); } }
  S._navRoute = S.route;
  const grp = (g, k) => {
    const open = g in st ? !!st[g] : k === 0; const has = g === ag;
    return `<div class="nav-grp ${open ? 'open' : ''} ${has ? 'has-on' : ''}" data-g="${esc(g)}"><button type="button" class="nav-gh" data-act="navToggle" data-g="${esc(g)}" aria-expanded="${open}" aria-controls="ng${k}"><span class="nav-gic">${ic(NAV_GICON[g] || 'grid', 18)}</span><span class="grow ell">${esc(g)}</span><span class="nav-chev">${ic('chev-d', 16, 2.4)}</span></button>
      <div class="nav-gp" id="ng${k}" role="group" aria-label="${esc(g)}"><div class="nav-gl">${items.filter(i => i[3] === g).map(i => `<a class="nav-i ${S.route === i[0] ? 'on' : ''}" href="#${i[0]}" data-act="go" data-r="${i[0]}" ${S.route === i[0] ? 'aria-current="page"' : ''}><span class="nav-ic">${ic(i[2], 17)}</span><span class="ell">${esc(i[1])}</span></a>`).join('')}</div></div></div>`;
  };
  return `<aside class="side" aria-label="Navigasi"><div class="logo"><span class="logo-m mk">${mkMark()}</span><div>MKTHUB<small>Marketing Hub • ${isAdmin() ? 'ADMIN' : 'STAFF'}</small></div></div>
    <nav class="nav" aria-label="Menu utama">${groups.map(grp).join('')}</nav>
    <div class="side-foot"><a class="who" href="#akun" data-act="go" data-r="akun" style="text-decoration:none;color:inherit"><span class="avatar sm">${esc(initials(S.user.nama_lengkap))}</span><div class="ell"><b class="ell">${esc(S.user.nama_lengkap)}</b><span>${esc(S.user.role)} • ${esc(S.user.role === 'ADMIN' ? 'Semua cabang' : S.user.cabang_akses)}</span></div></a>
    <div class="row">${themeSw('sm')}<span class="sp"></span><button class="btn ghost sm" data-act="logout" style="color:#fff">${ic('logout', 16)} Keluar</button></div></div></aside>`;
}
ACT.navToggle = el => { const g = el.dataset.g, box = el.closest('.nav-grp'); if (!box) return; const open = !box.classList.contains('open'); box.classList.toggle('open', open); el.setAttribute('aria-expanded', String(open)); navState()[g] = open; navSave(); };
function shellHTML(view) {
  const R = ROUTES[S.route]; const title = typeof R.title === 'function' ? R.title() : R.title;
  return `<div class="shell">${sideHTML()}<div class="main"><header class="bar${(typeof R.tall === 'function' ? R.tall() : R.tall) ? ' tall' : ''}"><div class="grow"><div class="crumb"><span class="ell">${esc(R.crumb ? R.crumb() : isAdmin() ? "Gama'88 Marketing Hub" : 'Tugas cabang ' + S.user.cabang_akses)}</span>${clockChip('only-m clk-m', 'hm')}</div><h1>${esc(title)}</h1></div>
    <button class="icon-btn only-m" data-act="theme" aria-label="Ganti tema terang atau gelap">${ic(isDark() ? 'sun' : 'moon', 20)}</button>${R.bar ? R.bar() : ''}<div class="bar-tools only-d">${clockChip('clk-d1')}${langSw('sm')}</div><a class="avatar only-m" href="#akun" data-act="go" data-r="akun" aria-label="Akun saya">${esc(initials(S.user.nama_lengkap))}</a></header>
    <main class="view" id="view" tabindex="-1">${introHTML(R)}${view}</main>${tabsHTML()}</div></div>`;
}
function introHTML(R) {
  const a = typeof R.art === 'function' ? R.art() : R.art; const t = typeof R.intro === 'function' ? R.intro() : R.intro;
  return a && t ? `<section class="intro ${R.introDark ? 'dark' : ''}"><div class="intro-t"><b>${esc(t[0])}</b><span>${esc(t[1])}</span></div>${artSVG(a, 'intro-art')}</section>` : '';
}
const errorView = e => `<div class="card">${emptyHTML('Halaman tidak bisa dimuat', (e && e.message) || '', 'alert')}</div>`;

/* ================= paint ================= */
async function paint(o = {}) {
  const my = ++S.tok; const ae = document.activeElement; const fid = ae && ae.id && ae.matches && ae.matches('input,textarea,select') ? ae.id : null; const sel = fid && ae.selectionStart != null && ae.type !== 'number' && ae.type !== 'date' ? [ae.selectionStart, ae.selectionEnd] : null; const sy = window.scrollY;
  let html, R = null;
  if (!S.user) { if (!S.look) { const lr = await api('public.look'); S.look = lr.ok ? lr.data : { posters: [], fit: 'contain' }; } if (my !== S.tok) return; html = loginView(); }
  else { if (!isAdmin()) { const c = await api('config.get'); if (c.ok) S.cfg = c.data; } R = ROUTES[S.route]; if (!R || !canRoute(S.route)) { S.route = homeRoute(); R = ROUTES[S.route]; } try { const v = await R.render(); html = S.user ? shellHTML(v) : loginView(); } catch (e) { console.error(e); html = S.user ? shellHTML(errorView(e)) : loginView(); } }
  if (my !== S.tok) return;
  $('#app').innerHTML = html; window.scrollTo(0, o.top ? 0 : sy);
  if (fid) { const el = document.getElementById(fid); if (el) { el.focus({ preventScroll: true }); if (sel) try { el.setSelectionRange(sel[0], sel[1]); } catch (e) { /* tipe tanpa seleksi */ } } }
  if (!S.user && typeof lgAfter === 'function') lgAfter();
  if (R && R.after) { try { R.after(); } catch (e) { console.error(e); } }
}

/* ================= login ================= */
ACT.pwToggle = el => { const i = $('#lgPass'); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; el.innerHTML = ic(show ? 'eye-off' : 'eye', 20); el.setAttribute('aria-label', show ? 'Sembunyikan password' : 'Tampilkan password'); };
ACT.fillDemo = el => { $('#lgUser').value = el.dataset.u; $('#lgPass').value = el.dataset.p; $('#lgErr').textContent = ''; $('#lgPass').focus(); };
SUBMIT.login = async form => {
  const btn = $('#lgBtn'), err = $('#lgErr'); err.textContent = ''; btn.disabled = true; btn.textContent = 'MEMERIKSA…';
  const r = await api('auth.login', { username: form.username.value, password: form.password.value });
  if (!r.ok) { err.textContent = r.error; btn.disabled = false; btn.textContent = 'MASUK'; return; }
  store.set(TOKKEY, r.data.token); await bootSession(true);
};
async function bootSession(fresh) {
  const r = await api('auth.me'); if (!r.ok) { S.user = null; return paint(); }
  S.user = r.data.user; S.cfg = r.data.config; S.expires = r.data.expires_at; S.pg = {};
  closeSheet(); const h = parseHash(); S.route = h && canRoute(h) ? h : homeRoute(); if (fresh) S.route = (S.lg && canRoute(S.lg.next)) ? S.lg.next : homeRoute(); if (S.lg) S.lg.next = '';
  try { if (parseHash() !== S.route) location.hash = S.route; } catch (e) { /* abaikan */ }
  paint({ top: true });
}
ACT.logout = async () => { await api('auth.logout'); store.del(TOKKEY); S.user = null; S.pg = {}; if (S.lg) { S.lg.splash = false; S.lg.next = ''; } try { location.hash = ''; } catch (e) { /* abaikan */ } paint({ top: true }); toast('Anda sudah keluar.'); };
document.addEventListener('g88:unauth', e => { if (S.user) { S.user = null; store.del(TOKKEY); closeSheet(); paint({ top: true }); toast((e.detail || 'Sesi berakhir.') + '', 'warn'); } });

/* ================= quick action sheet and menu ================= */
ACT.quick = () => {
  const q = (r, t, s, i, extra = '') => `<button class="li click" data-act="go" data-r="${r}" ${extra}><span class="li-ic">${ic(i, 20)}</span><span class="li-main"><span class="li-t">${esc(t)}</span><br><span class="li-s">${esc(s)}</span></span>${ic('chev-r', 18)}</button>`;
  openSheet(`<h2>Aksi cepat</h2><p class="muted" style="margin-bottom:12px">Mulai pekerjaan yang paling sering dipakai.</p><div class="list">${q('wa', 'Olah daftar kontak WA', 'Rapikan 628, hapus duplikat', 'chat', 'data-tab="olah"')}${q('impor', 'Impor Excel atau CSV', 'Kontak, siswa, atau jadwal kelas', 'upload')}${q('impor', 'Sync folder Drive', 'Catat file baru berdasarkan file_id', 'cloud', 'data-arg="sync"')}${q('pipeline', 'Lihat papan konten', 'Ide sampai Published', 'kanban')}${q('laporan', 'Buat laporan 30 hari', 'Ringkasan untuk atasan', 'chart')}</div>`);
};
route('menu', {
  title: 'Menu', roles: ['ADMIN'], render: async () => {
    const u = S.user; const groups = uniq(ADMIN_NAV.map(n => n[3])); let k = 0;
    const blocks = groups.map(g => { const items = ADMIN_NAV.filter(n => n[3] === g && n[0] !== 'beranda'); if (!items.length) return ''; return `<div class="col" style="gap:8px"><div class="sec-h"><h2>${esc(g)}</h2></div><section class="card mg" style="--n:${Math.min(4, items.length)}">${items.map(n => miTile(n[0], n[2], k++)).join('')}</section></div>`; }).join('');
    return `<a class="card li click" href="#akun" data-act="go" data-r="akun" style="border-radius:22px"><span class="avatar">${esc(initials(u.nama_lengkap))}</span><span class="li-main"><span class="li-t">${esc(u.nama_lengkap)}</span><br><span class="li-s">${esc(u.role)} • Lihat akun saya</span></span>${ic('chev-r', 18)}</a><div class="card li" style="border-radius:22px"><span class="li-ic t3">${ic('globe', 20)}</span><span class="li-main"><span class="li-t">Bahasa</span><br><span class="li-s">Indonesia / English</span></span>${langSw()}</div>${blocks}
      <button class="btn ghost block" data-act="logout">${ic('logout', 18)} Keluar</button>`;
  }
});
route('akun', {
  title: 'Akun', roles: ['ADMIN', 'STAFF'], render: async () => {
    const u = S.user; const exp = S.expires ? fmtDT(S.expires) : '–';
    return `<section class="prof"><span class="avatar xl">${esc(initials(u.nama_lengkap))}</span><div class="grow"><div class="prof-n">${esc(u.nama_lengkap)}</div><div class="prof-u">@${esc(u.username)}</div><div class="row wrap" style="margin-top:8px">${pill(u.role, u.role === 'ADMIN' ? 'gold' : 'soft')}${pill(u.role === 'ADMIN' ? 'Semua cabang' : u.cabang_akses, 'soft')}</div></div></section>
    <div class="split even"><section class="card"><div class="list">
        <div class="li"><span class="li-ic t3">${ic('clock', 20)}</span><span class="li-main"><span class="li-t">Sesi aktif</span><br><span class="li-s">Berakhir ${esc(exp)}</span></span></div>
        <div class="li"><span class="li-ic t2">${ic(isDark() ? 'moon' : 'sun', 20)}</span><span class="li-main"><span class="li-t">Tema tampilan</span><br><span class="li-s">${isDark() ? 'Dark Mode zamrud' : 'Light Mode'}</span></span>${themeSw()}</div>
        <div class="li"><span class="li-ic t3">${ic('globe', 20)}</span><span class="li-main"><span class="li-t">Bahasa</span><br><span class="li-s">Indonesia / English</span></span>${langSw()}</div>
        <div class="li"><span class="li-ic t4">${ic('clock', 20)}</span><span class="li-main"><span class="li-t">Jam sekarang</span><br><span class="li-s">Zona Asia/Jakarta</span></span>${clockChip('', 'hm')}</div>
        <button class="li click" data-act="logout"><span class="li-ic bad">${ic('logout', 20)}</span><span class="li-main"><span class="li-t">Keluar</span><br><span class="li-s">Akhiri sesi di perangkat ini</span></span>${ic('chev-r', 18)}</button></div></section>
      <section class="card col"><div class="card-h" style="margin:0"><h3>Ganti password</h3></div><form class="col" data-submit="chpw">${field('Password lama', '<input class="in" type="password" name="old" autocomplete="current-password" id="pwOld">')}${field('Password baru (min. 8 karakter)', '<input class="in" type="password" name="new" autocomplete="new-password" id="pwNew">')}<div class="err" id="pwErr" role="alert"></div><button class="btn" type="submit">Simpan password</button></form></section></div>
      <div class="note">Mode contoh: akun dan data tersimpan di peramban ini. Setelah dipasang di server sungguhan, login dan data dipegang oleh backend Code.gs seperti di PRD.</div>`;
  }
});
SUBMIT.chpw = async f => { const r = await api('auth.changePassword', { old: f.old.value, new: f.new.value }); if (!r.ok) { $('#pwErr').textContent = r.error; return; } f.reset(); $('#pwErr').textContent = ''; toast('Password diganti.', 'ok'); };

/* ================= delegated events ================= */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return; const f = ACT[el.dataset.act]; if (!f) return;
  if (!el.hasAttribute('data-pass')) e.preventDefault(); f(el, e);
});
document.addEventListener('input', e => { const el = e.target.closest('[data-input]'); if (el && INPUT[el.dataset.input]) INPUT[el.dataset.input](el, e); });
document.addEventListener('change', e => { const el = e.target.closest('[data-change]'); if (el && CHANGE[el.dataset.change]) CHANGE[el.dataset.change](el, e); });
document.addEventListener('submit', e => { const f = e.target.closest('[data-submit]'); if (!f) return; e.preventDefault(); const h = SUBMIT[f.dataset.submit]; if (h) h(f, e); });
['dragover', 'dragenter'].forEach(ev => document.addEventListener(ev, e => { const z = e.target.closest && e.target.closest('[data-drop]'); if (z) { e.preventDefault(); z.classList.add('over'); } }));
['dragleave', 'drop'].forEach(ev => document.addEventListener(ev, e => { const z = e.target.closest && e.target.closest('[data-drop]'); if (z) { e.preventDefault(); z.classList.remove('over'); if (ev === 'drop' && DROP[z.dataset.drop]) DROP[z.dataset.drop]([...e.dataTransfer.files]); } }));
const DROP = {};

/* wrapper umum: panggil api, tampilkan galat sebagai toast, kembalikan data atau null */
async function call(name, payload, okMsg) { const r = await api(name, payload); if (!r.ok) { toast(r.error, 'bad'); return null; } if (okMsg) toast(okMsg, 'ok'); return r.data; }

/* baca berkas tabel (CSV/TSV/TXT atau Excel) menjadi array of arrays */
async function readTable(file) {
  if (/\.(xlsx|xls)$/i.test(file.name || '')) {
    const X = await loadXLSX(); const wb = X.read(await readBuf(file), { type: 'array' }); const sh = wb.Sheets[wb.SheetNames[0]];
    return X.utils.sheet_to_json(sh, { header: 1, raw: false, defval: '' }).map(r => r.map(c => String(c ?? '').trim())).filter(r => r.some(c => c !== ''));
  }
  return parseCSV(await readText(file));
}
const tableToText = t => toCSV(t).replace(/^\uFEFF/, '');
const downloadCSV = (name, rows) => saveFile(name, toCSV(rows));
