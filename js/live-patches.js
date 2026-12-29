'use strict';
/* =====================================================================================
 * MKTHUB — Live GitHub Pages Patches
 * Dimuat SETELAH page-*.js dan SEBELUM main.js.
 * Menangani:
 * 1. Unduhan berkas nyata di browser (CSV, VCF, PDF, PNG, SVG, JSON backup) tanpa claude.use().
 * 2. Menghapus kotak akun contoh (demo credentials) di layar masuk.
 * 3. Mengunggah file Dropzone < 10 MB langsung ke Google Drive via base64.
 * 4. Menghilangkan label "Simulasi" pada kartu Drive.
 * ===================================================================================== */

/* 1. Unduhan berkas nyata di browser (menggantikan saveFile di ui.js) */
async function saveFile(filename, data) {
  try {
    const blob = data instanceof Blob
      ? data
      : new Blob([typeof data === 'string' ? data : JSON.stringify(data)], {
          type: /\.csv$/i.test(filename) ? 'text/csv;charset=utf-8'
            : /\.vcf$/i.test(filename) ? 'text/vcard;charset=utf-8'
            : /\.svg$/i.test(filename) ? 'image/svg+xml;charset=utf-8'
            : /\.json$/i.test(filename) ? 'application/json;charset=utf-8'
            : /\.pdf$/i.test(filename) ? 'application/pdf'
            : 'application/octet-stream'
        });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
    toast('Mengunduh: ' + filename, 'ok');
    return true;
  } catch (e) {
    toast('Gagal mengunduh berkas: ' + ((e && e.message) || 'tidak diketahui'), 'bad');
    return false;
  }
}

/* Unduh berkas .vcf nyata di tab WA Hub */
if (typeof ACT === 'object') {
  ACT.expVCF = el => {
    const b = expBatch(el.dataset.n);
    if (!b) return;
    saveFile('kontak-' + WAEXP.data.stamp + '-' + pad(b.n) + '.vcf', toVCF(b.rows, WAEXP.prefix));
  };
}

/* 2. Form login bersih tanpa akun contoh / password default (menggantikan loginFormHTML di login.js) */
function loginFormHTML(sheet) {
  return `<form class="${sheet ? 'col' : 'card login-card'}" data-submit="login" autocomplete="on" novalidate>
  ${sheet
    ? `<div class="row"><div class="grow"><h2>Masuk dengan akun tim</h2><p class="muted">${S.lg.next ? 'Setelah masuk, Anda langsung ke ' + esc((LG_SHORTS.find(x => x[0] === S.lg.next) || [0, 'halaman pilihan'])[1]) + '.' : 'Gunakan username dan password dari ADMIN.'}</p></div><button type="button" class="icon-btn sm" data-act="closeSheet" aria-label="Tutup">${ic('x', 16)}</button></div>`
    : `<div class="login-brand"><span class="logo-m mk">${mkMark()}</span><h1>MKTHUB</h1><p>Masuk dengan akun tim</p></div>`}
  ${field('Username', `<input class="in" id="lgUser" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="Masukkan username" required>`)}
  ${field('Password', `<div class="pw"><input class="in" id="lgPass" name="password" type="password" autocomplete="current-password" placeholder="••••••••" required><button type="button" data-act="pwToggle" aria-label="Tampilkan password">${ic('eye', 20)}</button></div>`)}
  <div class="err" id="lgErr" role="alert"></div>
  <button class="btn lg block" type="submit" id="lgBtn">MASUK</button>
  <div class="login-note">Tanpa tombol daftar publik. Akun dibuat oleh ADMIN.</div></form>`;
}

/* 3. Upload Dropzone nyata ke Google Drive (< 10 MB) + hapus keterangan simulasi */
const readDataURL = f => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result));
  r.onerror = () => rej(new Error('Berkas tidak bisa dibaca'));
  r.readAsDataURL(f);
});

