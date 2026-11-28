/* KosKu — tampilan dan interaksi. */
(function () {
  'use strict';
  const K = window.KosCore, S = window.KosStore;
  const $ = (sel, el) => (el || document).querySelector(sel);
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const ICON = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    kamar: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
    tagihan: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    keluar: '<path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M4 7V6a2 2 0 0 1 2-2h10v3"/><path d="M15.5 13.5h1"/>',
    uang: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5h.01M18 14.5h.01"/>',
    palet: '<circle cx="13.5" cy="6.5" r="1.4"/><circle cx="17.5" cy="10.5" r="1.4"/><circle cx="8.5" cy="7.5" r="1.4"/><circle cx="6.5" cy="12.5" r="1.4"/><path d="M12 2a10 10 0 0 0 0 20c1 0 1.7-.8 1.7-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.8-1.7 1.7-1.7h2A5.4 5.4 0 0 0 22 11c0-5-4.5-9-10-9z"/>',
    kiri: '<path d="m15 18-6-6 6-6"/>', kanan: '<path d="m9 18 6-6-6-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', pensil: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    tren: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>', jam: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    sync: '<path d="M21 12a9 9 0 0 1-15.5 6.3L3 16M3 12a9 9 0 0 1 15.5-6.3L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/>'
  };
  const svg = (n) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[n] + '</svg>';

  const THEMES = [
    { id: 'klasik', name: 'Klasik Pastel', desc: 'Krem hangat, hijau sage, tombol oranye.', bg: '#F5EDE3', hero: '#355440', t1: '#E4EEE5', t2: '#F9DCC8', acc: '#EE8A5C' },
    { id: 'rose', name: 'Rose Gold', desc: 'Merah muda pucat, aksen tembaga, judul serif.', bg: 'linear-gradient(170deg,#FBF1EC,#F1DBD1)', hero: '#FFF8F5', t1: '#B8774F', t2: '#F6E4DA', acc: '#9A5B3A' },
    { id: 'kaca', name: 'Kaca Pastel', desc: 'Kaca putih dengan pendar mint, lavender, peach.', bg: '#ECEDF2', hero: '#EEEBFF', t1: '#BFE8DA', t2: '#F6CDBE', acc: '#C3B9F6' },
    { id: 'hijau', name: 'Hijau Kaca', desc: 'Kaca buram di atas latar daun hijau.', bg: 'linear-gradient(170deg,#DDE7D7,#AFC6A7)', hero: 'rgba(255,255,255,.6)', t1: '#8FB886', t2: 'rgba(255,255,255,.6)', acc: '#4E804A' },
    { id: 'kuning', name: 'Kuning Ceria', desc: 'Kuning mustard, garis tepi tebal, ubin warna-warni.', bg: '#F7C15A', hero: '#FFFDF8', t1: '#F29A6E', t2: '#9FD3B0', acc: '#F29A6E' }
  ];

  const today = () => {
    const t = K.todayKey();
    return t;
  };
  const ui = { ws: K.mondayOf(today()), sel: today(), kamarFilter: 'all', tagTab: 'belum', tagLabel: null, expYm: today().slice(0, 7), expCat: null };

  // ---------- helpers data
  const db = () => S.db;
  const kamarById = (id) => db().kamar.find((k) => k.id === id);
  const penghuniById = (id) => db().penghuni.find((p) => p.id === id);
  const isAktif = (p) => p.aktif !== false && (!p.keluar || p.keluar >= today());
  const occupant = (kid) => db().penghuni.find((p) => p.kamar_id === kid && isAktif(p));
  const kodeOf = (p) => { const k = kamarById(p.kamar_id); return k ? k.kode : '—'; };
  const mainDay = () => { const a = db().penghuni.filter(isAktif); if (!a.length) return 25; const c = {}; a.forEach((p) => { const d = K.periodDay(p); c[d] = (c[d] || 0) + 1; }); return Number(Object.keys(c).sort((x, y) => c[y] - c[x])[0]); };
  const byKode = (a, b) => (kodeOf(a) || '').localeCompare(kodeOf(b) || '', 'id', { numeric: true });

  // ---------- kerangka
  function applyTheme() {
    const t = THEMES.some((x) => x.id === S.cfg.theme) ? S.cfg.theme : 'kuning';
    document.documentElement.dataset.theme = t;
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--meta').trim() || '#F7C15A');
  }
  function nav(active) {
    const a = (href, key, label, ic) => '<a href="' + href + '"' + (active === key ? ' aria-current="page"' : '') + '>' + svg(ic) + label + '</a>';
    return '<nav class="nav" aria-label="Menu utama"><span class="brand wide-only"><img src="icons/icon.svg" alt="" width="34" height="34"><b>KosKu</b></span>' + a('#/', 'home', 'Beranda', 'home') + a('#/kamar', 'kamar', 'Kamar', 'kamar') +
      '<a href="#/" class="center" data-act="bayar" role="button"><span>' + svg('uang') + '</span>Catat Bayar</a>' +
      a('#/tagihan', 'tagihan', 'Tagihan', 'tagihan') + a('#/pengeluaran', 'pengeluaran', 'Pengeluaran', 'keluar') + a('#/pengaturan', 'pengaturan', 'Pengaturan', 'palet').replace('<a ', '<a class="wide-only" ') + '</nav>';
  }
  function banner() {
    if (S.cfg.mode !== 'sheet') return S.cfg.demoNote === false ? '' : '<div class="banner">Mode demo: data contoh tersimpan di HP ini. <a class="link" href="#/pengaturan">Sambungkan Google Sheet</a></div>';
    const q = S.queue().length;
    if (S.offline) return '<div class="banner">Sedang offline. Menampilkan data terakhir' + (q ? ', ' + q + ' perubahan menunggu dikirim' : '') + '. <button class="link" data-act="sync">Coba lagi</button></div>';
    return q ? '<div class="banner">' + q + ' perubahan menunggu dikirim. <button class="link" data-act="sync">Kirim</button></div>' : '';
  }
  function top(title, sub, right, left) {
    return '<header class="top">' + (left || '') + '<div class="t" style="flex:1"><h1>' + title + '</h1>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>' + (right || '') + '</header>';
  }
  const back = (href) => '<a class="ibtn" href="' + href + '" aria-label="Kembali">' + svg('kiri') + '</a>';

  // ---------- Beranda
  function viewHome() {
    const t = today(), s = K.summary(db(), t), d = mainDay(), cur = K.labelOf(t, d);
    const days = [];
    for (let i = 0; i < 7; i++) {
      const k = K.addDays(ui.ws, i), dt = K.toD(k), lb = K.libur(k);
      const cls = ['day', (lb || i === 6) ? 'red' : '', k === t ? 'today' : '', k === ui.sel ? 'on' : ''].join(' ');
      days.push('<button class="' + cls + '" data-act="day:' + k + '" aria-pressed="' + (k === ui.sel) + '" aria-label="' + esc(K.fmtLong(k) + (lb ? ', ' + lb.jenis + ' ' + lb.nama : '')) + '"><span class="n">' +
        ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'][i] + '</span><span class="c">' + dt.getUTCDate() + '</span><span class="d ' + (lb ? (lb.nasional ? 'nas' : 'cb') : '') + '"></span></button>');
    }
    const a = K.toD(ui.ws), b = K.toD(K.addDays(ui.ws, 6));
    const month = a.getUTCMonth() === b.getUTCMonth() ? K.BULAN[a.getUTCMonth()] + ' ' + a.getUTCFullYear()
      : K.BLN[a.getUTCMonth()] + (a.getUTCFullYear() !== b.getUTCFullYear() ? ' ' + a.getUTCFullYear() : '') + ' – ' + K.BLN[b.getUTCMonth()] + ' ' + b.getUTCFullYear();
    const hols = [];
    for (let i = 0; i < 7; i++) { const k = K.addDays(ui.ws, i), lb = K.libur(k); if (lb) hols.push('<div><i style="background:' + (lb.nasional ? 'var(--red)' : 'var(--ink)') + '"></i><b>' + ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'][i] + ' ' + K.fmtDM(k) + '</b><span>' + (lb.nasional ? '' : 'Cuti bersama ') + esc(lb.nama) + '</span></div>'); }
    const selLb = K.libur(ui.sel);
    const pct = s.target ? Math.round(s.terkumpul / s.target * 100) : 0;
    const bulanIni = K.BULAN[Number(t.slice(5, 7)) - 1];
    const tunggak = s.tunggak.slice(0, 5).map(({ p, l }) => '<div class="item glass"><span class="badge st-late">' + esc(kodeOf(p)) + '</span><a class="m" href="#/penghuni/' + esc(p.id) + '" style="text-decoration:none;color:inherit"><b>' + esc(p.nama) + '</b><span>Menunggak ' + l.bulanTunggak + ' bulan · kurang ' + K.rp(-l.tunggakan) + '</span></a><button class="btn s" data-act="bayar:' + esc(p.id) + '">Catat</button></div>').join('');
    return top('Halo, ' + esc(S.cfg.pemilik || 'Pemilik'), esc(K.fmtLong(ui.sel) + (selLb ? ' · ' + selLb.nama : '')), '<a class="ibtn" href="#/pengaturan" aria-label="Pengaturan dan tema">' + svg('palet') + '</a>') +
      banner() +
      '<div class="cols"><div class="col">' + '<div class="monthbar"><button class="lbl" data-act="week-today"><b>' + month + '</b><span>' + (ui.sel === t ? 'Hari ini' : 'Ketuk untuk kembali ke hari ini') + '</span></button><div class="row">' +
      '<button class="ibtn s" data-act="week-prev" aria-label="Minggu sebelumnya"' + (ui.ws <= '2025-12-29' ? ' disabled' : '') + '>' + svg('kiri') + '</button>' +
      '<button class="ibtn s" data-act="week-next" aria-label="Minggu berikutnya"' + (ui.ws >= '2027-12-27' ? ' disabled' : '') + '>' + svg('kanan') + '</button></div></div>' +
      '<div class="week" role="group" aria-label="Pilih tanggal">' + days.join('') + '</div>' +
      (hols.length ? '<div class="holi glass">' + hols.join('') + '</div>' : '') +
      '<section class="hero"><div class="k"><span>' + esc(S.cfg.kos || 'Kos') + ' · Pemasukan ' + bulanIni + '</span><span>' + pct + '% tagihan ' + K.BLN[Number(cur.slice(5)) - 1] + '</span></div>' +
      '<div class="v">' + K.rp(s.masuk) + '</div><div class="bar"><i style="width:' + Math.min(100, pct) + '%"></i></div>' +
      '<div class="k"><span>Laba bersih ' + bulanIni + '</span><b>' + K.rp(s.laba) + '</b></div></section>' +
      '</div><div class="col">' + '<div class="tiles">' +
      '<a class="tile" href="#/tagihan"><span class="ic">' + svg('tagihan') + '</span><span class="l">Tagihan ' + K.BULAN[Number(cur.slice(5)) - 1] + ' terkumpul</span><span class="v"><small>Rp </small>' + K.rpShort(s.terkumpul) + '</span></a>' +
      '<a class="tile" href="#/kamar"><span class="ic">' + svg('home') + '</span><span class="l">Kamar terisi</span><span class="v">' + s.kamarTerisi + '<small> /' + s.kamarTotal + '</small></span></a>' +
      '<a class="tile" href="#/pengeluaran"><span class="ic">' + svg('keluar') + '</span><span class="l">Pengeluaran ' + bulanIni + '</span><span class="v"><small>Rp </small>' + K.rpShort(s.keluar) + '</span></a>' +
      '<a class="tile" href="#/tagihan"><span class="ic">' + svg('jam') + '</span><span class="l">Total tunggakan</span><span class="v"><small>Rp </small>' + K.rpShort(-s.totalKurang) + '</span></a></div>' +
      '<div class="chips"><a class="chip" href="#/tagihan" data-act="tagtab:lunas"><b class="st-ok">' + s.lunas + '</b><span>Lunas</span></a>' +
      '<a class="chip" href="#/tagihan" data-act="tagtab:belum"><b class="st-warn">' + s.belum + '</b><span>Belum</span></a>' +
      '<a class="chip" href="#/kamar" data-act="kamarf:kosong"><b class="st-empty">' + s.kosong + '</b><span>Kosong</span></a></div>' +
      '<div class="sec"><h2>Perlu tindakan</h2>' + (s.tunggak.length > 5 ? '<a href="#/tagihan">Lihat semua</a>' : '') + '</div>' +
      '<div class="list">' + (tunggak || '<div class="glass empty">Tidak ada tunggakan dari bulan-bulan sebelumnya.</div>') + '</div>' + '</div></div>' + nav('home');
  }

  // ---------- Kamar
  function roomStatus(p) {
    if (!p) return 'empty';
    const l = K.ledger(p, db().pembayaran, today());
    if (l.tunggakan < 0) return 'late';
    return l.current && l.current.selisih < 0 ? 'warn' : 'ok';
  }
  function viewKamar() {
    const rooms = db().kamar.slice().sort((a, b) => (a.kode || '').localeCompare(b.kode || '', 'id', { numeric: true }));
    const terisi = rooms.filter((k) => occupant(k.id)).length;
    const f = ui.kamarFilter;
    const shown = rooms.filter((k) => f === 'all' || (f === 'isi' ? !!occupant(k.id) : !occupant(k.id)));
    const seg = [['all', 'Semua ' + rooms.length], ['isi', 'Terisi ' + terisi], ['kosong', 'Kosong ' + (rooms.length - terisi)]]
      .map(([id, lb]) => '<button data-act="kamarf:' + id + '" aria-pressed="' + (f === id) + '">' + lb + '</button>').join('');
    const ganda = rooms.map((k) => ({ k, ps: db().penghuni.filter((p) => p.kamar_id === k.id && isAktif(p)) })).filter((x) => x.ps.length > 1);
    const warn = ganda.map((x) => '<div class="banner" style="flex-direction:column;align-items:flex-start;gap:4px"><b>Kamar ' + esc(x.k.kode) + ' tercatat punya ' + x.ps.length + ' penghuni aktif.</b><span>Tagihannya ikut terhitung ' + x.ps.length + ' kali. Buka salah satu, ketuk ikon pensil, lalu Hapus yang tidak dipakai:</span>' +
      x.ps.map((p) => { const l = K.ledger(p, db().pembayaran, today()); return '<a class="link" href="#/penghuni/' + esc(p.id) + '">' + esc(p.nama) + ' · mulai ' + K.fmtShort(p.mulai) + ' · ' + l.rows.reduce((n, r) => n + r.bayar.length, 0) + ' pembayaran</a>'; }).join('') + '</div>').join('');
    const cards = shown.map((k) => {
      const p = occupant(k.id), st = roomStatus(p);
      if (!p) return '<button class="room glass kosong" data-act="kamar-tap:' + esc(k.id) + '"><span class="h">' + esc(k.kode) + '<i class="dot-empty"></i></span><span style="color:var(--link);font-weight:600">Kosong</span><span>' + K.rp(k.harga) + '</span></button>';
      return '<a class="room glass" style="text-decoration:none" href="#/penghuni/' + esc(p.id) + '"><span class="h">' + esc(k.kode) + '<i class="dot-' + st + '"></i></span><span style="color:var(--ink);font-weight:600">' + esc(p.nama) + '</span><span>' + K.rp(p.sewa) + '</span></a>';
    }).join('');
    return top('Kamar', terisi + ' terisi · ' + (rooms.length - terisi) + ' kosong', '<button class="ibtn" data-act="kamar-add" aria-label="Tambah kamar">' + svg('plus') + '</button>') +
      banner() + warn + '<div class="seg">' + seg + '</div>' +
      '<div class="legend"><span><i class="dot-ok"></i>Lunas</span><span><i class="dot-warn"></i>Bulan ini belum</span><span><i class="dot-late"></i>Menunggak</span><span><i class="dot-empty"></i>Kosong</span></div>' +
      '<div class="rooms">' + (cards || '<div class="glass empty" style="grid-column:1/-1">Belum ada kamar. Ketuk + untuk menambah.</div>') + '</div>' + nav('kamar');
  }

  // ---------- Detail penghuni
  function viewPenghuni(id) {
    const p = penghuniById(id);
    if (!p) return top('Tidak ditemukan', '', '', back('#/kamar')) + '<div class="glass empty">Data penghuni tidak ada.</div>' + nav('kamar');
    const t = today(), l = K.ledger(p, db().pembayaran, t), k = kamarById(p.kamar_id), d = K.periodDay(p);
    const aktif = isAktif(p);
    const debt = l.tunggakan < 0
      ? '<section class="debt glass"><span style="font-size:13px;color:var(--muted);font-weight:600">Tunggakan (lewat jatuh tempo)</span><span class="v">' + K.rp(-l.tunggakan) + '</span><span style="font-size:12px;color:var(--muted)">' + l.bulanTunggak + ' bulan belum lunas' + (l.lastPay ? ' · terakhir bayar ' + K.fmtShort(l.lastPay.tanggal) + ' (' + K.rp(l.lastPay.nominal) + ')' : '') + '</span></section>'
      : '<section class="debt glass lunas"><span style="font-size:13px;color:var(--muted);font-weight:600">Tunggakan</span><span class="v">Tidak ada</span>' + (l.lastPay ? '<span style="font-size:12px;color:var(--muted)">Terakhir bayar ' + K.fmtShort(l.lastPay.tanggal) + ' · ' + K.rp(l.lastPay.nominal) + '</span>' : '') + '</section>';
    const cur = l.current;
    const curLine = cur ? '<div class="note">Tagihan ' + K.labelName(cur.label) + ' (' + K.fmtDM(cur.start) + ' – ' + K.fmtShort(cur.end) + '): dibayar ' + K.rp(cur.total) + ' dari ' + K.rp(cur.tagihan) + (cur.selisih < 0 ? ', sisa ' + K.rp(-cur.selisih) + (cur.telat ? '. Sudah lewat jatuh tempo ' + K.fmtShort(cur.due) + '.' : '. Jatuh tempo ' + K.fmtShort(cur.due) + '.') : ', lunas.') + '</div>' : '';
    const rows = l.rows.slice().reverse().map((r) => {
      let jalan = 0;
      const pays = r.bayar.map((b, i) => {
        jalan += b.nominal;
        const sisa = r.tagihan - jalan;
        return '<button class="pay" data-act="pay-edit:' + esc(b.id) + '"><b>Bayar ke-' + (i + 1) + '</b> · ' + K.fmtDM(b.tanggal) + ' · ' + K.rp(b.nominal) + (b.metode ? ' · ' + esc(b.metode) : '') +
          (r.bayar.length > 1 || sisa > 0 ? '<em>' + (sisa > 0 ? 'sisa ' + K.rp(sisa) : sisa < 0 ? 'lebih ' + K.rp(-sisa) : 'lunas') + '</em>' : '') + '</button>';
      }).join('');
      const pill = r.selisih === 0 ? '<span class="pill st-ok">Lunas</span>' : r.selisih > 0 ? '<span class="pill st-ok">Lebih ' + K.rp(r.selisih) + '</span>' : '<span class="pill st-late">Kurang ' + K.rp(-r.selisih) + '</span>';
      return '<div class="mrow glass"><div class="m"><b>' + K.labelName(r.label) + '</b><span>' + K.fmtDM(r.start) + ' – ' + K.fmtShort(r.end) + (r.selisih < 0 ? ' · jatuh tempo ' + K.fmtDM(r.due) : '') + '</span>' + (pays || '<span>Belum ada pembayaran</span>') + '</div><div class="r"><b>' + K.rp(r.total) + '</b>' + pill +
        (r.selisih < 0 && aktif ? '<button class="link" data-act="bayar:' + esc(p.id) + ':' + r.label + '">Catat</button>' : '') + '</div></div>';
    }).join('');
    return top(esc(p.nama), 'Kamar ' + esc(k ? k.kode : '—') + ' · sejak ' + K.fmtShort(p.mulai) + (aktif ? '' : ' · keluar ' + K.fmtShort(p.keluar)), '<button class="ibtn" data-act="penghuni-edit:' + esc(p.id) + '" aria-label="Ubah data penghuni">' + svg('pensil') + '</button>', back('#/kamar')) +
      '<div class="cols"><div class="col">' + (aktif ? '<div class="actions"><button class="btn" data-act="bayar:' + esc(p.id) + '">' + svg('uang').replace('<svg', '<svg width="18" height="18" style="fill:none;stroke:currentColor;stroke-width:2"') + 'Catat bayar</button><button class="btn ghost" data-act="penghuni-out:' + esc(p.id) + '">Keluar kos</button></div>' : '') +
      debt + curLine +
      '<section class="kv glass"><div><span>Sewa per bulan</span><b>' + K.rp(p.sewa) + '</b></div><div><span>Periode sewa</span><b>Tgl ' + d + (d > 1 ? ' – tgl ' + (d - 1) : ' – akhir bulan') + '</b></div>' +
      '<div><span>Deposit</span><b>' + K.rp(p.deposit) + '</b></div>' + (p.hp ? '<div><span>No. HP</span><b>' + esc(p.hp) + '</b></div>' : '') + (p.catatan ? '<div><span>Catatan</span><b>' + esc(p.catatan) + '</b></div>' : '') + '</section>' +
      '</div><div class="col">' + '<div class="sec"><h2>Riwayat bayar</h2><span style="font-size:12px;color:var(--head-muted)">Total dibayar ' + K.rp(l.dibayar) + '</span></div><div class="list">' + rows + '</div>' + '</div></div>' + nav('kamar');
  }

  // ---------- Tagihan
  function viewTagihan() {
    const t = today(), d = mainDay();
    const label = ui.tagLabel || K.labelOf(t, d);
    const rows = [];
    db().penghuni.forEach((p) => {
      const l = K.ledger(p, db().pembayaran, t);
      const r = l.rows.find((x) => x.label === label);
      if (r) rows.push({ p, r });
    });
    rows.sort((a, b) => byKode(a.p, b.p));
    const belum = rows.filter((x) => x.r.selisih < 0), lunas = rows.filter((x) => x.r.selisih >= 0);
    const target = rows.reduce((s, x) => s + x.r.tagihan, 0), masuk = rows.reduce((s, x) => s + Math.min(x.r.total, x.r.tagihan), 0);
    const pct = target ? Math.round(masuk / target * 100) : 0;
    const range = K.periodRange(label, d);
    const list = (ui.tagTab === 'lunas' ? lunas : belum).map(({ p, r }) => '<button class="item glass" data-act="bayar:' + esc(p.id) + ':' + label + '"><span class="badge ' + (r.selisih < 0 ? (r.total > 0 ? 'st-warn' : 'st-late') : 'st-ok') + '">' + esc(kodeOf(p)) + '</span><span class="m"><b>' + esc(p.nama) + '</b><span>Dibayar ' + K.rp(r.total) + ' dari ' + K.rp(r.tagihan) + (r.bayar.length > 1 ? ' · ' + r.bayar.length + '× bayar' : '') + (r.selisih < 0 ? (r.telat ? ' · <b style="color:var(--red)">telat ' + Math.round((K.toD(today()) - K.toD(r.due)) / 864e5) + ' hari</b>' : ' · jatuh tempo ' + K.fmtDM(r.due)) : '') + '</span></span><span class="r">' +
      (r.selisih < 0 ? '<b>' + K.rp(-r.selisih) + '</b><span class="pill ' + (r.telat ? 'st-late">telat' : 'st-warn">sisa') + '</span>' : '<span class="pill st-ok">Lunas</span>') + '</span></button>').join('');
    const maxLabel = K.addMonths(K.labelOf(t, d), 1);
    return top('Tagihan', 'Periode ' + K.fmtDM(range.start) + ' – ' + K.fmtShort(range.end)) + banner() +
      '<div class="monthbar"><div class="lbl" style="color:var(--head-ink)"><b>' + K.labelName(label) + '</b><span>' + rows.length + ' penghuni</span></div><div class="row">' +
      '<button class="ibtn s" data-act="tag-prev" aria-label="Bulan sebelumnya">' + svg('kiri') + '</button><button class="ibtn s" data-act="tag-next" aria-label="Bulan berikutnya"' + (label >= maxLabel ? ' disabled' : '') + '>' + svg('kanan') + '</button></div></div>' +
      '<div class="cols"><div class="col">' + '<section class="hero"><div class="k"><span>Terkumpul</span><span>' + pct + '%</span></div><div class="v">' + K.rp(masuk) + '</div><div class="bar"><i style="width:' + Math.min(100, pct) + '%"></i></div><div class="k"><span>Target ' + K.rp(target) + '</span><b>Sisa ' + K.rp(target - masuk) + '</b></div></section>' +
      '<div class="seg"><button data-act="tagtab:belum" aria-pressed="' + (ui.tagTab !== 'lunas') + '">Belum lunas ' + belum.length + '</button><button data-act="tagtab:lunas" aria-pressed="' + (ui.tagTab === 'lunas') + '">Lunas ' + lunas.length + '</button></div>' +
      '</div><div class="col">' + '<div class="list">' + (list || '<div class="glass empty">' + (ui.tagTab === 'lunas' ? 'Belum ada yang lunas di bulan ini.' : 'Semua sudah lunas di bulan ini.') + '</div>') + '</div>' + '</div></div>' + nav('tagihan');
  }

  // ---------- Pengeluaran
  function viewPengeluaran() {
    const ym = ui.expYm, [y, m] = ym.split('-').map(Number);
    const all = db().pengeluaran.filter((e) => (e.tanggal || '').slice(0, 7) === ym).sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || ''));
    const total = all.reduce((s, e) => s + e.nominal, 0);
    const masuk = db().pembayaran.filter((b) => (b.tanggal || '').slice(0, 7) === ym).reduce((s, b) => s + b.nominal, 0);
    const cats = K.KATEGORI.map((c) => ({ c, sum: all.filter((e) => e.kategori === c).reduce((s, e) => s + e.nominal, 0) })).filter((x) => x.sum > 0);
    const shown = ui.expCat ? all.filter((e) => e.kategori === ui.expCat) : all;
    const seg = '<button data-act="expcat:" aria-pressed="' + !ui.expCat + '">Semua</button>' + cats.map((x) => '<button data-act="expcat:' + esc(x.c) + '" aria-pressed="' + (ui.expCat === x.c) + '">' + esc(x.c) + ' · ' + K.rpShort(x.sum) + '</button>').join('');
    const list = shown.map((e) => '<button class="item glass" data-act="exp-edit:' + esc(e.id) + '"><span class="badge st-empty" style="font-size:12px">' + K.toD(e.tanggal).getUTCDate() + '</span><span class="m"><b>' + esc(e.keterangan || e.kategori) + '</b><span>' + esc(e.kategori) + ' · ' + K.fmtShort(e.tanggal) + '</span></span><span class="r"><b>' + K.rp(e.nominal) + '</b></span></button>').join('');
    return top('Pengeluaran', 'Biaya operasional kos', '<button class="ibtn" data-act="exp-add" aria-label="Catat pengeluaran">' + svg('plus') + '</button>') + banner() +
      '<div class="monthbar"><div class="lbl" style="color:var(--head-ink)"><b>' + K.BULAN[m - 1] + ' ' + y + '</b><span>' + all.length + ' catatan</span></div><div class="row">' +
      '<button class="ibtn s" data-act="exp-prev" aria-label="Bulan sebelumnya">' + svg('kiri') + '</button><button class="ibtn s" data-act="exp-next" aria-label="Bulan berikutnya"' + (ym >= today().slice(0, 7) ? ' disabled' : '') + '>' + svg('kanan') + '</button></div></div>' +
      '<div class="cols"><div class="col">' + '<section class="hero"><div class="k"><span>Total pengeluaran</span><span>Pemasukan ' + K.rp(masuk) + '</span></div><div class="v">' + K.rp(total) + '</div><div class="k"><span>Laba bersih</span><b>' + K.rp(masuk - total) + '</b></div></section>' +
      (cats.length ? '<div class="seg">' + seg + '</div>' : '') +
      '</div><div class="col">' + '<div class="list">' + (list || '<div class="glass empty">Belum ada pengeluaran di bulan ini. Ketuk + untuk mencatat.</div>') + '</div>' + '</div></div>' + nav('pengeluaran');
  }

  // ---------- Pengaturan
  function viewPengaturan() {
    const th = THEMES.map((x) => '<button class="theme-opt glass" role="radio" aria-checked="' + (S.cfg.theme === x.id) + '" data-act="theme:' + x.id + '"><span class="mini" style="background:' + x.bg + '"><i style="height:16px;background:' + x.hero + '"></i><span style="display:grid;grid-template-columns:1fr 1fr;gap:3px"><i style="height:12px;background:' + x.t1 + '"></i><i style="height:12px;background:' + x.t2 + '"></i></span><i style="height:9px;width:22px;align-self:center;margin-top:auto;border-radius:5px;background:' + x.acc + '"></i></span><span class="m"><b>' + x.name + '</b><span>' + x.desc + '</span></span><span class="radio"></span></button>').join('');
    const sheet = S.cfg.mode === 'sheet';
    const q = S.queue().length;
    return top('Pengaturan', 'Tema, profil, dan data', '', back('#/')) +
      '<div class="cols"><div class="col">' + '<h2>Tema tampilan</h2><div class="list" role="radiogroup" aria-label="Tema tampilan">' + th + '</div>' +
      '</div><div class="col">' + '<h2>Profil</h2><form class="glass" data-form="profil" style="padding:14px;display:flex;flex-direction:column;gap:10px"><div class="grid2"><label class="field">Nama pemilik<input name="pemilik" value="' + esc(S.cfg.pemilik) + '" autocomplete="name"></label><label class="field">Nama kos<input name="kos" value="' + esc(S.cfg.kos) + '"></label></div><button class="btn" type="submit">Simpan profil</button></form>' +
      '<h2>Aturan tagihan</h2><form class="glass" data-form="aturan" style="padding:14px;display:flex;flex-direction:column;gap:10px"><label class="field">Jatuh tempo setiap periode<select name="tenggat">' + opts(Array.from({ length: 28 }, (_, i) => [i + 1, 'Tanggal ' + (i + 1)]), K.getTenggat()) + '</select></label>' +
      '<div class="note">Tagihan bulan berjalan baru dihitung telat dan masuk tunggakan setelah tanggal ini. Contoh: periode 25 Nov – 24 Des, jatuh tempo tanggal 5 → telat mulai 6 Des. Atur sama di HP dan tablet.</div><button class="btn" type="submit">Simpan aturan</button></form>' +
      '<h2>Data</h2><section class="glass" style="padding:14px;display:flex;flex-direction:column;gap:10px">' +
      (sheet
        ? '<div class="note">Tersambung ke Google Sheet. ' + (S.offline ? 'Saat ini offline.' : 'Sinkron terakhir: ' + (S.lastSync ? new Date(S.lastSync).toLocaleString('id-ID') : '-') + '.') + (q ? ' ' + q + ' perubahan menunggu dikirim.' : '') + '</div><div class="actions"><button class="btn" data-act="sync">' + svg('sync').replace('<svg', '<svg width="18" height="18" style="fill:none;stroke:currentColor;stroke-width:2"') + 'Sinkron sekarang</button><button class="btn ghost" data-act="disconnect">Putuskan</button></div>'
        : '<div class="note">Mode demo: data contoh tersimpan di HP ini saja. Sambungkan Google Sheet supaya data aman tersimpan dan bisa dibuka dari HP lain.</div>') +
      '<form data-form="koneksi" style="display:flex;flex-direction:column;gap:10px"><label class="field">Alamat Web App Apps Script<input name="url" type="url" inputmode="url" placeholder="https://script.google.com/macros/s/.../exec" value="' + esc(S.cfg.url) + '"></label>' +
      '<label class="field">Token rahasia<input name="token" value="' + esc(S.cfg.token) + '" autocomplete="off" spellcheck="false"></label><button class="btn" type="submit">' + (sheet ? 'Simpan & uji ulang' : 'Uji & sambungkan') + '</button></form></section>' +
      '<h2>Cadangan</h2><section class="glass" style="padding:14px;display:flex;flex-direction:column;gap:10px"><button class="btn ghost" data-act="export">Unduh cadangan (JSON)</button>' +
      (sheet ? '' : '<button class="btn danger" data-act="reset-demo">Kembalikan data demo ke awal</button>') + '</section>' +
      '<p style="font-size:12px;color:var(--head-muted);text-align:center">KosKu v1.2 · tanggal merah 2026–2027 sesuai SKB 3 Menteri</p>' + '</div></div>' + nav('pengaturan');
  }

  // ---------- lembar (form)
  function openSheet(html, onSubmit, onInput) {
    closeSheet();
    const scrim = document.createElement('div');
    scrim.className = 'scrim';
    scrim.innerHTML = '<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>' + html + '</div>';
    scrim.addEventListener('click', (e) => { if (e.target === scrim) closeSheet(); });
    document.body.appendChild(scrim);
    const form = $('form', scrim);
    if (form && onSubmit) form.addEventListener('submit', (e) => { e.preventDefault(); onSubmit(Object.fromEntries(new FormData(form)), form); });
    if (form && onInput) { form.addEventListener('input', () => onInput(form)); form.addEventListener('change', () => onInput(form)); onInput(form); }
    const first = $('input,select', scrim); if (first) setTimeout(() => first.focus({ preventScroll: true }), 50);
  }
  function closeSheet() { const s = $('.scrim'); if (s) s.remove(); }
  const opts = (list, val) => list.map((o) => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('');

  async function done(res, msg) {
    closeSheet();
    toast(res && res.queued ? 'Tersimpan di HP, akan dikirim saat online' : msg);
    render();
  }

  function sheetBayar(pid, label, bid) {
    const t = today();
    const editing = bid ? db().pembayaran.find((b) => b.id === bid) : null;
    const people = db().penghuni.filter((p) => isAktif(p) || (editing && p.id === editing.penghuni_id)).sort(byKode);
    if (!people.length) { toast('Belum ada penghuni'); return; }
    let p = penghuniById(editing ? editing.penghuni_id : pid) || null;
    if (!p) {
      const s = K.summary(db(), t);
      p = s.tunggak.length ? s.tunggak[0].p : people[0];
    }
    const start = editing ? { label: editing.periode, sisa: editing.nominal } : (label ? { label, sisa: 0 } : K.oldestUnpaid(p, db().pembayaran, t));
    const html = '<h3>' + (editing ? 'Ubah pembayaran' : 'Catat pembayaran') + '</h3><form style="display:flex;flex-direction:column;gap:12px">' +
      '<label class="field">Penghuni<select name="penghuni_id">' + opts(people.map((x) => [x.id, kodeOf(x) + ' · ' + x.nama]), p.id) + '</select></label>' +
      '<label class="field">Untuk bulan tagihan<select name="periode"></select></label>' +
      '<div class="note" data-info></div>' +
      '<div class="grid2"><label class="field">Tanggal bayar<input type="date" name="tanggal" required value="' + esc(editing ? editing.tanggal : t) + '"></label>' +
      '<label class="field">Nominal (Rp)<input name="nominal" inputmode="numeric" required value="' + (editing ? editing.nominal.toLocaleString('id-ID') : '') + '"></label></div>' +
      '<div class="grid2"><label class="field">Cara bayar<select name="metode">' + opts(K.METODE.map((x) => [x, x]), editing ? editing.metode : 'Transfer') + '</select></label>' +
      '<label class="field">Catatan<input name="catatan" value="' + esc(editing ? editing.catatan : '') + '" placeholder="opsional"></label></div>' +
      '<div class="actions">' + (editing ? '<button type="button" class="btn danger" data-act="pay-del:' + esc(editing.id) + '">Hapus</button>' : '<button type="button" class="btn ghost" data-act="close">Batal</button>') + '<button class="btn" type="submit">Simpan</button></div></form>';
    let lastPid = null, lastLabel = null, touched = !!editing;
    openSheet(html, async (f) => {
      const nominal = K.parseRp(f.nominal);
      if (!nominal) { toast('Isi nominal pembayaran'); return; }
      const row = { id: editing ? editing.id : K.uid('B'), penghuni_id: f.penghuni_id, periode: f.periode, tanggal: f.tanggal, nominal, metode: f.metode, catatan: f.catatan || '' };
      const res = await S.save('pembayaran', row);
      done(res, 'Pembayaran ' + K.rp(nominal) + ' tersimpan');
    }, (form) => {
      const pp = penghuniById(form.penghuni_id.value);
      const l = K.ledger(pp, db().pembayaran.filter((b) => !editing || b.id !== editing.id), t);
      if (pp.id !== lastPid) {
        const labels = l.rows.map((r) => r.label);
        const nextLb = K.addMonths(l.label, 1); labels.push(nextLb);
        const want = pp.id === (editing ? editing.penghuni_id : p.id) ? start.label : (K.oldestUnpaid(pp, db().pembayaran, t).label);
        form.periode.innerHTML = opts(labels.slice().reverse().map((lb) => {
          const r = l.rows.find((x) => x.label === lb);
          return [lb, K.labelName(lb) + (r ? (r.selisih < 0 ? ' · kurang ' + K.rpShort(-r.selisih) : ' · lunas') : ' · bayar di muka')];
        }), labels.includes(want) ? want : l.label);
        lastPid = pp.id; lastLabel = null;
      }
      const lb = form.periode.value, r = l.rows.find((x) => x.label === lb);
      const range = K.periodRange(lb, K.periodDay(pp));
      const sisa = r ? Math.max(0, -r.selisih) : pp.sewa;
      form.querySelector('[data-info]').textContent = 'Tagihan ' + K.labelName(lb) + ' (' + K.fmtDM(range.start) + ' – ' + K.fmtShort(range.end) + '): ' + K.rp(pp.sewa) + '. Sudah dibayar ' + K.rp(r ? r.total : 0) + ', sisa ' + K.rp(sisa) + '.';
      if (lb !== lastLabel && !touched) form.nominal.value = sisa ? sisa.toLocaleString('id-ID') : '';
      lastLabel = lb;
    });
    const n = $('.scrim [name="nominal"]');
    n.addEventListener('input', () => { touched = true; const v = K.parseRp(n.value); n.value = v ? v.toLocaleString('id-ID') : ''; });
  }

  function sheetKamar(kid) {
    const k = kid ? kamarById(kid) : null;
    openSheet('<h3>' + (k ? 'Ubah kamar ' + esc(k.kode) : 'Tambah kamar') + '</h3><form style="display:flex;flex-direction:column;gap:12px">' +
      '<div class="grid2"><label class="field">Kode kamar<input name="kode" required value="' + esc(k ? k.kode : '') + '" placeholder="mis. A-09"></label><label class="field">Lantai<input name="lantai" value="' + esc(k ? k.lantai : '') + '"></label></div>' +
      '<label class="field">Harga sewa per bulan (Rp)<input name="harga" inputmode="numeric" value="' + (k ? k.harga.toLocaleString('id-ID') : '') + '"></label>' +
      '<label class="field">Catatan<input name="catatan" value="' + esc(k ? k.catatan : '') + '" placeholder="mis. kamar mandi dalam"></label>' +
      '<div class="actions">' + (k ? '<button type="button" class="btn danger" data-act="kamar-del:' + esc(k.id) + '">Hapus</button>' : '<button type="button" class="btn ghost" data-act="close">Batal</button>') + '<button class="btn" type="submit">Simpan</button></div></form>',
    async (f) => {
      const kode = f.kode.trim();
      if (db().kamar.some((x) => x.kode.toLowerCase() === kode.toLowerCase() && (!k || x.id !== k.id))) { toast('Kode kamar ' + kode + ' sudah ada'); return; }
      const res = await S.save('kamar', { id: k ? k.id : K.uid('K'), kode, lantai: f.lantai, harga: K.parseRp(f.harga), catatan: f.catatan });
      done(res, 'Kamar ' + kode + ' tersimpan');
    });
  }

  function sheetPenghuni(pid, kid) {
    const p = pid ? penghuniById(pid) : null;
    const free = db().kamar.filter((k) => !occupant(k.id) || (p && k.id === p.kamar_id)).sort((a, b) => a.kode.localeCompare(b.kode, 'id', { numeric: true }));
    if (!free.length) { toast('Semua kamar terisi. Tambah kamar dulu.'); return; }
    const k0 = kamarById(kid || (p && p.kamar_id)) || free[0];
    openSheet('<h3>' + (p ? 'Ubah data ' + esc(p.nama) : 'Penghuni baru') + '</h3><form style="display:flex;flex-direction:column;gap:12px">' +
      '<label class="field">Nama<input name="nama" required value="' + esc(p ? p.nama : '') + '"></label>' +
      '<div class="grid2"><label class="field">Kamar<select name="kamar_id">' + opts(free.map((k) => [k.id, k.kode]), k0.id) + '</select></label><label class="field">Sewa per bulan (Rp)<input name="sewa" inputmode="numeric" required value="' + (p ? p.sewa : k0.harga).toLocaleString('id-ID') + '"></label></div>' +
      '<div class="grid2"><label class="field">Mulai tinggal<input type="date" name="mulai" required value="' + esc(p ? p.mulai : today()) + '"></label><label class="field">Tanggal periode<select name="tgl_periode">' + opts(Array.from({ length: 28 }, (_, i) => [i + 1, 'Tgl ' + (i + 1)]), p ? p.tgl_periode : 25) + '</select></label></div>' +
      '<div class="note">Tanggal periode 25 berarti tagihan Januari mencakup 25 Des – 24 Jan, seperti di tabel Excel Anda.</div>' +
      '<div class="grid2"><label class="field">Deposit (Rp)<input name="deposit" inputmode="numeric" value="' + (p ? p.deposit : 0).toLocaleString('id-ID') + '"></label><label class="field">No. HP<input name="hp" type="tel" value="' + esc(p ? p.hp : '') + '" placeholder="opsional"></label></div>' +
      '<label class="field">Catatan<input name="catatan" value="' + esc(p ? p.catatan : '') + '" placeholder="opsional"></label>' +
      '<div class="actions">' + (p ? '<button type="button" class="btn danger" data-act="penghuni-del:' + esc(p.id) + '">Hapus</button>' : '<button type="button" class="btn ghost" data-act="close">Batal</button>') + '<button class="btn" type="submit">Simpan</button></div></form>',
    async (f) => {
      const twin = db().penghuni.find((x) => x.kamar_id === f.kamar_id && isAktif(x) && (!p || x.id !== p.id));
      if (twin) { toast('Kamar ini sudah ditempati ' + twin.nama); return; }
      const row = Object.assign({}, p || { id: K.uid('P'), aktif: true, keluar: '' }, { nama: f.nama.trim(), kamar_id: f.kamar_id, sewa: K.parseRp(f.sewa), mulai: f.mulai, tgl_periode: Number(f.tgl_periode), deposit: K.parseRp(f.deposit), hp: f.hp, catatan: f.catatan });
      const res = await S.save('penghuni', row);
      done(res, row.nama + ' tersimpan');
      if (!p) location.hash = '#/penghuni/' + row.id;
    });
  }

  function sheetKeluar(pid) {
    const p = penghuniById(pid);
    openSheet('<h3>' + esc(p.nama) + ' keluar kos</h3><form style="display:flex;flex-direction:column;gap:12px"><label class="field">Tanggal keluar<input type="date" name="keluar" required value="' + today() + '"></label>' +
      '<div class="note">Kamar akan tercatat kosong. Riwayat bayar dan tunggakan tetap tersimpan.</div><div class="actions"><button type="button" class="btn ghost" data-act="close">Batal</button><button class="btn" type="submit">Simpan</button></div></form>',
    async (f) => { const res = await S.save('penghuni', Object.assign({}, p, { aktif: false, keluar: f.keluar })); done(res, p.nama + ' tercatat keluar'); });
  }

  function sheetExp(eid) {
    const e = eid ? db().pengeluaran.find((x) => x.id === eid) : null;
    const defDate = ui.expYm === today().slice(0, 7) ? today() : ui.expYm + '-01';
    openSheet('<h3>' + (e ? 'Ubah pengeluaran' : 'Catat pengeluaran') + '</h3><form style="display:flex;flex-direction:column;gap:12px">' +
      '<div class="grid2"><label class="field">Kategori<select name="kategori">' + opts(K.KATEGORI.map((x) => [x, x]), e ? e.kategori : (ui.expCat || 'Listrik')) + '</select></label><label class="field">Tanggal<input type="date" name="tanggal" required value="' + esc(e ? e.tanggal : defDate) + '"></label></div>' +
      '<label class="field">Nominal (Rp)<input name="nominal" inputmode="numeric" required value="' + (e ? e.nominal.toLocaleString('id-ID') : '') + '"></label>' +
      '<label class="field">Keterangan<input name="keterangan" value="' + esc(e ? e.keterangan : '') + '" placeholder="mis. ganti kran kamar B-02"></label>' +
      '<div class="actions">' + (e ? '<button type="button" class="btn danger" data-act="exp-del:' + esc(e.id) + '">Hapus</button>' : '<button type="button" class="btn ghost" data-act="close">Batal</button>') + '<button class="btn" type="submit">Simpan</button></div></form>',
    async (f) => {
      const nominal = K.parseRp(f.nominal);
      if (!nominal) { toast('Isi nominal pengeluaran'); return; }
      const res = await S.save('pengeluaran', { id: e ? e.id : K.uid('E'), tanggal: f.tanggal, kategori: f.kategori, nominal, keterangan: f.keterangan });
      ui.expYm = f.tanggal.slice(0, 7);
      done(res, 'Pengeluaran ' + K.rp(nominal) + ' tersimpan');
    });
    const n = $('.scrim [name="nominal"]');
    n.addEventListener('input', () => { const v = K.parseRp(n.value); n.value = v ? v.toLocaleString('id-ID') : ''; });
  }

  function sheetKamarKosong(kid) {
    const k = kamarById(kid);
    openSheet('<h3>Kamar ' + esc(k.kode) + ' kosong</h3><div class="note">Harga sewa ' + K.rp(k.harga) + (k.catatan ? ' · ' + esc(k.catatan) : '') + '</div>' +
      '<button class="btn block" data-act="penghuni-add:' + esc(k.id) + '">Isi dengan penghuni baru</button><button class="btn ghost block" data-act="kamar-edit:' + esc(k.id) + '">Ubah data kamar</button>');
  }

  function confirmSheet(msg, yes, onYes) {
    openSheet('<h3>' + msg + '</h3><div class="actions"><button class="btn ghost" data-act="close">Batal</button><button class="btn danger" data-confirm>' + yes + '</button></div>');
    $('.scrim [data-confirm]').addEventListener('click', onYes);
  }

  // ---------- toast
  let toastTimer = null;
  function toast(msg) {
    const old = $('.toast'); if (old) old.remove();
    const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = msg;
    document.body.appendChild(el); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.remove(), 2600);
  }

  // ---------- router & render
  function route() { return (location.hash.replace(/^#/, '') || '/').split('/').filter(Boolean); }
  function render() {
    applyTheme();
    const [page, id] = route();
    const view = { kamar: viewKamar, penghuni: () => viewPenghuni(id), tagihan: viewTagihan, pengeluaran: viewPengeluaran, pengaturan: viewPengaturan }[page] || viewHome;
    const app = $('#app');
    app.innerHTML = view();
    document.title = 'KosKu' + (page ? ' · ' + page.charAt(0).toUpperCase() + page.slice(1) : '');
  }

  // ---------- aksi
  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const [act, a1, a2] = el.dataset.act.split(':');
    const keepLink = (act === 'tagtab' || act === 'kamarf') && el.tagName === 'A';
    if (!keepLink) e.preventDefault();
    switch (act) {
      case 'close': closeSheet(); break;
      case 'theme': S.saveCfg({ theme: a1 }); render(); break;
      case 'day': ui.sel = a1; render(); break;
      case 'week-prev': ui.ws = K.addDays(ui.ws, -7); ui.sel = K.addDays(ui.sel, -7); render(); break;
      case 'week-next': ui.ws = K.addDays(ui.ws, 7); ui.sel = K.addDays(ui.sel, 7); render(); break;
      case 'week-today': ui.ws = K.mondayOf(today()); ui.sel = today(); render(); break;
      case 'bayar': sheetBayar(a1, a2); break;
      case 'pay-edit': sheetBayar(null, null, a1); break;
      case 'pay-del': confirmSheet('Hapus pembayaran ini?', 'Hapus', async () => { const r = await S.remove('pembayaran', a1); done(r, 'Pembayaran dihapus'); }); break;
      case 'kamarf': ui.kamarFilter = a1 === 'kosong' ? 'kosong' : a1; if (keepLink) return; render(); break;
      case 'kamar-tap': sheetKamarKosong(a1); break;
      case 'kamar-add': sheetKamar(); break;
      case 'kamar-edit': sheetKamar(a1); break;
      case 'kamar-del': {
        const used = db().penghuni.some((p) => p.kamar_id === a1);
        if (used) { toast('Kamar ini punya riwayat penghuni, tidak bisa dihapus'); break; }
        confirmSheet('Hapus kamar ini?', 'Hapus', async () => { const r = await S.remove('kamar', a1); done(r, 'Kamar dihapus'); });
        break;
      }
      case 'penghuni-add': sheetPenghuni(null, a1); break;
      case 'penghuni-edit': sheetPenghuni(a1); break;
      case 'penghuni-out': sheetKeluar(a1); break;
      case 'penghuni-del': {
        const p = penghuniById(a1), bayar = db().pembayaran.filter((b) => b.penghuni_id === a1);
        confirmSheet('Hapus ' + esc(p.nama) + ' beserta ' + bayar.length + ' catatan pembayarannya? Data yang dihapus tidak bisa dikembalikan.', 'Hapus permanen', async () => {
          const ops = bayar.map((b) => ({ action: 'delete', table: 'pembayaran', id: b.id })).concat([{ action: 'delete', table: 'penghuni', id: a1 }]);
          const r = await S.commit(ops);
          location.hash = '#/kamar';
          done(r, p.nama + ' dihapus');
        });
        break;
      }
      case 'tagtab': ui.tagTab = a1; if (keepLink) return; render(); break;
      case 'tag-prev': case 'tag-next': {
        const cur = ui.tagLabel || K.labelOf(today(), mainDay());
        ui.tagLabel = K.addMonths(cur, act === 'tag-prev' ? -1 : 1); render(); break;
      }
      case 'expcat': ui.expCat = a1 || null; render(); break;
      case 'exp-prev': ui.expYm = K.addMonths(ui.expYm, -1); ui.expCat = null; render(); break;
      case 'exp-next': ui.expYm = K.addMonths(ui.expYm, 1); ui.expCat = null; render(); break;
      case 'exp-add': sheetExp(); break;
      case 'exp-edit': sheetExp(a1); break;
      case 'exp-del': confirmSheet('Hapus pengeluaran ini?', 'Hapus', async () => { const r = await S.remove('pengeluaran', a1); done(r, 'Pengeluaran dihapus'); }); break;
      case 'sync': toast('Menyinkronkan…'); await S.load(); render(); toast(S.offline ? 'Masih offline: ' + (S.lastError || '') : 'Data terbaru sudah dimuat'); break;
      case 'disconnect': confirmSheet('Putuskan dari Google Sheet?', 'Putuskan', () => { S.saveCfg({ mode: 'demo' }); closeSheet(); S.load().then(render); toast('Kembali ke mode demo'); }); break;
      case 'export': {
        const blob = new Blob([S.exportJSON()], { type: 'application/json' });
        const url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url; a.download = 'kosku-cadangan-' + today() + '.json'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000); toast('Cadangan diunduh'); break;
      }
      case 'reset-demo': confirmSheet('Kembalikan data demo ke awal?', 'Kembalikan', async () => { S.resetDemo(); await S.load(); closeSheet(); render(); toast('Data demo dikembalikan'); }); break;
    }
  });

  document.addEventListener('submit', async (e) => {
    const f = e.target.closest('form[data-form]');
    if (!f) return;
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f));
    if (f.dataset.form === 'aturan') { S.saveCfg({ tenggat: Number(v.tenggat) }); K.setTenggat(v.tenggat); toast('Jatuh tempo: tanggal ' + v.tenggat + ' setiap periode'); render(); }
    if (f.dataset.form === 'profil') { S.saveCfg({ pemilik: v.pemilik.trim(), kos: v.kos.trim() }); toast('Profil tersimpan'); render(); }
    if (f.dataset.form === 'koneksi') {
      const url = v.url.trim(), token = v.token.trim();
      if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(url)) { toast('Alamat harus dari script.google.com'); return; }
      toast('Menguji sambungan…');
      const r = await S.test(url, token);
      if (!r.ok) { toast('Gagal: ' + r.error); return; }
      S.saveCfg({ mode: 'sheet', url, token });
      await S.load(); render();
      toast('Tersambung: ' + r.counts[0] + ' kamar, ' + r.counts[1] + ' penghuni, ' + r.counts[2] + ' pembayaran');
    }
  });

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
  window.addEventListener('hashchange', () => { closeSheet(); render(); window.scrollTo(0, 0); });
  window.addEventListener('online', async () => { if (S.cfg.mode === 'sheet') { await S.load(); render(); } });

  // ---------- mulai
  (async function start() {
    K.setTenggat(S.cfg.tenggat || 5);
    applyTheme();
    $('#app').innerHTML = '<div class="glass empty" style="margin-top:40vh">Memuat data…</div>';
    await S.load();
    render();
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  })();

  window.KosApp = { render, ui };
})();
