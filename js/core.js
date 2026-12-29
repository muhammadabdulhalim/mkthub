'use strict';
/* ================= small helpers (no DOM work here except where noted) ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const clone = o => JSON.parse(JSON.stringify(o));
const uniq = a => [...new Set(a)];
const sortBy = (a, f, dir = 1) => [...a].sort((x, y) => { const p = f(x), q = f(y); return (p < q ? -1 : p > q ? 1 : 0) * dir; });

const _mem = {};
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return _mem[k] ?? null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { _mem[k] = v; return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { delete _mem[k]; } }
};

const BRANCHES = ['Jatiasih', 'Jatisari', 'Vila Nusa Indah'];
const BRANCH_DIGIT = { 'Jatiasih': 1, 'Jatisari': 2, 'Vila Nusa Indah': 3 };
const JENJANG = ['Kelas 6', 'Kelas 9', 'Kelas 12'];
const DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const LANGKEY = 'g88hub.lang';
let LANG = (() => { try { return localStorage.getItem(LANGKEY) === 'en' ? 'en' : 'id'; } catch (e) { return 'id'; } })();
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthsL = () => LANG === 'en' ? MONTHS_EN : MONTHS;
const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

/* ================= dates and numbers ================= */
const dKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toDate = x => x instanceof Date ? x : new Date(x);
const fmtDate = x => { if (!x) return '–'; const d = toDate(x); return isNaN(d) ? '–' : `${d.getDate()} ${monthsL()[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`; };
const fmtTime = x => { const d = toDate(x); return `${pad(d.getHours())}.${pad(d.getMinutes())}`; };
const fmtDT = x => x ? `${fmtDate(x)} ${fmtTime(x)}` : '–';
const fmtN = n => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const fmtPct = (x, signed = true) => { if (x == null || !isFinite(x)) return '–'; const s = Math.abs(x).toFixed(1).replace('.', ','); return (signed ? (x > 0 ? '+' : x < 0 ? '−' : '') : '') + s + '%'; };
const pctDelta = (cur, prev) => (prev ? ((cur - prev) / prev) * 100 : null);
const fmtGB = mb => mb >= 1024 ? (mb / 1024).toFixed(mb >= 10240 ? 0 : 1).replace('.', ',') + ' GB' : Math.round(mb) + ' MB';
const todayKey = () => dKey(new Date());
const isToday = x => x && dKey(toDate(x)) === todayKey();
const initials = s => String(s || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const periodLabel = p => { const [y, m] = p.split('-').map(Number); return `${monthsL()[m - 1]} ${y}`; };

/* ================= random / ids ================= */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const uid = (p = 'id') => p + '_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const uuid = () => (self.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });

/* ================= SHA-256 (sync, so login works without secure context) ================= */
const _sha = (() => {
  const primes = []; for (let n = 2; primes.length < 64; n++) if (primes.every(p => n % p)) primes.push(n);
  const fr = x => x - Math.floor(x);
  return { K: primes.map(p => (fr(Math.cbrt(p)) * 4294967296) | 0), H: primes.slice(0, 8).map(p => (fr(Math.sqrt(p)) * 4294967296) | 0) };
})();
function sha256(str) {
  const bytes = new TextEncoder().encode(str), l = bytes.length, K = _sha.K, H = _sha.H.slice();
  const buf = new Uint8Array(((l + 9 + 63) >> 6) << 6); buf.set(bytes); buf[l] = 0x80;
  const dv = new DataView(buf.buffer); dv.setUint32(buf.length - 4, (l * 8) >>> 0); dv.setUint32(buf.length - 8, Math.floor(l * 8 / 4294967296));
  const w = new Int32Array(64);
  for (let off = 0; off < buf.length; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getInt32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15], b = w[i - 2];
      w[i] = (w[i - 16] + ((a >>> 7 | a << 25) ^ (a >>> 18 | a << 14) ^ (a >>> 3)) + w[i - 7] + ((b >>> 17 | b << 15) ^ (b >>> 19 | b << 13) ^ (b >>> 10))) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = (((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
const hashPw = (salt, pw) => sha256(salt + ':' + pw);

/* ================= phone / school / name normalisation ================= */
function normPhone(raw) {
  let s = String(raw ?? '').trim();
  if (!s) return { ok: false, clean: '', why: 'Kosong' };
  if (/^\d+(\.\d+)?e\+?\d+$/i.test(s)) s = String(Math.round(Number(s)));      /* 8.51E+11 dari Excel */
  let d = s.replace(/[^\d]/g, '');
  if (!d) return { ok: false, clean: '', why: 'Tidak ada angka' };
  if (d.startsWith('620')) d = '62' + d.slice(3);
  else if (d.startsWith('62')) { /* sudah internasional */ }
  else if (d.startsWith('0')) d = '62' + d.slice(1);
  else if (d.startsWith('8')) d = '62' + d;
  else return { ok: false, clean: d, why: 'Format tidak dikenali' };
  if (!d.startsWith('628')) return { ok: false, clean: d, why: 'Bukan nomor seluler' };
  if (d.length < 11 || d.length > 14) return { ok: false, clean: d, why: 'Panjang tidak wajar' };
  return { ok: true, clean: d, why: '' };
}
const fmtHP = c => { if (!c) return '–'; const l = '0' + String(c).replace(/^62/, ''); return l.length > 8 ? `${l.slice(0, 4)}-${l.slice(4, 8)}-${l.slice(8)}` : l; };
const maskHP = c => { const l = '0' + String(c || '').replace(/^62/, ''); return l.length > 8 ? l.slice(0, 4) + '-••••-' + l.slice(-3) : l; };

function normSchool(raw) {
  let s = String(raw || '').toUpperCase().replace(/[.,'`’]/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  s = s.replace(/\bSMP\s*(?:N|NEGERI)\s*(\d+)/, 'SMPN $1').replace(/\bSMA\s*(?:N|NEGERI)\s*(\d+)/, 'SMAN $1').replace(/\bSMK\s*(?:N|NEGERI)\s*(\d+)/, 'SMKN $1')
    .replace(/\bSD\s*(?:N|NEGERI)\s*(\d+)/, 'SDN $1').replace(/\bMTS\s*(?:N|NEGERI)\s*(\d+)/, 'MTSN $1').replace(/\bMTSN\s*(\d+)/, 'MTSN $1')
    .replace(/\bSMPN\s*(\d+)/, 'SMPN $1').replace(/\bSMAN\s*(\d+)/, 'SMAN $1')
    .replace(/\bSMP\s*IT\b/, 'SMPIT').replace(/\bSMA\s*IT\b/, 'SMAIT').replace(/\bSD\s*IT\b/, 'SDIT')
    .replace(/\b(SMPN|SMAN|SMKN|SDN|MTSN) (\d+) (?:BEKASI|KOTA BEKASI)\b/, '$1 $2');
  const alias = { 'ALJANNAH': 'AL JANNAH', 'AL JANAH': 'AL JANNAH', 'DARUL MA ZA': 'DARUL MAZA', 'DARUL MAAZA': 'DARUL MAZA', 'SIDQIA': 'SHIDQIA', 'SHIDIQIA': 'SHIDQIA', 'STRADA': 'STRADA NAWAR', 'YAPIDH': 'SMPIT YAPIDH' };
  return alias[s] || s;
}
const schoolIsMessy = raw => !!raw && normSchool(raw) !== String(raw).trim();

function normName(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z\s]/g, ' ').replace(/\b(kak|mas|mbak|bapak|ibu|bu|pak|ananda|dr|hj|h)\b/g, ' ').replace(/\s+/g, ' ').trim(); }
function lev(a, b) {
  if (a === b) return 0; const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return prev[n];
}
const tokenKey = s => normName(s).split(' ').filter(Boolean).sort().join(' ');
const nameSim = (a, b) => { const x = normName(a), y = normName(b); if (!x || !y) return 0; if (tokenKey(a) === tokenKey(b)) return 1; return 1 - lev(x, y) / Math.max(x.length, y.length); };

/* Banding dua daftar nama. Mengembalikan kecocokan persis, mirip (typo/urutan), hanya di A, hanya di B, dan duplikat. */
function compareLists(textA, textB) {
  const split = t => String(t || '').split(/\r?\n/).map(s => s.replace(/^\s*(\d+[.)]|[-•*])\s*/, '').trim()).filter(Boolean);
  const A = split(textA), B = split(textB);
  const dups = arr => { const seen = {}, out = []; arr.forEach(s => { const k = tokenKey(s); if (!k) return; (seen[k] = seen[k] || []).push(s); }); Object.values(seen).forEach(v => { if (v.length > 1) out.push(v); }); return out; };
  const dupA = dups(A), dupB = dups(B);
  const uA = uniqByKey(A), uB = uniqByKey(B);
  const bKeys = new Map(uB.map(s => [tokenKey(s), s]));
  const same = [], restA = [];
  uA.forEach(s => { const k = tokenKey(s); if (bKeys.has(k)) { same.push({ a: s, b: bKeys.get(k), exact: normName(s) === normName(bKeys.get(k)) && s.trim() === bKeys.get(k).trim() }); bKeys.delete(k); } else restA.push(s); });
  let restB = [...bKeys.values()];
  const near = [];
  const pairs = [];
  restA.forEach((a, i) => restB.forEach((b, j) => { const sc = nameSim(a, b); if (sc >= 0.78) pairs.push({ i, j, sc, a, b }); }));
  pairs.sort((p, q) => q.sc - p.sc);
  const ua = new Set(), ub = new Set();
  pairs.forEach(p => { if (ua.has(p.i) || ub.has(p.j)) return; ua.add(p.i); ub.add(p.j); near.push({ a: p.a, b: p.b, score: p.sc }); });
  return { totalA: A.length, totalB: B.length, same, near, onlyA: restA.filter((_, i) => !ua.has(i)), onlyB: restB.filter((_, j) => !ub.has(j)), dupA, dupB };
}
function uniqByKey(arr) { const seen = new Set(), out = []; arr.forEach(s => { const k = tokenKey(s); if (k && !seen.has(k)) { seen.add(k); out.push(s); } }); return out; }

/* ================= CSV / VCF / templates ================= */
function parseCSV(text) {
  text = String(text || '').replace(/^\uFEFF/, '');
  const first = text.split(/\r?\n/, 1)[0] || '';
  const count = c => (first.match(new RegExp(c === '\t' ? '\t' : '\\' + c, 'g')) || []).length;
  const delim = [',', ';', '\t'].sort((a, b) => count(b) - count(a))[0];
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === delim) { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some(x => x !== '')) rows.push(row); row = []; }
    else cur += c;
  }
  row.push(cur); if (row.some(x => x !== '')) rows.push(row);
  return rows;
}
const toCSV = rows => '\uFEFF' + rows.map(r => r.map(v => { v = String(v ?? ''); return /[",\n\r;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\r\n');
const vEsc = s => String(s || '').replace(/[\\;,]/g, m => '\\' + m).replace(/\r?\n/g, ' ');
const toVCF = (list, prefix = '') => list.map(c => `BEGIN:VCARD\r\nVERSION:3.0\r\nFN:${vEsc((prefix ? prefix + ' ' : '') + c.nama)}\r\nN:${vEsc(c.nama)};;;;\r\nTEL;TYPE=CELL:+${c.hp_clean}\r\nEND:VCARD`).join('\r\n') + '\r\n';
const fillTpl = (t, vars) => String(t || '').replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k) => (vars[k] ?? m));
const tplVars = t => uniq([...String(t || '').matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map(m => m[1]));
const chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };

/* Cek ejaan baku: aturan sederhana, bukan pengganti penyunting. */
const NONBAKU = { 'aktifitas': 'aktivitas', 'analisa': 'analisis', 'resiko': 'risiko', 'praktek': 'praktik', 'apotik': 'apotek', 'ijin': 'izin', 'nafas': 'napas', 'sekedar': 'sekadar', 'silahkan': 'silakan', 'merubah': 'mengubah', 'mengkonsumsi': 'mengonsumsi', 'terimakasih': 'terima kasih', 'trimakasih': 'terima kasih', 'dimana': 'di mana', 'kemana': 'ke mana', 'darimana': 'dari mana', 'disini': 'di sini', 'disana': 'di sana', 'diatas': 'di atas', 'dibawah': 'di bawah', 'didalam': 'di dalam', 'diluar': 'di luar', 'kesini': 'ke sini', 'kesana': 'ke sana', 'dari pada': 'daripada', 'jadual': 'jadwal', 'kwitansi': 'kuitansi', 'karir': 'karier', 'standart': 'standar', 'hapal': 'hafal', 'jaman': 'zaman', 'nopember': 'November', 'quran': 'Al-Qur’an', 'tdk': 'tidak', 'yg': 'yang', 'dgn': 'dengan', 'utk': 'untuk', 'bs': 'bisa', 'sdh': 'sudah', 'blm': 'belum', 'jgn': 'jangan', 'krn': 'karena', 'tsb': 'tersebut', 'dlm': 'dalam', 'pd': 'pada', 'sbg': 'sebagai', 'jg': 'juga', 'sy': 'saya', 'org': 'orang', 'tgl': 'tanggal', 'bln': 'bulan', 'hrs': 'harus', 'trs': 'terus', 'kalo': 'kalau', 'gak': 'tidak', 'nggak': 'tidak', 'ga': 'tidak' };
const DI_VERBS = ['kerjakan', 'kirim', 'ikuti', 'daftar', 'tulis', 'baca', 'lihat', 'buat', 'ambil', 'bawa', 'pilih', 'beri', 'berikan', 'sampaikan', 'tentukan', 'selenggarakan', 'adakan', 'laksanakan', 'umumkan', 'bagikan', 'unggah', 'ubah', 'tetapkan', 'siapkan', 'hadiri', 'cek', 'periksa', 'koreksi', 'bahas', 'jelaskan', 'ajarkan', 'dampingi', 'bimbing', 'urus', 'proses', 'terima', 'tolak', 'setujui', 'catat', 'simpan', 'cetak', 'bayar', 'lunasi'];
const DI_PLACES = ['rumah', 'sekolah', 'kelas', 'kantor', 'bekasi', 'jakarta', 'jatiasih', 'jatisari', 'sana', 'sini', 'mana', 'atas', 'bawah', 'dalam', 'luar', 'depan', 'belakang', 'samping', 'antara', 'sekitar', 'tempat', 'cabang', 'lokasi', 'aula', 'ruang', 'gedung', 'perpustakaan', 'lapangan', 'instagram', 'website', 'grup', 'whatsapp', 'drive', 'rapat', 'sini'];
function proofread(text) {
  const issues = []; const t = String(text || '');
  const add = (idx, len, from, to, why) => issues.push({ idx, len, from, to, why });
  Object.keys(NONBAKU).forEach(k => {
    const re = new RegExp('(^|[^\\p{L}\\d])(' + k.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![\\p{L}\\d])', 'giu'); let m;
    while ((m = re.exec(t))) { const w = m[2]; let to = NONBAKU[k]; if (w[0] === w[0].toUpperCase() && w[0] !== w[0].toLowerCase()) to = to[0].toUpperCase() + to.slice(1); add(m.index + m[1].length, w.length, w, to.trim ? to.trim() : to, 'Ejaan baku'); }
  });
  DI_VERBS.forEach(v => { const re = new RegExp('(^|[^\\p{L}\\d])(di\\s+' + v + ')(?![\\p{L}\\d])', 'giu'); let m; while ((m = re.exec(t))) add(m.index + m[1].length, m[2].length, m[2], 'di' + v, 'di- pada kata kerja ditulis serangkai'); });
  DI_PLACES.forEach(p => { const re = new RegExp('(^|[^\\p{L}\\d])(di' + p + ')(?![\\p{L}\\d])', 'giu'); let m; while ((m = re.exec(t))) add(m.index + m[1].length, m[2].length, m[2], 'di ' + p, 'di sebagai kata depan ditulis terpisah'); });
  const re2 = /(^|[^\p{L}\d])(\p{L}+)\s+\2(?![\p{L}\d])/giu; let m2; while ((m2 = re2.exec(t))) add(m2.index + m2[1].length, m2[0].length - m2[1].length, m2[2] + ' ' + m2[2], m2[2] + '-' + m2[2], 'Kata ulang memakai tanda hubung');
  const re3 = /\s{2,}/g; let m3; while ((m3 = re3.exec(t))) if (!m3[0].includes('\n')) add(m3.index, m3[0].length, m3[0], ' ', 'Spasi ganda');
  const seen = new Set();
  return sortBy(issues, i => i.idx).filter(i => { const k = i.idx + ':' + i.len; if (seen.has(k)) return false; seen.add(k); return true; });
}
function applyFixes(text, issues) { let out = text; sortBy(issues, i => i.idx, -1).forEach(i => { out = out.slice(0, i.idx) + i.to + out.slice(i.idx + i.len); }); return out; }

/* ================= icons ================= */
const ICONS = {
  home: ['M3 11l9-8 9 8', 'M5 9.5V20h5v-6h4v6h5V9.5'], chat: ['M21 11.5a8.4 8.4 0 0 1-12 7.6L3 21l1.8-5.5A8.4 8.4 0 1 1 21 11.5z', 'M8.5 10h7', 'M8.5 13.5h4.5'],
  users: ['M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20', 'c:9.5,7.5,3.5', 'M21 20v-1.5a4 4 0 0 0-3-3.9', 'M16 4.2a3.5 3.5 0 0 1 0 6.6'], user: ['c:12,8,4', 'M4 21a8 8 0 0 1 16 0'],
  folder: ['M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z'], cloud: ['M7 18a4.5 4.5 0 1 1 1-8.9A6 6 0 0 1 19.5 11 3.7 3.7 0 0 1 18 18H7z', 'M12 16v-5', 'M9.5 13l2.5-2.5 2.5 2.5'],
  image: ['r:3,4,18,16,2', 'c:8.5,9.5,1.5', 'M21 16l-5-5-8 8'], palette: ['M12 3a9 9 0 1 0 0 18c1.1 0 2-.8 2-1.8 0-.5-.2-.9-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3z', 'c:7.5,11,1', 'c:10,7,1', 'c:15,7,1'],
  pen: ['M4 20l4.5-1 11-11a2.1 2.1 0 0 0-3-3l-11 11L4 20z', 'M14.5 6.5l3 3'], kanban: ['r:3,3,18,18,3', 'M9 7v10', 'M15 7v6'], chart: ['M4 4v16h16', 'M8 16v-4', 'M12 16V8', 'M16 16v-6'],
  briefcase: ['r:3,7,18,13,2', 'M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2', 'M3 13h18'], compare: ['M7 4v12', 'M4 13l3 3 3-3', 'M17 20V8', 'M14 11l3-3 3 3'],
  cap: ['M2 9l10-5 10 5-10 5-10-5z', 'M6 11.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5', 'M22 9v6'], lock: ['r:5,11,14,10,2', 'M8 11V8a4 4 0 0 1 8 0v3'], key: ['c:8,15,4', 'M10.8 12.2L20 3', 'M16 7l3 3', 'M14 9l2 2'],
  plus: ['M12 5v14', 'M5 12h14'], search: ['c:11,11,7', 'M21 21l-4.5-4.5'], filter: ['M3 5h18l-7 8v6l-4-2v-4L3 5z'], download: ['M12 4v11', 'M7.5 11L12 15.5 16.5 11', 'M5 20h14'],
  upload: ['M12 16V5', 'M7.5 9L12 4.5 16.5 9', 'M5 20h14'], copy: ['r:9,9,11,11,2', 'M5 15V6a2 2 0 0 1 2-2h9'], send: ['M21 3L3 11l7 2.5L12.5 21 21 3z', 'M10 13.5L21 3'],
  check: ['M5 12.5l4.5 4.5L19 7.5'], 'check-c': ['c:12,12,9', 'M8 12.5l3 3 5-6'], x: ['M6 6l12 12', 'M18 6L6 18'],
  'chev-r': ['M9 5l7 7-7 7'], 'chev-l': ['M15 5l-7 7 7 7'], 'chev-d': ['M5 9l7 7 7-7'], 'chev-u': ['M5 15l7-7 7 7'],
  sun: ['c:12,12,4', 'M12 2v2.5', 'M12 19.5V22', 'M2 12h2.5', 'M19.5 12H22', 'M4.9 4.9l1.8 1.8', 'M17.3 17.3l1.8 1.8', 'M4.9 19.1l1.8-1.8', 'M17.3 6.7l1.8-1.8'], moon: ['M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z'],
  logout: ['M9 4H5v16h4', 'M16 8l4 4-4 4', 'M20 12H9'], bell: ['M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15L6 16z', 'M10 20a2 2 0 0 0 4 0'], alert: ['M12 4l9.5 16h-19L12 4z', 'M12 10v4.5', 'M12 17.5h.01'],
  clock: ['c:12,12,9', 'M12 7v5l3 2'], globe: ['c:12,12,9', 'M3 12h18', 'M12 3c2.6 2.4 4 5.5 4 9s-1.4 6.6-4 9c-2.6-2.4-4-5.5-4-9s1.4-6.6 4-9z'], calendar: ['r:4,5,16,16,2', 'M4 10h16', 'M8 3v4', 'M16 3v4'], file: ['M7 3h7l5 5v13H7z', 'M14 3v5h5'], trash: ['M5 7h14', 'M9 7V4h6v3', 'M7 7l1 13h8l1-13', 'M10 11v5', 'M14 11v5'],
  refresh: ['M20 11a8 8 0 0 0-14.5-4', 'M4 4v4h4', 'M4 13a8 8 0 0 0 14.5 4', 'M20 20v-4h-4'], shield: ['M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z', 'M9 12l2.2 2.2L15.5 10'],
  eye: ['M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z', 'c:12,12,3'], 'eye-off': ['M3 3l18 18', 'M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4', 'M6.3 6.4A17 17 0 0 0 2 12s3.6 7 10 7c1.6 0 3-.4 4.3-1', 'M9.9 9.9a3 3 0 0 0 4.2 4.2'],
  grid: ['r:4,4,7,7,2', 'r:13,4,7,7,2', 'r:4,13,7,7,2', 'r:13,13,7,7,2'], pin: ['M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z', 'c:12,10,2.5'],
  link: ['M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1', 'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'], ext: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v6H4V6h6'],
  mega: ['M4 10v4h3l7 4V6L7 10H4z', 'M17 9a4 4 0 0 1 0 6'], split: ['c:6,7,2', 'c:6,17,2', 'M8 8.5L20 18', 'M8 15.5L20 6'], db: ['M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z', 'M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6', 'M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6'],
  list: ['M9 6h11', 'M9 12h11', 'M9 18h11', 'M4 6h.01', 'M4 12h.01', 'M4 18h.01'], target: ['c:12,12,9', 'c:12,12,5', 'c:12,12,1'], star: ['M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z'],
  sliders: ['M4 7h10', 'M18 7h2', 'c:16,7,2', 'M4 17h2', 'M10 17h10', 'c:8,17,2'], type: ['M5 6V4h14v2', 'M12 4v16', 'M9 20h6'], undo: ['M9 14L4 9l5-5', 'M4 9h10a6 6 0 0 1 0 12h-3'], archive: ['r:3,4,18,5,1', 'M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9', 'M10 13h4'],
  zap: ['M13 2L4 14h7l-1 8 9-12h-7l1-8z'], menu: ['M4 7h16', 'M4 12h16', 'M4 17h16'], 'arrow-r': ['M5 12h14', 'M13 6l6 6-6 6'], 'arrow-l': ['M19 12H5', 'M11 6l-6 6 6 6'], 'sort': ['M8 5v14', 'M4 15l4 4 4-4', 'M16 19V5', 'M12 9l4-4 4 4']
};
function ic(n, s = 20, sw = 1.9) {
  const d = ICONS[n] || ICONS.alert;
  const body = d.map(p => {
    if (p.startsWith('c:')) { const [x, y, r] = p.slice(2).split(','); return `<circle cx="${x}" cy="${y}" r="${r}"/>`; }
    if (p.startsWith('r:')) { const [x, y, w, h, r] = p.slice(2).split(','); return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`; }
    return `<path d="${p}"/>`;
  }).join('');
  return `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

/* ================= logo MKTHUB (SVG sebaris, id gradient unik tiap panggilan) ================= */
/*MKMARK_START*/
let _mkN = 0;
function mkMark() {
  const i = 'mk' + (++_mkN);
  return `<svg aria-hidden="true" focusable="false" viewBox="0 0 512 512"><defs>
<linearGradient id="${i}bg" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ff29a"/><stop offset=".5" stop-color="#22c55e"/><stop offset="1" stop-color="#15803d"/></linearGradient>
<linearGradient id="${i}gd" gradientUnits="userSpaceOnUse" x1="0" y1="259.0" x2="0" y2="403.0"><stop offset="0" stop-color="#fef08a"/><stop offset=".55" stop-color="#facc15"/><stop offset="1" stop-color="#eab308"/></linearGradient>
<clipPath id="${i}cp"><rect width="512" height="512" rx="116"/></clipPath>
<path id="${i}top" d="M97.0 221.0V127.0L132.0 183.4L167.0 127.0V221.0M221.0 127.0V221.0M291.0 127.0L221.0 179.64000000000001M242.0 166.48L291.0 221.0M345.0 127.0H415.0M380.0 127.0V221.0"/><path id="${i}bot" d="M97.0 279.0V373.0M167.0 279.0V373.0M97.0 326.0H167.0M221.0 279.0V338.0a35.0 35.0 0 0 0 70 0V279.0M345.0 279.0V373.0M345.0 279.0H391.5a23.5 23.5 0 0 1 0 47.0H345.0M345.0 326.0H391.5a23.5 23.5 0 0 1 0 47.0H345.0"/>
<g id="${i}geo"><use href="#${i}top"/><use href="#${i}bot"/></g>
</defs>
<g clip-path="url(#${i}cp)"><rect width="512" height="512" fill="url(#${i}bg)"/>
<g transform="translate(256 256) scale(1.1) translate(-256 -256) translate(10 -2)">
<g fill="none" stroke="#06290f" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"><use href="#${i}geo" transform="translate(-12 12)"/><use href="#${i}geo" transform="translate(-24 24)"/><use href="#${i}geo" transform="translate(-36 36)"/><use href="#${i}geo" transform="translate(-48 48)"/><use href="#${i}geo" transform="translate(-60 60)"/><use href="#${i}geo" transform="translate(-72 72)"/><use href="#${i}geo" transform="translate(-84 84)"/><use href="#${i}geo" transform="translate(-96 96)"/><use href="#${i}geo" transform="translate(-108 108)"/><use href="#${i}geo" transform="translate(-120 120)"/><use href="#${i}geo" transform="translate(-132 132)"/><use href="#${i}geo" transform="translate(-144 144)"/><use href="#${i}geo" transform="translate(-156 156)"/><use href="#${i}geo" transform="translate(-168 168)"/><use href="#${i}geo" transform="translate(-180 180)"/><use href="#${i}geo"/></g>
<use href="#${i}top" fill="none" stroke="#fff" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/><use href="#${i}bot" fill="none" stroke="url(#${i}gd)" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>
</g></g></svg>`;
}
/*MKMARK_END*/

/* ================= brand art generated in-app (SVG strings) ================= */
function logoSVG(bg = '#facc15', fg = '#14532d', size = 512) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512"><rect x="16" y="16" width="480" height="480" rx="120" fill="${bg}"/><text x="256" y="320" text-anchor="middle" font-family="Nunito,Arial Rounded MT Bold,Arial,sans-serif" font-weight="900" font-size="190" letter-spacing="-8" fill="${fg}">G88</text></svg>`;
}
function posterSVG(kind, title, sub) {
  const v = { a: ['#14532d', '#15803d', '#facc15'], b: ['#0b2114', '#14532d', '#eab308'], c: ['#15803d', '#16a34a', '#fef08a'], d: ['#14532d', '#ca8a04', '#fef9c3'] }[kind] || ['#14532d', '#15803d', '#facc15'];
  const t = String(title || '').split(' '); const lines = []; let cur = '';
  t.forEach(w => { if ((cur + ' ' + w).trim().length > 16) { lines.push(cur.trim()); cur = w; } else cur += ' ' + w; }); if (cur.trim()) lines.push(cur.trim());
  const ts = lines.slice(0, 4).map((l, i) => `<text x="60" y="${320 + i * 70}" font-family="Nunito,Arial Rounded MT Bold,Arial,sans-serif" font-weight="900" font-size="62" fill="#fff">${esc(l)}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g${kind}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${v[0]}"/><stop offset="1" stop-color="${v[1]}"/></linearGradient></defs><rect width="800" height="1000" fill="url(#g${kind})"/><circle cx="720" cy="880" r="300" fill="${v[2]}" opacity=".28"/><circle cx="760" cy="120" r="150" fill="${v[2]}" opacity=".16"/><rect x="60" y="80" width="150" height="64" rx="20" fill="#facc15"/><text x="135" y="125" text-anchor="middle" font-family="Nunito,Arial,sans-serif" font-weight="900" font-size="38" fill="#14532d">G88</text>${ts}<text x="60" y="${340 + Math.min(lines.length, 4) * 70}" font-family="Nunito,Arial,sans-serif" font-weight="700" font-size="32" fill="${v[2]}">${esc(sub || '')}</text><text x="60" y="940" font-family="Nunito,Arial,sans-serif" font-weight="800" font-size="30" fill="#fff">@kak_gama88 • gama88.id</text></svg>`;
}
const svgURI = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
