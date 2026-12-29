'use strict';
/* ================= Pusat Impor dan Sync Drive ================= */
pgs('impor', { target: 'leads', hasHeader: true, d_cabang: 'Jatiasih', d_jenjang: 'Kelas 9', d_sumber: '', d_opt: 'Belum', map: {} });
let IMP = null;   /* { table, name, size } berkas tabel yang sedang dipetakan */
const normCab = v => { const t = String(v || '').trim().toLowerCase(); if (!t) return ''; if (/vni|vila|nusa/.test(t)) return 'Vila Nusa Indah'; return BRANCHES.find(b => b.toLowerCase() === t || t.includes(b.toLowerCase())) || ''; };
const normJen = v => { const t = String(v || '').toUpperCase(); if (/(^|\D)12(\D|$)|XII/.test(t)) return 'Kelas 12'; if (/(^|\D)9(\D|$)|\bIX\b/.test(t)) return 'Kelas 9'; if (/(^|\D)6(\D|$)|\bVI\b/.test(t)) return 'Kelas 6'; return ''; };
const IMPF = {
  leads: { label: 'Kontak WA', fields: [['hp_raw', 'Nomor HP atau WA', /\bhp\b|wa\b|whatsapp|telp|telepon|nomor|phone|\bno\b/i, true], ['nama', 'Nama', /nama|name/i], ['cabang', 'Cabang', /cabang|branch/i], ['jenjang', 'Jenjang', /jenjang|kelas/i], ['sumber', 'Sumber', /sumber|source/i], ['opt_in', 'Status opt-in', /opt/i]] },
  students: { label: 'Data siswa', fields: [['nama', 'Nama siswa', /nama|name/i, true], ['hp_ortu', 'HP orang tua', /ortu|orang\s*tua|wali|parent/i], ['hp_siswa', 'HP siswa', /hp.*siswa|siswa.*(hp|wa|telp)|\bhp\b|telp/i], ['cabang', 'Cabang', /cabang|branch/i], ['jenjang', 'Jenjang', /jenjang/i], ['kelas_sekolah', 'Kelas di sekolah', /kelas/i], ['asal_sekolah', 'Asal sekolah', /sekolah|school/i]] },
  classes: { label: 'Jadwal kelas', fields: [['kode_kelas', 'Kode kelas', /kode|class|kelas/i, true], ['cabang', 'Cabang', /cabang|branch/i, true], ['hari', 'Hari', /hari|day/i, true], ['jam', 'Jam', /jam|waktu|time/i, true], ['ruangan', 'Ruangan', /ruang|room/i], ['kapasitas', 'Kapasitas', /kapasitas|kuota|capacity/i, true]] }
};
function guessMap(target, head) {
  const used = new Set(), map = {};
  IMPF[target].fields.forEach(([k, , re]) => { const i = head.findIndex((h, j) => !used.has(j) && re.test(String(h))); if (i >= 0) { map[k] = i; used.add(i); } });
  return map;
}
function impHead() { const st = pgs('impor'); if (!IMP) return []; const t = IMP.table; return st.hasHeader ? t[0].map((h, i) => String(h || '').trim() || 'Kolom ' + (i + 1)) : t[0].map((_, i) => 'Kolom ' + (i + 1)); }
function impRows() {
  const st = pgs('impor'); if (!IMP) return []; const body = IMP.table.slice(st.hasHeader ? 1 : 0); const m = st.map;
  return body.map(r => { const o = {}; IMPF[st.target].fields.forEach(([k]) => { const i = m[k]; if (i != null && i !== '' && r[i] != null) o[k] = String(r[i]).trim(); }); if (o.cabang) o.cabang = normCab(o.cabang); if (o.jenjang) o.jenjang = st.target === 'students' ? (normJen(o.jenjang) === 'Kelas 6' ? '' : normJen(o.jenjang)) : normJen(o.jenjang); if (o.kelas_sekolah == null && false) o.kelas_sekolah = ''; if (o.opt_in) o.opt_in = /^(opt|ya|y|1|true)/i.test(o.opt_in) ? 'Opt-In' : /stop|blacklist/i.test(o.opt_in) ? 'Stop' : 'Belum'; if (st.target === 'classes' && o.kode_kelas) { o.kode_kelas = o.kode_kelas.toUpperCase(); o.jam = (o.jam || '').replace(/[:]/g, '.').replace(/\s+/g, ''); } return o; }).filter(o => Object.values(o).some(v => v));
}
const impDefaults = st => ({ cabang: st.d_cabang, jenjang: st.d_jenjang, sumber: st.d_sumber || (IMP ? 'Impor ' + IMP.name : ''), opt_in: st.d_opt });

