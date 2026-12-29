'use strict';
/* ================= Pengguna, Log Audit, Config (ADMIN) ================= */
pgs('pengguna', { tab: 'pengguna', q: '', aksi: '', all: false });
let USERS = [];
const genPw = () => { const set = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const a = new Uint32Array(12); (self.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => a[i] = Math.floor(Math.random() * 4e9)); return [...a].map(x => set[x % set.length]).join(''); };
route('pengguna', {
  title: 'Pengguna dan Log', roles: ['ADMIN'], art: 'pengguna', intro: ['Akun dan jejak aktivitas', 'Kelola pengguna, reset password, dan baca log audit.'],
  bar: () => pgs('pengguna').tab === 'pengguna' ? `<button class="btn sm gold" data-act="usrNew">${ic('plus', 16)} Pengguna</button>` : '',
  render: async () => {
    const st = pgs('pengguna'); const head = `<div class="row wrap"><div class="seg" role="tablist">${[['pengguna', 'Pengguna'], ['log', 'Log aktivitas']].map(t => `<button class="${st.tab === t[0] ? 'on' : ''}" data-act="pgSet" data-pg="pengguna" data-k="tab" data-v="${t[0]}" data-nopage="1" role="tab">${t[1]}</button>`).join('')}</div></div>`;
    if (st.tab === 'log') return head + await logView(st);
    const r = await call('users.list'); if (!r) return errorView({ message: 'Pengguna tidak bisa dimuat.' }); USERS = r.rows;
    return head + `<div class="note">Tidak ada pendaftaran publik. Hanya ADMIN yang membuat akun. Cabut sesi memaksa pengguna masuk ulang. Nonaktifkan akun untuk menutup akses tanpa menghapus riwayatnya.</div><div class="grid-a" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">${r.rows.map(u => `<article class="card col" style="gap:10px;${u.is_active ? '' : 'opacity:.75'}"><div class="row"><span class="avatar sm">${esc(initials(u.nama_lengkap))}</span><div class="grow"><div class="li-t ell">${esc(u.nama_lengkap)}</div><div class="li-s">@${esc(u.username)}${u.user_id === S.user.user_id ? ' • Anda' : ''}</div></div>${pill(u.role, u.role === 'ADMIN' ? 'gold' : 'brand')}</div>
      <div class="row wrap">${pill(u.role === 'ADMIN' ? 'Semua cabang' : u.cabang_akses.split(',').join(' • '), 'soft')}${u.is_active ? pill('Aktif', 'ok') : pill('Nonaktif', 'bad')}${pill(u.sesi_aktif + ' sesi', 'soft')}</div>
      <div class="row wrap"><button class="btn ghost sm" data-act="usrEdit" data-id="${esc(u.user_id)}">${ic('pen', 16)} Ubah</button><button class="btn ghost sm" data-act="usrPw" data-id="${esc(u.user_id)}">${ic('key', 16)} Reset password</button><button class="btn ghost sm" data-act="usrRevoke" data-id="${esc(u.user_id)}" ${u.sesi_aktif ? '' : 'disabled'}>Cabut sesi</button>${u.user_id === S.user.user_id ? '' : `<button class="btn ghost sm" data-act="usrToggle" data-id="${esc(u.user_id)}" style="${u.is_active ? 'color:var(--bad-t)' : ''}">${u.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button>`}</div></article>`).join('')}</div>`;
  }
});
function cabBoxes(u) { const cur = u.role === 'ADMIN' ? [] : String(u.cabang_akses || '').split(',').map(x => x.trim()); return BRANCHES.map(b => `<label class="check"><input type="checkbox" name="cab" value="${esc(b)}" ${cur.includes(b) ? 'checked' : ''}> ${esc(b)}</label>`).join(''); }
function usrForm(u) {
  const isNew = !u; u = u || { user_id: '', username: '', nama_lengkap: '', role: 'STAFF', cabang_akses: '' }; const pw = isNew ? genPw() : '';
  openSheet(`<h2>${isNew ? 'Pengguna baru' : 'Ubah pengguna'}</h2><form class="col" data-submit="usrSave" style="margin-top:10px"><input type="hidden" name="user_id" value="${esc(u.user_id)}">
    <div class="form-grid">${field('Nama lengkap', `<input class="in" name="nama_lengkap" value="${esc(u.nama_lengkap)}" maxlength="80" required autofocus>`)}${field('Username', `<input class="in" name="username" value="${esc(u.username)}" maxlength="24" autocapitalize="none" spellcheck="false" ${isNew ? 'required' : 'readonly'} placeholder="staff_cabang">`)}
    ${field('Peran', `<select class="in" name="role" data-change="usrRole" ${u.user_id === S.user.user_id ? 'disabled' : ''}>${opt('STAFF', 'STAFF (tugas cabang)', u.role)}${opt('ADMIN', 'ADMIN (semua akses)', u.role)}</select>`)}${isNew ? field('Password awal', `<div class="row"><input class="in mono" name="password" value="${esc(pw)}" minlength="8" required><button class="btn ghost sm" type="button" data-act="pwGen">Acak</button></div>`) : ''}</div>
    <div id="cabBox"${u.role === 'ADMIN' ? ' hidden' : ''}><div class="lbl" style="margin-bottom:4px">Cabang yang boleh diakses</div><div class="row wrap">${cabBoxes(u)}</div></div>${u.user_id === S.user.user_id ? `<input type="hidden" name="role" value="ADMIN">` : ''}
    ${isNew ? '<div class="note">Catat password awal ini dan berikan ke pengguna lewat jalur aman. Password tidak bisa dilihat lagi setelah disimpan.</div>' : ''}<div class="err" id="usErr" role="alert"></div><div class="sheet-actions"><button class="btn ghost" type="button" data-act="closeSheet">Batal</button><button class="btn" type="submit">Simpan</button></div></form>`);
}
CHANGE.usrRole = el => { const b = $('#cabBox'); if (b) b.hidden = el.value === 'ADMIN'; };
ACT.pwGen = () => { const i = $('[name=password]'); if (i) i.value = genPw(); };
ACT.usrNew = () => usrForm(); ACT.usrEdit = el => usrForm(USERS.find(x => x.user_id === el.dataset.id));
SUBMIT.usrSave = async f => {
  const fd = new FormData(f); const p = { user_id: fd.get('user_id'), nama_lengkap: fd.get('nama_lengkap'), username: fd.get('username'), role: fd.get('role'), password: fd.get('password') || '', cabang_akses: fd.getAll('cab').join(',') };
  const r = await api('users.save', p); if (!r.ok) { $('#usErr').textContent = r.error; return; } closeSheet(); toast(p.user_id ? 'Pengguna diperbarui.' : 'Pengguna dibuat.', 'ok'); paint({ keep: true });
};
ACT.usrPw = el => { const u = USERS.find(x => x.user_id === el.dataset.id); openSheet(`<h2>Reset password</h2><p class="muted">Untuk ${esc(u.nama_lengkap)} (@${esc(u.username)}). Semua sesi aktifnya akan diakhiri.</p><form class="col" data-submit="usrPwSave" style="margin-top:10px"><input type="hidden" name="user_id" value="${esc(u.user_id)}">${field('Password baru (min. 8 karakter)', `<div class="row"><input class="in mono" name="password" value="${esc(genPw())}" minlength="8" required><button class="btn ghost sm" type="button" data-act="pwGen">Acak</button></div>`)}<div class="err" id="rpErr" role="alert"></div><div class="sheet-actions"><button class="btn ghost" type="button" data-act="closeSheet">Batal</button><button class="btn" type="submit">Simpan</button></div></form>`); };
SUBMIT.usrPwSave = async f => { const r = await api('users.resetPw', { user_id: f.user_id.value, password: f.password.value }); if (!r.ok) { $('#rpErr').textContent = r.error; return; } closeSheet(); toast('Password diganti. Berikan ke pengguna lewat jalur aman.', 'ok'); paint({ keep: true }); };
ACT.usrToggle = async el => { const u = USERS.find(x => x.user_id === el.dataset.id); if (u.is_active && !(await confirmBox('Nonaktifkan ' + u.nama_lengkap + '?', 'Akun tidak bisa masuk dan semua sesinya diakhiri. Riwayat aktivitasnya tetap ada.', 'Nonaktifkan', true))) return; if (await call('users.toggle', { user_id: u.user_id }, u.is_active ? 'Akun dinonaktifkan.' : 'Akun diaktifkan.')) paint({ keep: true }); };
ACT.usrRevoke = async el => { const r = await call('users.revoke', { user_id: el.dataset.id }); if (r) { toast(r.revoked + ' sesi dicabut.', 'ok'); paint({ keep: true }); } };

