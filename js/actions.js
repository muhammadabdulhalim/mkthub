'use strict';
/* Aksi domain ("endpoint" Code.gs). Peran ditulis di tiap aksi: ['ADMIN'] atau ['ADMIN','STAFF']. */
const A_ = ['ADMIN'], AS_ = ['ADMIN', 'STAFF'];
const num = (v, d = 0) => { const n = Number(v); return isFinite(n) ? n : d; };
const str = (v, max = 200) => String(v ?? '').trim().slice(0, max);
const oneOf = (v, list, label) => { if (!list.includes(v)) fail(`${label} tidak valid.`); return v; };
const httpsOrEmpty = (v, label) => { v = str(v, 500); if (!v) return ''; if (/^https:\/\//i.test(v)) return v; if (/^(javascript|data|vbscript|http):/i.test(v)) fail(`${label} harus diawali https://`); return v; };
const staffFor = cab => { const u = DB.Users.find(x => x.role === 'STAFF' && x.is_active && String(x.cabang_akses).split(',').map(s => s.trim()).includes(cab)); return u ? u.username : ''; };
const parseDays = h => String(h).split('-').map(s => DAYS.indexOf(s.trim())).filter(i => i >= 0);
const parseJam = j => { const m = String(j).match(/^(\d{1,2})[.:](\d{2})\s*-\s*(\d{1,2})[.:](\d{2})$/); if (!m) return null; const a = (+m[1]) * 60 + (+m[2]), b = (+m[3]) * 60 + (+m[4]); return a < b && b <= 1440 ? [a, b] : null; };
const overlap = (a, b) => { const da = parseDays(a.hari), db = parseDays(b.hari); if (!da.some(x => db.includes(x))) return false; const ja = parseJam(a.jam), jb = parseJam(b.jam); return !!(ja && jb && ja[0] < jb[1] && jb[0] < ja[1]); };
const activeMaps = () => DB.ClassMapping.filter(m => m.status_aktif);
const fillOf = id => activeMaps().filter(m => m.class_id === id).length;
const classState = (fill, kap) => fill >= kap ? 'Penuh' : fill / kap >= 0.9 ? 'Hampir Penuh' : 'Tersedia';
const stuById = id => DB.StudentsActive.find(s => s.student_id === id);

function computeConflicts() {
  const out = [], cl = DB.Classes;
  for (let i = 0; i < cl.length; i++) for (let j = i + 1; j < cl.length; j++) { const a = cl[i], b = cl[j]; if (a.cabang === b.cabang && a.ruangan === b.ruangan && overlap(a, b)) out.push({ type: 'ruangan', a: a.kode_kelas, b: b.kode_kelas, detail: `${a.cabang} ${a.ruangan}` }); }
  const by = {}; activeMaps().forEach(m => (by[m.student_id] = by[m.student_id] || []).push(m.class_id));
  Object.entries(by).forEach(([sid, ids]) => { for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const a = cl.find(x => x.class_id === ids[i]), b = cl.find(x => x.class_id === ids[j]); if (a && b && overlap(a, b)) out.push({ type: 'siswa', student_id: sid, nama: (stuById(sid) || {}).nama || sid, a: a.kode_kelas, b: b.kode_kelas }); } });
  return out;
}
const classRow = (c, conf) => { const fill = fillOf(c.class_id); return Object.assign({}, c, { terisi: fill, state: classState(fill, c.kapasitas), bentrok: conf.filter(x => x.a === c.kode_kelas || x.b === c.kode_kelas).length }); };

/* ================= RINGKASAN BERANDA ================= */
action('home.summary', A_, () => {
  const conf = computeConflicts(), mapped = new Set(activeMaps().map(m => m.student_id));
  const unmapped = DB.StudentsActive.filter(s => !mapped.has(s.student_id));
  const classes = DB.Classes.map(c => classRow(c, conf));
  const near = classes.filter(c => c.state !== 'Tersedia').length;
  const soon = DB.ContentPipeline.filter(c => c.status !== 'Published' && c.status !== 'Siap Upload' && dayDiffKey(c.tgl_tayang) <= 3 && dayDiffKey(c.tgl_tayang) >= -1);
  const evNoInv = DB.PartnerEvents.filter(e => e.status_invoice === 'Belum' && dayDiffKey(e.tanggal) >= 0 && dayDiffKey(e.tanggal) <= 14);
  const failed = DB.LeadsWA.filter(l => l.status_wa === 'Gagal').length;
  const check = [];
  if (unmapped.length) check.push({ level: 'warn', text: `${unmapped.length} siswa belum punya kode kelas`, route: 'siswa', arg: 'unmapped' });
  conf.forEach(x => check.push({ level: 'bad', text: x.type === 'siswa' ? `Bentrok jadwal: ${x.nama} ada di ${x.a} dan ${x.b}` : `Bentrok ruangan ${x.detail}: ${x.a} dan ${x.b}`, route: 'siswa', arg: 'kelas' }));
  if (near) check.push({ level: 'warn', text: `${near} kelas hampir penuh atau penuh`, route: 'siswa', arg: 'kelas' });
  if (soon.length) check.push({ level: 'warn', text: `${soon.length} konten tayang dalam 3 hari belum siap upload`, route: 'pipeline' });
  if (evNoInv.length) check.push({ level: 'warn', text: `${evNoInv.length} kegiatan mitra dalam 14 hari belum ada invoice`, route: 'event' });
  if (failed) check.push({ level: 'warn', text: `${failed} nomor WA gagal terkirim perlu dicek`, route: 'wa' });
  const used = DB.drive.files ? FOLDERS.reduce((s, f) => s + folderUsed(f.key), 0) : 0;
  return {
    siswa_aktif: DB.StudentsActive.filter(s => s.status_siswa !== 'Lulus').length, antrean_wa: DB.LeadsWA.filter(l => l.status_wa === 'Antre' && l.opt_in !== 'Stop').length,
    terkirim_hari_ini: DB.LeadsWA.filter(l => l.status_wa === 'Terkirim' && isToday(l.last_sent_at)).length, kontak_total: DB.LeadsWA.length,
    check, kursi_terisi: classes.reduce((a, c) => a + c.terisi, 0), kursi_total: classes.reduce((a, c) => a + c.kapasitas, 0), classes: sortBy(classes, c => -(c.terisi / c.kapasitas)).slice(0, 4), last_sync: DB.drive.last_sync, drive_used_mb: used, drive_total_gb: 400,
    jadwal: sortBy(DB.ContentPipeline.filter(c => c.status !== 'Published'), c => c.tgl_tayang).slice(0, 4), aktivitas: DB.AuditLogs.filter(a => !/kirim wa|akses ditolak/.test(a.aksi)).slice(-5).reverse()
  };
});
function dayDiffKey(k) { const a = new Date(k + 'T12:00:00'), b = new Date(todayKey() + 'T12:00:00'); return Math.round((a - b) / 86400000); }
const folderUsed = key => { const f = FOLDERS.find(x => x.key === key); const extra = DB.drive.files.filter(x => x.folder === key && x.via !== 'Seed').reduce((s, x) => s + x.size_mb, 0); return (f ? f.used_mb : 0) + extra; };

/* ================= WA HUB ================= */
const leadRow = l => Object.assign({}, l);
function leadFilter(p) {
  const q = str(p.q, 60).toLowerCase(), qd = q.replace(/\D/g, '');
  return DB.LeadsWA.filter(l => (!p.cabang || l.cabang === p.cabang) && (!p.jenjang || l.jenjang === p.jenjang) && (!p.sumber || l.sumber === p.sumber) && (!p.status || l.status_wa === p.status) && (!p.opt || l.opt_in === p.opt)
    && (!q || l.nama.toLowerCase().includes(q) || (qd.length >= 3 && (l.hp_clean.includes(qd) || String(l.hp_raw).replace(/\D/g, '').includes(qd)))));
}
action('wa.contacts.list', A_, (c, p) => {
  const rows = leadFilter(p), size = Math.min(60, num(p.size, 30)), page = Math.max(1, num(p.page, 1));
  const cnt = k => DB.LeadsWA.filter(l => k(l)).length;
  return { total: rows.length, page, size, rows: rows.slice((page - 1) * size, page * size).map(leadRow), sumber: uniq(DB.LeadsWA.map(l => l.sumber)).sort(),
    counts: { total: DB.LeadsWA.length, antre: cnt(l => l.status_wa === 'Antre'), terkirim: cnt(l => l.status_wa === 'Terkirim'), baru: cnt(l => l.status_wa === 'Baru'), gagal: cnt(l => l.status_wa === 'Gagal'), optin: cnt(l => l.opt_in === 'Opt-In'), stop: cnt(l => l.opt_in === 'Stop') } };
});
function addLeads(rows, defaults, who, label, dry) {
  const have = new Set(DB.LeadsWA.map(l => l.hp_clean)), seen = new Set(), res = { added: 0, dupDB: 0, dupList: 0, invalid: 0, invalidRows: [] };
  if (!Array.isArray(rows) || rows.length > 5000) fail('Maksimal 5.000 baris per impor.');
  let n = DB.LeadsWA.reduce((m, l) => Math.max(m, parseInt(l.id.replace(/\D/g, ''), 10) || 0), 0);
  rows.forEach((r, i) => {
    const ph = normPhone(r.hp_raw ?? r.hp); if (!ph.ok) { res.invalid++; if (res.invalidRows.length < 20) res.invalidRows.push({ baris: i + 1, hp: str(r.hp_raw ?? r.hp, 30), alasan: ph.why }); return; }
    if (have.has(ph.clean)) { res.dupDB++; return; } if (seen.has(ph.clean)) { res.dupList++; return; } seen.add(ph.clean);
    const cab = BRANCHES.includes(r.cabang) ? r.cabang : (BRANCHES.includes(defaults.cabang) ? defaults.cabang : BRANCHES[0]);
    const jen = JENJANG.includes(r.jenjang) ? r.jenjang : (JENJANG.includes(defaults.jenjang) ? defaults.jenjang : 'Kelas 9');
    if (!dry) DB.LeadsWA.push({ id: 'L-' + String(++n).padStart(5, '0'), nama: str(r.nama, 80) || 'Kontak ' + ph.clean.slice(-4), hp_raw: str(r.hp_raw ?? r.hp, 40), hp_clean: ph.clean, cabang: cab, jenjang: jen, sumber: str(r.sumber || defaults.sumber || label, 40) || label, opt_in: oneOf(['Opt-In', 'Belum', 'Stop'].includes(r.opt_in) ? r.opt_in : (defaults.opt_in || 'Belum'), ['Opt-In', 'Belum', 'Stop'], 'Status opt-in'), status_wa: 'Baru', assigned_to: '', sent_by: '', batch_id: '', last_sent_at: '' });
    res.added++;
  });
  if (!dry) audit(who, 'impor massal', `${label}: ${rows.length} baris, ${res.added} masuk, ${res.dupDB + res.dupList} duplikat, ${res.invalid} tidak valid`);
  return res;
}
action('wa.import.commit', A_, (c, p) => addLeads(p.rows || [], p.defaults || {}, c.user.username, 'Kontak WA', !!p.dry), { write: true });
action('wa.contacts.update', A_, (c, p) => {
  const ids = new Set(Array.isArray(p.ids) ? p.ids : []); const set = p.set || {}; let n = 0;
  if (set.opt_in) oneOf(set.opt_in, ['Opt-In', 'Belum', 'Stop'], 'Status opt-in');
  DB.LeadsWA.forEach(l => { if (!ids.has(l.id)) return; if (set.opt_in) { l.opt_in = set.opt_in; if (set.opt_in === 'Stop' && l.status_wa === 'Antre') { l.status_wa = 'Baru'; l.assigned_to = ''; l.batch_id = ''; } } if (set.cabang && BRANCHES.includes(set.cabang)) l.cabang = set.cabang; n++; });
  audit(c.user.username, 'ubah kontak', `${n} kontak${set.opt_in ? ' → ' + set.opt_in : ''}`); return { updated: n };
}, { write: true });
action('wa.contacts.delete', A_, (c, p) => { const ids = new Set(p.ids || []); const b = DB.LeadsWA.length; DB.LeadsWA = DB.LeadsWA.filter(l => !ids.has(l.id)); audit(c.user.username, 'hapus kontak', `${b - DB.LeadsWA.length} kontak`); return { deleted: b - DB.LeadsWA.length }; }, { write: true });

function newBatchId() { const d = new Date(); const base = `B${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}`; let i = 1; const ids = new Set(DB.LeadsWA.map(l => l.batch_id).concat(DB.BlastLogs.map(b => b.batch_id))); while (ids.has(`${base}-${pad(i)}`)) i++; return `${base}-${pad(i)}`; }
action('wa.queue.build', A_, (c, p) => {
  const tpl = DB.Templates.find(t => t.tpl_id === p.tpl_id && t.kategori === 'WA'); if (!tpl) fail('Pilih template WA.');
  const limit = Math.min(500, Math.max(1, num(p.limit, 50)));
  const pool = leadFilter(Object.assign({}, p.filter || {}, { opt: 'Opt-In' })).filter(l => l.status_wa === 'Baru');
  if (!pool.length) fail('Tidak ada kontak Opt-In berstatus Baru pada filter ini.');
  const pick = pool.slice(0, limit), batch = newBatchId(), skipped = [];
  pick.forEach(l => { const st = staffFor(l.cabang); if (!st) skipped.push(l.id); l.status_wa = 'Antre'; l.assigned_to = st || c.user.username; l.batch_id = batch; });
  DB.BlastLogs.push({ log_id: 'BL-' + String(DB.BlastLogs.length + 1).padStart(3, '0'), tanggal: todayKey(), nama_kampanye: str(p.nama_kampanye, 80) || 'Kampanye ' + batch, segmen: segLabel(p.filter || {}), jalur: 'wa.me personal', jumlah_target: pick.length, template_dipakai: tpl.tpl_id, batch_id: batch, vars: p.vars || {} });
  audit(c.user.username, 'buat antrean', `${pick.length} kontak, batch ${batch}`);
  return { count: pick.length, batch_id: batch, tanpa_staf: skipped.length };
}, { write: true });
const segLabel = f => [f.jenjang || 'Semua jenjang', f.cabang || 'Semua cabang', f.sumber].filter(Boolean).join(' • ');
function msgFor(l) {
  const log = DB.BlastLogs.find(b => b.batch_id === l.batch_id); const tpl = DB.Templates.find(t => t.tpl_id === (log ? log.template_dipakai : 'tpl_wa_1')) || DB.Templates.find(t => t.kategori === 'WA');
  const vars = Object.assign({ tanggal: fmtDate(new Date(Date.now() + 3 * 86400000)), kampanye: log ? log.nama_kampanye : '' }, (log && log.vars) || {}, { nama: l.nama, cabang: l.cabang });
  return { text: fillTpl(tpl ? tpl.isi_template : '', vars), tpl: tpl ? tpl.judul : '', kampanye: log ? log.nama_kampanye : 'Antrean harian' };
}
action('wa.queue.list', AS_, (c, p) => {
  const target = num(DB.Config.target_harian, 50);
  const inScope = l => c.canBranch(l.cabang) && (c.role === 'ADMIN' ? (!p.cabang || l.cabang === p.cabang) : true);
  const pending = DB.LeadsWA.filter(l => l.status_wa === 'Antre' && l.opt_in !== 'Stop' && inScope(l));
  const mine = l => c.role === 'ADMIN' ? true : l.sent_by === c.user.username;
  const sentToday = DB.LeadsWA.filter(l => l.status_wa === 'Terkirim' && isToday(l.last_sent_at) && inScope(l) && mine(l));
  const row = l => Object.assign({ id: l.id, nama: l.nama, hp_clean: l.hp_clean, cabang: l.cabang, jenjang: l.jenjang, sumber: l.sumber, last_sent_at: l.last_sent_at, batch_id: l.batch_id }, msgFor(l));
  return { items: pending.slice(0, 80).map(row), pendingTotal: pending.length, sent: sortBy(sentToday, l => l.last_sent_at, -1).slice(0, 30).map(row), progress: { done: sentToday.length, target }, wa_cs: DB.Config.wa_cs };
});
action('wa.markSent', AS_, (c, p) => {
  const l = DB.LeadsWA.find(x => x.id === p.id); if (!l || !c.canBranch(l.cabang)) fail('Kontak tidak ditemukan di cabang Anda.', 'NOT_FOUND');
  if (l.opt_in === 'Stop') fail('Kontak ini berstatus Stop (blacklist).'); if (l.status_wa !== 'Antre') fail('Kontak tidak ada di antrean.');
  l.status_wa = 'Terkirim'; l.sent_by = c.user.username; l.last_sent_at = nowISO(); audit(c.user.username, 'kirim wa', l.id); return { ok: true };
}, { write: true });
action('wa.markUndo', AS_, (c, p) => {
  const l = DB.LeadsWA.find(x => x.id === p.id); if (!l || !c.canBranch(l.cabang)) fail('Kontak tidak ditemukan.', 'NOT_FOUND');
  if (l.status_wa !== 'Terkirim' || (c.role === 'STAFF' && l.sent_by !== c.user.username)) fail('Tidak bisa dibatalkan.'); l.status_wa = 'Antre'; l.sent_by = ''; l.last_sent_at = ''; return { ok: true };
}, { write: true });
action('wa.markFailed', AS_, (c, p) => {
  const l = DB.LeadsWA.find(x => x.id === p.id); if (!l || !c.canBranch(l.cabang) || l.status_wa !== 'Antre') fail('Kontak tidak ada di antrean.', 'NOT_FOUND');
  l.status_wa = 'Gagal'; l.sent_by = c.user.username; l.last_sent_at = nowISO(); audit(c.user.username, 'wa gagal', l.id); return { ok: true };
}, { write: true });
action('wa.export.prepare', A_, (c, p) => {
  const size = Math.min(num(DB.Config.batch_max, 250), Math.max(10, num(p.size, 250)));
  let rows = leadFilter(Object.assign({}, p.filter || {}, { opt: 'Opt-In' })); if (p.skipSent !== false) rows = rows.filter(l => l.status_wa !== 'Terkirim');
  if (!rows.length) fail('Tidak ada kontak Opt-In yang cocok dengan filter.');
  const parts = chunk(rows, size), stamp = newBatchId();
  if (p.mark) { parts.forEach((part, i) => part.forEach(l => { if (!l.batch_id) l.batch_id = `${stamp}-S${pad(i + 1)}`; })); DB.BlastLogs.push({ log_id: 'BL-' + String(DB.BlastLogs.length + 1).padStart(3, '0'), tanggal: todayKey(), nama_kampanye: str(p.nama_kampanye, 80) || 'Daftar Siaran ' + stamp, segmen: segLabel(p.filter || {}), jalur: 'Daftar Siaran (split 250)', jumlah_target: rows.length, template_dipakai: str(p.tpl_id, 40), batch_id: stamp }); audit(c.user.username, 'export kontak', `${rows.length} kontak, ${parts.length} berkas`); persist(); }
  return { total: rows.length, size, stamp, batches: parts.map((part, i) => ({ n: i + 1, count: part.length, rows: part.map(l => ({ nama: l.nama, hp_clean: l.hp_clean, cabang: l.cabang, jenjang: l.jenjang })) })) };
});
action('wa.logs.list', A_, () => ({ rows: sortBy(DB.BlastLogs, b => b.tanggal + b.log_id, -1).map(b => Object.assign({}, b, { terkirim: DB.LeadsWA.filter(l => b.batch_id && l.batch_id === b.batch_id && l.status_wa === 'Terkirim').length })) }));

/* ================= TEMPLATE & CONFIG ================= */
action('tpl.list', AS_, () => ({ rows: DB.Templates }));
action('tpl.save', A_, (c, p) => {
  const kat = oneOf(p.kategori, ['WA', 'Caption', 'Prompt'], 'Kategori'); const judul = str(p.judul, 80), isi = String(p.isi_template || '').trim().slice(0, 2000); if (!judul || !isi) fail('Judul dan isi template wajib diisi.');
  let t = p.tpl_id && DB.Templates.find(x => x.tpl_id === p.tpl_id); if (!t) { t = { tpl_id: 'tpl_' + kat.slice(0, 2).toLowerCase() + '_' + Date.now().toString(36).slice(-5) }; DB.Templates.push(t); }
  Object.assign(t, { kategori: kat, judul, isi_template: isi, variabel: tplVars(isi).join(','), updated_at: nowISO() }); return { tpl_id: t.tpl_id };
}, { write: true });
action('tpl.delete', A_, (c, p) => { DB.Templates = DB.Templates.filter(t => t.tpl_id !== p.tpl_id); return {}; }, { write: true });
action('config.get', AS_, c => publicConfig(c));
action('config.set', A_, (c, p) => {
  const k = DB.Config, v = p || {};
  ['wa_cs', 'ig', 'web', 'cbt'].forEach(key => { if (key in v) k[key] = str(v[key], 80); });
  if ('batch_max' in v) k.batch_max = Math.min(256, Math.max(10, num(v.batch_max, 250)));
  if ('target_harian' in v) k.target_harian = Math.min(500, Math.max(1, num(v.target_harian, 50)));
  if ('sesi_jam' in v) k.sesi_jam = Math.min(12, Math.max(8, num(v.sesi_jam, 10)));
  if ('staff_lihat_jadwal' in v) k.staff_lihat_jadwal = !!v.staff_lihat_jadwal;
  audit(c.user.username, 'ubah config', Object.keys(v).join(', ')); return publicConfig(c);
}, { write: true });

/* ================= TAMPILAN LOGIN (poster kustom) =================
   Poster disimpan sebagai JPEG data URL hasil kompres di peramban (maks. 4, tiap poster <= ~500 KB).
   public.look boleh dibaca sebelum masuk karena layar login memerlukannya; mengubahnya hanya ADMIN. */
const LOOK_MAX = 4, LOOK_BYTES = 520000, LOOK_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;
const lookOf = () => DB.Look || (DB.Look = { posters: [], fit: 'contain' });
const lookPublic = () => { const k = lookOf(); return { fit: k.fit === 'cover' ? 'cover' : 'contain', posters: (Array.isArray(k.posters) ? k.posters : []).filter(x => x && typeof x.src === 'string' && x.src.length <= LOOK_BYTES && LOOK_RE.test(x.src)).slice(0, LOOK_MAX).map(x => ({ id: String(x.id || '').replace(/[^a-z0-9_]/gi, '').slice(0, 24), src: x.src })) }; };   /* disaring lagi saat dibaca: backup yang diedit tangan tidak boleh menyusupkan isi lain */
action('public.look', 'public', () => lookPublic());
action('look.set', A_, (c, p) => {
  const k = lookOf(), v = p || {};
  if ('fit' in v) k.fit = oneOf(v.fit, ['contain', 'cover'], 'Mode tampil poster');
  if ('posters' in v) {
    if (!Array.isArray(v.posters) || v.posters.length > LOOK_MAX) fail('Maksimal ' + LOOK_MAX + ' poster.');
    const seen = {};
    k.posters = v.posters.map(x => {
      const src = String((x && x.src) || ''); if (src.length > LOOK_BYTES || !LOOK_RE.test(src)) fail('Poster harus gambar JPEG hasil unggahan di halaman ini (maks. 500 KB per poster).');
      let id = String((x && x.id) || '').replace(/[^a-z0-9_]/gi, '').slice(0, 24); if (!id || seen[id]) id = 'pst_' + uuid().replace(/-/g, '').slice(0, 8); seen[id] = 1; return { id, src };
    });
  }
  audit(c.user.username, 'ubah tampilan login', k.posters.length + ' poster, mode ' + k.fit); return lookPublic();
}, { write: true });

/* ================= IMPOR, DRIVE ================= */
const driveState = () => ({ folders: FOLDERS.map(f => Object.assign({}, f, { used_mb: folderUsed(f.key) })), last_sync: DB.drive.last_sync, total_gb: 400, pending: DRIVE_REMOTE.filter(r => !DB.drive.files.some(f => f.name === r[0])).length, recent: sortBy(DB.drive.files, f => f.added_at, -1).slice(0, 8) });
action('drive.state', A_, () => driveState());
action('drive.sync', A_, c => {
  const fresh = DRIVE_REMOTE.filter(r => !DB.drive.files.some(f => f.name === r[0])).slice(0, 5);
  fresh.forEach(r => DB.drive.files.push({ file_id: 'drv_' + String(DB.drive.files.length + 1).padStart(4, '0'), name: r[0], folder: r[1], size_mb: r[2], added_at: nowISO(), via: 'Sync' }));
  DB.drive.last_sync = nowISO(); audit(c.user.username, 'sync drive', `${fresh.length} file baru terindeks (simulasi)`); return { added: fresh.map(r => ({ name: r[0], folder: r[1], size_mb: r[2] })), state: driveState() };
}, { write: true });
const VIDEO_EXT = /\.(mp4|mov|mkv|avi|mxf|mts|m4v|wmv|webm)$/i;
function routeFile(name, mb) {
  if (VIDEO_EXT.test(name) || mb > 10) return { ok: false, why: VIDEO_EXT.test(name) ? 'Video dan raw footage diunggah lewat Google Drive for Desktop, lalu didata dengan tombol Incremental Sync.' : 'Berkas di atas 10 MB tidak lewat Dropzone Web. Unggah lewat Google Drive for Desktop, lalu klik Incremental Sync.' };
  const ext = (name.match(/\.([a-z0-9]+)$/i) || [, ''])[1].toLowerCase();
  if (['xlsx', 'xls', 'csv'].includes(ext)) return { ok: true, folder: '03_Data_Import_Backup', kind: 'tabel' };
  if (['docx', 'doc', 'pptx', 'ppt', 'pdf'].includes(ext)) return { ok: true, folder: /poster|template|brand|logo/i.test(name) ? '01_Brand_Kit' : '02_Dokumen_Kerja', kind: 'dokumen' };
  if (['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif'].includes(ext)) return { ok: true, folder: /logo|font|template|brand/i.test(name) ? '01_Brand_Kit' : '04_Media_Final', kind: 'gambar' };
  return { ok: false, why: 'Jenis berkas ini belum didukung.' };
}
action('drive.route', A_, (c, p) => routeFile(str(p.name, 200), num(p.size_mb)));
action('drive.upload', A_, (c, p) => {
  const name = str(p.name, 200), mb = Math.max(0.01, num(p.size_mb, 0.1)); const r = routeFile(name, mb); if (!r.ok) fail(r.why);
  const file = { file_id: 'drv_' + String(DB.drive.files.length + 1).padStart(4, '0'), name, folder: r.folder, size_mb: Math.round(mb * 100) / 100, added_at: nowISO(), via: 'Dropzone' }; DB.drive.files.push(file);
  if (r.kind !== 'tabel') { const kat = r.folder === '02_Dokumen_Kerja' ? 'Dokumen' : r.kind === 'gambar' ? (r.folder === '01_Brand_Kit' ? 'Logo' : 'Poster') : 'Template'; DB.BrandAssets.push({ asset_id: 'A-' + String(DB.BrandAssets.length + 1).padStart(3, '0'), file_id: file.file_id, nama_aset: name, kategori: kat, visibility: r.folder === '02_Dokumen_Kerja' ? 'ADMIN' : 'STAFF', nilai_atau_url: '', gen: '', added_at: nowISO() }); }
  audit(c.user.username, 'unggah berkas', `${name} → ${r.folder}`); return { folder: r.folder, file_id: file.file_id };
}, { write: true });

action('import.commit', A_, (c, p) => {
  const rows = Array.isArray(p.rows) ? p.rows : []; if (!rows.length) fail('Tidak ada baris untuk disimpan.'); if (rows.length > 5000) fail('Maksimal 5.000 baris per impor.');
  let res;
  if (p.target === 'leads') res = addLeads(rows, p.defaults || {}, c.user.username, 'Impor ' + str(p.filename, 60));
  else if (p.target === 'students') {
    res = { added: 0, dup: 0, invalid: 0, sekolahDirapikan: 0 }; const have = new Set(DB.StudentsActive.map(s => normName(s.nama) + '|' + s.hp_ortu)); let n = DB.StudentsActive.reduce((m, s) => Math.max(m, parseInt(s.student_id.slice(-4), 10) || 0), 0);
    rows.forEach(r => {
      const nama = str(r.nama, 80); const hp = normPhone(r.hp_ortu), hs = normPhone(r.hp_siswa); if (!nama) { res.invalid++; return; }
      const key = normName(nama) + '|' + (hp.ok ? hp.clean : ''); if (have.has(key)) { res.dup++; return; } have.add(key);
      const sch = normSchool(r.asal_sekolah); if (sch !== str(r.asal_sekolah, 80).toUpperCase().trim()) res.sekolahDirapikan++;
      DB.StudentsActive.push({ student_id: 'S2627-' + String(++n).padStart(4, '0'), tahun_ajaran: DB.Config.tahun_ajaran, nama, cabang: BRANCHES.includes(r.cabang) ? r.cabang : (BRANCHES.includes(p.defaults && p.defaults.cabang) ? p.defaults.cabang : BRANCHES[0]), jenjang: ['Kelas 9', 'Kelas 12'].includes(r.jenjang) ? r.jenjang : 'Kelas 9', kelas_sekolah: str(r.kelas_sekolah, 20), asal_sekolah: sch, hp_siswa: hs.ok ? hs.clean : '', hp_ortu: hp.ok ? hp.clean : '', status_siswa: 'Aktif' }); res.added++;
    });
    audit(c.user.username, 'impor massal', `Siswa: ${rows.length} baris, ${res.added} masuk, ${res.dup} duplikat`);
  } else if (p.target === 'classes') {
    res = { added: 0, dup: 0, invalid: 0, invalidRows: [] };
    rows.forEach((r, i) => {
      const kode = str(r.kode_kelas, 12).toUpperCase(), cab = r.cabang, hari = str(r.hari, 10), jam = str(r.jam, 12), kap = num(r.kapasitas);
      if (!/^\d{1,2}P\d{3}$/.test(kode) || !BRANCHES.includes(cab) || parseDays(hari).length < 1 || !parseJam(jam) || kap < 1) { res.invalid++; if (res.invalidRows.length < 10) res.invalidRows.push({ baris: i + 1, kode }); return; }
      if (DB.Classes.some(x => x.kode_kelas === kode)) { res.dup++; return; }
      DB.Classes.push({ class_id: 'CL-' + kode, tahun_ajaran: DB.Config.tahun_ajaran, kode_kelas: kode, cabang: cab, jenjang: kode.startsWith('12') ? 'Kelas 12' : 'Kelas 9', hari, jam, ruangan: str(r.ruangan, 10) || 'R1', kapasitas: Math.round(kap) }); res.added++;
    });
    audit(c.user.username, 'impor massal', `Kelas: ${rows.length} baris, ${res.added} masuk`);
  } else fail('Tujuan impor tidak dikenal.');
  if (p.filename) { const mb = Math.max(0.01, num(p.size_mb, 0.1)); DB.drive.files.push({ file_id: 'drv_' + String(DB.drive.files.length + 1).padStart(4, '0'), name: str(p.filename, 200), folder: '03_Data_Import_Backup', size_mb: mb, added_at: nowISO(), via: 'Impor' }); }
  return res;
}, { write: true });

/* ================= ASET ================= */
action('asset.list', AS_, c => ({ rows: DB.BrandAssets.filter(a => c.role === 'ADMIN' || a.visibility === 'STAFF') }));
action('asset.save', A_, (c, p) => {
  const nama = str(p.nama_aset, 100); if (!nama) fail('Nama aset wajib diisi.'); const kat = oneOf(p.kategori, ['Logo', 'Warna', 'Font', 'Poster', 'Template', 'Dokumen'], 'Kategori'); const vis = oneOf(p.visibility, ['STAFF', 'ADMIN'], 'Visibilitas');
  const nilai = httpsOrEmpty(p.nilai_atau_url, 'Tautan'); if (kat === 'Warna' && nilai && !/^#[0-9a-f]{6}$/i.test(nilai)) fail('Kode warna harus berformat #RRGGBB.');
  let a = p.asset_id && DB.BrandAssets.find(x => x.asset_id === p.asset_id); if (!a) { a = { asset_id: 'A-' + String(DB.BrandAssets.reduce((m, x) => Math.max(m, parseInt(x.asset_id.slice(2), 10) || 0), 0) + 1).padStart(3, '0'), file_id: '', gen: '', added_at: nowISO() }; DB.BrandAssets.push(a); }
  Object.assign(a, { nama_aset: nama, kategori: kat, visibility: vis, nilai_atau_url: nilai }); audit(c.user.username, 'ubah aset', `${nama} (${vis})`); return { asset_id: a.asset_id };
}, { write: true });
action('asset.delete', A_, (c, p) => { DB.BrandAssets = DB.BrandAssets.filter(a => a.asset_id !== p.asset_id); return {}; }, { write: true });

/* ================= KONTEN, LAPORAN, EVENT ================= */
const STAT = ['Ide', 'Script', 'Take', 'Edit', 'Siap Upload', 'Published'];
action('pipe.list', A_, () => ({ rows: DB.ContentPipeline }));
action('pipe.save', A_, (c, p) => {
  const judul = str(p.judul, 120); if (!judul) fail('Judul konten wajib diisi.'); const row = { judul, cabang: oneOf(p.cabang, BRANCHES, 'Cabang'), kampanye: str(p.kampanye, 40) || 'Umum', status: oneOf(p.status || 'Ide', STAT, 'Status'), platform: str(p.platform, 40) || 'Instagram Reels', tgl_tayang: /^\d{4}-\d{2}-\d{2}$/.test(p.tgl_tayang || '') ? p.tgl_tayang : todayKey(), drive_url: httpsOrEmpty(p.drive_url, 'Tautan Drive') };
  let r = p.content_id && DB.ContentPipeline.find(x => x.content_id === p.content_id); if (!r) { r = { content_id: 'C-' + String(DB.ContentPipeline.reduce((m, x) => Math.max(m, parseInt(x.content_id.slice(2), 10) || 0), 0) + 1).padStart(3, '0') }; DB.ContentPipeline.push(r); } Object.assign(r, row); return { content_id: r.content_id };
}, { write: true });
action('pipe.move', A_, (c, p) => { const r = DB.ContentPipeline.find(x => x.content_id === p.content_id); if (!r) fail('Konten tidak ditemukan.', 'NOT_FOUND'); r.status = oneOf(p.status, STAT, 'Status'); return {}; }, { write: true });
action('pipe.delete', A_, (c, p) => { DB.ContentPipeline = DB.ContentPipeline.filter(x => x.content_id !== p.content_id); return {}; }, { write: true });
action('insight.list', A_, () => ({ rows: sortBy(DB.Insights30d, r => r.periode) }));
action('insight.save', A_, (c, p) => {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(p.periode || '')) fail('Periode tidak valid.'); const r = { periode: p.periode };
  ['views', 'viewers', 'interactions', 'followers'].forEach(k => { const v = num(p[k], NaN); if (!isFinite(v) || v < 0) fail(`Isi angka ${k} dengan benar.`); r[k] = Math.round(v); });
  ['top_1', 'top_2', 'top_3', 'catatan'].forEach(k => r[k] = str(p[k], 200)); const i = DB.Insights30d.findIndex(x => x.periode === p.periode); if (i >= 0) DB.Insights30d[i] = r; else DB.Insights30d.push(r); return {};
}, { write: true });
action('insight.delete', A_, (c, p) => { DB.Insights30d = DB.Insights30d.filter(x => x.periode !== p.periode); return {}; }, { write: true });
action('event.list', A_, () => ({ rows: sortBy(DB.PartnerEvents, e => e.tanggal) }));
action('event.save', A_, (c, p) => {
  const mitra = str(p.mitra, 100), keg = str(p.kegiatan, 120); if (!mitra || !keg) fail('Mitra dan kegiatan wajib diisi.');
  const row = { mitra, kegiatan: keg, tanggal: /^\d{4}-\d{2}-\d{2}$/.test(p.tanggal || '') ? p.tanggal : todayKey(), status_mou: oneOf(p.status_mou || 'Draft', ['Draft', 'Dikirim', 'Ditandatangani', 'Selesai'], 'Status MoU'), status_invoice: oneOf(p.status_invoice || 'Belum', ['Belum', 'Terkirim', 'Lunas'], 'Status invoice'), pic: str(p.pic, 100), drive_url: httpsOrEmpty(p.drive_url, 'Tautan Drive') };
  let r = p.event_id && DB.PartnerEvents.find(x => x.event_id === p.event_id); if (!r) { r = { event_id: 'E-' + String(DB.PartnerEvents.reduce((m, x) => Math.max(m, parseInt(x.event_id.slice(2), 10) || 0), 0) + 1).padStart(3, '0') }; DB.PartnerEvents.push(r); } Object.assign(r, row); return {};
}, { write: true });
action('event.delete', A_, (c, p) => { DB.PartnerEvents = DB.PartnerEvents.filter(x => x.event_id !== p.event_id); return {}; }, { write: true });

/* ================= SISWA, KELAS, ALUMNI ================= */
const classCodesOf = sid => activeMaps().filter(m => m.student_id === sid).map(m => (DB.Classes.find(c => c.class_id === m.class_id) || {}).kode_kelas).filter(Boolean);
action('student.list', A_, (c, p) => {
  const q = str(p.q, 60).toLowerCase(), qd = q.replace(/\D/g, ''); const size = Math.min(60, num(p.size, 30)), page = Math.max(1, num(p.page, 1));
  let rows = DB.StudentsActive.filter(s => (!p.cabang || s.cabang === p.cabang) && (!p.jenjang || s.jenjang === p.jenjang) && (!p.sekolah || s.asal_sekolah === p.sekolah) && (!p.status || s.status_siswa === p.status)
    && (!q || s.nama.toLowerCase().includes(q) || s.student_id.toLowerCase().includes(q) || (qd.length >= 3 && (s.hp_ortu.includes(qd) || s.hp_siswa.includes(qd)))));
  rows = rows.map(s => Object.assign({}, s, { kelas: classCodesOf(s.student_id) })); if (p.kelas) rows = rows.filter(s => s.kelas.includes(p.kelas)); if (p.unmapped) rows = rows.filter(s => !s.kelas.length);
  const rank = {}; DB.StudentsActive.forEach(s => { rank[s.asal_sekolah] = (rank[s.asal_sekolah] || 0) + 1; });
  return { total: rows.length, page, size, rows: rows.slice((page - 1) * size, page * size), schools: Object.entries(rank).sort((a, b) => b[1] - a[1]), messy: DB.StudentsActive.filter(s => schoolIsMessy(s.asal_sekolah)).length, total_all: DB.StudentsActive.length };
});
action('student.save', A_, (c, p) => {
  const nama = str(p.nama, 80); if (!nama) fail('Nama siswa wajib diisi.'); const hpO = normPhone(p.hp_ortu), hpS = p.hp_siswa ? normPhone(p.hp_siswa) : { ok: true, clean: '' };
  if (!hpO.ok) fail('Nomor HP orang tua tidak valid: ' + hpO.why); if (!hpS.ok) fail('Nomor HP siswa tidak valid: ' + hpS.why);
  const row = { nama, cabang: oneOf(p.cabang, BRANCHES, 'Cabang'), jenjang: oneOf(p.jenjang, ['Kelas 9', 'Kelas 12'], 'Jenjang'), kelas_sekolah: str(p.kelas_sekolah, 20), asal_sekolah: normSchool(p.asal_sekolah), hp_siswa: hpS.clean, hp_ortu: hpO.clean, status_siswa: oneOf(p.status_siswa || 'Aktif', ['Aktif', 'Cuti'], 'Status') };
  let s = p.student_id && stuById(p.student_id); if (!s) { const n = DB.StudentsActive.reduce((m, x) => Math.max(m, parseInt(x.student_id.slice(-4), 10) || 0), 0) + 1; s = { student_id: 'S2627-' + String(n).padStart(4, '0'), tahun_ajaran: DB.Config.tahun_ajaran }; DB.StudentsActive.push(s); }
  Object.assign(s, row); return { student_id: s.student_id };
}, { write: true });
action('student.normalizeSchools', A_, c => { let n = 0; DB.StudentsActive.forEach(s => { const v = normSchool(s.asal_sekolah); if (v !== s.asal_sekolah) { s.asal_sekolah = v; n++; } }); audit(c.user.username, 'rapikan data', `${n} nama sekolah diseragamkan`); return { changed: n }; }, { write: true });

action('class.list', AS_, c => {
  if (c.role === 'STAFF' && !DB.Config.staff_lihat_jadwal) fail('Jadwal kelas belum dibuka untuk STAFF oleh admin.', 'FORBIDDEN');
  const conf = computeConflicts(); return { rows: DB.Classes.filter(x => c.canBranch(x.cabang)).map(x => classRow(x, conf)), conflicts: c.role === 'ADMIN' ? conf : [] };
});
action('class.detail', A_, (c, p) => {
  const cl = DB.Classes.find(x => x.class_id === p.class_id); if (!cl) fail('Kelas tidak ditemukan.', 'NOT_FOUND'); const conf = computeConflicts();
  const roster = activeMaps().filter(m => m.class_id === cl.class_id).map(m => { const s = stuById(m.student_id); return s ? { student_id: s.student_id, nama: s.nama, asal_sekolah: s.asal_sekolah, hp_ortu: s.hp_ortu, hp_siswa: s.hp_siswa, tgl_masuk: m.tgl_masuk, kelas: classCodesOf(s.student_id) } : null; }).filter(Boolean);
  return { cls: classRow(cl, conf), roster: sortBy(roster, r => r.nama), conflicts: conf.filter(x => x.a === cl.kode_kelas || x.b === cl.kode_kelas) };
});
action('class.save', A_, (c, p) => {
  const kode = str(p.kode_kelas, 12).toUpperCase(); if (!/^\d{1,2}P\d{3}$/.test(kode)) fail('Kode kelas berformat seperti 9P214 atau 12P101.');
  const cab = oneOf(p.cabang, BRANCHES, 'Cabang'); const hari = str(p.hari, 10); if (parseDays(hari).length < 1) fail('Hari tidak valid (contoh: Sel-Jum).'); const jam = str(p.jam, 12).replace(':', '.'); if (!parseJam(jam)) fail('Jam tidak valid (contoh: 15.30-17.30).');
  const kap = Math.round(num(p.kapasitas)); if (kap < 1 || kap > 60) fail('Kapasitas 1 sampai 60 kursi.');
  let cl = p.class_id && DB.Classes.find(x => x.class_id === p.class_id); if (!cl && DB.Classes.some(x => x.kode_kelas === kode)) fail('Kode kelas sudah dipakai.');
  if (cl && kap < fillOf(cl.class_id)) fail(`Kapasitas tidak boleh di bawah jumlah siswa saat ini (${fillOf(cl.class_id)}).`);
  if (!cl) { cl = { class_id: 'CL-' + kode, tahun_ajaran: DB.Config.tahun_ajaran }; DB.Classes.push(cl); }
  Object.assign(cl, { kode_kelas: kode, cabang: cab, jenjang: kode.startsWith('12') ? 'Kelas 12' : 'Kelas 9', hari, jam, ruangan: str(p.ruangan, 10) || 'R1', kapasitas: kap });
  const conf = computeConflicts().filter(x => x.a === kode || x.b === kode); return { class_id: cl.class_id, warning: conf.length ? 'Jadwal ini bentrok: ' + conf.map(x => x.type === 'ruangan' ? `ruangan ${x.detail} dengan ${x.a === kode ? x.b : x.a}` : x.nama).join(', ') : '' };
}, { write: true });
action('class.assign', A_, (c, p) => {
  const cl = DB.Classes.find(x => x.class_id === p.class_id), s = stuById(p.student_id); if (!cl || !s) fail('Siswa atau kelas tidak ditemukan.', 'NOT_FOUND');
  if (activeMaps().some(m => m.class_id === cl.class_id && m.student_id === s.student_id)) fail('Siswa sudah ada di kelas ini.');
  if (fillOf(cl.class_id) >= cl.kapasitas) fail(`Kelas ${cl.kode_kelas} sudah penuh (${cl.kapasitas}/${cl.kapasitas}).`);
  const mode = p.mode === 'tambah' ? 'tambah' : 'pindah'; const others = activeMaps().filter(m => m.student_id === s.student_id);
  if (mode === 'tambah') { const bad = others.map(m => DB.Classes.find(x => x.class_id === m.class_id)).filter(x => x && overlap(x, cl)); if (bad.length) fail(`Bentrok jadwal dengan kelas ${bad[0].kode_kelas}. Pindahkan siswa atau ubah jadwal.`); }
  else others.forEach(m => { m.status_aktif = false; });
  DB.ClassMapping.push({ map_id: 'M-' + String(DB.ClassMapping.reduce((m, x) => Math.max(m, parseInt(x.map_id.slice(2), 10) || 0), 0) + 1).padStart(4, '0'), tahun_ajaran: cl.tahun_ajaran, class_id: cl.class_id, student_id: s.student_id, tgl_masuk: todayKey(), status_aktif: true });
  audit(c.user.username, mode === 'pindah' ? 'pindah kelas' : 'tambah kelas', `${s.nama} → ${cl.kode_kelas}`); return { ok: true };
}, { write: true });
action('class.unassign', A_, (c, p) => { DB.ClassMapping.forEach(m => { if (m.class_id === p.class_id && m.student_id === p.student_id && m.status_aktif) m.status_aktif = false; }); return {}; }, { write: true });
action('class.audit', A_, (c, p) => {
  const cl = DB.Classes.find(x => x.class_id === p.class_id); if (!cl) fail('Kelas tidak ditemukan.', 'NOT_FOUND');
  const names = activeMaps().filter(m => m.class_id === cl.class_id).map(m => (stuById(m.student_id) || {}).nama).filter(Boolean).join('\n');
  return { kode: cl.kode_kelas, hasil: compareLists(p.text || '', names) };
});
action('student.graduate', A_, (c, p) => {
  const ids = Array.isArray(p.ids) ? p.ids : []; if (!ids.length) fail('Pilih siswa yang diluluskan.');
  const th = Math.round(num(p.tahun_lulus, new Date().getFullYear())); if (th < 2000 || th > 2100) fail('Tahun lulus tidak valid.'); const tujuan = str(p.tujuan_lanjut, 100); if (!tujuan) fail('Isi tujuan lanjut (SMA atau PTN).');
  const url = httpsOrEmpty(p.media_drive_url, 'Tautan media'); let n = 0;
  ids.forEach(id => { const s = stuById(id); if (!s) return; DB.Alumni.push({ alumni_id: 'AL-' + String(DB.Alumni.reduce((m, x) => Math.max(m, parseInt(x.alumni_id.slice(3), 10) || 0), 0) + 1).padStart(3, '0'), student_id_lama: s.student_id, tahun_lulus: th, nama: s.nama, cabang_terakhir: s.cabang, jenjang: s.jenjang, tujuan_lanjut: tujuan, hp_alumni: s.hp_siswa || s.hp_ortu, opt_in_wa: !!p.opt_in_wa, izin_testimoni: !!p.izin_testimoni, media_drive_url: url });
    DB.ClassMapping.forEach(m => { if (m.student_id === id) m.status_aktif = false; }); DB.StudentsActive = DB.StudentsActive.filter(x => x.student_id !== id); n++; });
  audit(c.user.username, 'luluskan siswa', `${n} siswa → Alumni ${th}`); return { moved: n };
}, { write: true });
action('alumni.list', A_, (c, p) => {
  const q = str(p.q, 60).toLowerCase(); const rows = DB.Alumni.filter(a => (!p.tahun || a.tahun_lulus === num(p.tahun)) && (!p.cabang || a.cabang_terakhir === p.cabang) && (!q || a.nama.toLowerCase().includes(q) || a.tujuan_lanjut.toLowerCase().includes(q)));
  return { rows: sortBy(rows, a => a.tahun_lulus * 1000 + parseInt(a.alumni_id.slice(3), 10), -1), total: rows.length, tahun: uniq(DB.Alumni.map(a => a.tahun_lulus)).sort((a, b) => b - a) };
});
action('alumni.toLeads', A_, (c, p) => {
  const rows = DB.Alumni.filter(a => a.opt_in_wa && (!p.cabang || a.cabang_terakhir === p.cabang)).map(a => ({ nama: a.nama, hp_raw: a.hp_alumni, cabang: a.cabang_terakhir, jenjang: a.jenjang, sumber: 'Alumni', opt_in: 'Opt-In' })); return addLeads(rows, {}, c.user.username, 'Alumni');
}, { write: true });

/* ================= PENGGUNA, LOG, BACKUP ================= */
action('users.list', A_, () => ({ rows: DB.Users.map(u => Object.assign(userPublic(u), { dibuat: u.dibuat, sesi_aktif: DB.Sessions.filter(s => s.user_id === u.user_id && new Date(s.expires_at) > new Date()).length }) ) }));
action('users.save', A_, (c, p) => {
  const role = oneOf(p.role, ['ADMIN', 'STAFF'], 'Peran'); const nama = str(p.nama_lengkap, 80); if (!nama) fail('Nama lengkap wajib diisi.');
  let cab = role === 'ADMIN' ? 'SEMUA' : str(p.cabang_akses, 80); if (role === 'STAFF') { const bs = cab.split(',').map(x => x.trim()).filter(Boolean); if (!bs.length || bs.some(b => !BRANCHES.includes(b))) fail('Pilih cabang untuk akun STAFF.'); cab = bs.join(','); }
  let u = p.user_id && DB.Users.find(x => x.user_id === p.user_id);
  if (!u) { const un = str(p.username, 24).toLowerCase(); if (!/^[a-z0-9_]{4,24}$/.test(un)) fail('Username 4–24 karakter: huruf kecil, angka, garis bawah.'); if (DB.Users.some(x => x.username === un)) fail('Username sudah dipakai.'); const pw = String(p.password || ''); if (pw.length < 8) fail('Password awal minimal 8 karakter.');
    const salt = uuid().replace(/-/g, '').slice(0, 16); u = { user_id: 'U-' + String(DB.Users.reduce((m, x) => Math.max(m, parseInt(x.user_id.slice(2), 10) || 0), 0) + 1).padStart(3, '0'), username: un, password_salt: salt, password_hash: hashPw(salt, pw), is_active: true, dibuat: nowISO() }; DB.Users.push(u); audit(c.user.username, 'buat akun', `${un} (${role})`); }
  else { if (u.user_id === c.user.user_id && role !== 'ADMIN') fail('Anda tidak bisa menurunkan peran akun sendiri.'); audit(c.user.username, 'ubah akun', `${u.username} → ${role}`); }
  Object.assign(u, { nama_lengkap: nama, role, cabang_akses: cab }); return { user_id: u.user_id };
}, { write: true });
action('users.resetPw', A_, (c, p) => {
  const u = DB.Users.find(x => x.user_id === p.user_id); if (!u) fail('Akun tidak ditemukan.', 'NOT_FOUND'); const pw = String(p.password || ''); if (pw.length < 8) fail('Password baru minimal 8 karakter.');
  u.password_salt = uuid().replace(/-/g, '').slice(0, 16); u.password_hash = hashPw(u.password_salt, pw); DB.Sessions = DB.Sessions.filter(s => s.user_id !== u.user_id || s.token === c.session.token); audit(c.user.username, 'ubah akun', `Reset password ${u.username}`); return {};
}, { write: true });
action('users.toggle', A_, (c, p) => {
  const u = DB.Users.find(x => x.user_id === p.user_id); if (!u) fail('Akun tidak ditemukan.', 'NOT_FOUND'); if (u.user_id === c.user.user_id) fail('Anda tidak bisa menonaktifkan akun sendiri.');
  u.is_active = !u.is_active; if (!u.is_active) DB.Sessions = DB.Sessions.filter(s => s.user_id !== u.user_id); audit(c.user.username, 'ubah akun', `${u.username} ${u.is_active ? 'diaktifkan' : 'dinonaktifkan'}`); return { is_active: u.is_active };
}, { write: true });
action('users.revoke', A_, (c, p) => {
  const u = DB.Users.find(x => x.user_id === p.user_id); if (!u) fail('Akun tidak ditemukan.', 'NOT_FOUND'); const keep = u.user_id === c.user.user_id ? c.session.token : null; const b = DB.Sessions.length;
  DB.Sessions = DB.Sessions.filter(s => s.user_id !== u.user_id || s.token === keep); audit(c.user.username, 'cabut sesi', `${u.username}: ${b - DB.Sessions.length} sesi`); return { revoked: b - DB.Sessions.length };
}, { write: true });
action('audit.list', A_, (c, p) => {
  const q = str(p.q, 40).toLowerCase(); let rows = DB.AuditLogs.filter(a => (p.all || !/^(kirim wa|wa gagal)$/.test(a.aksi)) && (!p.aksi || a.aksi === p.aksi) && (!q || (a.username + ' ' + a.aksi + ' ' + a.detail).toLowerCase().includes(q)));
  return { total: rows.length, rows: rows.slice(-200).reverse(), aksi: uniq(DB.AuditLogs.map(a => a.aksi)).sort() };
});
action('backup.export', A_, c => { audit(c.user.username, 'backup', 'Unduh backup JSON'); const d = JSON.parse(JSON.stringify(DB)); d.Sessions = []; return { json: JSON.stringify(d), exported_at: nowISO() }; }, { write: true });
action('backup.restore', A_, (c, p) => {
  let d; try { d = JSON.parse(String(p.json || '')); } catch (e) { fail('Berkas backup bukan JSON yang valid.'); }
  const need = ['Users', 'LeadsWA', 'StudentsActive', 'Classes', 'ClassMapping', 'Config', 'Templates', 'BrandAssets', 'drive']; if (!d || d.v !== 1 || need.some(k => !(k in d))) fail('Berkas ini bukan backup Gama\'88 Marketing Hub.');
  if (!Array.isArray(d.Users) || !d.Users.some(u => u.role === 'ADMIN' && u.is_active)) fail('Backup harus memuat minimal satu akun ADMIN aktif.');
  const mine = c.session; d.Sessions = [mine]; if (!d.Users.some(u => u.user_id === mine.user_id)) { d.Users.push(c.user); }
  if (!d.Look && DB.Look) d.Look = DB.Look; DB = d; audit(c.user.username, 'restore', 'Pulihkan dari backup'); return {};
}, { write: true });
action('db.reset', A_, c => { const keep = { s: c.session, u: c.user, look: DB.Look }; DB = buildSeed(); if (keep.look) DB.Look = keep.look; const u = DB.Users.find(x => x.user_id === keep.u.user_id) || DB.Users[0]; DB.Sessions = [Object.assign({}, keep.s, { user_id: u.user_id })]; audit(u.username, 'reset data contoh', ''); return {}; }, { write: true });