async function impFiles(files) {
  if (!files || !files.length) return;
  const st = pgs('impor');
  const done = [];
  let table = null;
  for (const f of files.slice(0, 10)) {
    const mb = f.size / 1048576;
    const rt = await call('drive.route', { name: f.name, size_mb: mb });
    if (!rt) return;
    if (!rt.ok) { done.push({ name: f.name, ok: false, why: rt.why }); continue; }
    if (rt.kind === 'tabel') {
      if (table) { done.push({ name: f.name, ok: false, why: 'Impor satu tabel per kali. Ulangi untuk berkas ini.' }); continue; }
      try {
        const t = await readTable(f);
        if (t.length < 2) { done.push({ name: f.name, ok: false, why: 'Berkas kosong atau hanya berisi judul.' }); continue; }
        table = { table: t, name: f.name, size: mb };
      } catch (e) { done.push({ name: f.name, ok: false, why: e.message }); }
      continue;
    }
    try {
      const b64 = await readDataURL(f);
      const u = await call('drive.upload', { name: f.name, size_mb: mb, mime_type: f.type || '', data_base64: b64 });
      done.push(u ? { name: f.name, ok: true, folder: u.folder } : { name: f.name, ok: false, why: 'Gagal mengunggah ke Google Drive.' });
    } catch (e) {
      done.push({ name: f.name, ok: false, why: (e && e.message) || 'Gagal membaca berkas.' });
    }
  }
  if (table) { IMP = table; st.map = {}; st.hasHeader = true; st.map = guessMap(st.target, impHead()); }
  if (done.length) {
    openSheet(`<h2>Hasil pemeriksaan berkas</h2><div class="list" style="margin-top:10px">${done.map(d => `<div class="li"><span class="li-ic ${d.ok ? 't2' : 'bad'}">${ic(d.ok ? 'check-c' : 'alert', 18)}</span><span class="li-main"><span class="li-t ell" style="display:block;font-size:14px">${esc(d.name)}</span><span class="li-s" style="white-space:normal">${d.ok ? 'Diunggah ke ' + esc(d.folder) : esc(d.why)}</span></span></div>`).join('')}</div><div class="sheet-actions"><button class="btn" data-act="closeSheet">Mengerti</button></div>`);
  } else {
    toast(table ? 'Tabel terbaca. Cocokkan kolom di bawah.' : 'Tidak ada berkas diproses.', table ? 'ok' : 'warn');
  }
  paint({ keep: true });
}

/* 4. Kartu Drive tanpa label "Simulasi" */
function driveCard(ds) {
  const used = ds.folders.reduce((s, f) => s + f.used_mb, 0);
  const pct = Math.min(100, Math.round(used / 1024 / Math.max(1, ds.total_gb) * 100));
  return `<section class="card col"><div class="card-h" style="margin:0"><h3>Folder Drive (${ds.total_gb} GB)</h3>${pill('Terhubung', 'ok')}</div>
  <div><div class="row"><b class="num" style="font-size:24px">${fmtGB(used)}</b><span class="muted">terpakai</span></div><div class="prog gold" style="margin-top:6px"><i style="width:${pct}%"></i></div></div>
  <div class="list">${ds.folders.map(f => { const fp = used ? Math.min(100, Math.round(f.used_mb / used * 100)) : 0; return `<div class="li" style="align-items:flex-start"><span class="li-ic t3">${ic('folder', 18)}</span><span class="li-main"><span class="li-t" style="font-size:13.5px">${esc(f.key)}</span><br><span class="li-s">${esc(f.isi)}</span><div class="prog" style="margin-top:6px;height:7px"><i style="width:${fp}%"></i></div><span class="li-s">${esc(f.jalur)} • ${esc(f.akses)}</span></span><b class="num" style="font-size:13px;white-space:nowrap">${fmtGB(f.used_mb)}</b></div>`; }).join('')}</div>
  <button class="btn gold lg block" data-act="impSync">${ic('refresh', 20)} INCREMENTAL SYNC</button>
  <div class="help">Sync terakhir ${esc(relTime(ds.last_sync))}. Memindai berkas baru di 6 folder Google Drive berdasarkan file_id.</div></section>`;
}
