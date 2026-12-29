'use strict';
/* ================= Brand Kit dan Asset Vault ================= */
pgs('aset', { cat: '' });
const ASSET_CATS = ['Logo', 'Warna', 'Font', 'Poster', 'Template', 'Dokumen'];
const CAT_ICON = { Logo: 'star', Warna: 'palette', Font: 'type', Poster: 'image', Template: 'file', Dokumen: 'archive' };
const isHttps = v => /^https:\/\//i.test(String(v || ''));
function genSVG(a) {
  if (a.gen === 'logo') return logoSVG('#facc15', '#14532d');
  if (a.gen === 'logo-dark') return logoSVG('#14532d', '#facc15');
  if (/^poster:/.test(a.gen || '')) { const [, kind, title, sub] = a.gen.split(':'); return posterSVG(kind, title, sub); }
  return '';
}
function assetThumb(a) {
  const svg = genSVG(a);
  if (svg) { const poster = /^poster/.test(a.gen); return `<img class="${poster ? 'poster' : ''}" alt="Pratinjau ${esc(a.nama_aset)}" src="${svgURI(svg)}" style="${poster ? '' : 'width:100%;aspect-ratio:1;object-fit:contain;border-radius:16px;background:var(--mint);padding:18px'}">`; }
  if (a.kategori === 'Warna' && /^#[0-9a-f]{6}$/i.test(a.nilai_atau_url)) return `<div class="swatch" style="background:${esc(a.nilai_atau_url)}" role="img" aria-label="Warna ${esc(a.nilai_atau_url)}"></div>`;
  if (a.kategori === 'Font') return `<div class="swatch" style="display:grid;place-items:center;background:var(--mint);box-shadow:none;font-family:${a.nama_aset.startsWith('Nunito') ? 'Nunito,' : ''}'Arial Rounded MT Bold',Arial,sans-serif;font-weight:800;font-size:32px">Aa Bb 123</div>`;
  return `<div class="swatch" style="display:grid;place-items:center;background:var(--mint);box-shadow:none;color:var(--ink2)">${ic(CAT_ICON[a.kategori] || 'file', 30)}</div>`;
}
function assetCard(a) {
  const hasGen = !!genSVG(a); const link = isHttps(a.nilai_atau_url) ? a.nilai_atau_url : '';
  let acts = '';
  if (hasGen) acts += `<button class="btn sm" data-act="assetPng" data-id="${esc(a.asset_id)}">${ic('download', 16)} PNG</button><button class="btn ghost sm" data-act="assetSvg" data-id="${esc(a.asset_id)}">SVG</button>`;
  if (a.kategori === 'Warna') acts += `<button class="btn sm" data-act="copy" data-t="${esc(a.nilai_atau_url)}">${ic('copy', 16)} Salin ${esc(a.nilai_atau_url)}</button>`;
  if (a.kategori === 'Font') acts += `<button class="btn ghost sm" data-act="copy" data-t="${esc(a.nama_aset.replace(/\s*\(.*\)$/, ''))}">${ic('copy', 16)} Salin nama</button>`;
  if (link) acts += `<a class="btn ghost sm" href="${esc(link)}" target="_blank" rel="noopener">${ic('ext', 16)} Buka tautan</a>`;
  const note = !hasGen && a.kategori !== 'Warna' && !link ? (a.file_id ? 'Tercatat di indeks Drive (simulasi)' : (a.nilai_atau_url && a.kategori === 'Font' ? a.nilai_atau_url : 'Belum ada tautan')) : '';
  return `<article class="card col" style="gap:10px">${assetThumb(a)}<div><div class="li-t" style="font-size:14.5px">${esc(a.nama_aset)}</div><div class="row wrap" style="margin-top:4px">${pill(a.kategori, 'soft')}${isAdmin() ? (a.visibility === 'ADMIN' ? pill('Hanya ADMIN', 'gold') : pill('Terlihat STAFF', 'ok')) : ''}</div></div>${note ? `<div class="help">${esc(note)}</div>` : ''}
    <div class="row wrap">${acts}${isAdmin() ? `<span class="sp"></span><button class="icon-btn sm" data-act="assetEdit" data-id="${esc(a.asset_id)}" aria-label="Ubah ${esc(a.nama_aset)}">${ic('pen', 16)}</button>` : ''}</div></article>`;
}
let ASSETS = [];
route('aset', {
  title: () => isAdmin() ? 'Aset dan Brand Kit' : 'Aset', roles: ['ADMIN', 'STAFF'], art: 'aset', intro: ['Brand kit selalu siap', 'Logo, warna, poster 4:5, dan template di satu tempat.'],
  bar: () => isAdmin() ? `<button class="btn sm gold" data-act="assetNew">${ic('plus', 16)} Aset</button>` : '',
  render: async () => {
    const st = pgs('aset'); const r = await call('asset.list'); if (!r) return errorView({ message: 'Aset tidak bisa dimuat.' }); ASSETS = r.rows;
    const rows = r.rows.filter(a => !st.cat || a.kategori === st.cat); const cats = ASSET_CATS.filter(c => r.rows.some(a => a.kategori === c));
    const chips = `<div class="chips" role="group" aria-label="Kategori"><button class="chip ${!st.cat ? 'on' : ''}" data-act="pgSet" data-pg="aset" data-k="cat" data-v="">Semua <b class="num">${r.rows.length}</b></button>${cats.map(c => `<button class="chip ${st.cat === c ? 'on' : ''}" data-act="pgSet" data-pg="aset" data-k="cat" data-v="${c}">${ic(CAT_ICON[c], 15)} ${c} <b class="num">${r.rows.filter(a => a.kategori === c).length}</b></button>`).join('')}</div>`;
    return `${chips}${isAdmin() ? '' : '<div class="note">Anda melihat aset yang dibuka untuk STAFF. Aset lain hanya tampil untuk ADMIN.</div>'}${rows.length ? `<div class="grid-a" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr))">${rows.map(assetCard).join('')}</div>` : `<div class="card">${emptyHTML('Belum ada aset', isAdmin() ? 'Tambahkan aset lewat tombol di atas atau Pusat Impor.' : 'Admin belum membuka aset untuk STAFF.', 'palette')}</div>`}
      ${isAdmin() ? '<div class="note">Logo dan poster di sini dibuat langsung di aplikasi dan bisa diunduh sebagai PNG atau SVG. Aset berupa dokumen mencatat tautan Google Drive yang Anda isi sendiri.</div>' : ''}`;
  }
});
const assetById = id => ASSETS.find(a => a.asset_id === id);
ACT.assetPng = async el => {
  const a = assetById(el.dataset.id); const svg = genSVG(a); if (!svg) return; const poster = /^poster/.test(a.gen);
  try { const blob = await svgToPng(svg, poster ? 1080 : 1024, poster ? 1350 : 1024); await saveFile(a.nama_aset.replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, '-') + '.png', blob); } catch (e) { toast(e.message, 'bad'); }
};
ACT.assetSvg = async el => { const a = assetById(el.dataset.id); const svg = genSVG(a); if (svg) await saveFile(a.nama_aset.replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, '-') + '.svg', svg); };
function assetForm(a) {
  a = a || { asset_id: '', nama_aset: '', kategori: 'Dokumen', visibility: 'ADMIN', nilai_atau_url: '' };
  openSheet(`<h2>${a.asset_id ? 'Ubah aset' : 'Tambah aset'}</h2><form class="col" data-submit="assetSave" style="margin-top:10px"><input type="hidden" name="asset_id" value="${esc(a.asset_id)}">
    ${field('Nama aset', `<input class="in" name="nama_aset" value="${esc(a.nama_aset)}" maxlength="100" required autofocus>`)}
    <div class="form-grid">${field('Kategori', `<select class="in" name="kategori">${ASSET_CATS.map(c => opt(c, c, a.kategori)).join('')}</select>`)}${field('Siapa yang boleh melihat', `<select class="in" name="visibility">${opt('STAFF', 'ADMIN dan STAFF', a.visibility)}${opt('ADMIN', 'Hanya ADMIN', a.visibility)}</select>`)}</div>
    ${field('Tautan Drive (https://) atau kode warna #RRGGBB', `<input class="in" name="nilai_atau_url" value="${esc(a.nilai_atau_url)}" maxlength="500" placeholder="https://drive.google.com/…">`)}
    <div class="err" id="asErr" role="alert"></div>
    <div class="sheet-actions">${a.asset_id ? `<button class="btn ghost danger-t" type="button" data-act="assetDel" data-id="${esc(a.asset_id)}" style="color:var(--bad-t)">${ic('trash', 16)} Hapus</button><span class="sp"></span>` : ''}<button class="btn ghost" type="button" data-act="closeSheet">Batal</button><button class="btn" type="submit">Simpan</button></div></form>`);
}
ACT.assetNew = () => assetForm(); ACT.assetEdit = el => assetForm(assetById(el.dataset.id));
SUBMIT.assetSave = async f => {
  const p = Object.fromEntries(new FormData(f).entries()); const r = await api('asset.save', p); if (!r.ok) { $('#asErr').textContent = r.error; return; }
  closeSheet(); toast('Aset disimpan.', 'ok'); paint({ keep: true });
};
ACT.assetDel = async el => { if (!(await confirmBox('Hapus aset ini?', 'Aset dihapus dari katalog. Berkas di Drive tidak ikut terhapus.', 'Hapus', true))) return; if (await call('asset.delete', { asset_id: el.dataset.id }, 'Aset dihapus.')) paint({ keep: true }); };
