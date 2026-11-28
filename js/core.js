/* KosKu — logika inti: tanggal, tanggal merah, tagihan, ringkasan.
   Tidak menyentuh tampilan, jadi bisa diuji tanpa browser. */
(function (root) {
  'use strict';

  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  // ---------- tanggal (semua sebagai teks YYYY-MM-DD, dihitung di UTC agar tidak geser zona waktu)
  const pad = (n) => String(n).padStart(2, '0');
  const toD = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d || 1)); };
  const toK = (dt) => dt.toISOString().slice(0, 10);
  const addDays = (k, n) => { const dt = toD(k); dt.setUTCDate(dt.getUTCDate() + n); return toK(dt); };
  const ym = (y, m) => { const dt = new Date(Date.UTC(y, m - 1, 1)); return dt.getUTCFullYear() + '-' + pad(dt.getUTCMonth() + 1); };
  const addMonths = (label, n) => { const [y, m] = label.split('-').map(Number); return ym(y, m + n); };
  const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const todayKey = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
  const mondayOf = (k) => { const dt = toD(k); dt.setUTCDate(dt.getUTCDate() - ((dt.getUTCDay() + 6) % 7)); return toK(dt); };

  const fmtLong = (k) => { const d = toD(k); return HARI[d.getUTCDay()] + ', ' + d.getUTCDate() + ' ' + BULAN[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };
  const fmtShort = (k) => { if (!k) return '-'; const d = toD(k); return d.getUTCDate() + ' ' + BLN[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };
  const fmtDM = (k) => { const d = toD(k); return d.getUTCDate() + ' ' + BLN[d.getUTCMonth()]; };
  const labelName = (label) => { const [y, m] = label.split('-').map(Number); return BULAN[m - 1] + ' ' + y; };
  const labelShort = (label) => { const [y, m] = label.split('-').map(Number); return BLN[m - 1] + ' ' + y; };

  // ---------- uang
  const rp = (n) => (n < 0 ? '-' : '') + 'Rp ' + Math.abs(Math.round(n || 0)).toLocaleString('id-ID');
  const rpShort = (n) => {
    const a = Math.abs(n || 0), s = n < 0 ? '-' : '';
    if (a >= 1e9) return s + (a / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' M';
    if (a >= 1e6) return s + (a / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' jt';
    if (a >= 1e3) return s + Math.round(a / 1e3) + ' rb';
    return s + a;
  };
  const parseRp = (txt) => parseInt(String(txt || '').replace(/[^\d]/g, ''), 10) || 0;

  // ---------- tanggal merah (SKB 3 Menteri 2026 dan 2027)
  const L = 'Libur nasional', C = 'Cuti bersama';
  const LIBUR = {
    '2026-01-01': [L, 'Tahun Baru 2026 Masehi'], '2026-01-16': [L, 'Isra Mikraj Nabi Muhammad SAW'],
    '2026-02-16': [C, 'Tahun Baru Imlek'], '2026-02-17': [L, 'Tahun Baru Imlek 2577 Kongzili'],
    '2026-03-18': [C, 'Hari Suci Nyepi'], '2026-03-19': [L, 'Hari Suci Nyepi (Saka 1948)'],
    '2026-03-20': [C, 'Idulfitri 1447 H'], '2026-03-21': [L, 'Idulfitri 1447 H'], '2026-03-22': [L, 'Idulfitri 1447 H'],
    '2026-03-23': [C, 'Idulfitri 1447 H'], '2026-03-24': [C, 'Idulfitri 1447 H'],
    '2026-04-03': [L, 'Wafat Yesus Kristus'], '2026-04-05': [L, 'Kebangkitan Yesus Kristus (Paskah)'],
    '2026-05-01': [L, 'Hari Buruh Internasional'], '2026-05-14': [L, 'Kenaikan Yesus Kristus'], '2026-05-15': [C, 'Kenaikan Yesus Kristus'],
    '2026-05-27': [L, 'Iduladha 1447 H'], '2026-05-28': [C, 'Iduladha 1447 H'], '2026-05-31': [L, 'Hari Raya Waisak 2570 BE'],
    '2026-06-01': [L, 'Hari Lahir Pancasila'], '2026-06-16': [L, 'Tahun Baru Islam 1448 H'],
    '2026-08-17': [L, 'Proklamasi Kemerdekaan RI'], '2026-08-25': [L, 'Maulid Nabi Muhammad SAW'],
    '2026-12-24': [C, 'Hari Raya Natal'], '2026-12-25': [L, 'Hari Raya Natal'],
    '2027-01-01': [L, 'Tahun Baru 2027 Masehi'], '2027-01-05': [L, 'Isra Mikraj Nabi Muhammad SAW 1448 H'],
    '2027-02-05': [C, 'Tahun Baru Imlek'], '2027-02-06': [L, 'Tahun Baru Imlek 2578 Kongzili'],
    '2027-03-08': [L, 'Hari Suci Nyepi (Saka 1949)'], '2027-03-09': [C, 'Idulfitri 1448 H'],
    '2027-03-10': [L, 'Idulfitri 1448 H'], '2027-03-11': [L, 'Idulfitri 1448 H'], '2027-03-12': [C, 'Idulfitri 1448 H'], '2027-03-15': [C, 'Idulfitri 1448 H'],
    '2027-03-25': [C, 'Wafat Yesus Kristus'], '2027-03-26': [L, 'Wafat Yesus Kristus'], '2027-03-28': [L, 'Kebangkitan Yesus Kristus (Paskah)'],
    '2027-05-01': [L, 'Hari Buruh Internasional'], '2027-05-06': [L, 'Kenaikan Yesus Kristus'],
    '2027-05-17': [L, 'Iduladha 1448 H'], '2027-05-18': [C, 'Iduladha 1448 H'], '2027-05-19': [C, 'Hari Raya Waisak'], '2027-05-20': [L, 'Hari Raya Waisak 2571 BE'],
    '2027-06-01': [L, 'Hari Lahir Pancasila'], '2027-06-06': [L, 'Tahun Baru Islam 1449 H'],
    '2027-08-15': [L, 'Maulid Nabi Muhammad SAW'], '2027-08-17': [L, 'Proklamasi Kemerdekaan RI'],
    '2027-12-24': [C, 'Hari Raya Natal'], '2027-12-25': [L, 'Hari Raya Natal'], '2027-12-26': [L, 'Isra Mikraj Nabi Muhammad SAW 1449 H']
  };
  const libur = (k) => LIBUR[k] ? { jenis: LIBUR[k][0], nama: LIBUR[k][1], nasional: LIBUR[k][0] === L } : null;

  // ---------- periode tagihan
  // "Bulan tagihan" Januari 2026 dengan tanggal periode 25 = 25 Des 2025 s.d. 24 Jan 2026 (sama dengan tabel Excel).
  const periodDay = (p) => Math.min(28, Math.max(1, parseInt(p.tgl_periode, 10) || 1));
  const periodRange = (label, d) => {
    const [y, m] = label.split('-').map(Number);
    if (d <= 1) return { start: ym(y, m) + '-01', end: ym(y, m) + '-' + pad(daysInMonth(y, m)) };
    const prev = ym(y, m - 1);
    return { start: prev + '-' + pad(d), end: ym(y, m) + '-' + pad(d - 1) };
  };
  // Jatuh tempo: tanggal TENGGAT pertama yang jatuh di dalam periode (periode 25 Nov–24 Des, tenggat 5 → 5 Des).
  let TENGGAT = 5;
  const setTenggat = (n) => { TENGGAT = Math.min(28, Math.max(1, parseInt(n, 10) || 5)); };
  const getTenggat = () => TENGGAT;
  const dueDate = (label, d) => {
    const start = periodRange(label, d).start;
    const cand = start.slice(0, 8) + pad(TENGGAT);
    return cand >= start ? cand : addMonths(start.slice(0, 7), 1) + '-' + pad(TENGGAT);
  };
  const labelOf = (dateKey, d) => {
    const [y, m, day] = dateKey.split('-').map(Number);
    if (d <= 1) return ym(y, m);
    return day >= d ? ym(y, m + 1) : ym(y, m);
  };

  // Rincian tagihan seorang penghuni, dari bulan masuk sampai bulan berjalan (atau bulan keluar).
  function ledger(p, payments, today) {
    const d = periodDay(p);
    const sewa = Number(p.sewa) || 0;
    const first = labelOf(p.mulai || today, d);
    let last = labelOf(today, d);
    if (p.keluar && p.keluar < today) last = labelOf(addDays(p.keluar, -1), d);
    const mine = payments.filter((x) => x.penghuni_id === p.id);
    const rows = [];
    for (let lb = first, guard = 0; lb <= last && guard < 240; lb = addMonths(lb, 1), guard++) {
      const bayar = mine.filter((x) => x.periode === lb).sort((a, b) => (a.tanggal || '').localeCompare(b.tanggal || ''));
      const total = bayar.reduce((s, x) => s + (Number(x.nominal) || 0), 0);
      const r = periodRange(lb, d);
      const due = dueDate(lb, d);
      rows.push({ label: lb, start: r.start, end: r.end, due, telat: today > due && total < sewa, tagihan: sewa, bayar, total, selisih: total - sewa });
    }
    // pembayaran yang periodenya di luar rentang (mis. bayar di muka) tetap dihitung di total
    const extra = mine.filter((x) => !rows.some((r) => r.label === x.periode));
    const tagihan = rows.reduce((s, r) => s + r.tagihan, 0);
    const dibayar = rows.reduce((s, r) => s + r.total, 0) + extra.reduce((s, x) => s + (Number(x.nominal) || 0), 0);
    const kurang = rows.reduce((s, r) => s + Math.min(0, r.selisih), 0);
    const bulanKurang = rows.filter((r) => r.selisih < 0).length;
    // tunggakan = kekurangan di bulan yang sudah lewat jatuh tempo (bulan berjalan baru dihitung setelah tanggal tenggat)
    const lalu = rows.filter((r, i) => i < rows.length - 1 || r.telat);
    const tunggakan = lalu.reduce((s, r) => s + Math.min(0, r.selisih), 0);
    const bulanTunggak = lalu.filter((r) => r.selisih < 0).length;
    const lastPay = mine.slice().sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || ''))[0] || null;
    const current = rows[rows.length - 1] || null;
    return { rows, extra, tagihan, dibayar, kurang, bulanKurang, tunggakan, bulanTunggak, lastPay, current, label: last };
  }

  // Bulan tagihan paling lama yang belum lunas (untuk isi otomatis form Catat Bayar).
  function oldestUnpaid(p, payments, today) {
    const l = ledger(p, payments, today);
    const r = l.rows.find((x) => x.selisih < 0);
    return r ? { label: r.label, sisa: -r.selisih } : { label: l.label, sisa: Number(p.sewa) || 0 };
  }

  // Ringkasan Beranda
  function summary(db, today) {
    const aktif = db.penghuni.filter((p) => p.aktif !== false && p.aktif !== 'FALSE' && (!p.keluar || p.keluar >= today));
    const kamarTerisi = new Set(aktif.map((p) => p.kamar_id));
    const month = today.slice(0, 7);
    const masuk = db.pembayaran.filter((x) => (x.tanggal || '').slice(0, 7) === month).reduce((s, x) => s + (Number(x.nominal) || 0), 0);
    const keluar = db.pengeluaran.filter((x) => (x.tanggal || '').slice(0, 7) === month).reduce((s, x) => s + (Number(x.nominal) || 0), 0);
    let lunas = 0, belum = 0, totalKurang = 0, target = 0, terkumpul = 0;
    const tunggak = [];
    aktif.forEach((p) => {
      const l = ledger(p, db.pembayaran, today);
      const cur = l.current;
      if (cur) { target += cur.tagihan; terkumpul += Math.min(cur.total, cur.tagihan); }
      if (cur && cur.selisih >= 0) lunas++; else belum++;
      totalKurang += l.tunggakan;
      if (l.tunggakan < 0) tunggak.push({ p, l });
    });
    tunggak.sort((a, b) => a.l.tunggakan - b.l.tunggakan);
    return {
      aktif, kamarTotal: db.kamar.length, kamarTerisi: db.kamar.filter((k) => kamarTerisi.has(k.id)).length,
      kosong: db.kamar.filter((k) => !kamarTerisi.has(k.id)).length,
      masuk, keluar, laba: masuk - keluar, lunas, belum, totalKurang, target, terkumpul, tunggak
    };
  }

  const KATEGORI = ['Listrik', 'Air', 'Wi-Fi', 'Perbaikan', 'Kebersihan', 'Pajak & iuran', 'Lainnya'];
  const METODE = ['Transfer', 'Tunai', 'QRIS', 'Lainnya'];
  const uid = (pfx) => pfx + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  const api = {
    BULAN, BLN, HARI, KATEGORI, METODE, LIBUR,
    pad, toD, toK, addDays, addMonths, ym, todayKey, mondayOf,
    fmtLong, fmtShort, fmtDM, labelName, labelShort,
    rp, rpShort, parseRp, libur,
    periodDay, periodRange, labelOf, dueDate, setTenggat, getTenggat, ledger, oldestUnpaid, summary, uid
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.KosCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
