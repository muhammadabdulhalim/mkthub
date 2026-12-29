'use strict';
/* ================= Layar masuk =================
   Satu tampilan untuk semua perangkat: splash, halaman sambutan (poster atau ilustrasi, kartu info, pintasan, tombol Masuk),
   lalu lembar untuk username dan password. Di desktop tampilan yang sama dipasang sebagai kartu setinggi layar di tengah.
   Poster dipilih ADMIN di Config (public.look) dan diputar otomatis bila lebih dari satu. */
const reducedMotion = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

const LG_TIPS = [
  ['chat', 'Nomor WhatsApp rapi otomatis', 'Format 628, duplikat dan Stop dibuang sebelum dikirim'],
  ['palette', 'Aset 400 GB tertata', 'Logo, poster 4:5, dan template siap pakai'],
  ['chart', 'Laporan 30 hari satu halaman', 'Huruf besar, ramah dibaca atasan']
];
const LG_SHORTS = [['wa', 'WA Hub', 'chat'], ['impor', 'Impor', 'cloud'], ['aset', 'Aset', 'palette'], ['laporan', 'Laporan', 'chart'], ['siswa', 'Siswa', 'cap']];

function loginFormHTML(sheet) {
  return `<form class="${sheet ? 'col' : 'card login-card'}" data-submit="login" autocomplete="on" novalidate>
    ${sheet ? `<div class="row"><div class="grow"><h2>Masuk dengan akun tim</h2><p class="muted">${S.lg.next ? 'Setelah masuk, Anda langsung ke ' + esc((LG_SHORTS.find(x => x[0] === S.lg.next) || [0, 'halaman pilihan'])[1]) + '.' : 'Gunakan username dan password dari ADMIN.'}</p></div><button type="button" class="icon-btn sm" data-act="closeSheet" aria-label="Tutup">${ic('x', 16)}</button></div>` : `<div class="login-brand"><span class="logo-m mk">${mkMark()}</span><h1>MKTHUB</h1><p>Masuk dengan akun tim</p></div>`}
    ${field('Username', `<input class="in" id="lgUser" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="admin_gama88" required>`)}
    ${field('Password', `<div class="pw"><input class="in" id="lgPass" name="password" type="password" autocomplete="current-password" placeholder="••••••••" required><button type="button" data-act="pwToggle" aria-label="Tampilkan password">${ic('eye', 20)}</button></div>`)}
    <div class="err" id="lgErr" role="alert"></div>
    <button class="btn lg block" type="submit" id="lgBtn">MASUK</button>
    <div class="demo"><b>Akun contoh (data fiktif)</b><div class="demo-l"><button type="button" data-act="fillDemo" data-u="admin_gama88" data-p="admin123">ADMIN</button><button type="button" data-act="fillDemo" data-u="staff_jatiasih" data-p="staff123">STAFF Jatiasih</button><button type="button" data-act="fillDemo" data-u="staff_jatisari" data-p="staff123">STAFF Jatisari</button><button type="button" data-act="fillDemo" data-u="staff_vni" data-p="staff123">STAFF Vila Nusa Indah</button></div>
    <div class="help" style="margin-top:8px">Data disimpan di peramban ini saja. Tombol di atas hanya mengisi form.</div></div>
    <div class="login-note">Tanpa tombol daftar publik. Akun dibuat oleh ADMIN.</div></form>`;
}

function lgArt() {
  return `<svg class="lm-art" viewBox="0 0 360 250" aria-hidden="true" focusable="false"><defs><linearGradient id="lgA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".36"/><stop offset="1" stop-color="#fff" stop-opacity=".07"/></linearGradient><radialGradient id="lgS" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#facc15" stop-opacity=".85"/><stop offset="1" stop-color="#facc15" stop-opacity="0"/></radialGradient></defs>
    <circle cx="268" cy="84" r="92" fill="url(#lgS)"/><circle cx="268" cy="84" r="40" fill="#facc15"/>
    <g transform="rotate(-7 112 142)"><rect x="34" y="84" width="164" height="118" rx="28" fill="url(#lgA)" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/><path d="M62 112h72a12 12 0 0 1 12 12v22a12 12 0 0 1-12 12H96l-16 14v-14H62a12 12 0 0 1-12-12v-22a12 12 0 0 1 12-12z" fill="#fff" fill-opacity=".92"/><rect x="66" y="124" width="64" height="7" rx="3.5" fill="#15803d"/><rect x="66" y="138" width="42" height="7" rx="3.5" fill="#15803d" opacity=".55"/><rect x="132" y="186" width="52" height="8" rx="4" fill="#facc15"/></g>
    <g transform="rotate(6 250 190)"><rect x="176" y="128" width="150" height="104" rx="28" fill="url(#lgA)" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/><rect x="204" y="176" width="20" height="34" rx="7" fill="#fff" fill-opacity=".9"/><rect x="236" y="156" width="20" height="54" rx="7" fill="#facc15"/><rect x="268" y="140" width="20" height="70" rx="7" fill="#fff" fill-opacity=".9"/></g>
    <g transform="rotate(-4 70 58)"><rect x="22" y="26" width="92" height="64" rx="20" fill="url(#lgA)" stroke="#fff" stroke-opacity=".45" stroke-width="1.5"/><path d="M40 48h18l6 7h20a6 6 0 0 1 6 6v16a6 6 0 0 1-6 6H46a6 6 0 0 1-6-6V48z" fill="#facc15"/></g></svg>`;
}
function tipCard(i) { const t = LG_TIPS[i]; return `<span style="width:44px;height:44px;border-radius:15px;background:var(--y400);color:#14532d;display:grid;place-items:center;flex:none">${ic(t[0], 22)}</span><span class="grow"><b>${esc(t[1])}</b><small>${esc(t[2])}</small></span><em>${ic('chev-r', 18)}</em>`; }

