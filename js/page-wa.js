'use strict';
/* ================= WA Hub: ADMIN (olah, kontak, antrean, log) dan STAFF (kirim tugas cabang) ================= */
pgs('wa', { tab: 'olah', page: 1, q: '', cabang: '', jenjang: '', sumber: '', status: '', opt: '', sel: [], raw: '', d_cabang: 'Jatiasih', d_jenjang: 'Kelas 9', d_sumber: 'Impor manual', d_opt: 'Belum', tpl: '', kampanye: '', limit: 50, qf_cabang: '', qf_jenjang: '', qf_sumber: '', ex_size: 250, ex_skip: true, ex_mark: true, ex_cabang: '', ex_jenjang: '', ex_sumber: '', ex_nama: '', vars: {}, stab: 'cepat', skip: [], pend: null, last: null, sc: false, qv_cabang: '', fileName: '' });

/* ---------- membaca daftar kontak dari teks tempelan ---------- */
const isPhoneCell = c => { c = String(c).trim(); return c.replace(/\D/g, '').length >= 8 || /^\d+(\.\d+)?e\+?\d+$/i.test(c); };
function parseLine(line) {
  let cells = line.split(/[\t;|]/).map(x => x.trim()).filter(Boolean);
  if (cells.length < 2) cells = line.split(',').map(x => x.trim()).filter(Boolean);
  if (cells.length >= 2) { const ph = cells.find(isPhoneCell); const nama = cells.find(c => c !== ph && /[a-z]/i.test(c)) || ''; return { nama, hp_raw: ph != null ? ph : cells.join(' ') }; }
  const m = line.match(/(\+?\d[\d\s\-().]{6,}\d)/);
  if (m) return { nama: line.replace(m[1], ' ').replace(/[:\-–|,]+/g, ' ').replace(/\s+/g, ' ').trim(), hp_raw: m[1].trim() };
  return { nama: '', hp_raw: line };
}
const HDR = { nama: /nama|name/i, hp: /\bhp\b|wa|whatsapp|telp|telepon|nomor|phone|\bno\b/i, cabang: /cabang|branch/i, jenjang: /jenjang|kelas/i, sumber: /sumber|source/i };
function parseRaw(text) {
  const t = String(text || '').trim(); if (!t) return [];
  const first = t.split(/\r?\n/, 1)[0];
  if (HDR.nama.test(first) && HDR.hp.test(first)) {
    const tab = parseCSV(t), head = tab[0].map(h => String(h).trim()), idx = {};
    Object.keys(HDR).forEach(k => { const i = head.findIndex((h, j) => HDR[k].test(h) && !Object.values(idx).includes(j)); if (i >= 0) idx[k] = i; });
    if (idx.hp != null) return tab.slice(1).map(r => { const o = { nama: idx.nama != null ? (r[idx.nama] || '').trim() : '', hp_raw: (r[idx.hp] || '').trim() }; ['cabang', 'jenjang', 'sumber'].forEach(k => { if (idx[k] != null && r[idx[k]]) o[k] = r[idx[k]].trim(); }); return o; }).filter(o => o.hp_raw || o.nama);
  }
  return t.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(parseLine);
}
const waDefaults = st => ({ cabang: st.d_cabang, jenjang: st.d_jenjang, sumber: st.d_sumber, opt_in: st.d_opt });

/* ---------- kartu antrean (dipakai ADMIN dan STAFF) ---------- */
const contactLabel = x => x.sumber === 'Alumni' ? x.nama : 'Ortu: ' + x.nama;
function queueCard(x, canHP) {
  const link = waLink(x.hp_clean, x.text);
  return `<article class="card qcard" data-id="${esc(x.id)}"><div class="row"><span class="li-ic t2">${ic('chat', 20)}</span><div class="grow"><div class="li-t ell">${esc(contactLabel(x))}</div><div class="li-s">Cabang ${esc(x.cabang)} • ${esc(x.jenjang)}${canHP ? ' • ' + esc(fmtHP(x.hp_clean)) : ' • ' + esc(maskHP(x.hp_clean))}</div></div>${pill('Antre', 'warn')}</div>
    <div class="msg" id="m_${esc(x.id)}">${esc(x.text)}</div><div class="row wrap"><button class="btn ghost sm" data-act="msgMore" data-id="${esc(x.id)}">Lihat pesan</button><span class="help">${esc(x.kampanye)}</span></div>
    <a class="btn wa block" href="${esc(link)}" target="_blank" rel="noopener" data-act="sendWA" data-pass data-id="${esc(x.id)}">${ic('send', 18)} Kirim via WA (wa.me)</a><div class="row"><button class="btn ghost sm grow" data-act="copyMsg" data-id="${esc(x.id)}" data-t="${esc(x.text)}" aria-label="Salin pesan">${ic('copy', 16)} Salin pesan</button><button class="btn ghost sm grow" data-act="waFail" data-id="${esc(x.id)}" aria-label="Tandai nomor gagal">${ic('alert', 16)} Nomor gagal</button></div></article>`;
}
const sentCard = (x, canUndo) => `<div class="li sent"><span class="li-ic t2">${ic('check-c', 20)}</span><span class="li-main"><span class="li-t ell" style="display:block">${esc(contactLabel(x))}</span><span class="li-s">Tercatat otomatis di log${x.last_sent_at ? ' • ' + fmtTime(x.last_sent_at) : ''}</span></span>${pill('TERKIRIM', 'ok')}${canUndo ? `<button class="icon-btn sm" data-act="waUndo" data-id="${esc(x.id)}" aria-label="Batalkan tanda terkirim" title="Batalkan">${ic('undo', 16)}</button>` : ''}</div>`;
ACT.msgMore = el => { const m = $('#m_' + el.dataset.id); if (m) { m.classList.toggle('open'); el.textContent = m.classList.contains('open') ? 'Ringkas pesan' : 'Lihat pesan'; } };
ACT.copyMsg = el => copyText(el.dataset.t, 'Pesan disalin.');
ACT.sendWA = el => { const id = el.dataset.id; setTimeout(async () => { const r = await api('wa.markSent', { id }); if (!r.ok) toast(r.error, 'bad'); else toast('Ditandai Terkirim. Tercatat di log.', 'ok'); paint({ keep: true }); }, 250); };
ACT.waUndo = async el => { if (await call('wa.markUndo', { id: el.dataset.id }, 'Dikembalikan ke antrean.')) paint({ keep: true }); };
ACT.waFail = async el => { if (!(await confirmBox('Tandai nomor gagal?', 'Gunakan ini bila nomor tidak aktif atau tidak terdaftar di WhatsApp. Kontak keluar dari antrean dan masuk catatan "perlu dicek".', 'Tandai gagal'))) return; if (await call('wa.markFailed', { id: el.dataset.id }, 'Ditandai gagal.')) paint({ keep: true }); };