async function logView(st) {
  const r = await call('audit.list', { q: st.q, aksi: st.aksi, all: st.all }); if (!r) return errorView({ message: 'Log tidak bisa dimuat.' });
  const kind = a => /ditolak|gagal|diblokir|cabut/.test(a) ? 'bad' : /login|logout/.test(a) ? 'soft' : /hapus|reset|nonaktif/.test(a) ? 'warn' : 'ok';
  return `<section class="card col"><div class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">${field('Cari', `<input class="in sm" id="logQ" type="search" value="${esc(st.q)}" data-input="pg" data-pg="pengguna" data-k="q" placeholder="Pengguna, aksi, detail" autocomplete="off">`)}${field('Jenis aksi', selectH('data-change="pg" data-pg="pengguna" data-k="aksi" data-nopage="1"', r.aksi, st.aksi, 'Semua'))}</div><label class="check"><input type="checkbox" data-change="pg" data-pg="pengguna" data-k="all" data-nopage="1" ${st.all ? 'checked' : ''}> Tampilkan juga catatan kirim WA satuan</label></section>
    <div class="row"><span class="muted strong">${fmtN(r.total)} catatan</span><span class="help">(200 terbaru ditampilkan)</span></div>${r.rows.length ? `<div class="list">${r.rows.map(a => `<div class="li"><span class="li-main"><span class="li-t" style="font-size:14px;white-space:normal">${esc(a.detail || '–')}</span><br><span class="li-s">${esc(a.username)} • ${fmtDT(a.timestamp)}</span></span>${pill(a.aksi, kind(a.aksi))}</div>`).join('')}</div>` : `<div class="card">${emptyHTML('Tidak ada catatan', '', 'list')}</div>`}`;
}

