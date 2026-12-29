'use strict';
/* ================= Content Pipeline, Auto-Report 30 Hari, Event dan Kemitraan, Cek Silang ================= */
const PSTAT = ['Ide', 'Script', 'Take', 'Edit', 'Siap Upload', 'Published'];
const PLATFORMS = ['Instagram Reels', 'Instagram Feed', 'TikTok', 'YouTube Shorts', 'Facebook'];
const dayDiff = k => Math.round((new Date(k + 'T12:00:00') - new Date(todayKey() + 'T12:00:00')) / 86400000);
const dueLabel = (k, status) => { if (status === 'Published') return ''; const d = dayDiff(k); return d < 0 ? pill('Terlambat ' + (-d) + ' hari', 'bad') : d === 0 ? pill('Tayang hari ini', 'gold') : d === 1 ? pill('Besok', 'gold') : ''; };

/* ---------- Content Pipeline ---------- */
pgs('pipeline', { cabang: '', kampanye: '' });
let PIPE = [];
route('pipeline', {
  title: 'Content Pipeline', roles: ['ADMIN'], art: 'pipeline', intro: ['Dari ide sampai tayang', 'Pindahkan kartu konten antar tahap dan pantau jadwal tayang.'],
  bar: () => `<button class="btn sm gold" data-act="pipeNew">${ic('plus', 16)} Konten</button>`,
  render: async () => {
    const st = pgs('pipeline'); const r = await call('pipe.list'); if (!r) return errorView({ message: 'Papan konten tidak bisa dimuat.' }); PIPE = r.rows;
    const camps = uniq(r.rows.map(x => x.kampanye)).sort(); const rows = r.rows.filter(x => (!st.cabang || x.cabang === st.cabang) && (!st.kampanye || x.kampanye === st.kampanye));
    const filters = `<div class="row wrap">${selectH('data-change="pg" data-pg="pipeline" data-k="cabang" data-nopage="1" aria-label="Filter cabang"', BRANCHES, st.cabang, 'Semua cabang')}${selectH('data-change="pg" data-pg="pipeline" data-k="kampanye" data-nopage="1" aria-label="Filter kampanye"', camps, st.kampanye, 'Semua kampanye')}<span class="sp"></span><span class="muted strong">${rows.length} konten</span></div>`;
    const cols = PSTAT.map((s, i) => { const items = rows.filter(x => x.status === s).sort((a, b) => a.tgl_tayang < b.tgl_tayang ? -1 : 1); return `<section class="kcol" aria-label="${s}"><div class="kcol-h"><span class="dot ${s === 'Published' ? '' : 'gold'}"></span>${s}${pill(String(items.length), 'soft')}</div>${items.map(x => `<article class="kcard"><h4>${esc(x.judul)}</h4><div class="row wrap">${pill(x.cabang, 'soft')}${pill(x.kampanye, 'brand')}${dueLabel(x.tgl_tayang, x.status)}</div><div class="help">${esc(x.platform)} • ${fmtDate(x.tgl_tayang)}</div>
      <div class="row">${i > 0 ? `<button class="icon-btn sm" data-act="pipeMove" data-id="${esc(x.content_id)}" data-s="${PSTAT[i - 1]}" aria-label="Mundur ke ${PSTAT[i - 1]}">${ic('chev-l', 16)}</button>` : ''}<span class="sp"></span>${isHttps(x.drive_url) ? `<a class="icon-btn sm" href="${esc(x.drive_url)}" target="_blank" rel="noopener" aria-label="Buka folder Drive">${ic('link', 16)}</a>` : ''}<button class="icon-btn sm" data-act="pipeEdit" data-id="${esc(x.content_id)}" aria-label="Ubah ${esc(x.judul)}">${ic('pen', 16)}</button>${i < PSTAT.length - 1 ? `<button class="icon-btn sm" style="background:var(--brand);color:#fff" data-act="pipeMove" data-id="${esc(x.content_id)}" data-s="${PSTAT[i + 1]}" aria-label="Maju ke ${PSTAT[i + 1]}">${ic('chev-r', 16)}</button>` : ''}</div></article>`).join('') || '<div class="help" style="padding:6px 4px">Kosong</div>'}</section>`; }).join('');
    return `${filters}<div class="kan" role="region" aria-label="Papan konten" tabindex="0">${cols}</div>`;
  }
});
ACT.pipeMove = async el => { if (await call('pipe.move', { content_id: el.dataset.id, status: el.dataset.s }, 'Dipindah ke ' + el.dataset.s + '.')) paint({ keep: true }); };
function pipeForm(x) {
  x = x || { content_id: '', judul: '', cabang: BRANCHES[0], kampanye: 'SNPMB 2027', status: 'Ide', platform: PLATFORMS[0], tgl_tayang: todayKey(), drive_url: '' };
  openSheet(`<h2>${x.content_id ? 'Ubah konten' : 'Konten baru'}</h2><form class="col" data-submit="pipeSave" style="margin-top:10px"><input type="hidden" name="content_id" value="${esc(x.content_id)}">
    ${field('Judul konten', `<input class="in" name="judul" value="${esc(x.judul)}" maxlength="120" required autofocus>`)}
    <div class="form-grid">${field('Cabang', `<select class="in" name="cabang">${BRANCHES.map(b => opt(b, b, x.cabang)).join('')}</select>`)}${field('Kampanye', `<input class="in" name="kampanye" list="kampList" value="${esc(x.kampanye)}" maxlength="40"><datalist id="kampList">${uniq(['SNPMB 2027', 'TKA', 'Umum'].concat(PIPE.map(p => p.kampanye))).map(k => `<option value="${esc(k)}">`).join('')}</datalist>`)}
    ${field('Tahap', `<select class="in" name="status">${PSTAT.map(s => opt(s, s, x.status)).join('')}</select>`)}${field('Platform', `<select class="in" name="platform">${PLATFORMS.map(s => opt(s, s, x.platform)).join('')}</select>`)}
    ${field('Tanggal tayang', `<input class="in" type="date" name="tgl_tayang" value="${esc(x.tgl_tayang)}">`)}${field('Tautan folder Drive (https://)', `<input class="in" name="drive_url" value="${esc(x.drive_url)}" maxlength="500" placeholder="https://drive.google.com/…">`)}</div>
    <div class="err" id="pfErr" role="alert"></div><div class="sheet-actions">${x.content_id ? `<button class="btn ghost" type="button" data-act="pipeDel" data-id="${esc(x.content_id)}" style="color:var(--bad-t)">${ic('trash', 16)} Hapus</button><span class="sp"></span>` : ''}<button class="btn ghost" type="button" data-act="closeSheet">Batal</button><button class="btn" type="submit">Simpan</button></div></form>`);
}
ACT.pipeNew = () => pipeForm(); ACT.pipeEdit = el => pipeForm(PIPE.find(x => x.content_id === el.dataset.id));
SUBMIT.pipeSave = async f => { const r = await api('pipe.save', Object.fromEntries(new FormData(f).entries())); if (!r.ok) { $('#pfErr').textContent = r.error; return; } closeSheet(); toast('Konten disimpan.', 'ok'); paint({ keep: true }); };
ACT.pipeDel = async el => { if (!(await confirmBox('Hapus konten ini?', 'Kartu dihapus dari papan.', 'Hapus', true))) return; if (await call('pipe.delete', { content_id: el.dataset.id }, 'Konten dihapus.')) paint({ keep: true }); };