/* ---------- mode kirim cepat (STAFF): satu kontak per layar, lanjut otomatis setelah kembali dari WhatsApp ---------- */
const QK_AWAY = 1500;
const qkNext = q => { const st = pgs('wa'); return q.items.filter(x => !st.skip.includes(x.id)); };
ACT.qkOpen = el => { const st = pgs('wa'); st.pend = { id: el.dataset.id, nama: el.dataset.nama || 'kontak', hid: 0 }; setTimeout(() => paint({ keep: true }), 300); };
async function qkMark() {
  const st = pgs('wa'), pd = st.pend; if (!pd) return; st.pend = null;
  const r = await api('wa.markSent', { id: pd.id });
  if (!r.ok) toast(r.error, 'bad'); else st.last = { id: pd.id, nama: pd.nama };
  st.sc = true; paint({ keep: true });
}
ACT.qkDone = () => qkMark();
ACT.qkRetry = () => { pgs('wa').pend = null; paint({ keep: true }); };
ACT.qkSkip = el => { const st = pgs('wa'); st.skip.push(el.dataset.id); st.pend = null; st.last = null; st.sc = true; paint({ keep: true }); };
ACT.qkReset = () => { pgs('wa').skip = []; paint({ keep: true }); };
ACT.qkUndo = async el => { if (await call('wa.markUndo', { id: el.dataset.id }, 'Dikembalikan ke antrean.')) { pgs('wa').last = null; paint({ keep: true }); } };
ACT.qkFail = async el => { if (!(await confirmBox('Tandai nomor gagal?', 'Gunakan ini bila nomor tidak aktif atau tidak terdaftar di WhatsApp. Kontak keluar dari antrean dan masuk catatan "perlu dicek".', 'Tandai gagal'))) return; if (await call('wa.markFailed', { id: el.dataset.id }, 'Ditandai gagal.')) { const st = pgs('wa'); st.pend = null; st.last = null; paint({ keep: true }); } };
/* Setelah tombol WhatsApp ditekan, halaman ini disembunyikan (pindah ke WhatsApp). Saat kembali (minimal 1,5 detik kemudian),
   kontak dicatat Terkirim dan kontak berikutnya tampil. Kalau tidak jadi kirim, tombol Batalkan mengembalikannya ke antrean. */
