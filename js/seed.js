'use strict';
/* Data contoh (fiktif) untuk 15 tab sesuai PRD, dibuat acak-tetap supaya hasilnya sama setiap kali. */
const PALETTE = [
  ['Hijau Zamrud Tua', '#14532d', 'Header, dasar Dark Mode, teks utama Light Mode dan teks wajib di atas warna kuning'],
  ['Hijau Medium', '#15803d', 'Tombol aksi utama (Masuk, Simpan, Impor) dan ikon navigasi aktif Light Mode'],
  ['Hijau Terang', '#16a34a', 'Status Terkirim, Opt-In, Aktif'],
  ['Hijau Cerah', '#22c55e', 'Bar progres harian, indikator online/sukses, aksen glow lembut'],
  ['Emas Gelap', '#ca8a04', 'Garis aksen, border kartu aktif, ikon gembok ADMIN, status Hampir Penuh'],
  ['Kuning Emas', '#eab308', 'Tombol aksen sekunder, highlight Sync Drive, badge prioritas (teks #14532d)'],
  ['Kuning Cerah', '#facc15', 'Indikator menu aktif pada Dark Mode, highlight top konten laporan'],
  ['Kuning Lembut', '#fef08a', 'Badge akses terkunci, rim highlight di Dark Mode, chip aktif'],
  ['Krem Kuning', '#fef9c3', 'Latar panel peringatan ringan (Perlu Dicek) dan kartu KPI ringkas'],
  ['Zamrud Gelap', '#0b2114', 'Latar kanvas utama Dark Mode (dipadukan dengan #14532d)'],
  ['Merah Status', '#dc2626', 'Khusus indikator risiko: Stop/Blacklist, Bentrok, error']
];
const FOLDERS = [
  { key: '01_Brand_Kit', isi: 'Logo PNG, font, template poster/PPT', jalur: 'Dropzone Web (<10 MB)', akses: 'Viewer (STAFF)', used_mb: 1850 },
  { key: '02_Dokumen_Kerja', isi: 'MoU, invoice, proposal, deck laporan', jalur: 'Dropzone Web', akses: 'Privat (ADMIN)', used_mb: 3290 },
  { key: '03_Data_Import_Backup', isi: 'Arsip Excel/CSV dan backup database', jalur: 'Web + Auto-Backup', akses: 'Privat (ADMIN)', used_mb: 6620 },
  { key: '04_Media_Final', isi: 'Poster 4:5 siap tayang dan video final', jalur: 'Web / Drive Desktop', akses: 'Viewer (STAFF)', used_mb: 59400 },
  { key: '05_Raw_Footage', isi: 'Klip mentah Sony A6300 per event', jalur: 'Drive for Desktop', akses: 'Privat (ADMIN)', used_mb: 191500 },
  { key: '06_Arsip_Tahunan', isi: 'Arsip proyek selesai per kuartal', jalur: 'Pindah Berkala', akses: 'Privat (ADMIN)', used_mb: 32100 }
];
/* file yang "ditemukan" Incremental Sync (simulasi, belum terhubung ke Google Drive) */
const DRIVE_REMOTE = [
  ['A6300_SMAN3_TryOut_C0041.MP4', '05_Raw_Footage', 3920], ['A6300_SMAN3_TryOut_C0042.MP4', '05_Raw_Footage', 4410], ['A6300_SMAN3_Wawancara_C0043.MP4', '05_Raw_Footage', 2180],
  ['Reels_Countdown_SNPMB_v3_final.mp4', '04_Media_Final', 186], ['Poster_TKA_Kelas9_4x5_final.png', '04_Media_Final', 6], ['Poster_SNPMB_Jatisari_4x5_final.png', '04_Media_Final', 7],
  ['MoU_KKG_Jatiasih_scan.pdf', '02_Dokumen_Kerja', 4], ['Invoice_SMAN6_Seminar.pdf', '02_Dokumen_Kerja', 1], ['Deck_Laporan_Nov2026.pptx', '02_Dokumen_Kerja', 22],
  ['A6300_Jatisari_BTS_C0051.MP4', '05_Raw_Footage', 2870], ['A6300_VNI_Kelas_C0058.MP4', '05_Raw_Footage', 3350], ['Arsip_Q3_2026_Konten.zip', '06_Arsip_Tahunan', 5210],
  ['Backup_DB_2026-12-20.json', '03_Data_Import_Backup', 3], ['Import_Leads_Pameran_Des.xlsx', '03_Data_Import_Backup', 2]
];

