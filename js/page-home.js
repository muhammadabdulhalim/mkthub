'use strict';
/* ================= Beranda (ADMIN) ================= */
const greet = () => { const h = new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'; };
const clsBar = c => { const pct = Math.min(100, Math.round(c.terisi / c.kapasitas * 100)); return `<div class="prog ${c.state === 'Penuh' ? 'bad' : c.state === 'Hampir Penuh' ? 'gold' : ''}" role="progressbar" aria-valuenow="${c.terisi}" aria-valuemax="${c.kapasitas}" aria-label="Terisi ${c.terisi} dari ${c.kapasitas}"><i style="width:${pct}%"></i></div>`; };
const clsStatePill = c => c.state === 'Penuh' ? pill('Penuh', 'bad') : c.state === 'Hampir Penuh' ? pill('Hampir penuh', 'gold') : pill('Tersedia', 'ok');
function clsCard(c, tag = 'button') {
  const tone = c.state === 'Penuh' ? 'bad' : c.state === 'Hampir Penuh' ? 'gold' : '';
  const open = tag === 'button' ? ` data-act="openClass" data-id="${esc(c.class_id)}"` : '';
  return `<${tag} class="card cls ${tone}"${open} aria-label="Kelas ${esc(c.kode_kelas)}, terisi ${c.terisi} dari ${c.kapasitas}"><span class="li-ic ${tone === 'bad' ? 'bad' : tone === 'gold' ? 't2' : 't4'}">${ic('cap', 22)}</span>
    <div class="pk-m"><div class="cls-h"><b>${esc(c.kode_kelas)}</b><span>(${esc(c.hari)})</span><em class="num">${c.terisi}/${c.kapasitas}</em></div>
    ${clsBar(c)}<div class="row wrap"><span class="help">${esc(c.cabang)} • ${esc(c.jam)} • ${esc(c.ruangan)}</span><span class="sp"></span>${c.bentrok ? pill('Bentrok', 'bad') : ''}${clsStatePill(c)}</div></div></${tag}>`;
}
const pipeCls = s => ({ 'Ide': 'soft', 'Script': 'soft', 'Take': 'warn', 'Edit': 'warn', 'Siap Upload': 'ok', 'Published': 'ok' }[s] || '');

route('beranda', {
  title: () => 'Halo, ' + S.user.nama_lengkap.split(' ')[0], crumb: () => greet(), tall: true, roles: ['ADMIN'],
  after: () => {
    const row = $('#bnRow'), dots = $('#bnDots'); if (!row || !dots) return;
    if (row.scrollWidth <= row.clientWidth + 2) { dots.hidden = true; return; }
    const kids = [...row.children], dd = [...dots.children];
    row.addEventListener('scroll', () => { const w = (kids[0] ? kids[0].offsetWidth : 1) + 12; const i = Math.max(0, Math.min(dd.length - 1, Math.round(row.scrollLeft / w))); dd.forEach((x, k) => x.classList.toggle('on', k === i)); }, { passive: true });
  },
  render: async () => {
    const r = await api('home.summary'); if (!r.ok) throw new Error(r.error); const d = r.data;
    const total = d.antrean_wa + d.terkirim_hari_ini, pctLeft = total ? Math.round(d.antrean_wa / total * 100) : 0, pctSent = total ? 100 - pctLeft : 0;
    const seatPct = d.kursi_total ? Math.round(d.kursi_terisi / d.kursi_total * 100) : 0;
    const usedGB = d.drive_used_mb / 1024, pctD = Math.min(100, Math.round(usedGB / d.drive_total_gb * 100));
    const qt = `<section class="card qt"><div class="qt-h"><div class="grow"><div class="lbl">Antrean WA hari ini</div><div class="qt-sub">${fmtN(d.siswa_aktif)} siswa aktif • ${fmtN(d.kontak_total)} kontak</div></div><button class="qt-more" data-act="go" data-r="wa" data-tab="antrean">Detail ${ic('chev-r', 16)}</button></div>
      <div class="qt-b">${ring(pctLeft, fmtN(d.antrean_wa), 'tersisa', { label: `${d.antrean_wa} antrean tersisa dari ${total} pesan hari ini` })}<div class="qt-s">${qline('Terkirim hari ini', fmtN(d.terkirim_hari_ini), pctSent)}${qline('Kursi kelas', fmtN(d.kursi_terisi) + '/' + fmtN(d.kursi_total), seatPct, seatPct >= 90 ? 'gold' : '')}${qline('Drive', fmtGB(d.drive_used_mb), pctD, 'gold')}</div></div>
      <div class="qt-f"><button class="btn gold" data-act="go" data-r="wa" data-tab="antrean">${ic('send', 18)} Buka antrean</button><button class="btn ghost" data-act="go" data-r="wa" data-tab="olah">${ic('upload', 18)} Olah kontak</button></div></section>`;
    const tiles = ADMIN_NAV.filter(n => n[0] !== 'beranda').concat([['akun', 'Akun', 'user']]).map((n, i) => miTile(n[0], n[2], i)).join('');
    const bnArt = c => c.route === 'pipeline' ? 'pipeline' : c.route === 'event' ? 'event' : c.route === 'wa' ? 'wa' : c.level === 'bad' || /kelas/.test(c.text) && !/belum punya/.test(c.text) ? 'kelas' : 'siswa';
    const bn = d.check.slice(0, 5).map(c => `<button class="bn ${c.level === 'bad' ? 'bad' : ''}" data-act="go" data-r="${c.route}" ${c.arg ? `data-arg="${c.arg}"` : ''}><span class="bn-t"><b>${esc(c.text)}</b><small>${c.level === 'bad' ? 'Perlu tindakan' : 'Ketuk untuk cek'} ${ic('chev-r', 14)}</small></span>${artSVG(bnArt(c), 'bn-art')}</button>`);
    if (!d.check.length) bn.push(`<div class="bn"><span class="bn-t"><b>Semua beres</b><small>Tidak ada yang perlu dicek saat ini.</small></span>${artSVG('ok', 'bn-art')}</div>`);
    bn.push(`<button class="bn dark" data-act="go" data-r="laporan"><span class="bn-t"><b>Buat laporan 30 hari</b><small>Ringkasan siap kirim ke atasan ${ic('chev-r', 14)}</small></span>${artSVG('laporan', 'bn-art')}</button>`);
    bn.push(`<button class="bn" data-act="go" data-r="impor" data-arg="sync"><span class="bn-t"><b>Sync folder Drive</b><small>Catat file baru dari folder ${ic('chev-r', 14)}</small></span>${artSVG('impor', 'bn-art')}</button>`);
    const jadwal = d.jadwal.length ? `<div class="list">${d.jadwal.map(c => `<div class="li"><span class="li-ic t5">${ic('kanban', 20)}</span><span class="li-main"><span class="li-t ell" style="display:block;font-size:14px">${esc(c.judul)}</span><span class="li-s">${esc(c.cabang)} • ${fmtDate(c.tgl_tayang)}</span></span>${pill(c.status, pipeCls(c.status))}</div>`).join('')}</div>` : emptyHTML('Belum ada jadwal', '', 'calendar');
    const akt = d.aktivitas.length ? `<div class="list">${d.aktivitas.map(a => `<div class="li"><span class="li-ic t6">${ic('clock', 18)}</span><span class="li-main"><span class="li-t ell" style="display:block;font-size:13.5px">${esc(a.aksi)}</span><span class="li-s ell" style="display:block">${esc(a.username)} • ${esc(a.detail)}</span></span><span class="help">${esc(relTime(a.timestamp))}</span></div>`).join('')}</div>` : '';
    return `<div class="home-top">${qt}
      <section class="col bn-sec" style="gap:10px"><div class="sec-h"><h2>Perlu Dicek (Otomatis)</h2>${pill(d.check.length + ' catatan', d.check.length ? 'warn' : 'ok')}</div><div class="bn-row" id="bnRow">${bn.join('')}</div><div class="bn-dots" id="bnDots" aria-hidden="true">${bn.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div></section>
      <section class="card mg" aria-label="Menu">${tiles}</section></div>
      <div class="split"><div class="col">
        <section class="col"><div class="sec-h"><h2>Kelas hampir penuh</h2><button class="btn ghost sm" data-act="go" data-r="siswa" data-arg="kelas">Semua ${ic('chev-r', 16)}</button></div><div class="grid-a">${d.classes.map(c => clsCard(c)).join('')}</div></section>
        <section class="card"><div class="card-h"><h3>Jadwal konten terdekat</h3><button class="btn ghost sm" data-act="go" data-r="pipeline">Papan konten</button></div>${jadwal}</section></div>
      <div class="col">
        <section class="card col"><div class="row"><span class="li-ic t3">${ic('cloud', 22)}</span><div class="grow"><div class="strong">Penyimpanan Drive</div><div class="help">Sync terakhir: ${esc(relTime(d.last_sync))}</div></div>${pill('Simulasi', 'soft')}</div>
          <div><div class="row"><b class="num" style="font-size:26px">${fmtGB(d.drive_used_mb)}</b><span class="muted">dari ${d.drive_total_gb} GB</span></div><div class="prog gold" style="margin-top:8px" role="progressbar" aria-valuenow="${pctD}" aria-valuemax="100" aria-label="Penyimpanan terpakai ${pctD} persen"><i style="width:${pctD}%"></i></div></div>
          <button class="btn gold lg block" data-act="syncHome" id="syncBtn">${ic('refresh', 20)} SYNC FOLDER DRIVE (${d.drive_total_gb} GB)</button>
          <div class="help">Mencatat file baru berdasarkan file_id. Di versi contoh ini hasilnya simulasi, belum membaca Google Drive sungguhan.</div></section>
        <section class="card"><div class="card-h"><h3>Aktivitas terbaru</h3><button class="btn ghost sm" data-act="go" data-r="pengguna" data-tab="log">Log</button></div>${akt}</section></div></div>`;
  }
});
ACT.syncHome = async el => {
  el.disabled = true; el.innerHTML = `${ic('refresh', 20)} MENYINKRONKAN…`;
  const r = await call('drive.sync'); if (r) toast(r.added.length ? `${r.added.length} file baru dicatat (simulasi).` : 'Tidak ada file baru. Semuanya sudah terindeks.', 'ok'); paint({ keep: true });
};
ACT.openClass = el => { pgs('siswa').tab = 'kelas'; pgs('siswa').openId = el.dataset.id; goTo('siswa', { tab: 'kelas' }); };