document.addEventListener('visibilitychange', () => {
  if (!S.user || isAdmin() || S.route !== 'wa') return; const st = pgs('wa'); if (!st.pend) return;
  if (document.visibilityState === 'hidden') { st.pend.hid = Date.now(); return; }
  if (st.pend.hid && Date.now() - st.pend.hid >= QK_AWAY) qkMark();
});
function qkStage(q) {
  const st = pgs('wa'), list = qkNext(q); let x = st.pend ? q.items.find(i => i.id === st.pend.id) : null; if (!x) { st.pend = null; x = list[0]; }
  const last = st.last ? `<div class="qk-last" role="status">${ic('check-c', 18)}<span class="grow" style="min-width:0"><small>Tercatat terkirim</small><b class="ell">${esc(st.last.nama)}</b></span><button class="btn ghost sm" data-act="qkUndo" data-id="${esc(st.last.id)}">${ic('undo', 16)} Batalkan</button></div>` : '';
  if (!x) return `<section class="card qk">${last}${q.items.length && st.skip.length ? emptyHTML('Sisanya sudah dilewati', 'Semua kontak yang tersisa Anda lewati tadi.', 'chat') + `<button class="btn block" data-act="qkReset">Tampilkan lagi yang dilewati (${st.skip.length})</button>` : emptyHTML('Antrean kosong', 'Admin belum menugaskan kontak untuk cabang Anda, atau semuanya sudah terkirim.', 'check-c')}</section>`;
  const link = waLink(x.hp_clean, x.text), nm = esc(contactLabel(x));
  const act = st.pend
    ? `<div class="qk-wait" role="status">${ic('clock', 18)}<span>Menunggu Anda mengirim di WhatsApp. Begitu kembali ke sini, tercatat otomatis.</span></div>
       <button class="btn lg block gold" id="qkGo" data-act="qkDone" data-id="${esc(x.id)}">${ic('check', 18)} Sudah terkirim, lanjut</button>
       <div class="row"><a class="btn ghost sm grow" href="${esc(link)}" target="_blank" rel="noopener" data-act="qkOpen" data-pass data-id="${esc(x.id)}" data-nama="${nm}">${ic('send', 16)} Buka WhatsApp lagi</a><button class="btn ghost sm grow" data-act="qkRetry">Belum jadi</button></div>`
    : `<a class="btn wa lg block" id="qkGo" href="${esc(link)}" target="_blank" rel="noopener" data-act="qkOpen" data-pass data-id="${esc(x.id)}" data-nama="${nm}">${ic('send', 18)} Buka WhatsApp dan kirim</a>
       <div class="row"><button class="btn ghost sm grow" data-act="qkSkip" data-id="${esc(x.id)}">Lewati</button><button class="btn ghost sm grow" data-act="copyMsg" data-id="${esc(x.id)}" data-t="${esc(x.text)}">${ic('copy', 16)} Salin</button><button class="btn ghost sm grow" data-act="qkFail" data-id="${esc(x.id)}">${ic('alert', 16)} Nomor gagal</button></div>`;
  const nxt = list.filter(i => i.id !== x.id).slice(0, 6);
  return `<div class="split"><section class="card qk" aria-label="Kirim cepat">${last}
    <div class="row"><span class="li-ic t2">${ic('chat', 20)}</span><div class="grow"><div class="li-t ell">${esc(contactLabel(x))}</div><div class="li-s">Cabang ${esc(x.cabang)} • ${esc(x.jenjang)} • ${esc(maskHP(x.hp_clean))}</div></div>${pill(fmtN(q.pendingTotal) + ' antre', 'gold')}</div>
    <div class="qk-msg">${esc(x.text)}</div>${act}
    <div class="help">${st.pend ? 'Kalau halaman ini tidak berpindah ke WhatsApp, tekan "Sudah terkirim" secara manual.' : 'Tekan Enter untuk membuka WhatsApp. Kirim di sana, lalu kembali: kontak berikutnya muncul otomatis.'}</div></section>
    <section class="card"><div class="card-h"><h3>Berikutnya</h3></div>${nxt.length ? `<div class="list">${nxt.map(i => `<div class="li"><span class="li-ic t2">${ic('chat', 18)}</span><span class="li-main"><span class="li-t ell" style="display:block;font-size:14px">${esc(contactLabel(i))}</span><span class="li-s">${esc(i.cabang)} • ${esc(i.jenjang)}</span></span></div>`).join('')}</div>${st.skip.length ? `<button class="btn ghost sm block" style="margin-top:10px" data-act="qkReset">Tampilkan yang dilewati (${st.skip.length})</button>` : ''}` : '<div class="help">Ini kontak terakhir di antrean.</div>'}</section></div>`;
}

/* ---------- halaman ---------- */
route('wa', {
  title: () => isAdmin() ? 'WA Hub' : 'Kirim WA', art: () => isAdmin() ? 'wa' : null, intro: ['Kirim lebih rapi', 'Rapikan nomor 628, buang duplikat, dan bagi daftar siaran per 250 kontak.'], tall: () => !isAdmin(), roles: ['ADMIN', 'STAFF'],
  render: async () => isAdmin() ? await waAdmin() : await waStaff(),
  after: () => {
    if (isAdmin()) return; const st = pgs('wa'), g = document.getElementById('qkGo');
    if (g && document.visibilityState === 'visible' && !document.querySelector('#sheet:not([hidden])')) g.focus({ preventScroll: true });
    /* di ponsel: bila tombol kirim kontak berikutnya tertutup tab bawah, gulir sedikit supaya terlihat */
    if (g && st.sc) { st.sc = false; if (innerWidth < 900) { const r = g.getBoundingClientRect(); if (r.bottom > innerHeight - 96) window.scrollBy({ top: r.bottom - (innerHeight - 112), behavior: 'smooth' }); } }
  }
});