function buildSeed() {
  const rnd = mulberry32(8826);
  const pick = a => a[Math.floor(rnd() * a.length)];
  const wpick = pairs => { const t = pairs.reduce((s, p) => s + p[1], 0); let r = rnd() * t; for (const [v, w] of pairs) { if ((r -= w) < 0) return v; } return pairs[0][0]; };
  const now = new Date(), sod = new Date(now); sod.setHours(0, 0, 0, 0);
  const iso = d => new Date(d).toISOString();
  const ago = (days, h = 10, m = 0) => { const x = new Date(now); x.setDate(x.getDate() - days); x.setHours(h, m, 0, 0); return iso(x); };
  const today = f => iso(sod.getTime() + (0.08 + f * 0.9) * Math.max(60000, now - sod));
  const plus = d => { const x = new Date(now); x.setDate(x.getDate() + d); return dKey(x); };

  const FM = ['Budi', 'Ahmad', 'Rizky', 'Dimas', 'Fajar', 'Bagas', 'Dani', 'Eko', 'Hendra', 'Irfan', 'Joko', 'Kevin', 'Luthfi', 'Rafi', 'Naufal', 'Putra', 'Reza', 'Yusuf', 'Agus', 'Taufik', 'Wahyu', 'Andi', 'Bayu', 'Candra', 'Gilang', 'Ilham', 'Satria', 'Raka', 'Fikri', 'Arif'];
  const FF = ['Siti', 'Aisyah', 'Citra', 'Dewi', 'Eka', 'Fitri', 'Gita', 'Hana', 'Indah', 'Jasmine', 'Kirana', 'Lintang', 'Maya', 'Nadia', 'Olivia', 'Putri', 'Qonita', 'Salsa', 'Tiara', 'Ulfa', 'Wulan', 'Zahra', 'Ayu', 'Rina', 'Sri', 'Nur', 'Dinda', 'Alya', 'Nabila', 'Syifa'];
  const LN = ['Santoso', 'Rahma', 'Pratama', 'Lestari', 'Wijaya', 'Kusuma', 'Ramadhan', 'Permata', 'Hidayat', 'Nugroho', 'Anggraini', 'Saputra', 'Maharani', 'Firmansyah', 'Utami', 'Setiawan', 'Wibowo', 'Aulia', 'Fadhilah', 'Hakim', 'Maulana', 'Kurniawan', 'Susanto', 'Purnama', 'Fauzi', 'Rahmawati', 'Nuraini', 'Halim'];
  const person = g => { const f = g === 'm' ? pick(FM) : pick(FF); return rnd() < 0.3 ? `${f} ${g === 'm' ? pick(FM) : pick(FF)} ${pick(LN)}` : `${f} ${pick(LN)}`; };
  const usedHP = new Set();
  const gen = () => { let n; do { n = '628' + pick(['1', '2', '3', '5', '7', '8', '9']) + String(Math.floor(rnd() * 1e8)).padStart(8, '0'); if (rnd() < 0.25) n += String(Math.floor(rnd() * 10)); } while (usedHP.has(n)); usedHP.add(n); return n; };
  const rawStyle = c => { const l = '0' + c.slice(2), r = rnd(); const g = (s, a, b) => s.slice(0, a) + '-' + s.slice(a, b) + '-' + s.slice(b);
    return r < 0.38 ? l : r < 0.58 ? g(l, 4, 8) : r < 0.72 ? '+' + c : r < 0.84 ? c.slice(2) : r < 0.94 ? '+62 ' + c.slice(2, 5) + ' ' + c.slice(5, 9) + ' ' + c.slice(9) : c; };

  /* ---- users ---- */
  const mkUser = (user_id, username, nama, role, cabang, pw) => { const salt = sha256('salt:' + username).slice(0, 16); return { user_id, username, nama_lengkap: nama, role, cabang_akses: cabang, password_salt: salt, password_hash: hashPw(salt, pw), is_active: true, dibuat: ago(60) }; };
  const Users = [
    mkUser('U-001', 'admin_gama88', "Admin Gama'88", 'ADMIN', 'SEMUA', 'admin123'),
    mkUser('U-002', 'staff_jatiasih', 'Dina Safitri', 'STAFF', 'Jatiasih', 'staff123'),
    mkUser('U-003', 'staff_jatisari', 'Rangga Putra', 'STAFF', 'Jatisari', 'staff123'),
    mkUser('U-004', 'staff_vni', 'Melati Sari', 'STAFF', 'Vila Nusa Indah', 'staff123')
  ];
  const staffOf = { 'Jatiasih': 'staff_jatiasih', 'Jatisari': 'staff_jatisari', 'Vila Nusa Indah': 'staff_vni' };

  /* ---- kelas, siswa, pemetaan ---- */
  const D = { 'Sen-Kam': 'Sen-Kam', 'Sel-Jum': 'Sel-Jum', 'Rab-Sab': 'Rab-Sab', 'Sab-Min': 'Sab-Min' };
  const SPEC = [
    ['9P102', 'Jatiasih', 'Kelas 9', 'Sen-Kam', '15.30-17.30', 'R1', 24, 21], ['9P105', 'Jatiasih', 'Kelas 9', 'Rab-Sab', '15.30-17.30', 'R2', 24, 20], ['9P110', 'Jatiasih', 'Kelas 9', 'Sel-Jum', '18.00-20.00', 'R1', 25, 19],
    ['9P113', 'Jatiasih', 'Kelas 9', 'Sel-Jum', '15.30-17.30', 'R2', 25, 22], ['12P101', 'Jatiasih', 'Kelas 12', 'Sen-Kam', '16.00-18.00', 'R3', 30, 26], ['12P106', 'Jatiasih', 'Kelas 12', 'Rab-Sab', '16.00-18.00', 'R3', 30, 24], ['12P108', 'Jatiasih', 'Kelas 12', 'Sel-Jum', '19.00-21.00', 'R2', 28, 25],
    ['9P209', 'Jatisari', 'Kelas 9', 'Rab-Sab', '15.30-17.30', 'R1', 20, 18], ['9P214', 'Jatisari', 'Kelas 9', 'Sel-Jum', '15.30-17.30', 'R2', 25, 17], ['9P218', 'Jatisari', 'Kelas 9', 'Sen-Kam', '18.00-20.00', 'R1', 24, 24],
    ['9P221', 'Jatisari', 'Kelas 9', 'Sab-Min', '15.30-17.30', 'R2', 25, 23], ['12P203', 'Jatisari', 'Kelas 12', 'Sen-Kam', '16.00-18.00', 'R2', 30, 22], ['12P207', 'Jatisari', 'Kelas 12', 'Rab-Sab', '16.00-18.00', 'R3', 28, 27], ['12P212', 'Jatisari', 'Kelas 12', 'Sel-Jum', '19.00-21.00', 'R3', 30, 12],
    ['9P301', 'Vila Nusa Indah', 'Kelas 9', 'Sen-Kam', '15.30-17.30', 'R1', 22, 15], ['9P304', 'Vila Nusa Indah', 'Kelas 9', 'Sel-Jum', '15.30-17.30', 'R1', 22, 19], ['9P307', 'Vila Nusa Indah', 'Kelas 9', 'Rab-Sab', '16.00-18.00', 'R2', 22, 16],
    ['9P310', 'Vila Nusa Indah', 'Kelas 9', 'Sab-Min', '08.00-10.00', 'R1', 22, 22], ['12P302', 'Vila Nusa Indah', 'Kelas 12', 'Sen-Kam', '16.00-18.00', 'R2', 28, 20], ['12P305', 'Vila Nusa Indah', 'Kelas 12', 'Rab-Sab', '18.30-20.30', 'R1', 26, 18]
  ];
  const SCH9 = [['SMPN 24', 14], ['SMPN 28', 12], ['SHIDQIA', 10], ['STRADA NAWAR', 9], ['MTSN 2', 9], ['SMPIT YAPIDH', 8], ['MTSN 29', 7], ['AL JANNAH', 6], ['DARUL MAZA', 5], ['SMPN 12', 4], ['SMPN 5', 4], ['SMPN 8', 3]];
  const SCH12 = [['SMAN 3', 12], ['SMAN 6', 10], ['SMAN 1', 8], ['SMAN 14', 7], ['SMAN 2', 6], ['SMAN 10', 5], ['SMKN 1', 4], ['MAN 1', 4], ['SMAIT AL HIKMAH', 3]];
  const MESSY = { 'SMPN 24': ['SMP N 24', 'smpn24', 'SMP NEGERI 24'], 'SMPN 28': ['SMP N 28', 'smpn 28 bekasi'], 'MTSN 2': ['MTS N 2', 'MTs Negeri 2'], 'SMPIT YAPIDH': ['SMP IT YAPIDH', 'YAPIDH'], 'AL JANNAH': ['Al-Jannah'], 'SMAN 3': ['SMA N 3 Bekasi'] };
  const Classes = [], Students = [], ClassMapping = []; let sn = 0, dupStudent = null, mess = 0;
  const TA = '2026/2027';
  const mkStudent = (cabang, jenjang) => {
    sn++; const g = rnd() < 0.5 ? 'm' : 'f'; let sch = wpick(jenjang === 'Kelas 9' ? SCH9 : SCH12);
    if (mess < 12 && MESSY[sch] && rnd() < 0.35) { sch = pick(MESSY[sch]); mess++; }
    const kls = jenjang === 'Kelas 9' ? '9' + 'ABCDEFGH'[Math.floor(rnd() * 8)] : '12 ' + pick(['IPA', 'IPS']) + ' ' + (1 + Math.floor(rnd() * 4));
    const st = { student_id: 'S2627-' + String(sn).padStart(4, '0'), tahun_ajaran: TA, nama: person(g), cabang, jenjang, kelas_sekolah: kls, asal_sekolah: sch, hp_siswa: gen(), hp_ortu: gen(), status_siswa: rnd() < 0.03 ? 'Cuti' : 'Aktif' };
    Students.push(st); return st;
  };
  SPEC.forEach(([kode, cabang, jenjang, hari, jam, ruangan, kapasitas, isi]) => {
    const class_id = 'CL-' + kode; Classes.push({ class_id, tahun_ajaran: TA, kode_kelas: kode, cabang, jenjang, hari, jam, ruangan, kapasitas });
    for (let k = 0; k < isi; k++) {
      let st; if (kode === '9P221' && k === 0) st = dupStudent; else st = mkStudent(cabang, jenjang);
      if (kode === '9P209' && k === 0) dupStudent = st;
      ClassMapping.push({ map_id: 'M-' + String(ClassMapping.length + 1).padStart(4, '0'), tahun_ajaran: TA, class_id, student_id: st.student_id, tgl_masuk: ago(30 + Math.floor(rnd() * 120)).slice(0, 10), status_aktif: true });
    }
  });
  [['Jatiasih', 'Kelas 9'], ['Jatisari', 'Kelas 12'], ['Vila Nusa Indah', 'Kelas 9']].forEach(([c, j]) => mkStudent(c, j));

  /* ---- leads WA ---- */
  const SUMBER = [['Instagram', 30], ['Pameran Sekolah', 22], ['Referral', 18], ['Website gama88.id', 14], ['Import Excel', 16]];
  const LeadsWA = []; let ln = 0;
  const mkLead = (cabang, extra = {}) => {
    ln++; const c = gen(); const g = rnd() < 0.5 ? 'm' : 'f';
    const row = { id: 'L-' + String(ln).padStart(5, '0'), nama: person(g), hp_raw: rawStyle(c), hp_clean: c, cabang, jenjang: wpick([['Kelas 6', 15], ['Kelas 9', 45], ['Kelas 12', 40]]), sumber: wpick(SUMBER), opt_in: 'Belum', status_wa: 'Baru', assigned_to: '', sent_by: '', batch_id: '', last_sent_at: '' };
    return Object.assign(row, extra);
  };
  const cabW = () => wpick([['Jatiasih', 40], ['Jatisari', 32], ['Vila Nusa Indah', 28]]);
  const QUEUE = { 'Jatiasih': 24, 'Jatisari': 18, 'Vila Nusa Indah': 12 }, TODAY = { 'Jatiasih': 18, 'Jatisari': 11, 'Vila Nusa Indah': 7 };
  BRANCHES.forEach(b => {
    for (let i = 0; i < QUEUE[b]; i++) LeadsWA.push(mkLead(b, { opt_in: 'Opt-In', status_wa: 'Antre', assigned_to: staffOf[b], batch_id: 'B2612-Q' + (BRANCHES.indexOf(b) + 1) }));
    for (let i = 0; i < TODAY[b]; i++) LeadsWA.push(mkLead(b, { opt_in: 'Opt-In', status_wa: 'Terkirim', assigned_to: staffOf[b], sent_by: staffOf[b], batch_id: 'B2612-Q' + (BRANCHES.indexOf(b) + 1), last_sent_at: today((i + 1) / (TODAY[b] + 1)) }));
  });
  for (let i = 0; i < 640; i++) { const b = cabW(); LeadsWA.push(mkLead(b, { opt_in: 'Opt-In', status_wa: 'Terkirim', assigned_to: staffOf[b], sent_by: staffOf[b], batch_id: 'B2611-' + String(1 + Math.floor(i / 250)).padStart(2, '0'), last_sent_at: ago(1 + Math.floor(rnd() * 28), 9 + Math.floor(rnd() * 9), Math.floor(rnd() * 60)) })); }
  for (let i = 0; i < 400; i++) LeadsWA.push(mkLead(cabW(), { opt_in: rnd() < 0.4 ? 'Opt-In' : 'Belum' }));
  for (let i = 0; i < 30; i++) LeadsWA.push(mkLead(cabW(), { opt_in: 'Stop', status_wa: 'Baru' }));
  for (let i = 0; i < 22; i++) { const b = cabW(); LeadsWA.push(mkLead(b, { opt_in: 'Opt-In', status_wa: 'Gagal', assigned_to: staffOf[b], sent_by: staffOf[b], batch_id: 'B2611-01', last_sent_at: ago(3 + Math.floor(rnd() * 10)) })); }

  /* ---- templates ---- */
  const CTA = "Info & daftar: WA 0851-1747-6788 • IG @kak_gama88 • gama88.id • Latihan CBT: gama88cbt.com";
  const Templates = [
    ['tpl_wa_1', 'WA', 'Sapaan kelas SNPMB 2027', "Halo Bapak/Ibu {{nama}}, kami dari Gama'88 Cabang {{cabang}}. Saat ini kami membuka kelas persiapan SNPMB 2027 untuk kelas 12 dengan kuota terbatas. Boleh kami kirimkan jadwal dan informasinya? Terima kasih."],
    ['tpl_wa_2', 'WA', 'Info persiapan TKA kelas 9', "Selamat siang Bapak/Ibu {{nama}}. Gama'88 Cabang {{cabang}} membuka kelas persiapan TKA untuk kelas 9. Untuk jadwal, biaya, dan uji coba gratis, silakan balas pesan ini ya. Terima kasih."],
    ['tpl_wa_3', 'WA', 'Pengingat uji coba CBT', "Halo {{nama}}, mengingatkan uji coba CBT gratis di Gama'88 {{cabang}} pada {{tanggal}}. Mohon datang 15 menit lebih awal ya. Terima kasih."],
    ['tpl_wa_4', 'WA', 'Tindak lanjut pendaftaran', "Bapak/Ibu {{nama}}, kami menindaklanjuti pertanyaan tentang kelas di Gama'88 {{cabang}}. Apakah ada yang ingin ditanyakan atau dijadwalkan kunjungannya?"],
    ['tpl_wa_5', 'WA', 'Salam alumni', "Halo {{nama}}, apa kabar? Gama'88 {{cabang}} ingin berbagi kabar program terbaru dan mengundang Anda berbagi cerita untuk adik-adik. Terima kasih sudah menjadi bagian dari keluarga Gama'88."],
    ['tpl_cap_1', 'Caption', 'Hitung mundur SNPMB', "{{hari}} hari lagi menuju SNPMB 2027. Sudah siap? Gabung kelas intensif {{kampanye}} di Gama'88 Cabang {{cabang}}.\n\nKuota terbatas, daftar sekarang."],
    ['tpl_cap_2', 'Caption', 'Tips belajar singkat', "Tips belajar hari ini: {{tips}}\n\nSimpan dan bagikan ke temanmu yang sedang menyiapkan {{kampanye}}."],
    ['tpl_cap_3', 'Caption', 'Cerita alumni', "{{nama}}, alumni Gama'88 Cabang {{cabang}}, kini diterima di {{tujuan}}.\n\nSelamat dan terima kasih sudah berbagi cerita untuk adik-adik."],
    ['tpl_cap_4', 'Caption', 'Info kegiatan sekolah mitra', "Seru! Gama'88 hadir di {{sekolah}} untuk {{kegiatan}}.\n\nTerima kasih atas sambutan hangatnya."],
    ['tpl_pr_1', 'Prompt', 'Poster 4:5 pengumuman', "Poster edukasi rasio 4:5 untuk bimbingan belajar Gama'88, tema {{kampanye}}, judul besar \"{{judul}}\". Palet hijau zamrud (#14532d, #15803d) dan kuning emas (#eab308, #facc15), tanpa warna biru. Huruf bulat tebal, ruang kosong di kiri atas untuk logo, gaya bersih dan modern, kontras tinggi."],
    ['tpl_pr_2', 'Prompt', 'Foto kegiatan kelas', "Foto dokumenter rasio 4:5, siswa SMA belajar berkelompok di kelas Gama'88 Cabang {{cabang}}, cahaya alami hangat, kedalaman bidang tipis, nuansa hijau dan emas, tanpa teks, tanpa logo pihak lain."],
    ['tpl_pr_3', 'Prompt', 'Sampul Reels', "Sampul Reels 4:5, judul \"{{judul}}\" di tengah dengan huruf tebal putih dan garis bawah kuning emas (#facc15), latar gradasi hijau zamrud (#14532d ke #15803d), tanpa emoji."],
    ['tpl_pr_4', 'Prompt', 'Infografis angka', "Infografis rasio 4:5 berisi tiga angka besar tentang {{kampanye}}, kartu putih bersudut bulat di atas latar hijau zamrud, aksen garis emas gelap (#ca8a04), ikon sederhana tanpa warna biru."]
  ].map(([tpl_id, kategori, judul, isi_template]) => ({ tpl_id, kategori, judul, isi_template, variabel: tplVars(isi_template).join(','), updated_at: ago(20) }));

  const BlastLogs = [
    ['SNPMB 2027 Sesi 1', 'Kelas 12 • Semua cabang', 'Daftar Siaran (split 250)', 640, 'tpl_wa_1', 26], ['TKA Kelas 9 Gelombang 1', 'Kelas 9 • Jatiasih', 'wa.me personal', 120, 'tpl_wa_2', 18],
    ['Uji Coba CBT Nov', 'Kelas 12 • Jatisari', 'wa.me personal', 96, 'tpl_wa_3', 14], ['Tindak lanjut Pameran', 'Semua • Vila Nusa Indah', 'wa.me personal', 74, 'tpl_wa_4', 9], ['Antrean harian Des', 'Kelas 9 dan 12 • Semua cabang', 'wa.me personal', 54, 'tpl_wa_1', 0]
  ].map(([nama_kampanye, segmen, jalur, jumlah_target, template_dipakai, d], i) => ({ log_id: 'BL-' + String(i + 1).padStart(3, '0'), tanggal: ago(d).slice(0, 10), nama_kampanye, segmen, jalur, jumlah_target, template_dipakai }));

  /* ---- konten, laporan, event ---- */
  const CP = [
    ['Countdown 200 hari SNPMB', 'Jatiasih', 'SNPMB 2027', 'Published', 'Instagram Reels', -6], ['Tips memilih jurusan', 'Jatisari', 'SNPMB 2027', 'Published', 'TikTok', -3], ['Try out SMAN 3 Bekasi (highlight)', 'Jatiasih', 'SNPMB 2027', 'Siap Upload', 'Instagram Reels', 2],
    ['Testimoni alumni diterima UI', 'Jatisari', 'SNPMB 2027', 'Siap Upload', 'Instagram Feed', 4], ['Latihan soal TKA Matematika', 'Vila Nusa Indah', 'TKA', 'Edit', 'TikTok', 6], ['Suasana kelas sore Jatisari', 'Jatisari', 'Umum', 'Edit', 'Instagram Reels', 8],
    ['Wawancara kepala sekolah mitra', 'Jatiasih', 'Umum', 'Take', 'Instagram Feed', 12], ['Behind the scene poster', 'Vila Nusa Indah', 'Umum', 'Take', 'TikTok', 13], ['Strategi TKA 30 hari', 'Jatiasih', 'TKA', 'Script', 'Instagram Reels', 15],
    ['Q&A orang tua kelas 9', 'Jatisari', 'TKA', 'Script', 'Instagram Feed', 18], ['Kilas balik 2026', 'Jatiasih', 'Umum', 'Ide', 'Instagram Reels', 24], ['Seri 1 menit rumus cepat', 'Vila Nusa Indah', 'TKA', 'Ide', 'TikTok', 26], ['Tur cabang Vila Nusa Indah', 'Vila Nusa Indah', 'Umum', 'Ide', 'Instagram Reels', 30], ['Pengumuman jadwal libur', 'Jatisari', 'Umum', 'Published', 'Instagram Feed', -10]
  ].map(([judul, cabang, kampanye, status, platform, d], i) => ({ content_id: 'C-' + String(i + 1).padStart(3, '0'), judul, cabang, kampanye, status, drive_url: '', tgl_tayang: plus(d), platform }));
  const mk = (p, views, viewers, inter, fol, t1, t2, t3, cat) => ({ periode: p, views, viewers, interactions: inter, followers: fol, top_1: t1, top_2: t2, top_3: t3, catatan: cat });
  const Insights30d = [
    mk('2026-07', 82400, 36200, 4120, 3120, 'Tips memilih jurusan kuliah', 'Intro kelas baru semester ganjil', 'Pengumuman pendaftaran', 'Mulai konten rutin 3x seminggu.'),
    mk('2026-08', 91200, 40100, 4710, 3310, 'Countdown 17 Agustus', 'Cara belajar efektif', 'Profil tutor favorit', ''),
    mk('2026-09', 104800, 46300, 5630, 3540, 'Strategi SNPMB untuk pemula', 'Tur cabang Jatisari', 'Soal TKA dan pembahasan', 'Kolaborasi sekolah mulai berjalan.'),
    mk('2026-10', 118900, 52400, 6790, 3790, 'Testimoni alumni diterima UI', 'Latihan soal Matematika', 'Try out perdana', ''),
    mk('2026-11', 131500, 58800, 7650, 4020, 'Try out SMAN 3 Bekasi', 'Tips mengatur waktu belajar', 'Info jalur mandiri', 'Reels dengan tampilan wajah tutor paling banyak dibagikan.'),
    mk('2026-12', 149700, 66500, 8920, 4310, 'Countdown 200 hari SNPMB', 'Tips memilih jurusan', 'Seminar strategi SNPMB', 'Fokus Desember: SNPMB dan TKA.')
  ];
  const PartnerEvents = [
    ['SMAN 3 Bekasi', 'Try Out SNPMB 2027', 9, 'Ditandatangani', 'Terkirim', 'Bu Rina, Wakasek Kesiswaan'], ['SMAN 6 Bekasi', 'Seminar Strategi SNPMB', 21, 'Dikirim', 'Belum', 'Pak Anton, Guru BK'], ['KKG Gugus Jatiasih', 'Pelatihan CBT untuk Guru', 14, 'Draft', 'Belum', 'Bu Wati, Ketua KKG'],
    ['SMPN 24 Bekasi', 'Simulasi TKA Kelas 9', -12, 'Selesai', 'Lunas', 'Pak Hendra, Wakasek Kurikulum'], ['SMPN 28 Bekasi', 'Workshop Teknik Belajar', 35, 'Draft', 'Belum', 'Bu Sari, Guru BK'], ['MTsN 2 Kota Bekasi', 'Uji Coba CBT', -30, 'Selesai', 'Lunas', 'Bu Lilis, Waka Humas']
  ].map(([mitra, kegiatan, d, status_mou, status_invoice, pic], i) => ({ event_id: 'E-' + String(i + 1).padStart(3, '0'), mitra, kegiatan, tanggal: plus(d), status_mou, status_invoice, pic, drive_url: '' }));

  /* ---- aset ---- */
  const BrandAssets = []; const addA = (nama_aset, kategori, visibility, nilai = '', gen = '') => BrandAssets.push({ asset_id: 'A-' + String(BrandAssets.length + 1).padStart(3, '0'), file_id: '', nama_aset, kategori, visibility, nilai_atau_url: nilai, gen, added_at: ago(40) });
  addA('Logo G88 (PNG transparan)', 'Logo', 'STAFF', '', 'logo'); addA('Logo G88 versi gelap', 'Logo', 'STAFF', '', 'logo-dark');
  PALETTE.forEach(p => addA(p[0], 'Warna', 'STAFF', p[1]));
  addA('Nunito (font utama)', 'Font', 'STAFF', 'https://fonts.google.com/specimen/Nunito'); addA('Arial Rounded MT Bold (cadangan)', 'Font', 'STAFF', 'Font sistem, tersedia di Windows dan macOS');
  addA('Poster 4:5 Kelas SNPMB 2027', 'Poster', 'STAFF', '', 'poster:a:Kelas SNPMB 2027 Dibuka:Daftar sekarang, kuota terbatas'); addA('Poster 4:5 Persiapan TKA Kelas 9', 'Poster', 'STAFF', '', 'poster:c:Persiapan TKA Kelas 9:Uji coba CBT gratis');
  addA('Poster 4:5 Latihan CBT Gratis', 'Poster', 'STAFF', '', 'poster:d:Latihan CBT Gratis:gama88cbt.com'); addA('Poster 4:5 Kemitraan Sekolah (draft)', 'Poster', 'ADMIN', '', 'poster:b:Kemitraan Sekolah:Draft internal');
  addA('Template PPT laporan 30 hari', 'Template', 'STAFF'); addA('Template proposal kemitraan', 'Template', 'ADMIN'); addA('MoU SMAN 3 Bekasi (contoh)', 'Dokumen', 'ADMIN'); addA('Invoice kemitraan KKG (contoh)', 'Dokumen', 'ADMIN');

  /* ---- alumni ---- */
  const T9 = ['SMAN 1 Bekasi', 'SMAN 3 Bekasi', 'SMAN 6 Bekasi', 'SMAN 14 Bekasi', 'SMKN 1 Bekasi', 'MAN 1 Bekasi'];
  const T12 = ['UI - Hukum', 'ITB - Teknik Informatika', 'UGM - Kedokteran', 'UNJ - Pendidikan Matematika', 'PKN STAN', 'Politeknik Negeri Jakarta', 'IPB - Agribisnis', 'UPI - Pendidikan Bahasa Inggris', 'UNPAD - Psikologi', 'Binus - Ilmu Komputer', 'UNY - Pendidikan Guru SD', 'Polban - Teknik Sipil'];
  const Alumni = []; for (let i = 0; i < 48; i++) { const j = rnd() < 0.45 ? 'Kelas 9' : 'Kelas 12', th = pick([2024, 2025, 2025, 2026]); Alumni.push({ alumni_id: 'AL-' + String(i + 1).padStart(3, '0'), student_id_lama: 'S' + String(th - 2000).padStart(2, '0') + String(th - 1999).padStart(2, '0') + '-' + String(100 + i).padStart(4, '0'), tahun_lulus: th, nama: person(rnd() < 0.5 ? 'm' : 'f'), cabang_terakhir: cabW(), jenjang: j, tujuan_lanjut: pick(j === 'Kelas 9' ? T9 : T12), hp_alumni: gen(), opt_in_wa: rnd() < 0.62, izin_testimoni: rnd() < 0.35, media_drive_url: '' }); }

  const drive = { files: [], last_sync: ago(0, 7, 30), pending: 0 };
  [['Logo_G88_master.png', '01_Brand_Kit', 1], ['Font_Nunito_pack.zip', '01_Brand_Kit', 2], ['Template_Poster_4x5.pptx', '01_Brand_Kit', 9], ['Proposal_Kemitraan_2026.pdf', '02_Dokumen_Kerja', 3], ['Deck_Laporan_Okt2026.pptx', '02_Dokumen_Kerja', 18], ['Backup_DB_2026-12-01.json', '03_Data_Import_Backup', 2],
    ['Import_Leads_Pameran_Nov.xlsx', '03_Data_Import_Backup', 1], ['Poster_SNPMB_Kelas12_4x5_final.png', '04_Media_Final', 5], ['Reels_Tips_Jurusan_final.mp4', '04_Media_Final', 142], ['A6300_Pameran_SMAN1_C0021.MP4', '05_Raw_Footage', 3120], ['A6300_TryOut_C0030.MP4', '05_Raw_Footage', 4020], ['Arsip_Q2_2026_Konten.zip', '06_Arsip_Tahunan', 4650]]
    .forEach(([name, folder, mb], i) => drive.files.push({ file_id: 'drv_' + String(i + 1).padStart(4, '0'), name, folder, size_mb: mb, added_at: ago(20 - i), via: 'Seed' }));

  const AuditLogs = [
    [3, 'admin_gama88', 'login', 'Berhasil masuk'], [3, 'admin_gama88', 'impor massal', 'Kontak WA: 214 baris, 9 duplikat dilewati'], [2, 'staff_jatiasih', 'login', 'Berhasil masuk'], [2, 'staff_jatisari', 'login gagal', 'Password salah'],
    [2, 'admin_gama88', 'ubah akun', 'Reset password staff_vni'], [1, 'admin_gama88', 'login', 'Berhasil masuk'], [1, 'admin_gama88', 'sync drive', '3 file baru terindeks'], [0, 'staff_jatiasih', 'login', 'Berhasil masuk']
  ].map(([d, username, aksi, detail], i) => ({ timestamp: ago(d, 8 + i, 10 + i * 3), username, aksi, detail }));

  const Config = { wa_cs: '0851-1747-6788', ig: '@kak_gama88', web: 'gama88.id', cbt: 'gama88cbt.com', batch_max: 250, target_harian: 50, staff_lihat_jadwal: false, sesi_jam: 10, tahun_ajaran: TA };
  return { v: 1, meta: { seeded_at: iso(now) }, Users, Sessions: [], AuditLogs, LeadsWA, BlastLogs, Templates, ContentPipeline: CP, Insights30d, PartnerEvents, BrandAssets, Config, StudentsActive: Students, Classes, ClassMapping, Alumni, drive };
}