function splashView() {
  return `<div class="lm-splash" data-act="lgSkip" role="button" tabindex="0" aria-label="Lewati pembuka"><div class="lm-sp-in"><span class="logo-m mk lm-sp-m">${mkMark()}</span><b>MKTHUB</b><small>Gama'88 Marketing Hub</small></div></div>`;
}
function posterHTML() {
  const L = S.look || { posters: [], fit: 'contain' }; const n = L.posters.length;
  if (!n) return `<div class="lm-hero">${lgArt()}</div>`;
  const cur = S.lg.pi % n;
  return `<div class="lm-hero has-p ${L.fit === 'cover' ? 'p-cover' : 'p-fit'}"><div class="lm-pst" id="lgPst" role="group" aria-label="Poster">${L.posters.map((p, i) => `<div class="lm-ps ${i === cur ? 'on' : ''}" style="--src:url('${esc(p.src)}')" role="img" aria-label="Poster ${i + 1} dari ${n}"></div>`).join('')}</div>${n > 1 ? `<div class="lm-pdots">${L.posters.map((_, i) => `<button type="button" class="${i === cur ? 'on' : ''}" data-act="lgPoster" data-i="${i}" aria-label="Poster ${i + 1}"></button>`).join('')}</div>` : ''}</div>`;
}
function landingView() {
  const L = S.look || { posters: [] }; const has = L.posters.length > 0;
  return `<div class="lm ${has ? 'lm-hasp' : ''}">${has ? `<div class="lm-amb" aria-hidden="true" style="--src:url('${esc(L.posters[0].src)}')"></div>` : ''}<div class="lm-in">
    <div class="lm-top"><span class="lm-chip">${ic('lock', 14)} Khusus tim internal</span><span class="sp"></span>${langSw('lg')}${themeSw('sm')}</div>
    <div class="lm-head"><span class="logo-m mk lm-mark">${mkMark()}</span><h1>MKTHUB</h1><p>Marketing Hub internal tim Gama'88</p>${clockChip('lm-clk')}</div>
    ${posterHTML()}
    <div class="lm-promo"><button class="lm-pc" data-act="lgOpen" id="lgTip" aria-label="Masuk untuk mulai">${tipCard(S.lg.tip % LG_TIPS.length)}</button>
      <div class="lm-meta"><span>Ketuk Masuk untuk mulai</span><span class="lm-dots" aria-hidden="true">${LG_TIPS.map((_, i) => `<i class="${i === S.lg.tip % LG_TIPS.length ? 'on' : ''}"></i>`).join('')}</span></div></div>
    <div class="lm-panel"><div class="lm-ico5">${LG_SHORTS.map(x => `<button data-act="lgOpen" data-next="${x[0]}"><i>${ic(x[2], 24)}</i>${esc(x[1])}</button>`).join('')}</div>
      <button class="lm-login" id="lgMasuk" data-act="lgOpen">${ic('lock', 20)} MASUK</button><div class="lm-note">Tanpa pendaftaran publik. Akun dibuat oleh ADMIN.</div></div></div></div>`;
}
function loginView() { return S.lg.splash ? splashView() : landingView(); }

let _spT = null, _tipT = null, _psT = null;
function showPoster(i) {
  const L = S.look; if (!L || L.posters.length < 2) return; const n = L.posters.length; S.lg.pi = ((i % n) + n) % n;
  $$('#lgPst .lm-ps').forEach((e, k) => e.classList.toggle('on', k === S.lg.pi)); $$('.lm-pdots button').forEach((e, k) => e.classList.toggle('on', k === S.lg.pi));
}
function lgAfter() {
  clearTimeout(_spT); clearInterval(_tipT); clearInterval(_psT);
  if (S.lg.splash) { _spT = setTimeout(endSplash, reducedMotion() ? 500 : 1500); return; }
  const m = $('#lgMasuk'); if (m && $('#sheet').hidden) { try { m.focus({ preventScroll: true }); } catch (e) { /* abaikan */ } }
  if (reducedMotion()) return;
  _tipT = setInterval(() => {
    const b = $('#lgTip'); if (!b || S.user) { clearInterval(_tipT); return; } if (!$('#sheet').hidden) return;
    S.lg.tip = (S.lg.tip + 1) % LG_TIPS.length; b.innerHTML = tipCard(S.lg.tip); b.classList.remove('swap'); void b.offsetWidth; b.classList.add('swap');
    $$('.lm-dots i').forEach((d, i) => d.classList.toggle('on', i === S.lg.tip));
  }, 4200);
  if (S.look && S.look.posters.length > 1) _psT = setInterval(() => { if (!$('#lgPst') || S.user) { clearInterval(_psT); return; } if (!$('#sheet').hidden) return; showPoster(S.lg.pi + 1); }, 5600);
}
ACT.lgPoster = el => { showPoster(Number(el.dataset.i) || 0); clearInterval(_psT); };
function endSplash() { if (!S.lg.splash) return; S.lg.splash = false; if (!S.user) paint({ top: true }); }
ACT.lgSkip = endSplash;
ACT.lgOpen = el => { S.lg.next = el.dataset.next || ''; openSheet(loginFormHTML(true)); };