async function waStaff() {
  const st = pgs('wa'); const q = await call('wa.queue.list', {}); if (!q) return errorView({ message: 'Antrean tidak bisa dimuat.' });
  const ar = await api('asset.list'); const assets = ar.ok ? ar.data.rows.filter(a => a.kategori === 'Poster' || a.kategori === 'Logo').slice(0, 2) : [];
  const { done, target } = q.progress; const pct = Math.min(100, Math.round(done / target * 100));
  const list = st.stab === 'cepat' ? qkStage(q) : st.stab === 'antre'
    ? (q.items.length ? `<div class="grid-a" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">${q.items.map(x => queueCard(x, false)).join('')}</div>${q.pendingTotal > q.items.length ? `<div class="help" style="text-align:center">Menampilkan ${q.items.length} dari ${fmtN(q.pendingTotal)} antrean. Selesaikan yang ini dulu.</div>` : ''}` : emptyHTML('Antrean kosong', 'Admin belum menugaskan kontak untuk cabang Anda, atau semuanya sudah terkirim.', 'check-c'))
    : (q.sent.length ? `<div class="list">${q.sent.map(x => sentCard(x, true)).join('')}</div>` : emptyHTML('Belum ada yang terkirim hari ini', '', 'send'));
  const sisa = Math.max(0, target - done); const quick = [['aset', 'palette'], ['studio', 'pen']]; if (S.cfg.staff_lihat_jadwal) quick.push(['jadwal', 'calendar']); quick.push(['akun', 'user']);
  return `<section class="card qt"><div class="qt-h"><div class="grow"><div class="lbl">Progres Hari Ini</div><div class="qt-sub">Cabang ${esc(S.user.cabang_akses)}</div></div>${pill(done >= target ? 'Target tercapai' : sisa + ' lagi', done >= target ? 'ok' : 'gold')}</div>
    <div class="qt-b">${ring(pct, done, '/ ' + target, { label: `${done} dari ${target} pesan terkirim` })}<div class="qt-s">${qline('Terkirim', done + ' / ' + target, pct, 'gold')}${qline('Sisa antrean', fmtN(q.pendingTotal))}${qline('Target hari ini', fmtN(target))}</div></div></section>
    <section class="card mg" style="--n:${quick.length}" aria-label="Pintasan">${quick.map((x, i) => miTile(x[0], x[1], i + 3)).join('')}</section>
    <div class="row wrap"><div class="seg" role="tablist"><button class="${st.stab === 'cepat' ? 'on' : ''}" data-act="pgSet" data-pg="wa" data-k="stab" data-v="cepat" data-nopage="1" role="tab">Cepat</button><button class="${st.stab === 'antre' ? 'on' : ''}" data-act="pgSet" data-pg="wa" data-k="stab" data-v="antre" data-nopage="1" role="tab">Antrean (${fmtN(q.pendingTotal)})</button><button class="${st.stab === 'sent' ? 'on' : ''}" data-act="pgSet" data-pg="wa" data-k="stab" data-v="sent" data-nopage="1" role="tab">Terkirim (${q.sent.length})</button></div></div>
    ${list}
    <section class="card"><div class="card-h"><h3>Aset STAFF Siap Pakai</h3><button class="btn ghost sm" data-act="go" data-r="aset">Buka aset</button></div><div class="row wrap">${assets.length ? assets.map(a => pill(a.nama_aset, 'soft')).join('') : '<span class="muted">Belum ada aset yang dibuka untuk STAFF.</span>'}</div></section>
    <div class="note">${st.stab === 'cepat' ? 'Mode Cepat: buka WhatsApp, kirim pesan yang sudah terisi, lalu kembali ke sini. Kontak berikutnya muncul sendiri. Bila pesan tidak jadi dikirim, tekan Batalkan di bagian atas.' : 'Tombol hijau membuka WhatsApp dengan pesan yang sudah terisi. Kirim dari sana, lalu kembali ke sini. Status Terkirim tercatat otomatis, dan Anda bisa membatalkannya bila pesan tidak jadi dikirim.'}</div>`;
}

async function waAdmin() {
  const st = pgs('wa'); const tabs = [['olah', 'Olah'], ['kontak', 'Kontak'], ['antrean', 'Antrean'], ['log', 'Log']];
  const head = `<div class="row wrap"><div class="seg" role="tablist">${tabs.map(t => `<button class="${st.tab === t[0] ? 'on' : ''}" data-act="pgSet" data-pg="wa" data-k="tab" data-v="${t[0]}" data-nopage="1" role="tab">${t[1]}</button>`).join('')}</div></div>`;
  const body = st.tab === 'olah' ? await waOlah(st) : st.tab === 'kontak' ? await waKontak(st) : st.tab === 'antrean' ? await waAntrean(st) : await waLog();
  return head + body;
}