route('impor', {
  title: 'Pusat Impor', roles: ['ADMIN'], art: 'impor', intro: ['Impor data sekali jalan', 'Excel atau CSV jadi kontak, siswa, atau jadwal kelas dalam beberapa langkah.'],
  render: async () => {
    const st = pgs('impor'); const ds = await call('drive.state'); if (!ds) return errorView({ message: 'Status Drive tidak bisa dimuat.' });
    const dz = `<section class="dz" data-drop="impor" id="dz"><div class="art-tile sm">${artSVG('impor')}</div><b style="font-size:17px">Seret berkas ke sini</b><span class="muted">Excel, CSV, dokumen, atau foto di bawah 10 MB</span><button class="btn" data-act="impPick">${ic('upload', 18)} Pilih berkas</button><span class="help">Video dan raw footage tidak lewat sini. Unggah lewat Google Drive for Desktop, lalu klik Incremental Sync.</span></section>`;
    return `<div class="split"><div class="col">${dz}${IMP ? await impWizard(st) : `<section class="card"><div class="card-h"><h3>Alur impor data</h3></div><ol class="muted" style="margin:0;padding-left:20px;display:grid;gap:6px"><li>Pilih berkas Excel atau CSV.</li><li>Pilih tujuan: kontak WA, data siswa, atau jadwal kelas.</li><li>Cocokkan kolom, lihat pratinjau, lalu simpan.</li></ol><div class="help" style="margin-top:8px">Pengolahan dilakukan di peramban Anda. Salinan berkas dicatat di folder 03_Data_Import_Backup.</div></section>`}</div>
    <div class="col">${driveCard(ds)}${driveRecent(ds)}</div></div>`;
  }
});
function driveCard(ds) {
  const used = ds.folders.reduce((s, f) => s + f.used_mb, 0), pct = Math.min(100, Math.round(used / 1024 / ds.total_gb * 100));
  return `<section class="card col"><div class="card-h" style="margin:0"><h3>Folder Drive (${ds.total_gb} GB)</h3>${pill('Simulasi', 'soft')}</div>
    <div><div class="row"><b class="num" style="font-size:24px">${fmtGB(used)}</b><span class="muted">terpakai</span></div><div class="prog gold" style="margin-top:6px"><i style="width:${pct}%"></i></div></div>
    <div class="list">${ds.folders.map(f => { const fp = Math.min(100, Math.round(f.used_mb / used * 100)); return `<div class="li" style="align-items:flex-start"><span class="li-ic t3">${ic('folder' in ICONS ? 'folder' : 'archive', 18)}</span><span class="li-main"><span class="li-t" style="font-size:13.5px">${esc(f.key)}</span><br><span class="li-s">${esc(f.isi)}</span><div class="prog" style="margin-top:6px;height:7px"><i style="width:${fp}%"></i></div><span class="li-s">${esc(f.jalur)} • ${esc(f.akses)}</span></span><b class="num" style="font-size:13px;white-space:nowrap">${fmtGB(f.used_mb)}</b></div>`; }).join('')}</div>
    <button class="btn gold lg block" data-act="impSync">${ic('refresh', 20)} INCREMENTAL SYNC</button>
    <div class="help">${ds.pending ? `${ds.pending} file baru menunggu dicatat. ` : 'Semua file sudah tercatat. '}Sync terakhir ${esc(relTime(ds.last_sync))}. Hasilnya simulasi: aplikasi contoh ini belum membaca Google Drive sungguhan.</div></section>`;
}
const driveRecent = ds => `<section class="card"><div class="card-h"><h3>File tercatat terbaru</h3></div>${ds.recent.length ? `<div class="list">${ds.recent.map(f => `<div class="li"><span class="li-ic t6">${ic('file', 18)}</span><span class="li-main"><span class="li-t ell" style="display:block;font-size:13.5px">${esc(f.name)}</span><span class="li-s">${esc(f.folder)} • ${fmtGB(f.size_mb)} • ${esc(f.via)}</span></span><span class="help">${esc(relTime(f.added_at))}</span></div>`).join('')}</div>` : emptyHTML('Belum ada file', '', 'file')}</section>`;

