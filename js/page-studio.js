'use strict';
/* ================= Studio Caption, Prompt, CTA, Cek Ejaan ================= */
pgs('studio', { tab: 'Caption', text: '' });
const cfgVal = k => (S.cfg && S.cfg[k]) || '';
const urlOf = host => { const h = String(host || '').trim(); if (!h) return ''; const u = /^https?:\/\//i.test(h) ? h.replace(/^http:\/\//i, 'https://') : 'https://' + h; return /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(u) ? u : ''; };
function ctaBlocks() {
  const wa = cfgVal('wa_cs'), ig = cfgVal('ig'), web = cfgVal('web'), cbt = cfgVal('cbt'); const ph = normPhone(wa);
  return [
    ['Lengkap', `Info dan pendaftaran:\nInstagram ${ig}\nWeb ${web}\nLatihan CBT ${cbt}\nWhatsApp ${wa}`],
    ['Singkat', `Info dan daftar: WhatsApp ${wa} • ${ig}`],
    ['Ajakan CBT', `Coba latihan CBT gratis di ${cbt}`],
    ['Tautan WhatsApp', ph.ok ? `https://wa.me/${ph.clean}` : `WhatsApp ${wa}`]
  ];
}
let TPL = null;   /* template yang sedang dipakai di sheet */
const tplText = () => {
  const v = Object.assign({}, TPL.vars); let out = fillTpl(TPL.t.isi_template, v);
  if (TPL.cta && TPL.t.kategori === 'Caption') out += '\n\n' + ctaBlocks()[0][1];
  return out;
};
const tplLeft = () => tplVars(TPL.t.isi_template).filter(k => !TPL.vars[k]);
function tplSheet(t) {
  TPL = { t, vars: { cabang: BRANCHES[0], kampanye: 'SNPMB 2027' }, cta: t.kategori === 'Caption' };
  const vars = tplVars(t.isi_template);
  openSheet(`<h2>${esc(t.judul)}</h2><p class="muted">${esc(t.kategori)}${t.kategori === 'Prompt' ? ' • rasio 4:5' : ''}</p>
    ${vars.length ? `<div class="form-grid" style="margin-top:10px">${vars.map(v => field(v, `<input class="in" data-input="tplVar" data-v="${esc(v)}" value="${esc(TPL.vars[v] || '')}" maxlength="120" ${v === 'tips' ? 'placeholder="Satu kalimat tips"' : ''}>`)).join('')}</div>` : ''}
    ${t.kategori === 'Caption' ? `<label class="check"><input type="checkbox" data-change="tplCta" checked> Tambahkan blok CTA (IG, web, CBT, WhatsApp)</label>` : ''}
    <div class="lbl" style="margin-top:8px">Hasil</div><div class="msg open" id="tplPrev" style="max-height:38vh;overflow:auto">${esc(tplText())}</div><div class="help" id="tplLeft"></div>
    <div class="sheet-actions"><button class="btn ghost" data-act="closeSheet">Tutup</button><button class="btn ghost" data-act="tplCheck">Cek ejaan</button><button class="btn gold" data-act="tplCopy">${ic('copy', 16)} Salin</button></div>`, { wide: true });
  tplRefresh();
}
function tplRefresh() { const p = $('#tplPrev'); if (!p) return; p.textContent = tplText(); const l = tplLeft(); const h = $('#tplLeft'); if (h) h.textContent = l.length ? 'Masih kosong: ' + l.join(', ') : ''; }
INPUT.tplVar = el => { TPL.vars[el.dataset.v] = el.value.trim(); tplRefresh(); };
CHANGE.tplCta = el => { TPL.cta = el.checked; tplRefresh(); };
ACT.tplCopy = () => { const l = tplLeft(); copyText(tplText(), l.length ? 'Tersalin, tapi masih ada kolom kosong: ' + l.join(', ') : 'Teks tersalin.'); };
ACT.tplCheck = () => { const st = pgs('studio'); st.text = tplText(); st.tab = 'Cek Ejaan'; closeSheet(); paint({ top: true }); };
ACT.tplUse = el => { const t = STUDIO.find(x => x.tpl_id === el.dataset.id); if (t) tplSheet(t); };

function tplEditForm(t) {
  t = t || { tpl_id: '', kategori: pgs('studio').tab === 'Prompt' ? 'Prompt' : 'Caption', judul: '', isi_template: '' };
  openSheet(`<h2>${t.tpl_id ? 'Ubah template' : 'Template baru'}</h2><form class="col" data-submit="tplSave" style="margin-top:10px"><input type="hidden" name="tpl_id" value="${esc(t.tpl_id)}">
    <div class="form-grid">${field('Kategori', `<select class="in" name="kategori">${['Caption', 'Prompt', 'WA'].map(c => opt(c, c === 'WA' ? 'WA (pesan)' : c, t.kategori)).join('')}</select>`)}${field('Judul', `<input class="in" name="judul" value="${esc(t.judul)}" maxlength="80" required>`)}</div>
    ${field('Isi template (pakai {{nama}}, {{cabang}}, dan variabel lain)', `<textarea class="in" name="isi_template" rows="7" maxlength="2000" required data-input="tplDraft">${esc(t.isi_template)}</textarea>`)}
    <div class="row wrap" id="tplVarsDraft"></div><div class="err" id="tsErr" role="alert"></div>
    <div class="sheet-actions">${t.tpl_id ? `<button class="btn ghost" type="button" data-act="tplDel" data-id="${esc(t.tpl_id)}" style="color:var(--bad-t)">${ic('trash', 16)} Hapus</button><span class="sp"></span>` : ''}<button class="btn ghost" type="button" data-act="closeSheet">Batal</button><button class="btn" type="submit">Simpan</button></div></form>`, { wide: true });
  INPUT.tplDraft($('[name=isi_template]'));
}
INPUT.tplDraft = el => { const v = tplVars(el.value); const box = $('#tplVarsDraft'); if (box) box.innerHTML = v.length ? '<span class="help">Variabel:</span>' + v.map(x => pill(x, 'soft')).join('') : '<span class="help">Belum ada variabel.</span>'; };
ACT.tplNew = () => tplEditForm(); ACT.tplEdit = el => tplEditForm(STUDIO.find(x => x.tpl_id === el.dataset.id));
SUBMIT.tplSave = async f => { const r = await api('tpl.save', Object.fromEntries(new FormData(f).entries())); if (!r.ok) { $('#tsErr').textContent = r.error; return; } closeSheet(); toast('Template disimpan.', 'ok'); paint({ keep: true }); };
ACT.tplDel = async el => { if (!(await confirmBox('Hapus template ini?', 'Template dihapus dari Studio.', 'Hapus', true))) return; if (await call('tpl.delete', { tpl_id: el.dataset.id }, 'Template dihapus.')) paint({ keep: true }); };

let STUDIO = [];
route('studio', {
  title: 'Studio Caption', roles: ['ADMIN', 'STAFF'], art: 'studio', intro: ['Caption tanpa pusing', 'Template caption, prompt, dan cek ejaan baku dalam satu layar.'],
  bar: () => isAdmin() && ['Caption', 'Prompt'].includes(pgs('studio').tab) ? `<button class="btn sm gold" data-act="tplNew">${ic('plus', 16)} Template</button>` : '',
  render: async () => {
    const st = pgs('studio'); const r = await call('tpl.list'); if (!r) return errorView({ message: 'Template tidak bisa dimuat.' }); STUDIO = r.rows;
    const tabs = ['Caption', 'Prompt', 'CTA', 'Cek Ejaan']; if (!tabs.includes(st.tab)) st.tab = 'Caption';
    const head = `<div class="row wrap"><div class="seg" role="tablist">${tabs.map(t => `<button class="${st.tab === t ? 'on' : ''}" data-act="pgSet" data-pg="studio" data-k="tab" data-v="${t}" data-nopage="1" role="tab">${t}</button>`).join('')}</div></div>`;
    let body = '';
    if (st.tab === 'Caption' || st.tab === 'Prompt') {
      const rows = r.rows.filter(t => t.kategori === st.tab);
      body = (st.tab === 'Prompt' ? '<div class="note">Prompt untuk pembuat gambar, semuanya berasio 4:5 dan memakai palet hijau zamrud dan kuning emas, tanpa warna biru.</div>' : '') + (rows.length ? `<div class="grid-a" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">${rows.map(t => `<article class="card col" style="gap:10px"><div class="li-t">${esc(t.judul)}</div><div class="msg">${esc(t.isi_template)}</div><div class="row wrap">${tplVars(t.isi_template).map(v => pill(v, 'soft')).join('')}</div><div class="row"><button class="btn sm grow" data-act="tplUse" data-id="${esc(t.tpl_id)}">${ic('pen', 16)} Pakai template</button>${isAdmin() ? `<button class="icon-btn sm" data-act="tplEdit" data-id="${esc(t.tpl_id)}" aria-label="Ubah ${esc(t.judul)}">${ic('sliders', 16)}</button>` : ''}</div></article>`).join('')}</div>` : `<div class="card">${emptyHTML('Belum ada template', isAdmin() ? 'Buat template pertama dengan tombol di atas.' : 'Admin belum membuat template.', 'pen')}</div>`);
    } else if (st.tab === 'CTA') {
      body = `<div class="grid-a" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">${ctaBlocks().map(([n, t]) => `<article class="card col" style="gap:10px"><div class="card-h" style="margin:0"><h3>${esc(n)}</h3></div><div class="msg open">${esc(t)}</div><button class="btn sm" data-act="copy" data-t="${esc(t)}">${ic('copy', 16)} Salin</button></article>`).join('')}</div>
        <section class="card"><div class="card-h"><h3>Kontak resmi</h3></div><dl class="kv"><dt>Instagram</dt><dd>${esc(cfgVal('ig'))}</dd><dt>Web</dt><dd>${esc(cfgVal('web'))}</dd><dt>Latihan CBT</dt><dd>${esc(cfgVal('cbt'))}</dd><dt>WhatsApp CS</dt><dd>${esc(cfgVal('wa_cs'))}</dd></dl>${isAdmin() ? `<div class="help" style="margin-top:8px">Ubah di menu Config. Perubahan langsung dipakai semua template.</div>` : ''}</section>`;
    } else body = ejaView(st);
    return head + body;
  }
});
function ejaView(st) {
  const text = st.text || ''; const issues = proofread(text);
  let hl = '', pos = 0; issues.forEach(i => { hl += esc(text.slice(pos, i.idx)) + `<span class="diff-a">${esc(text.slice(i.idx, i.idx + i.len))}</span>`; pos = i.idx + i.len; }); hl += esc(text.slice(pos));
  return `<div class="split"><section class="card col"><div class="card-h" style="margin:0"><h3>Teks yang dicek</h3></div><textarea class="in" id="ejaTxt" rows="10" data-input="ejaTxt" placeholder="Tempel caption di sini. Contoh: Silahkan daftar disini, analisa soal di rumah.">${esc(text)}</textarea>
    <div class="row wrap"><button class="btn ghost sm" data-act="copy" data-t="${esc(text)}" ${text ? '' : 'disabled'}>${ic('copy', 16)} Salin teks</button>${text ? `<button class="btn ghost sm" data-act="ejaClear">${ic('x', 16)} Kosongkan</button>` : ''}</div>${text ? `<div class="lbl">Bagian yang perlu diperbaiki</div><div class="msg open">${hl}</div>` : ''}</section>
    <section class="card col"><div class="card-h" style="margin:0"><h3>Hasil pemeriksaan</h3>${text ? pill(issues.length ? issues.length + ' temuan' : 'Aman', issues.length ? 'warn' : 'ok') : ''}</div>
    ${!text ? emptyHTML('Belum ada teks', 'Tempel caption untuk dicek ejaan bakunya.', 'pen') : issues.length ? `<div class="list">${issues.map((i, n) => `<div class="li"><span class="li-main"><span class="li-t" style="font-size:14px"><s style="opacity:.7">${esc(i.from)}</s> → <b>${esc(i.to)}</b></span><br><span class="li-s">${esc(i.why)}</span></span><button class="btn sm" data-act="ejaFix" data-n="${n}">Perbaiki</button></div>`).join('')}</div><button class="btn gold block" data-act="ejaAll">${ic('check', 18)} Perbaiki semua (${issues.length})</button>` : `<div class="note">Tidak ada temuan dari aturan yang dipakai.</div>`}
    <div class="help">Pemeriksa memakai aturan sederhana: ejaan baku yang sering keliru, penulisan di-, kata ulang, dan spasi ganda. Ini bukan pengganti penyunting, jadi baca ulang sebelum tayang.</div></section></div>`;
}
let _ejaT = null;
INPUT.ejaTxt = el => { pgs('studio').text = el.value; clearTimeout(_ejaT); _ejaT = setTimeout(() => paint({ keep: true }), 450); };
ACT.ejaClear = () => { pgs('studio').text = ''; paint({ keep: true }); };
ACT.ejaFix = el => { const st = pgs('studio'); const is = proofread(st.text); const i = is[Number(el.dataset.n)]; if (i) { st.text = applyFixes(st.text, [i]); paint({ keep: true }); } };
ACT.ejaAll = () => { const st = pgs('studio'); st.text = applyFixes(st.text, proofread(st.text)); paint({ keep: true }); toast('Semua temuan diperbaiki.', 'ok'); };