/* ---------- Config ---------- */
route('config', {
  title: 'Config', roles: ['ADMIN'], art: 'config', intro: ['Atur aturan kerja', 'Kontak CS, batas berkas siaran, target harian, dan akses STAFF.'],
  render: async () => {
    const r = await call('config.get'); if (!r) return errorView({ message: 'Config tidak bisa dimuat.' }); S.cfg = r; const k = r;
    const lk = await call('public.look'); if (lk) S.look = lk; const posters = (S.look && S.look.posters) || [], fit = (S.look && S.look.fit) || 'contain';
    return `<div class="split even"><div class="col"><form class="card col" data-submit="cfgSave"><div class="card-h" style="margin:0"><h3>Kontak dan CTA</h3></div><div class="form-grid">${field('WhatsApp CS', `<input class="in" name="wa_cs" value="${esc(k.wa_cs)}" maxlength="30" inputmode="tel">`)}${field('Instagram', `<input class="in" name="ig" value="${esc(k.ig)}" maxlength="40">`)}${field('Situs web', `<input class="in" name="web" value="${esc(k.web)}" maxlength="60">`)}${field('Situs latihan CBT', `<input class="in" name="cbt" value="${esc(k.cbt)}" maxlength="60">`)}</div>
      <div class="card-h" style="margin:8px 0 0"><h3>Aturan kerja</h3></div><div class="form-grid">${field('Maks. kontak per berkas siaran', `<input class="in" type="number" name="batch_max" min="10" max="256" value="${esc(k.batch_max)}">`)}${field('Target kirim harian per STAFF', `<input class="in" type="number" name="target_harian" min="1" max="500" value="${esc(k.target_harian)}">`)}${field('Lama sesi login (8 sampai 12 jam)', `<input class="in" type="number" name="sesi_jam" min="8" max="12" value="${esc(k.sesi_jam)}">`)}</div>
      <label class="check"><input type="checkbox" name="staff_lihat_jadwal" ${k.staff_lihat_jadwal ? 'checked' : ''}> STAFF boleh melihat jadwal kelas (tanpa HP dan tanpa ekspor)</label><div class="err" id="cfErr" role="alert"></div><button class="btn" type="submit">Simpan pengaturan</button></form></div>
    <div class="col"><section class="card col"><div class="card-h" style="margin:0"><h3>Tampilan login</h3></div>
      <div class="help" style="font-size:13px;line-height:1.5">Poster tampil di layar login (HP dan desktop) dan berputar otomatis bila lebih dari satu. Unggah sampai ${LOOK_MAX} poster JPG atau PNG, disarankan rasio 4:5 atau 1:1. Gambar otomatis dikecilkan agar muat di penyimpanan peramban.</div>
      <div class="pst-grid">${posters.map((p, i) => `<figure class="pst-t"><div class="pst-img" style="--src:url('${esc(p.src)}')" role="img" aria-label="Poster ${i + 1}"></div><figcaption><button type="button" class="icon-btn sm" data-act="lookMove" data-i="${i}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="Geser poster ${i + 1} ke kiri">${ic('chev-l', 14)}</button><button type="button" class="icon-btn sm" data-act="lookMove" data-i="${i}" data-d="1" ${i === posters.length - 1 ? 'disabled' : ''} aria-label="Geser poster ${i + 1} ke kanan">${ic('chev-r', 14)}</button><button type="button" class="icon-btn sm" data-act="lookDel" data-i="${i}" aria-label="Hapus poster ${i + 1}">${ic('trash', 14)}</button></figcaption></figure>`).join('')}${posters.length < LOOK_MAX ? `<button type="button" class="pst-add" data-act="lookAdd">${ic('plus', 22)}<span>${posters.length ? 'Tambah poster' : 'Unggah poster'}</span></button>` : ''}</div>
      ${posters.length ? `<div class="form-grid">${field('Cara poster ditampilkan', `<select class="in" id="lookFit" data-change="lookFit"><option value="contain"${fit === 'contain' ? ' selected' : ''}>Utuh: seluruh poster terlihat</option><option value="cover"${fit === 'cover' ? ' selected' : ''}>Penuh: mengisi bingkai, tepi bisa terpotong</option></select>`)}</div><button type="button" class="btn ghost block" data-act="lookReset">${ic('refresh', 18)} Pakai ilustrasi bawaan</button>` : `<div class="help">Belum ada poster. Layar login memakai ilustrasi bawaan.</div>`}</section>
      <section class="card col"><div class="card-h" style="margin:0"><h3>Backup data</h3></div><div class="help">Data contoh tersimpan di peramban ini saja. Unduh backup berkala dan simpan di Drive folder 03_Data_Import_Backup.</div><button class="btn gold block" data-act="bkExport">${ic('download', 18)} Unduh backup JSON</button><button class="btn ghost block" data-act="bkRestore">${ic('upload', 18)} Pulihkan dari backup</button></section>
      <section class="card col"><div class="card-h" style="margin:0"><h3>Tentang versi contoh</h3></div><div class="help" style="font-size:13.5px;line-height:1.55">Aplikasi ini berjalan penuh di peramban: login, peran ADMIN dan STAFF, dan seluruh aturan akses dijalankan oleh lapisan server contoh sebelum data disentuh. Google Apps Script, Google Sheets, dan Google Drive belum tersambung, sehingga data tidak dipakai bersama di banyak perangkat. Semua data di sini fiktif.</div>
      <button class="btn ghost block" data-act="dbReset" style="color:var(--bad-t)">${ic('refresh', 18)} Kembalikan data contoh</button></section></div></div>`;
  }
});
SUBMIT.cfgSave = async f => { const p = Object.fromEntries(new FormData(f).entries()); p.staff_lihat_jadwal = f.staff_lihat_jadwal.checked; const r = await api('config.set', p); if (!r.ok) { $('#cfErr').textContent = r.error; return; } S.cfg = r.data; toast('Pengaturan disimpan.', 'ok'); paint({ keep: true }); };
/* ---------- poster login ---------- */
async function fileToJpeg(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('decode')); i.src = url; });
    const w0 = img.naturalWidth, h0 = img.naturalHeight; if (!w0 || !h0) throw new Error('kosong');
    for (const maxSide of [1200, 1000, 800]) {
      const sc = Math.min(1, maxSide / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * sc)), h = Math.max(1, Math.round(h0 * sc));
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
      for (const q of [.84, .74, .64, .54]) { const d = c.toDataURL('image/jpeg', q); if (d.startsWith('data:image/jpeg') && d.length <= 480000) return d; }
    }
    throw new Error('besar');
  } finally { URL.revokeObjectURL(url); }
}
async function lookSave(patch, msg) {
  const r = await api('look.set', patch); if (!r.ok) { toast(r.error, 'bad'); return false; }
  S.look = r.data; if (!flushDB()) toast('Penyimpanan peramban penuh. Poster hanya bertahan selama tab ini terbuka.', 'warn'); else if (msg) toast(msg, 'ok');
  paint({ keep: true }); return true;
}
const lookCur = () => ((S.look && S.look.posters) || []).map(p => ({ id: p.id, src: p.src }));
ACT.lookAdd = async () => {
  const files = await pickFile('image/*', true); if (!files.length) return;
  const cur = lookCur(), room = LOOK_MAX - cur.length; if (room <= 0) return toast('Sudah ' + LOOK_MAX + ' poster. Hapus satu dulu.', 'warn');
  if (files.length > room) toast('Hanya ' + room + ' poster lagi yang muat. Sisanya diabaikan.', 'warn');
  const add = [];
  for (const f of files.slice(0, room)) {
    if (!/^image\//.test(f.type) && !/\.(jpe?g|png|webp|gif)$/i.test(f.name)) { toast(f.name + ' bukan gambar.', 'warn'); continue; }
    if (f.size > 25 * 1024 * 1024) { toast(f.name + ' terlalu besar (maks. 25 MB).', 'warn'); continue; }
    try { add.push({ src: await fileToJpeg(f) }); } catch (e) { toast(f.name + ' tidak bisa dibaca. Gunakan JPG atau PNG.', 'warn'); }
  }
  if (add.length) { S.lg.pi = 0; await lookSave({ posters: cur.concat(add) }, add.length + ' poster ditambahkan.'); }
};
ACT.lookMove = async el => { const cur = lookCur(), i = Number(el.dataset.i), j = i + Number(el.dataset.d); if (j < 0 || j >= cur.length) return; [cur[i], cur[j]] = [cur[j], cur[i]]; S.lg.pi = 0; await lookSave({ posters: cur }); };
ACT.lookDel = async el => { const cur = lookCur(), i = Number(el.dataset.i); if (!(await confirmBox('Hapus poster ' + (i + 1) + '?', 'Poster ini tidak lagi tampil di layar login.', 'Hapus', true))) return; cur.splice(i, 1); S.lg.pi = 0; await lookSave({ posters: cur }, 'Poster dihapus.'); };
ACT.lookReset = async () => { if (!(await confirmBox('Pakai ilustrasi bawaan?', 'Semua poster dihapus dari layar login.', 'Hapus semua', true))) return; S.lg.pi = 0; await lookSave({ posters: [] }, 'Layar login kembali memakai ilustrasi bawaan.'); };
CHANGE.lookFit = async el => { await lookSave({ fit: el.value }, 'Tampilan poster disimpan.'); };
ACT.bkExport = async () => { const r = await call('backup.export'); if (!r) return; const d = new Date(); await saveFile(`gama88-hub-backup-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}.json`, r.json); };
ACT.bkRestore = async () => {
  const [f] = await pickFile('.json,application/json'); if (!f) return; if (f.size > 20 * 1024 * 1024) return toast('Berkas terlalu besar.', 'warn');
  if (!(await confirmBox('Pulihkan dari ' + f.name + '?', 'Seluruh data sekarang diganti dengan isi backup. Tindakan ini tidak bisa dibatalkan.', 'Pulihkan', true))) return;
  const r = await call('backup.restore', { json: await readText(f) }); if (r) { toast('Data dipulihkan.', 'ok'); await bootSession(false); }
};
ACT.dbReset = async () => { if (!(await confirmBox('Kembalikan data contoh?', 'Semua perubahan di peramban ini hilang dan data awal dibuat ulang. Akun Anda tetap masuk.', 'Kembalikan', true))) return; if (await call('db.reset', {}, 'Data contoh dikembalikan.')) { S.pg = {}; paint({ top: true }); } };