async function impWizard(st) {
  const head = impHead(), rows = impRows(), F = IMPF[st.target];
  const colOpts = (cur) => `<option value="">– tidak ada –</option>` + head.map((h, i) => opt(i, h, cur)).join('');
  let stats = '';
  if (st.target === 'leads' && rows.length) { const r = await api('wa.import.commit', { rows: rows.slice(0, 5000), defaults: impDefaults(st), dry: true }); if (r.ok) stats = `<div class="stat-row"><div class="stat"><small>Baris</small><b class="num">${fmtN(rows.length)}</b></div><div class="stat ok"><small>Siap masuk</small><b class="num">${fmtN(r.data.added)}</b></div><div class="stat warn"><small>Duplikat</small><b class="num">${fmtN(r.data.dupDB + r.data.dupList)}</b></div><div class="stat bad"><small>Tidak valid</small><b class="num">${fmtN(r.data.invalid)}</b></div></div>`; }
  else if (rows.length) stats = `<div class="stat-row"><div class="stat"><small>Baris dibaca</small><b class="num">${fmtN(rows.length)}</b></div></div>`;
  const missing = F.fields.filter(f => f[3] && (st.map[f[0]] == null || st.map[f[0]] === '')).map(f => f[1]);
  const sample = rows.slice(0, 5).map(r => `<tr>${F.fields.map(([k]) => `<td>${esc(r[k] ?? '')}</td>`).join('')}</tr>`).join('');
  return `<section class="card col"><div class="card-h" style="margin:0"><h3>Impor ${esc(F.label)}</h3><button class="icon-btn sm" data-act="impReset" aria-label="Batalkan impor">${ic('x', 16)}</button></div>
    <div class="help ell">${esc(IMP.name)} • ${fmtN(IMP.table.length)} baris</div>
    <div class="seg" role="tablist" aria-label="Tujuan impor">${Object.entries(IMPF).map(([k, v]) => `<button class="${st.target === k ? 'on' : ''}" data-act="impTarget" data-v="${k}" role="tab">${v.label}</button>`).join('')}</div>
    <label class="check"><input type="checkbox" data-change="impHdr" ${st.hasHeader ? 'checked' : ''}> Baris pertama adalah judul kolom</label>
    <div class="lbl">Cocokkan kolom</div><div class="form-grid">${F.fields.map(([k, label, , req]) => field(label + (req ? ' (wajib)' : ''), `<select class="in sm" data-change="impMap" data-k="${k}">${colOpts(st.map[k])}</select>`)).join('')}</div>
    ${st.target !== 'classes' ? `<div class="lbl">Nilai bawaan bila kolom kosong</div><div class="form-grid">${field('Cabang', selectH('data-change="pg" data-pg="impor" data-k="d_cabang" data-nopage="1"', BRANCHES, st.d_cabang))}${st.target === 'leads' ? field('Jenjang', selectH('data-change="pg" data-pg="impor" data-k="d_jenjang" data-nopage="1"', JENJANG, st.d_jenjang)) + field('Status opt-in', selectH('data-change="pg" data-pg="impor" data-k="d_opt" data-nopage="1"', [['Belum', 'Belum opt-in'], ['Opt-In', 'Sudah Opt-In']], st.d_opt)) : ''}</div>` : ''}
    ${missing.length ? `<div class="err">Kolom wajib belum dipilih: ${esc(missing.join(', '))}.</div>` : `${stats}${rows.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr>${F.fields.map(f => `<th>${esc(f[1])}</th>`).join('')}</tr></thead><tbody>${sample}</tbody></table></div><div class="help">Pratinjau 5 baris pertama setelah dirapikan.</div>` : '<div class="help">Belum ada baris yang bisa dibaca dengan pemetaan ini.</div>'}`}
    <button class="btn gold lg block" data-act="impCommit" ${missing.length || !rows.length ? 'disabled' : ''}>${ic('check', 18)} Simpan ${fmtN(rows.length)} baris</button></section>`;
}
ACT.impPick = async () => impFiles(await pickFile('.xlsx,.xls,.csv,.txt,.tsv,.pdf,.docx,.pptx,.png,.jpg,.jpeg,.webp,.svg,.mp4,.mov', true));
DROP.impor = files => impFiles(files);
ACT.impReset = () => { IMP = null; paint({ keep: true }); };
ACT.impTarget = el => { const st = pgs('impor'); st.target = el.dataset.v; st.map = guessMap(st.target, impHead()); paint({ keep: true }); };
CHANGE.impHdr = el => { const st = pgs('impor'); st.hasHeader = el.checked; st.map = guessMap(st.target, impHead()); paint({ keep: true }); };
CHANGE.impMap = el => { const st = pgs('impor'); st.map[el.dataset.k] = el.value === '' ? '' : Number(el.value); paint({ keep: true }); };
async function impFiles(files) {
  if (!files || !files.length) return; const st = pgs('impor'); const done = []; let table = null;
  for (const f of files.slice(0, 10)) {
    const mb = f.size / 1048576; const rt = await call('drive.route', { name: f.name, size_mb: mb }); if (!rt) return;
    if (!rt.ok) { done.push({ name: f.name, ok: false, why: rt.why }); continue; }
    if (rt.kind === 'tabel') { if (table) { done.push({ name: f.name, ok: false, why: 'Impor satu tabel per kali. Ulangi untuk berkas ini.' }); continue; } try { const t = await readTable(f); if (t.length < 2) { done.push({ name: f.name, ok: false, why: 'Berkas kosong atau hanya berisi judul.' }); continue; } table = { table: t, name: f.name, size: mb }; } catch (e) { done.push({ name: f.name, ok: false, why: e.message }); } continue; }
    const u = await call('drive.upload', { name: f.name, size_mb: mb }); done.push(u ? { name: f.name, ok: true, folder: u.folder } : { name: f.name, ok: false, why: 'Gagal dicatat.' });
  }
  if (table) { IMP = table; st.map = {}; st.hasHeader = true; st.map = guessMap(st.target, impHead()); }
  if (done.length) openSheet(`<h2>Hasil pemeriksaan berkas</h2><div class="list" style="margin-top:10px">${done.map(d => `<div class="li"><span class="li-ic ${d.ok ? 't2' : 'bad'}">${ic(d.ok ? 'check-c' : 'alert', 18)}</span><span class="li-main"><span class="li-t ell" style="display:block;font-size:14px">${esc(d.name)}</span><span class="li-s" style="white-space:normal">${d.ok ? 'Dicatat ke ' + esc(d.folder) : esc(d.why)}</span></span></div>`).join('')}</div>${done.some(d => d.ok) ? '<div class="note">Di versi contoh ini, berkas dicatat ke indeks Drive. Isinya belum diunggah ke Google Drive sungguhan.</div>' : ''}<div class="sheet-actions"><button class="btn" data-act="closeSheet">Mengerti</button></div>`);
  else toast(table ? 'Tabel terbaca. Cocokkan kolom di bawah.' : 'Tidak ada berkas diproses.', table ? 'ok' : 'warn');
  paint({ keep: true });
}
ACT.impCommit = async () => {
  const st = pgs('impor'); const rows = impRows(); const r = await call('import.commit', { target: st.target, rows, filename: IMP.name, size_mb: IMP.size, defaults: impDefaults(st) }); if (!r) return;
  const kv = st.target === 'leads' ? `<dt>Masuk</dt><dd>${fmtN(r.added)} kontak</dd><dt>Duplikat dibuang</dt><dd>${fmtN(r.dupDB + r.dupList)}</dd><dt>Tidak valid</dt><dd>${fmtN(r.invalid)}</dd>`
    : st.target === 'students' ? `<dt>Masuk</dt><dd>${fmtN(r.added)} siswa</dd><dt>Duplikat dilewati</dt><dd>${fmtN(r.dup)}</dd><dt>Tidak valid</dt><dd>${fmtN(r.invalid)}</dd><dt>Nama sekolah dirapikan</dt><dd>${fmtN(r.sekolahDirapikan)}</dd>`
      : `<dt>Kelas masuk</dt><dd>${fmtN(r.added)}</dd><dt>Sudah ada</dt><dd>${fmtN(r.dup)}</dd><dt>Tidak valid</dt><dd>${fmtN(r.invalid)}</dd>`;
  IMP = null; openSheet(`<h2>Impor selesai</h2><dl class="kv" style="margin-top:10px">${kv}</dl>${st.target === 'students' && r.added ? '<div class="note">Siswa baru belum punya kode kelas. Atur di Siswa dan Kelas.</div>' : ''}<div class="sheet-actions"><button class="btn" data-act="closeSheet">Selesai</button></div>`); paint({ keep: true });
};
ACT.impSync = async el => {
  el.disabled = true; el.innerHTML = `${ic('refresh', 20)} MENYINKRONKAN…`; const r = await call('drive.sync'); if (!r) return paint({ keep: true });
  openSheet(`<h2>${r.added.length ? r.added.length + ' file baru tercatat' : 'Sudah mutakhir'}</h2>${r.added.length ? `<div class="list" style="margin-top:10px">${r.added.map(a => `<div class="li"><span class="li-ic t6">${ic('file', 18)}</span><span class="li-main"><span class="li-t ell" style="display:block;font-size:13.5px">${esc(a.name)}</span><span class="li-s">${esc(a.folder)} • ${fmtGB(a.size_mb)}</span></span></div>`).join('')}</div>` : '<p class="muted">Tidak ada file baru sejak sync terakhir.</p>'}<div class="note">Simulasi: daftar ini berasal dari data contoh. Pada versi Apps Script, sync membandingkan isi folder Drive dengan indeks berdasarkan file_id.</div><div class="sheet-actions"><button class="btn" data-act="closeSheet">Selesai</button></div>`); paint({ keep: true });
};