/* --- Olah: tempel/impor, rapikan, buang duplikat --- */
async function waOlah(st) {
  const rows = parseRaw(st.raw); let prev = null;
  if (rows.length) { const r = await api('wa.import.commit', { rows: rows.slice(0, 5000), defaults: waDefaults(st), dry: true }); prev = r.ok ? r.data : { error: r.error }; }
  const sample = rows.slice(0, 8).map(r => { const n = normPhone(r.hp_raw); return `<tr><td>${esc(r.nama || '–')}</td><td class="mono">${esc(r.hp_raw)}</td><td class="mono">${n.ok ? esc(n.clean) : '–'}</td><td>${n.ok ? pill('Valid', 'ok') : pill(n.why, 'bad')}</td></tr>`; }).join('');
  const stats = prev && !prev.error ? `<div class="stat-row"><div class="stat"><small>Baris dibaca</small><b class="num">${fmtN(rows.length)}</b></div><div class="stat ok"><small>Siap masuk</small><b class="num">${fmtN(prev.added)}</b></div><div class="stat warn"><small>Duplikat</small><b class="num">${fmtN(prev.dupDB + prev.dupList)}</b></div><div class="stat bad"><small>Tidak valid</small><b class="num">${fmtN(prev.invalid)}</b></div></div>` : '';
  return `<div class="split"><section class="card col"><div class="card-h" style="margin:0"><h3>1. Tempel atau pilih berkas</h3></div>
    <div class="help">Satu kontak per baris, misalnya: <span class="mono">Budi Santoso, 0812-3456-7890</span>. Bisa juga CSV atau Excel dengan kolom Nama dan HP.</div>
    <textarea class="in mono" id="rawTxt" rows="8" data-input="waRaw" placeholder="Budi Santoso, 0812-3456-7890&#10;Siti Rahma 08519876543&#10;+62 877 1234 5678">${esc(st.raw)}</textarea>
    <div class="row wrap"><button class="btn ghost sm" data-act="waFile">${ic('upload', 16)} Pilih berkas CSV atau Excel</button>${st.raw ? `<button class="btn ghost sm" data-act="waClear">${ic('x', 16)} Kosongkan</button>` : ''}${st.fileName ? `<span class="help ell">${esc(st.fileName)}</span>` : ''}</div>
    <div class="hr" style="margin:4px 0"></div><div class="card-h" style="margin:0"><h3>2. Atur nilai bawaan</h3></div>
    <div class="form-grid">${field('Cabang bawaan', selectH('data-change="pg" data-pg="wa" data-k="d_cabang" data-nopage="1"', BRANCHES, st.d_cabang))}${field('Jenjang bawaan', selectH('data-change="pg" data-pg="wa" data-k="d_jenjang" data-nopage="1"', JENJANG, st.d_jenjang))}
    ${field('Sumber', `<input class="in" value="${esc(st.d_sumber)}" data-input="pg" data-pg="wa" data-k="d_sumber" data-nopage="1" maxlength="40">`)}${field('Status opt-in', selectH('data-change="pg" data-pg="wa" data-k="d_opt" data-nopage="1"', [['Belum', 'Belum opt-in'], ['Opt-In', 'Sudah Opt-In']], st.d_opt))}</div>
    <div class="help">Hanya kontak berstatus Opt-In yang bisa masuk antrean kirim. Isi kolom Cabang atau Jenjang di berkas bila ingin menimpa nilai bawaan.</div></section>
    <section class="col"><section class="card col"><div class="card-h" style="margin:0"><h3>3. Pratinjau hasil</h3></div>${rows.length ? `${prev && prev.error ? `<div class="err">${esc(prev.error)}</div>` : stats}
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nama</th><th>Asli</th><th>Format 628</th><th>Status</th></tr></thead><tbody>${sample}</tbody></table></div>${rows.length > 8 ? `<div class="help">Menampilkan 8 dari ${fmtN(rows.length)} baris.</div>` : ''}
      ${prev && prev.invalidRows && prev.invalidRows.length ? `<details><summary class="strong" style="cursor:pointer">Baris tidak valid (${prev.invalid})</summary><ul class="help" style="margin:6px 0 0;padding-left:18px">${prev.invalidRows.map(x => `<li>Baris ${x.baris}: ${esc(x.hp)} (${esc(x.alasan)})</li>`).join('')}</ul></details>` : ''}
      <button class="btn lg block gold" data-act="waCommit" ${prev && prev.added ? '' : 'disabled'}>${ic('check', 18)} Simpan ${prev && prev.added ? fmtN(prev.added) : 0} kontak</button>` : emptyHTML('Belum ada data', 'Tempel daftar di sebelah kiri. Hasil rapikan muncul di sini.', 'chat')}</section>
    <div class="note">Aturan: nomor diubah ke format 628…, duplikat dalam daftar dan terhadap database dibuang, nomor telepon rumah atau terlalu pendek ditolak.</div></section></div>`;
}
let _rawT = null;
INPUT.waRaw = el => { const st = pgs('wa'); st.raw = el.value; st.fileName = ''; clearTimeout(_rawT); _rawT = setTimeout(() => paint({ keep: true }), 500); };
ACT.waClear = () => { const st = pgs('wa'); st.raw = ''; st.fileName = ''; paint({ keep: true }); };
ACT.waFile = async () => {
  const [f] = await pickFile('.csv,.txt,.tsv,.xlsx,.xls'); if (!f) return; if (f.size > 5 * 1024 * 1024) return toast('Berkas terlalu besar (maks. 5 MB).', 'warn');
  try { const t = await readTable(f); const st = pgs('wa'); st.raw = tableToText(t); st.fileName = f.name + ' • ' + fmtN(t.length) + ' baris'; paint({ keep: true }); } catch (e) { toast(e.message, 'bad'); }
};
ACT.waCommit = async () => {
  const st = pgs('wa'); const rows = parseRaw(st.raw); const r = await call('wa.import.commit', { rows, defaults: waDefaults(st) }); if (!r) return;
  st.raw = ''; st.fileName = '';
  openSheet(`<h2>Impor selesai</h2><dl class="kv" style="margin-top:10px"><dt>Masuk</dt><dd>${fmtN(r.added)} kontak</dd><dt>Duplikat dibuang</dt><dd>${fmtN(r.dupDB + r.dupList)}</dd><dt>Tidak valid</dt><dd>${fmtN(r.invalid)}</dd></dl>${r.added ? '<div class="note">Kontak baru berstatus Baru. Ubah ke Opt-In di tab Kontak sebelum dimasukkan ke antrean.</div>' : ''}<div class="sheet-actions"><button class="btn ghost" data-act="closeSheet">Tutup</button><button class="btn" data-act="pgSet" data-pg="wa" data-k="tab" data-v="kontak" data-nopage="1">Lihat kontak</button></div>`);
  paint({ keep: true });
};