/* ---------- Auto-Report 30 Hari ---------- */
pgs('laporan', { periode: '', plain: false });
let INS = [];
const METRICS = [['views', 'Views'], ['viewers', 'Viewers'], ['interactions', 'Interactions'], ['followers', 'Followers']];
const deltaOf = (cur, prev, k) => prev ? pctDelta(cur[k], prev[k]) : null;
const deltaHTML = d => d == null ? '<span class="delta muted">–</span>' : `<span class="delta ${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'} ${fmtPct(d)}</span>`;
function waSummary(cur, prev) {
  const L = [`Laporan 30 Hari Gama'88 (${periodLabel(cur.periode)})`, ''];
  METRICS.forEach(([k, n]) => { const d = deltaOf(cur, prev, k); L.push(`${n}: ${fmtN(cur[k])}${d == null ? '' : ' (' + fmtPct(d) + ' dari periode lalu)'}`); });
  const tops = [cur.top_1, cur.top_2, cur.top_3].filter(Boolean); if (tops.length) { L.push('', 'Konten teratas:'); tops.forEach((t, i) => L.push(`${i + 1}. ${t}`)); }
  if (cur.catatan) L.push('', 'Catatan: ' + cur.catatan); return L.join('\n');
}
route('laporan', {
  title: 'Auto-Report 30 Hari', roles: ['ADMIN'], art: 'laporan', intro: ['Laporan 30 hari', 'Ringkasan satu halaman, huruf besar, ramah dibaca atasan.'],
  bar: () => `<button class="btn sm gold" data-act="insNew">${ic('plus', 16)} Data</button>`,
  render: async () => {
    const st = pgs('laporan'); const r = await call('insight.list'); if (!r) return errorView({ message: 'Data laporan tidak bisa dimuat.' }); INS = r.rows;
    if (!r.rows.length) return `<div class="card">${emptyHTML('Belum ada data periode', 'Isi angka Views, Viewers, Interactions, dan Followers dari Insights Instagram.', 'chart')}<div class="row" style="justify-content:center"><button class="btn gold" data-act="insNew">${ic('plus', 16)} Isi data periode</button></div></div>`;
    if (!st.periode || !r.rows.some(x => x.periode === st.periode)) st.periode = r.rows[r.rows.length - 1].periode;
    const i = r.rows.findIndex(x => x.periode === st.periode), cur = r.rows[i], prev = i > 0 ? r.rows[i - 1] : null; const tops = [cur.top_1, cur.top_2, cur.top_3].filter(Boolean);
    const maxV = Math.max(...r.rows.map(x => x.views));
    const trend = `<div class="bars">${r.rows.map(x => `<div class="bar-r"><span>${esc(periodLabel(x.periode).replace(/ 20(\d\d)/, " '$1"))}</span><div class="prog ${x.periode === cur.periode ? 'gold' : ''}"><i style="width:${Math.round(x.views / maxV * 100)}%"></i></div><b class="num">${fmtN(x.views / 1000)}k</b></div>`).join('')}</div>`;
    const rep = `<article class="rep ${st.plain ? 'plain' : ''}" id="repBox"><div><div class="${st.plain ? '' : 'muted strong'}" style="font-size:${st.plain ? 20 : 13}px">Laporan 30 hari terakhir</div><h2>${esc(periodLabel(cur.periode))}</h2><div class="${st.plain ? '' : 'muted'}">Gama'88 • ${esc(cfgVal('ig'))}</div></div>
      <div class="rep-k">${METRICS.map(([k, n]) => `<div><small>${n}</small><b class="num">${fmtN(cur[k])}</b>${deltaHTML(deltaOf(cur, prev, k))}</div>`).join('')}</div>
      <div><div class="strong" style="margin-bottom:6px">Konten teratas</div>${tops.length ? `<ol style="margin:0;padding-left:22px">${tops.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : '<div class="muted">Belum diisi.</div>'}</div>
      ${cur.catatan ? `<div><div class="strong" style="margin-bottom:4px">Catatan</div><div>${esc(cur.catatan)}</div></div>` : ''}
      <div class="${st.plain ? '' : 'help'}">${prev ? 'Perubahan dibandingkan ' + esc(periodLabel(prev.periode)) + '.' : 'Belum ada periode sebelumnya untuk dibandingkan.'}</div></article>`;
    return `<div class="row wrap">${selectH('data-change="pg" data-pg="laporan" data-k="periode" data-nopage="1" aria-label="Periode"', r.rows.slice().reverse().map(x => [x.periode, periodLabel(x.periode)]), st.periode)}<label class="check"><input type="checkbox" data-change="pg" data-pg="laporan" data-k="plain" data-nopage="1" ${st.plain ? 'checked' : ''}> Mode Ramah Atasan (cetak)</label></div>
      <div class="split">${rep}<div class="col"><section class="card col"><div class="card-h" style="margin:0"><h3>Bagikan</h3></div><button class="btn gold block" data-act="repPdf">${ic('download', 18)} Unduh PDF satu halaman</button><button class="btn block" data-act="repWA">${ic('copy', 18)} Salin ringkasan untuk WA</button><button class="btn ghost block" data-act="insEdit" data-p="${esc(cur.periode)}">${ic('pen', 18)} Ubah data periode ini</button><div class="help">PDF memakai tampilan putih polos dengan huruf besar, dan cocok dicetak. Tombol cetak peramban tidak tersedia di tampilan ini.</div></section>
      <section class="card col"><div class="card-h" style="margin:0"><h3>Views per periode</h3></div>${trend}</section></div></div>`;
  }
});
ACT.repWA = () => { const st = pgs('laporan'); const i = INS.findIndex(x => x.periode === st.periode); copyText(waSummary(INS[i], INS[i - 1]), 'Ringkasan WA disalin.'); };
ACT.repPdf = async el => {
  const st = pgs('laporan'); const i = INS.findIndex(x => x.periode === st.periode), cur = INS[i], prev = INS[i - 1];
  el.disabled = true; try {
    const J = await loadPDF(); const d = new J({ unit: 'pt', format: 'a4' }); const W = 595, M = 48; let y = 70;
    d.setTextColor(20, 83, 45); d.setFont('helvetica', 'bold'); d.setFontSize(14); d.text("Gama'88 • " + cfgVal('ig'), M, y); y += 34;
    d.setFontSize(30); d.text('Laporan 30 Hari', M, y); y += 30; d.setFontSize(20); d.text(periodLabel(cur.periode), M, y); y += 14; d.setDrawColor(202, 138, 4); d.setLineWidth(3); d.line(M, y, W - M, y); y += 40;
    METRICS.forEach(([k, n], n2) => { const x = M + (n2 % 2) * 250, yy = y + Math.floor(n2 / 2) * 100; d.setLineWidth(1.5); d.rect(x, yy - 22, 235, 84); d.setFont('helvetica', 'bold'); d.setFontSize(14); d.text(n, x + 12, yy); d.setFontSize(30); d.text(fmtN(cur[k]), x + 12, yy + 32); const dd = deltaOf(cur, prev, k); d.setFontSize(13); d.text(dd == null ? '-' : (dd >= 0 ? '+' : '-') + Math.abs(dd).toFixed(1).replace('.', ',') + '% dari periode lalu', x + 12, yy + 52); });
    y += 230; d.setFontSize(18); d.text('Konten teratas', M, y); y += 26; d.setFont('helvetica', 'normal'); d.setFontSize(16);
    [cur.top_1, cur.top_2, cur.top_3].filter(Boolean).forEach((t, n) => { d.splitTextToSize((n + 1) + '. ' + t, W - 2 * M).forEach(line => { d.text(line, M, y); y += 22; }); });
    if (cur.catatan) { y += 14; d.setFont('helvetica', 'bold'); d.setFontSize(18); d.text('Catatan', M, y); y += 26; d.setFont('helvetica', 'normal'); d.setFontSize(16); d.splitTextToSize(cur.catatan, W - 2 * M).forEach(line => { d.text(line, M, y); y += 22; }); }
    await saveFile(`laporan-30-hari-${cur.periode}.pdf`, d.output('blob'));
  } catch (e) { toast(e.message || 'PDF gagal dibuat.', 'bad'); }
  el.disabled = false;
};
function insForm(x) {
  const now = new Date(); x = x || { periode: now.getFullYear() + '-' + pad(now.getMonth() + 1), views: '', viewers: '', interactions: '', followers: '', top_1: '', top_2: '', top_3: '', catatan: '' };
  openSheet(`<h2>Data periode 30 hari</h2><p class="muted">Salin angka dari Insights Instagram. Periode yang sama akan ditimpa.</p><form class="col" data-submit="insSave" style="margin-top:10px">
    <div class="form-grid">${field('Bulan periode', `<input class="in" type="month" name="periode" value="${esc(x.periode)}" required>`, 'full')}${METRICS.map(([k, n]) => field(n, `<input class="in" type="number" min="0" inputmode="numeric" name="${k}" value="${esc(x[k])}" required>`)).join('')}</div>
    ${[1, 2, 3].map(n => field('Konten teratas ' + n, `<input class="in" name="top_${n}" value="${esc(x['top_' + n])}" maxlength="200">`)).join('')}${field('Catatan singkat', `<textarea class="in" name="catatan" rows="3" maxlength="200">${esc(x.catatan)}</textarea>`)}
    <div class="err" id="inErr" role="alert"></div><div class="sheet-actions">${INS.some(i => i.periode === x.periode) ? `<button class="btn ghost" type="button" data-act="insDel" data-p="${esc(x.periode)}" style="color:var(--bad-t)">${ic('trash', 16)} Hapus</button><span class="sp"></span>` : ''}<button class="btn ghost" type="button" data-act="closeSheet">Batal</button><button class="btn" type="submit">Simpan</button></div></form>`);
}
ACT.insNew = () => insForm(); ACT.insEdit = el => insForm(INS.find(x => x.periode === el.dataset.p));
SUBMIT.insSave = async f => { const p = Object.fromEntries(new FormData(f).entries()); const r = await api('insight.save', p); if (!r.ok) { $('#inErr').textContent = r.error; return; } pgs('laporan').periode = p.periode; closeSheet(); toast('Data periode disimpan.', 'ok'); paint({ keep: true }); };
ACT.insDel = async el => { if (!(await confirmBox('Hapus data periode ini?', periodLabel(el.dataset.p) + ' dihapus dari laporan.', 'Hapus', true))) return; if (await call('insight.delete', { periode: el.dataset.p }, 'Periode dihapus.')) paint({ keep: true }); };

/* ---------- Event dan Kemitraan ---------- */
pgs('event', { f: 'upcoming' });
let EVT = [];
const MOU = ['Draft', 'Dikirim', 'Ditandatangani', 'Selesai'], INV = ['Belum', 'Terkirim', 'Lunas'];
route('event', {
  title: 'Event dan Mitra', roles: ['ADMIN'], art: 'event', intro: ['Kegiatan dan mitra', 'Catat event sekolah mitra, status invoice, dan pintasan CBT.'],
  bar: () => `<button class="btn sm gold" data-act="evtNew">${ic('plus', 16)} Event</button>`,
  render: async () => {
    const st = pgs('event'); const r = await call('event.list'); if (!r) return errorView({ message: 'Event tidak bisa dimuat.' }); EVT = r.rows; const cbt = urlOf(cfgVal('cbt'));
    const rows = r.rows.filter(e => st.f === 'all' || (st.f === 'upcoming' ? dayDiff(e.tanggal) >= 0 : dayDiff(e.tanggal) < 0));
    const mouCls = s => s === 'Draft' ? 'soft' : s === 'Dikirim' ? 'warn' : 'ok', invCls = s => s === 'Belum' ? 'bad' : s === 'Terkirim' ? 'warn' : 'ok';
    return `<section class="card"><div class="row"><span class="li-ic t3">${ic('target', 20)}</span><div class="grow"><div class="li-t">Latihan CBT</div><div class="li-s">${esc(cfgVal('cbt'))}</div></div>${cbt ? `<a class="btn gold sm" href="${esc(cbt)}" target="_blank" rel="noopener">${ic('ext', 16)} Buka CBT</a>` : '<span class="help">Isi alamat CBT di Config</span>'}</div></section>
      <div class="row wrap"><div class="seg" role="tablist">${[['upcoming', 'Mendatang'], ['past', 'Sudah lewat'], ['all', 'Semua']].map(([k, n]) => `<button class="${st.f === k ? 'on' : ''}" data-act="pgSet" data-pg="event" data-k="f" data-v="${k}" data-nopage="1" role="tab">${n}</button>`).join('')}</div></div>
      ${rows.length ? `<div class="grid-a" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">${rows.map(e => { const d = dayDiff(e.tanggal); const warn = e.status_invoice === 'Belum' && d >= 0 && d <= 14; return `<article class="card col" style="gap:8px"><div class="row" style="align-items:flex-start"><div class="grow"><div class="li-t">${esc(e.mitra)}</div><div class="li-s" style="white-space:normal">${esc(e.kegiatan)}</div></div>${d >= 0 ? pill(d === 0 ? 'Hari ini' : d + ' hari lagi', d <= 7 ? 'gold' : 'soft') : ''}</div>
        <div class="help">${fmtDate(e.tanggal)}${e.pic ? ' • PIC: ' + esc(e.pic) : ''}</div><div class="row wrap">${pill('MoU: ' + e.status_mou, mouCls(e.status_mou))}${pill('Invoice: ' + e.status_invoice, invCls(e.status_invoice))}</div>${warn ? '<div class="note" style="padding:8px 12px">Kegiatan dalam 14 hari dan invoice belum dibuat.</div>' : ''}
        <div class="row">${isHttps(e.drive_url) ? `<a class="btn ghost sm" href="${esc(e.drive_url)}" target="_blank" rel="noopener">${ic('link', 16)} Folder Drive</a>` : '<span class="help">Belum ada tautan Drive</span>'}<span class="sp"></span><button class="icon-btn sm" data-act="evtEdit" data-id="${esc(e.event_id)}" aria-label="Ubah ${esc(e.kegiatan)}">${ic('pen', 16)}</button></div></article>`; }).join('')}</div>` : `<div class="card">${emptyHTML('Tidak ada event', 'Tambahkan kegiatan kemitraan dengan tombol di atas.', 'briefcase')}</div>`}`;
  }
});
function evtForm(e) {
  e = e || { event_id: '', mitra: '', kegiatan: '', tanggal: todayKey(), status_mou: 'Draft', status_invoice: 'Belum', pic: '', drive_url: '' };
  openSheet(`<h2>${e.event_id ? 'Ubah event' : 'Event baru'}</h2><form class="col" data-submit="evtSave" style="margin-top:10px"><input type="hidden" name="event_id" value="${esc(e.event_id)}">
    <div class="form-grid">${field('Mitra', `<input class="in" name="mitra" list="mitraList" value="${esc(e.mitra)}" maxlength="100" required autofocus><datalist id="mitraList">${uniq(['SMAN 3 Bekasi', 'SMAN 6 Bekasi', 'KKG'].concat(EVT.map(x => x.mitra))).map(m => `<option value="${esc(m)}">`).join('')}</datalist>`)}${field('Tanggal', `<input class="in" type="date" name="tanggal" value="${esc(e.tanggal)}">`)}
    ${field('Kegiatan', `<input class="in" name="kegiatan" value="${esc(e.kegiatan)}" maxlength="120" required>`, 'full')}${field('Status MoU', `<select class="in" name="status_mou">${MOU.map(s => opt(s, s, e.status_mou)).join('')}</select>`)}${field('Status invoice', `<select class="in" name="status_invoice">${INV.map(s => opt(s, s, e.status_invoice)).join('')}</select>`)}
    ${field('PIC mitra', `<input class="in" name="pic" value="${esc(e.pic)}" maxlength="100">`)}${field('Tautan Drive (https://)', `<input class="in" name="drive_url" value="${esc(e.drive_url)}" maxlength="500" placeholder="https://drive.google.com/…">`)}</div>
    <div class="err" id="evErr" role="alert"></div><div class="sheet-actions">${e.event_id ? `<button class="btn ghost" type="button" data-act="evtDel" data-id="${esc(e.event_id)}" style="color:var(--bad-t)">${ic('trash', 16)} Hapus</button><span class="sp"></span>` : ''}<button class="btn ghost" type="button" data-act="closeSheet">Batal</button><button class="btn" type="submit">Simpan</button></div></form>`);
}
ACT.evtNew = () => evtForm(); ACT.evtEdit = el => evtForm(EVT.find(x => x.event_id === el.dataset.id));
SUBMIT.evtSave = async f => { const r = await api('event.save', Object.fromEntries(new FormData(f).entries())); if (!r.ok) { $('#evErr').textContent = r.error; return; } closeSheet(); toast('Event disimpan.', 'ok'); paint({ keep: true }); };
ACT.evtDel = async el => { if (!(await confirmBox('Hapus event ini?', 'Catatan kemitraan dihapus.', 'Hapus', true))) return; if (await call('event.delete', { event_id: el.dataset.id }, 'Event dihapus.')) paint({ keep: true }); };

/* ---------- Cek Silang Data Siswa (sepenuhnya di peramban) ---------- */
pgs('cek', { a: '', b: '', la: 'Daftar A', lb: 'Daftar B', ran: false });
route('cek', {
  title: 'Cek Silang Data', roles: ['ADMIN'], art: 'cek', intro: ['Bandingkan dua daftar', 'Temukan nama yang sama, mirip, atau hanya ada di salah satu daftar.'],
  render: async () => {
    const st = pgs('cek'); const res = st.ran ? compareLists(st.a, st.b) : null;
    const box = (k, label) => `<section class="card col"><div class="card-h" style="margin:0"><h3>${label}</h3></div>${field('Nama daftar', `<input class="in sm" value="${esc(st['l' + k])}" data-input="pg" data-pg="cek" data-k="l${k}" data-nopage="1" id="cek_l${k}" maxlength="30">`)}<textarea class="in" rows="9" id="cek_${k}" data-input="cekTxt" data-k="${k}" placeholder="Satu nama per baris">${esc(st[k])}</textarea><div class="row"><button class="btn ghost sm" data-act="cekFile" data-k="${k}">${ic('upload', 16)} Dari CSV atau Excel</button><span class="sp"></span><span class="help">${st[k] ? st[k].split(/\r?\n/).filter(x => x.trim()).length + ' nama' : ''}</span></div></section>`;
    const list = (items, fn) => items.length ? `<ul style="margin:6px 0 0;padding-left:20px;display:grid;gap:3px">${items.map(fn).join('')}</ul>` : '<div class="help">Tidak ada.</div>';
    const out = res ? `<div class="stat-row"><div class="stat ok"><small>Sama</small><b class="num">${res.same.length}</b></div><div class="stat warn"><small>Mirip</small><b class="num">${res.near.length}</b></div><div class="stat bad"><small>Hanya ${esc(st.la)}</small><b class="num">${res.onlyA.length}</b></div><div class="stat bad"><small>Hanya ${esc(st.lb)}</small><b class="num">${res.onlyB.length}</b></div></div>
      <div class="grid-a" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))"><section class="card"><div class="card-h"><h3>Mirip (cek manual)</h3>${pill(String(res.near.length), 'warn')}</div>${list(res.near, n => `<li>${esc(n.a)} <span class="muted">≈</span> ${esc(n.b)} <span class="help">${Math.round(n.score * 100)}%</span></li>`)}</section>
      <section class="card"><div class="card-h"><h3>Hanya di ${esc(st.la)}</h3><button class="btn ghost sm" data-act="copy" data-t="${esc(res.onlyA.join('\n'))}" ${res.onlyA.length ? '' : 'disabled'}>Salin</button></div>${list(res.onlyA, n => `<li>${esc(n)}</li>`)}</section>
      <section class="card"><div class="card-h"><h3>Hanya di ${esc(st.lb)}</h3><button class="btn ghost sm" data-act="copy" data-t="${esc(res.onlyB.join('\n'))}" ${res.onlyB.length ? '' : 'disabled'}>Salin</button></div>${list(res.onlyB, n => `<li>${esc(n)}</li>`)}</section>
      <section class="card"><div class="card-h"><h3>Nama ganda</h3>${pill(String(res.dupA.length + res.dupB.length), 'soft')}</div>${list(res.dupA.map(d => ['A', d]).concat(res.dupB.map(d => ['B', d])), ([w, d]) => `<li>${esc(d.join(' / '))} <span class="help">(${w === 'A' ? esc(st.la) : esc(st.lb)})</span></li>`)}</section></div>` : '';
    return `<div class="note">Bandingkan dua daftar nama, misalnya absen kelas dan daftar pembayaran. Pemrosesan terjadi di peramban Anda dan tidak disimpan. Nama dengan urutan atau ejaan berbeda tetap dianggap mirip.</div><div class="split even">${box('a', 'Daftar A')}${box('b', 'Daftar B')}</div>
      <div class="row"><button class="btn gold" data-act="cekRun" ${st.a.trim() && st.b.trim() ? '' : 'disabled'}>${ic('compare', 18)} Bandingkan</button>${st.ran ? `<button class="btn ghost" data-act="cekReset">Ulangi</button>` : ''}</div>${out}`;
  }
});
INPUT.cekTxt = el => { const st = pgs('cek'); st[el.dataset.k] = el.value; st.ran = false; const b = $('[data-act=cekRun]'); if (b) b.disabled = !(st.a.trim() && st.b.trim()); };
ACT.cekRun = () => { pgs('cek').ran = true; paint({ keep: true }); };
ACT.cekReset = () => { Object.assign(pgs('cek'), { a: '', b: '', ran: false }); paint({ keep: true }); };
ACT.cekFile = async el => {
  const [f] = await pickFile('.csv,.txt,.xlsx,.xls'); if (!f) return; try { const t = await readTable(f); const head = (t[0] || []).map(x => String(x)); const hasHead = head.some(h => /nama|name/i.test(h)); const col = hasHead ? Math.max(0, head.findIndex(h => /nama|name/i.test(h))) : 0;
    const st = pgs('cek'); st[el.dataset.k] = t.slice(hasHead ? 1 : 0).map(r => r[col]).filter(Boolean).join('\n'); st.ran = false; paint({ keep: true }); } catch (e) { toast(e.message, 'bad'); }
};
