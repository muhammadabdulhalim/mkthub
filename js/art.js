'use strict';
/* ================= Ilustrasi vektor buatan sendiri =================
   Semua gambar digambar dengan SVG di sini (tanpa berkas gambar luar), warna zamrud dan emas milik G88.
   Dirancang untuk latar hijau tua atau hijau gradasi: elemen terang di atas latar gelap.
   Kanvas 200 x 140. Subjek utama ada di sisi kanan-tengah supaya teks bisa di sisi kiri. */
const _bg = '<circle cx="112" cy="74" r="58" fill="#fff" opacity=".10"/><circle cx="170" cy="26" r="15" fill="#facc15" opacity=".32"/><circle cx="28" cy="112" r="11" fill="#22c55e" opacity=".4"/>';
const _sp = (x, y, s = 1, c = '#fef08a') => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-8 2.2-2.2 8 0 2.2 2.2 0 8-2.2 2.2-8 0-2.2-2.2z" fill="${c}"/>`;
const _ck = (x, y, r = 13, bg = '#facc15', fg = '#14532d') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${bg}"/><path d="M${x - r * .48} ${y + r * .04}l${r * .34} ${r * .36} ${r * .66}-${r * .72}" stroke="${fg}" stroke-width="${Math.max(2.2, r * .26)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
/* orang: bust sederhana. o.hijab memakai kerudung; o.girl rambut panjang. */
function _person(x, y, o = {}) {
  const { skin = '#f1c9a5', shirt = '#facc15', hair = '#3b2a1a', s = 1, hijab = '', girl = false } = o;
  const face = `<circle cy="14" r="15" fill="${skin}"/><circle cx="-5.2" cy="15" r="1.7" fill="#3b2a1a"/><circle cx="5.2" cy="15" r="1.7" fill="#3b2a1a"/><path d="M-4 21q4 3.4 8 0" stroke="#3b2a1a" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  let head;
  if (hijab) head = `<path d="M-21 18a21 21 0 0 1 42 0v14c0 7-8 11-21 11s-21-4-21-11z" fill="${hijab}"/><ellipse cy="17" rx="12.5" ry="13.5" fill="${skin}"/><circle cx="-4.8" cy="17" r="1.6" fill="#3b2a1a"/><circle cx="4.8" cy="17" r="1.6" fill="#3b2a1a"/><path d="M-3.6 23q3.6 3 7.2 0" stroke="#3b2a1a" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
  else if (girl) head = `<path d="M-18 14a18 18 0 0 1 36 0v20h-7V18h-22v16h-7z" fill="${hair}"/>${face}<path d="M-15 11a15 15 0 0 1 30 0c-7-1-14-4-18-8-3 4-7 7-12 8z" fill="${hair}"/>`;
  else head = `${face}<path d="M-15.5 12a15.5 15.5 0 0 1 31 0c-4-4-9-6-15.5-6S-11.5 8-15.5 12z" fill="${hair}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-25 64v-15a25 25 0 0 1 50 0v15z" fill="${shirt}"/><path d="M-6 30h12v12a6 6 0 0 1-12 0z" fill="${skin}"/>${head}</g>`;
}

const ART = {
  wa: () => `${_bg}
    <g transform="rotate(-6 98 72)"><rect x="62" y="10" width="76" height="122" rx="16" fill="#fff"/><rect x="67" y="18" width="66" height="106" rx="11" fill="#dcfce7"/>
    <path d="M67 36v-7a11 11 0 0 1 11-11h44a11 11 0 0 1 11 11v7z" fill="#15803d"/><circle cx="79" cy="27" r="5" fill="#fef08a"/><rect x="88" y="23" width="26" height="3.5" rx="1.7" fill="#fff"/><rect x="88" y="29" width="16" height="3" rx="1.5" fill="#bbf7d0"/>
    <rect x="73" y="42" width="40" height="15" rx="7.5" fill="#fff"/><rect x="79" y="47.5" width="24" height="3" rx="1.5" fill="#86b997"/>
    <rect x="86" y="62" width="40" height="15" rx="7.5" fill="#22c55e"/><rect x="92" y="67.5" width="26" height="3" rx="1.5" fill="#fff"/>
    <rect x="73" y="82" width="32" height="15" rx="7.5" fill="#fff"/><rect x="79" y="87.5" width="18" height="3" rx="1.5" fill="#86b997"/>
    <rect x="73" y="104" width="46" height="14" rx="7" fill="#fff"/><circle cx="125" cy="111" r="7.5" fill="#facc15"/><path d="M121.5 114.5l8.5-3.5-8.5-3.5 1.8 3.5z" fill="#14532d"/></g>
    ${_ck(150, 42, 14)}<path d="M22 70l40-17-13 37-9-14z" fill="#fff"/><path d="M22 70l27 6" stroke="#bbf7d0" stroke-width="2" fill="none" stroke-linecap="round"/>${_sp(168, 92, .9)}${_sp(40, 30, .7, '#fff')}`,

  siswa: () => `${_bg}
    ${_person(78, 52, { hijab: '#15803d', shirt: '#fff', s: 1 })}${_person(128, 62, { shirt: '#facc15', hair: '#2b1d12', s: .92 })}
    <path d="M128 41l24 9-24 9-24-9z" fill="#0b2114"/><path d="M116 56v7c0 3.5 24 3.5 24 0v-7" fill="#14532d"/><path d="M152 50v14" stroke="#facc15" stroke-width="2" stroke-linecap="round"/><circle cx="152" cy="66" r="3" fill="#facc15"/>
    <rect x="46" y="116" width="108" height="9" rx="3" fill="#fef08a"/><rect x="54" y="107" width="92" height="9" rx="3" fill="#22c55e"/><rect x="62" y="99" width="76" height="8" rx="3" fill="#fff"/>
    ${_sp(34, 38, .9)}${_sp(176, 100, .8, '#fff')}${_ck(170, 40, 12)}`,

  kelas: () => `${_bg}
    <rect x="24" y="16" width="118" height="78" rx="9" fill="#fff"/><rect x="24" y="16" width="118" height="78" rx="9" fill="none" stroke="#14532d" stroke-width="3"/>
    <rect x="34" y="25" width="44" height="5" rx="2.5" fill="#14532d"/><rect x="34" y="34" width="28" height="4" rx="2" fill="#86b997"/>
    ${[0, 1, 2].map(r => [0, 1, 2, 3, 4, 5].map(c => `<circle cx="${40 + c * 17}" cy="${54 + r * 14}" r="5.2" fill="${(r * 6 + c) < 13 ? '#16a34a' : (r * 6 + c) < 15 ? '#eab308' : '#dcfce7'}"/>`).join('')).join('')}
    <path d="M50 94l-8 28M116 94l8 28" stroke="#fef08a" stroke-width="4" stroke-linecap="round"/>
    ${_person(166, 70, { girl: true, shirt: '#22c55e', hair: '#2b1d12', s: .82 })}${_sp(150, 24, .8)}${_ck(120, 118, 11)}`,

  impor: () => `${_bg}
    <path d="M62 92a24 24 0 1 1 6-47 32 32 0 0 1 61 9 20 20 0 0 1-3 38z" fill="#fff"/>
    <path d="M100 86V54" stroke="#15803d" stroke-width="7" stroke-linecap="round"/><path d="M85 67l15-16 15 16" stroke="#15803d" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M28 112v-14a5 5 0 0 1 5-5h16l6 7h28a5 5 0 0 1 5 5v7a5 5 0 0 1-5 5H33a5 5 0 0 1-5-5z" fill="#facc15"/><path d="M28 106h66v11a5 5 0 0 1-5 5H33a5 5 0 0 1-5-5z" fill="#eab308"/>
    <g transform="rotate(8 150 104)"><rect x="128" y="82" width="42" height="48" rx="6" fill="#fff"/><path d="M138 96h22M138 104h22M138 112h14" stroke="#22c55e" stroke-width="3.5" stroke-linecap="round"/></g>
    ${_sp(34, 36, .9)}${_sp(176, 56, .8, '#fff')}`,

  aset: () => `${_bg}
    <rect x="22" y="22" width="78" height="62" rx="10" fill="#fff"/><rect x="28" y="28" width="66" height="50" rx="6" fill="#dcfce7"/>
    <circle cx="78" cy="42" r="7" fill="#facc15"/><path d="M28 78l22-26 14 16 10-11 20 21z" fill="#22c55e"/><path d="M28 78l22-26 11 13-14 13z" fill="#15803d"/>
    <path d="M132 40c-26 0-44 18-44 40 0 20 16 36 40 36 8 0 12-5 10-11-2-6 1-12 8-12h8c14 0 22-8 22-20 0-18-20-33-44-33z" fill="#fef08a"/>
    <circle cx="112" cy="58" r="7" fill="#15803d"/><circle cx="135" cy="52" r="7" fill="#fff"/><circle cx="154" cy="66" r="7" fill="#22c55e"/><circle cx="108" cy="82" r="7" fill="#eab308"/>
    <g transform="rotate(32 160 108)"><rect x="155" y="84" width="9" height="44" rx="4.5" fill="#fff"/><path d="M155 84h9l-1-12-7 0z" fill="#15803d"/></g>${_sp(176, 36, .8)}`,

  studio: () => `${_bg}
    <rect x="30" y="20" width="96" height="62" rx="16" fill="#fff"/><path d="M52 82l-4 18 20-18z" fill="#fff"/>
    <rect x="44" y="34" width="52" height="6" rx="3" fill="#15803d"/><rect x="44" y="47" width="68" height="5" rx="2.5" fill="#86b997"/><rect x="44" y="58" width="58" height="5" rx="2.5" fill="#86b997"/><rect x="44" y="69" width="34" height="5" rx="2.5" fill="#bbf7d0"/>
    <g transform="rotate(38 148 78)"><rect x="140" y="30" width="16" height="70" rx="3" fill="#facc15"/><path d="M140 100h16l-8 18z" fill="#fef9c3"/><path d="M145 111h6l-3 7z" fill="#14532d"/><rect x="140" y="30" width="16" height="12" rx="3" fill="#eab308"/></g>
    <circle cx="172" cy="104" r="12" fill="#22c55e"/><text x="172" y="109.5" text-anchor="middle" font-size="15" font-weight="800" fill="#fff" font-family="Arial,sans-serif">Aa</text>${_sp(150, 24, 1)}${_sp(28, 108, .8, '#fff')}`,

  pipeline: () => `${_bg}
    ${[0, 1, 2].map(i => `<rect x="${22 + i * 52}" y="22" width="46" height="96" rx="10" fill="#fff" opacity="${i === 1 ? 1 : .94}"/><rect x="${28 + i * 52}" y="28" width="22" height="5" rx="2.5" fill="${['#eab308', '#16a34a', '#15803d'][i]}"/>`).join('')}
    <rect x="28" y="42" width="34" height="22" rx="6" fill="#fef9c3"/><rect x="28" y="70" width="34" height="22" rx="6" fill="#dcfce7"/>
    <rect x="80" y="42" width="34" height="22" rx="6" fill="#dcfce7"/><g transform="rotate(-8 118 90)"><rect x="82" y="72" width="38" height="26" rx="7" fill="#facc15" stroke="#fff" stroke-width="2"/><path d="M92 82h18M92 89h11" stroke="#14532d" stroke-width="3" stroke-linecap="round"/></g>
    <rect x="132" y="42" width="34" height="22" rx="6" fill="#dcfce7"/>${[0, 1, 2].map(i => `<rect x="${33 + i * 52}" y="47" width="${[16, 20, 14][i]}" height="3.5" rx="1.7" fill="#86b997"/>`).join('')}
    <circle cx="170" cy="100" r="14" fill="#22c55e"/><path d="M165 93v14l12-7z" fill="#fff"/>${_sp(34, 130, .6, '#fff')}${_sp(176, 22, .9)}`,

  laporan: () => `${_bg}
    <rect x="48" y="14" width="84" height="108" rx="10" fill="#fff"/><rect x="76" y="8" width="28" height="14" rx="6" fill="#15803d"/><circle cx="90" cy="15" r="3" fill="#fef08a"/>
    <rect x="58" y="34" width="40" height="5" rx="2.5" fill="#15803d"/><rect x="58" y="43" width="26" height="4" rx="2" fill="#86b997"/>
    <rect x="60" y="86" width="11" height="26" rx="3" fill="#bbf7d0"/><rect x="76" y="74" width="11" height="38" rx="3" fill="#22c55e"/><rect x="92" y="62" width="11" height="50" rx="3" fill="#16a34a"/><rect x="108" y="54" width="11" height="58" rx="3" fill="#15803d"/>
    <path d="M58 78l20-12 16-10 26-14" stroke="#eab308" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M110 34h14v14" stroke="#eab308" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="150" cy="92" r="17" fill="#facc15"/><circle cx="150" cy="92" r="10" fill="#fef9c3"/><path d="M162 105l14 14" stroke="#facc15" stroke-width="7" stroke-linecap="round"/>${_sp(30, 44, .9)}${_sp(172, 40, .8, '#fff')}`,

  event: () => `${_bg}
    <path d="M44 110V26" stroke="#fef08a" stroke-width="4" stroke-linecap="round"/><path d="M44 26h44l-9 13 9 13H44z" fill="#facc15"/>
    <rect x="76" y="72" width="82" height="52" rx="10" fill="#fff"/><path d="M104 72v-7a6 6 0 0 1 6-6h14a6 6 0 0 1 6 6v7" stroke="#fff" stroke-width="6" fill="none"/><path d="M76 94h82" stroke="#bbf7d0" stroke-width="3"/><rect x="109" y="89" width="16" height="12" rx="3" fill="#15803d"/>
    <g transform="rotate(-10 152 40)"><path d="M126 28h50a7 7 0 0 1 0 14 7 7 0 0 0 0 14h-50a7 7 0 0 0 0-14 7 7 0 0 1 0-14z" fill="#22c55e"/><path d="M148 28v28" stroke="#fff" stroke-width="2" stroke-dasharray="3 3"/></g>
    ${_sp(34, 120, .8, '#fff')}${_sp(180, 90, .9)}`,

  cek: () => `${_bg}
    <g transform="rotate(-7 76 76)"><rect x="34" y="26" width="64" height="84" rx="9" fill="#fff"/>${[0, 1, 2, 3].map(i => `<rect x="44" y="${40 + i * 15}" width="${[42, 34, 40, 26][i]}" height="5" rx="2.5" fill="#86b997"/>`).join('')}</g>
    <g transform="rotate(6 124 76)"><rect x="92" y="22" width="64" height="84" rx="9" fill="#fff"/>${[0, 1, 2, 3].map(i => `<rect x="102" y="${36 + i * 15}" width="${[40, 36, 28, 40][i]}" height="5" rx="2.5" fill="${i === 1 ? '#eab308' : '#86b997'}"/>`).join('')}<rect x="98" y="62" width="52" height="13" rx="5" fill="#facc15" opacity=".35"/></g>
    ${_ck(150, 104, 17, '#22c55e', '#fff')}<path d="M82 120l10-9 10 9" stroke="#fef08a" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${_sp(30, 30, .9)}${_sp(178, 44, .7, '#fff')}`,

  pengguna: () => `${_bg}
    <path d="M100 14l38 14v34c0 26-16 44-38 54-22-10-38-28-38-54V28z" fill="#fff"/><path d="M100 24l28 10v28c0 20-12 34-28 42-16-8-28-22-28-42V34z" fill="#dcfce7"/>
    <circle cx="100" cy="56" r="11" fill="#15803d"/><path d="M80 90a20 20 0 0 1 40 0z" fill="#15803d"/>${_ck(128, 96, 13)}
    <circle cx="40" cy="72" r="15" fill="#facc15"/><circle cx="40" cy="68" r="5.5" fill="#14532d"/><path d="M29 84a11 11 0 0 1 22 0z" fill="#14532d"/>
    <g transform="rotate(-28 164 102)"><circle cx="150" cy="102" r="9" fill="none" stroke="#fef08a" stroke-width="5"/><path d="M159 102h26M176 102v9M184 102v7" stroke="#fef08a" stroke-width="5" stroke-linecap="round"/></g>${_sp(172, 34, .9)}`,

  config: () => `${_bg}
    ${[0, 1, 2].map(i => `<rect x="26" y="${36 + i * 30}" width="104" height="8" rx="4" fill="#fff" opacity=".9"/><rect x="26" y="${36 + i * 30}" width="${[64, 40, 82][i]}" height="8" rx="4" fill="#22c55e"/><circle cx="${[90, 66, 108][i]}" cy="${40 + i * 30}" r="10" fill="#facc15" stroke="#fff" stroke-width="3"/>`).join('')}
    <g transform="translate(154 100)"><path d="M-8-26h16l3 9 8 4 9-4 11 11-4 9 4 8 9 3v16l-9 3-4 8 4 9-11 11-9-4-8 4-3 9h-16l-3-9-8-4-9 4-11-11 4-9-4-8-9-3v-16l9-3 4-8-4-9 11-11 9 4 8-4z" transform="scale(.55)" fill="#fef08a"/><circle r="9" fill="#14532d"/></g>${_sp(30, 22, .9)}${_sp(176, 36, .7, '#fff')}`,

  jadwal: () => `${_bg}
    <rect x="42" y="26" width="98" height="94" rx="12" fill="#fff"/><path d="M42 38a12 12 0 0 1 12-12h74a12 12 0 0 1 12 12v14H42z" fill="#15803d"/>
    <rect x="62" y="16" width="7" height="22" rx="3.5" fill="#fef08a"/><rect x="113" y="16" width="7" height="22" rx="3.5" fill="#fef08a"/>
    ${[0, 1, 2].map(r => [0, 1, 2, 3].map(c => `<rect x="${54 + c * 22}" y="${62 + r * 18}" width="14" height="12" rx="4" fill="${r === 1 && c === 2 ? '#facc15' : r === 2 && c === 0 ? '#22c55e' : '#dcfce7'}"/>`).join('')).join('')}
    <circle cx="150" cy="100" r="22" fill="#facc15"/><circle cx="150" cy="100" r="16" fill="#fff"/><path d="M150 90v11l8 5" stroke="#14532d" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${_sp(166, 40, .9)}`,

  akun: () => `${_bg}
    ${_person(100, 34, { shirt: '#facc15', hair: '#2b1d12', s: 1.2 })}${_ck(142, 52, 12, '#22c55e', '#fff')}${_sp(46, 44, .9)}${_sp(168, 100, .8, '#fff')}`,

  ok: () => `${_bg}
    <circle cx="100" cy="72" r="40" fill="#22c55e"/><circle cx="100" cy="72" r="30" fill="#16a34a"/><path d="M84 73l11 11 22-24" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${_sp(46, 40, 1.2)}${_sp(160, 36, 1)}${_sp(152, 112, .9, '#fff')}${_sp(44, 104, .8, '#fff')}`,

  empty: () => `${_bg}
    <path d="M46 70l22-26h64l22 26z" fill="#fff"/><path d="M46 70h40a14 14 0 0 0 28 0h40v42a8 8 0 0 1-8 8H54a8 8 0 0 1-8-8z" fill="#dcfce7"/><path d="M46 70h40a14 14 0 0 0 28 0h40" fill="none" stroke="#86b997" stroke-width="2"/>
    <circle cx="150" cy="40" r="14" fill="none" stroke="#fef08a" stroke-width="5"/><path d="M160 50l12 12" stroke="#fef08a" stroke-width="5" stroke-linecap="round"/>${_sp(40, 34, .9)}${_sp(172, 104, .8, '#fff')}`
};
/* adegan lebar untuk layar masuk desktop: gabungan beberapa ilustrasi tanpa latar masing-masing */
const _in = (n, x, y, w) => `<svg x="${x}" y="${y}" width="${w}" height="${(w * .7).toFixed(1)}" viewBox="0 0 200 140" overflow="visible">${ART[n]().replace(_bg, '')}</svg>`;
ART.login = () => `<circle cx="240" cy="176" r="150" fill="#fff" opacity=".09"/><circle cx="240" cy="176" r="104" fill="#fff" opacity=".08"/><circle cx="420" cy="52" r="26" fill="#facc15" opacity=".34"/><circle cx="56" cy="292" r="18" fill="#22c55e" opacity=".45"/>
  ${_in('impor', 6, 6, 170)}${_in('laporan', 296, 0, 180)}${_in('wa', -4, 150, 180)}${_in('jadwal', 308, 196, 168)}${_in('siswa', 118, 82, 250)}`;
/* nama ikon lama di emptyHTML -> ilustrasi */
const ART_OF = { 'check-c': 'ok', ok: 'ok', calendar: 'jadwal', send: 'wa', chat: 'wa', wa: 'wa', cap: 'siswa', siswa: 'siswa', users: 'siswa', briefcase: 'event', chart: 'laporan', palette: 'aset', pen: 'studio', kanban: 'pipeline', list: 'cek', search: 'empty', lock: 'pengguna', alert: 'cek' };
function artSVG(name, cls = '') {
  const f = ART[name] || ART.empty;
  return `<svg class="art ${cls}" viewBox="${name === 'login' ? '0 0 480 340' : '0 0 200 140'}" aria-hidden="true" focusable="false">${f()}</svg>`;
}