/* --- Kontak --- */
async function waKontak(st) {
  const r = await call('wa.contacts.list', { q: st.q, cabang: st.cabang, jenjang: st.jenjang, sumber: st.sumber, status: st.status, opt: st.opt, page: st.page, size: 30 }); if (!r) return errorView({ message: 'Kontak tidak bisa dimuat.' });
  const c = r.counts; const sel = new Set(st.sel); const allOn = r.rows.length && r.rows.every(x => sel.has(x.id));
  const chips = [['', 'Semua', c.total], ['Baru', 'Baru', c.baru], ['Antre', 'Antre', c.antre], ['Terkirim', 'Terkirim', c.terkirim], ['Gagal', 'Gagal', c.gagal]].map(x => `<button class="chip ${st.status === x[0] && !st.opt ? 'on' : ''}" data-act="pgSet" data-pg="wa" data-k="status" data-v="${x[0]}">${x[1]} <b class="num">${fmtN(x[2])}</b></button>`).join('') + `<button class="chip ${st.opt === 'Opt-In' ? 'on' : ''}" data-act="waOpt" data-v="Opt-In">Opt-In <b class="num">${fmtN(c.optin)}</b></button><button class="chip ${st.opt === 'Stop' ? 'on' : ''}" data-act="waOpt" data-v="Stop">Stop <b class="num">${fmtN(c.stop)}</b></button>`;
  const rowsH = r.rows.map(l => `<div class="li"><input type="checkbox" class="chk" data-change="waSel" data-id="${esc(l.id)}" ${sel.has(l.id) ? 'checked' : ''} aria-label="Pilih ${esc(l.nama)}"><span class="li-main"><span class="li-t ell" style="display:block;font-size:14.5px">${esc(l.nama)}</span><span class="li-s">${esc(fmtHP(l.hp_clean))} • ${esc(l.cabang)} • ${esc(l.jenjang)}<span class="hide-m"> • ${esc(l.sumber)}</span></span></span><span class="li-meta">${statusPill(l.opt_in === 'Stop' ? 'Stop' : l.status_wa)}${l.opt_in === 'Opt-In' && l.status_wa !== 'Baru' ? '' : pill(l.opt_in === 'Opt-In' ? 'Opt-In' : l.opt_in === 'Stop' ? 'Blacklist' : 'Belum opt-in', l.opt_in === 'Opt-In' ? 'ok' : l.opt_in === 'Stop' ? 'bad' : 'soft')}</span></div>`).join('');
  return `<div class="stat-row">${chips.split('</button>').slice(0, 0).join('')}</div><div class="chips" role="group" aria-label="Filter status">${chips}</div>
    <section class="card col"><div class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${field('Cari nama atau nomor', `<input class="in sm" id="waQ" type="search" value="${esc(st.q)}" data-input="pg" data-pg="wa" data-k="q" placeholder="Budi atau 0812…" autocomplete="off">`)}${field('Cabang', selectH('data-change="pg" data-pg="wa" data-k="cabang"', BRANCHES, st.cabang, 'Semua'))}${field('Jenjang', selectH('data-change="pg" data-pg="wa" data-k="jenjang"', JENJANG, st.jenjang, 'Semua'))}${field('Sumber', selectH('data-change="pg" data-pg="wa" data-k="sumber"', r.sumber, st.sumber, 'Semua'))}</div></section>
    ${sel.size ? `<div class="bulk"><b>${fmtN(sel.size)} dipilih</b><span class="sp"></span><button class="btn sm" data-act="waBulk" data-v="Opt-In">Set Opt-In</button><button class="btn ghost sm" data-act="waBulk" data-v="Belum">Belum opt-in</button><button class="btn ghost sm" data-act="waBulk" data-v="Stop" style="color:var(--bad-t)">Blacklist (Stop)</button><button class="btn ghost sm" data-act="waDel">${ic('trash', 16)} Hapus</button><button class="icon-btn sm" data-act="waSelClear" aria-label="Batal pilih">${ic('x', 16)}</button></div>` : ''}
    <div class="row"><label class="check"><input type="checkbox" class="chk" data-change="waSelAll" ${allOn ? 'checked' : ''}> Pilih semua di halaman ini</label><span class="sp"></span><span class="muted strong">${fmtN(r.total)} kontak</span></div>
    ${r.rows.length ? `<div class="list">${rowsH}</div>` : emptyHTML('Tidak ada kontak', 'Ubah filter atau tambahkan kontak lewat tab Olah.', 'search')}${pager(st, r.total, 30, 'wa')}`;
}
ACT.waOpt = el => { const st = pgs('wa'); st.opt = st.opt === el.dataset.v ? '' : el.dataset.v; st.status = ''; st.page = 1; paint({ keep: true }); };
CHANGE.waSel = el => { const st = pgs('wa'); const s = new Set(st.sel); el.checked ? s.add(el.dataset.id) : s.delete(el.dataset.id); st.sel = [...s]; paint({ keep: true }); };
CHANGE.waSelAll = async el => { const st = pgs('wa'); const r = await call('wa.contacts.list', { q: st.q, cabang: st.cabang, jenjang: st.jenjang, sumber: st.sumber, status: st.status, opt: st.opt, page: st.page, size: 30 }); if (!r) return; const s = new Set(st.sel); r.rows.forEach(x => el.checked ? s.add(x.id) : s.delete(x.id)); st.sel = [...s]; paint({ keep: true }); };
ACT.waSelClear = () => { pgs('wa').sel = []; paint({ keep: true }); };
ACT.waBulk = async el => {
  const st = pgs('wa'); const v = el.dataset.v; if (v === 'Stop' && !(await confirmBox('Blacklist ' + st.sel.length + ' kontak?', 'Kontak berstatus Stop tidak akan pernah masuk antrean atau daftar siaran, dan keluar dari antrean bila sedang ada di sana.', 'Blacklist', true))) return;
  const r = await call('wa.contacts.update', { ids: st.sel, set: { opt_in: v } }, null); if (r) { toast(`${r.updated} kontak diubah menjadi ${v === 'Stop' ? 'Stop (blacklist)' : v}.`, 'ok'); st.sel = []; paint({ keep: true }); }
};
ACT.waDel = async () => { const st = pgs('wa'); if (!(await confirmBox('Hapus ' + st.sel.length + ' kontak?', 'Kontak dihapus permanen dari database contoh ini.', 'Hapus', true))) return; const r = await call('wa.contacts.delete', { ids: st.sel }); if (r) { toast(r.deleted + ' kontak dihapus.', 'ok'); st.sel = []; paint({ keep: true }); } };

/* --- Antrean dan Daftar Siaran --- */
async function waAntrean(st) {
  const tr = await call('tpl.list'); const tpls = tr ? tr.rows.filter(t => t.kategori === 'WA') : [];
  if (!st.tpl && tpls.length) st.tpl = tpls[0].tpl_id; const tpl = tpls.find(t => t.tpl_id === st.tpl) || tpls[0];
  const extra = tpl ? tplVars(tpl.isi_template).filter(v => !['nama', 'cabang'].includes(v)) : [];
  const pool = await call('wa.contacts.list', { opt: 'Opt-In', status: 'Baru', cabang: st.qf_cabang, jenjang: st.qf_jenjang, sumber: st.qf_sumber, size: 1 });
  const exPool = await call('wa.contacts.list', { opt: 'Opt-In', cabang: st.ex_cabang, jenjang: st.ex_jenjang, sumber: st.ex_sumber, size: 1 });
  const q = await call('wa.queue.list', { cabang: st.qv_cabang });
  const srcs = (pool && pool.sumber) || [];
  const preview = tpl ? fillTpl(tpl.isi_template, Object.assign({ nama: 'Budi Santoso', cabang: st.qf_cabang || 'Jatiasih', tanggal: fmtDate(new Date(Date.now() + 3 * 86400000)), kampanye: st.kampanye || 'Kampanye' }, st.vars)) : '';
  return `<div class="split"><div class="col"><section class="card col"><div class="card-h" style="margin:0"><h3>Buat antrean tugas cabang</h3>${pill(fmtN(pool ? pool.total : 0) + ' siap diantre', pool && pool.total ? 'ok' : 'soft')}</div>
    <div class="help">Antrean dibagi otomatis ke STAFF sesuai cabang kontak. Hanya kontak Opt-In berstatus Baru yang masuk.</div>
    <div class="form-grid">${field('Template WA', selectH('data-change="pg" data-pg="wa" data-k="tpl" data-nopage="1"', tpls.map(t => [t.tpl_id, t.judul]), st.tpl), 'full')}
    ${field('Nama kampanye', `<input class="in" value="${esc(st.kampanye)}" data-input="pg" data-pg="wa" data-k="kampanye" data-nopage="1" maxlength="80" placeholder="Contoh: TKA Kelas 9 Gelombang 2" id="kamp">`, 'full')}
    ${field('Cabang', selectH('data-change="pg" data-pg="wa" data-k="qf_cabang" data-nopage="1"', BRANCHES, st.qf_cabang, 'Semua'))}${field('Jenjang', selectH('data-change="pg" data-pg="wa" data-k="qf_jenjang" data-nopage="1"', JENJANG, st.qf_jenjang, 'Semua'))}
    ${field('Sumber', selectH('data-change="pg" data-pg="wa" data-k="qf_sumber" data-nopage="1"', srcs, st.qf_sumber, 'Semua'))}${field('Jumlah (maks. 500)', `<input class="in" type="number" min="1" max="500" value="${esc(st.limit)}" data-input="pg" data-pg="wa" data-k="limit" data-nopage="1" id="lim">`)}
    ${extra.map(v => field(v === 'tanggal' ? 'tanggal (kosongkan = 3 hari lagi)' : v, `<input class="in" value="${esc(st.vars[v] || '')}" data-input="waVar" data-v="${esc(v)}" id="var_${esc(v)}" maxlength="80">`)).join('')}</div>
    <div class="lbl">Pratinjau pesan</div><div class="msg open">${esc(preview)}</div>
    <button class="btn gold block" data-act="waBuild" ${pool && pool.total ? '' : 'disabled'}>${ic('list', 18)} Buat antrean</button></section>
    <section class="card col"><div class="card-h" style="margin:0"><h3>Daftar Siaran (split ${esc(st.ex_size)})</h3>${pill(fmtN(exPool ? exPool.total : 0) + ' Opt-In', 'soft')}</div>
    <div class="help">Memecah kontak Opt-In menjadi berkas berisi maksimal ${esc(st.ex_size)} kontak untuk impor ke Google Kontak, lalu dipakai sebagai Daftar Siaran WhatsApp.</div>
    <div class="form-grid">${field('Cabang', selectH('data-change="pg" data-pg="wa" data-k="ex_cabang" data-nopage="1"', BRANCHES, st.ex_cabang, 'Semua'))}${field('Jenjang', selectH('data-change="pg" data-pg="wa" data-k="ex_jenjang" data-nopage="1"', JENJANG, st.ex_jenjang, 'Semua'))}
    ${field('Maks. per berkas', `<input class="in" type="number" min="10" max="250" value="${esc(st.ex_size)}" data-input="pg" data-pg="wa" data-k="ex_size" data-nopage="1" id="exs">`)}${field('Awalan nama kontak', `<input class="in" value="${esc(st.ex_nama)}" data-input="pg" data-pg="wa" data-k="ex_nama" data-nopage="1" maxlength="20" placeholder="Contoh: G88" id="exn">`)}</div>
    <label class="check"><input type="checkbox" data-change="pg" data-pg="wa" data-k="ex_skip" data-nopage="1" ${st.ex_skip ? 'checked' : ''}> Lewati yang sudah Terkirim</label><label class="check"><input type="checkbox" data-change="pg" data-pg="wa" data-k="ex_mark" data-nopage="1" ${st.ex_mark ? 'checked' : ''}> Catat ke log kampanye dan beri nomor batch</label>
    <button class="btn block" data-act="waExport" ${exPool && exPool.total ? '' : 'disabled'}>${ic('split', 18)} Siapkan berkas</button></section></div>
    <section class="col"><div class="sec-h"><h2>Antrean saat ini</h2>${selectH('data-change="pg" data-pg="wa" data-k="qv_cabang" data-nopage="1" aria-label="Filter cabang"', BRANCHES, st.qv_cabang, 'Semua cabang')}</div>
    ${q ? `<div class="stat-row"><div class="stat warn"><small>Menunggu</small><b class="num">${fmtN(q.pendingTotal)}</b></div><div class="stat ok"><small>Terkirim hari ini</small><b class="num">${fmtN(q.progress.done)}</b></div></div>
    ${q.items.length ? `<div class="list">${q.items.slice(0, 10).map(x => `<div class="li"><span class="li-ic t2">${ic('chat', 18)}</span><span class="li-main"><span class="li-t ell" style="display:block;font-size:14px">${esc(contactLabel(x))}</span><span class="li-s">${esc(x.cabang)} • ${esc(x.jenjang)} • ${esc(x.kampanye)}</span></span>${pill('Antre', 'warn')}</div>`).join('')}</div>${q.pendingTotal > 10 ? `<div class="help" style="text-align:center">Menampilkan 10 dari ${fmtN(q.pendingTotal)}. STAFF mengirim dari akunnya sendiri.</div>` : ''}` : emptyHTML('Antrean kosong', 'Buat antrean dari kontak Opt-In.', 'chat')}` : ''}</section></div>`;
}
INPUT.waVar = el => { pgs('wa').vars[el.dataset.v] = el.value; };
ACT.waBuild = async () => {
  const st = pgs('wa'); const tr = await call('tpl.list'); const tpl = tr && tr.rows.find(t => t.tpl_id === st.tpl); const vars = {}; if (tpl) tplVars(tpl.isi_template).forEach(v => { if (st.vars[v]) vars[v] = st.vars[v]; });
  const r = await call('wa.queue.build', { tpl_id: st.tpl, nama_kampanye: st.kampanye, filter: { cabang: st.qf_cabang, jenjang: st.qf_jenjang, sumber: st.qf_sumber }, limit: Number(st.limit) || 50, vars }); if (!r) return;
  toast(`${r.count} kontak masuk antrean (batch ${r.batch_id}).${r.tanpa_staf ? ' ' + r.tanpa_staf + ' belum punya STAFF cabang dan dipegang admin.' : ''}`, 'ok'); paint({ keep: true });
};
let WAEXP = null;
ACT.waExport = async () => {
  const st = pgs('wa'); const r = await call('wa.export.prepare', { filter: { cabang: st.ex_cabang, jenjang: st.ex_jenjang, sumber: st.ex_sumber }, size: Number(st.ex_size) || 250, skipSent: !!st.ex_skip, mark: !!st.ex_mark, nama_kampanye: '' }); if (!r) return;
  WAEXP = { data: r, prefix: st.ex_nama.trim() }; showExport();
};
function showExport() {
  const { data, prefix } = WAEXP;
  openSheet(`<h2>${fmtN(data.total)} kontak, ${data.batches.length} berkas</h2><p class="muted">Maksimal ${data.size} kontak per berkas. Impor tiap berkas ke Google Kontak, beri label, lalu buat Daftar Siaran di WhatsApp.</p>
    <div class="list" style="margin-top:12px">${data.batches.map(b => `<div class="li"><span class="li-ic t3">${ic('file', 20)}</span><span class="li-main"><span class="li-t">Berkas ${b.n}</span><br><span class="li-s">${b.count} kontak • ${esc(data.stamp)}-${pad(b.n)}</span></span><span class="li-act"><button class="btn sm" data-act="expCSV" data-n="${b.n}">${ic('download', 16)} CSV</button><button class="btn ghost sm" data-act="expVCF" data-n="${b.n}">vCard</button></span></div>`).join('')}</div>
    <div class="note">CSV memakai kolom Google Kontak (Name, Phone 1 - Value). Tombol vCard menyalin teks .vcf ke papan klip, karena tampilan ini tidak bisa menyimpan berkas berekstensi .vcf.</div><div class="sheet-actions"><button class="btn" data-act="closeSheet">Selesai</button></div>`, { wide: true });
}
const expBatch = n => WAEXP.data.batches.find(b => b.n === Number(n));
ACT.expCSV = el => { const b = expBatch(el.dataset.n), p = WAEXP.prefix; downloadCSV(`kontak-${WAEXP.data.stamp}-${pad(b.n)}.csv`, [['Name', 'Phone 1 - Type', 'Phone 1 - Value']].concat(b.rows.map(r => [(p ? p + ' ' : '') + r.nama, 'Mobile', '+' + r.hp_clean]))); };
ACT.expVCF = el => { const b = expBatch(el.dataset.n); copyText(toVCF(b.rows, WAEXP.prefix), 'Teks vCard berkas ' + b.n + ' disalin. Tempel ke berkas .vcf.'); };

/* --- Log --- */
async function waLog() {
  const r = await call('wa.logs.list'); if (!r) return errorView({ message: 'Log tidak bisa dimuat.' });
  if (!r.rows.length) return `<div class="card">${emptyHTML('Belum ada kampanye', 'Log muncul setelah antrean atau daftar siaran dibuat.', 'list')}</div>`;
  return `<div class="list">${r.rows.map(b => { const pct = b.jumlah_target ? Math.min(100, Math.round(b.terkirim / b.jumlah_target * 100)) : 0; return `<article class="card col" style="gap:8px"><div class="row"><span class="li-ic t5">${ic('mega', 20)}</span><div class="grow"><div class="li-t">${esc(b.nama_kampanye)}</div><div class="li-s">${fmtDate(b.tanggal)} • ${esc(b.segmen)}</div></div>${pill(b.jalur, 'soft')}</div>
    <div class="prog gold" role="progressbar" aria-valuenow="${pct}" aria-valuemax="100"><i style="width:${pct}%"></i></div><div class="row wrap"><span class="help">${fmtN(b.terkirim)} terkirim dari ${fmtN(b.jumlah_target)} target</span><span class="sp"></span><span class="help">Template: ${esc(b.template_dipakai || '–')} • Batch ${esc(b.batch_id || '–')}</span></div></article>`; }).join('')}</div>`;
}
