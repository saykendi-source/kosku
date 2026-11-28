/**
 * KosKu — backend Google Apps Script.
 * Pasang dari Google Sheet: Ekstensi → Apps Script, tempel file ini, simpan, lalu jalankan setup().
 * Aplikasi membaca/menulis 4 sheet: Kamar, Penghuni, Pembayaran, Pengeluaran.
 */

var TABLES = {
  kamar:       { sheet: 'Kamar',       cols: ['id', 'kode', 'lantai', 'harga', 'catatan'] },
  penghuni:    { sheet: 'Penghuni',    cols: ['id', 'nama', 'kamar_id', 'hp', 'mulai', 'tgl_periode', 'sewa', 'deposit', 'aktif', 'keluar', 'catatan'] },
  pembayaran:  { sheet: 'Pembayaran',  cols: ['id', 'penghuni_id', 'periode', 'tanggal', 'nominal', 'metode', 'catatan'] },
  pengeluaran: { sheet: 'Pengeluaran', cols: ['id', 'tanggal', 'kategori', 'nominal', 'keterangan'] }
};
// kolom yang disimpan sebagai teks agar Sheets tidak mengubahnya jadi tanggal/angka
var TEXT_COLS = ['id', 'kode', 'lantai', 'kamar_id', 'penghuni_id', 'hp', 'mulai', 'keluar', 'periode', 'tanggal'];
var TZ = 'Asia/Jakarta';
var BULAN = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];
var IMPOR_COLS = ['Kode Kamar', 'Nama Penghuni', 'Sewa', 'Tgl Periode', 'Mulai', 'Tahun', 'Bulan', 'Tanggal Bayar 1', 'Nominal 1', 'Tanggal Bayar 2', 'Nominal 2', 'Metode'];

// ---------------- menu di Google Sheet
function onOpen() {
  SpreadsheetApp.getUi().createMenu('KosKu')
    .addItem('1. Siapkan sheet & token', 'setup')
    .addItem('2. Impor data lama (sheet Impor_Lama)', 'imporLama')
    .addSeparator()
    .addItem('Tampilkan token', 'tampilkanToken')
    .addItem('Buat token baru', 'tokenBaru')
    .addToUi();
}

function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }

function setup() {
  var ss = ss_();
  Object.keys(TABLES).forEach(function (key) {
    var t = TABLES[key];
    var sh = ss.getSheetByName(t.sheet) || ss.insertSheet(t.sheet);
    var head = sh.getRange(1, 1, 1, t.cols.length);
    if (sh.getLastRow() === 0 || String(sh.getRange(1, 1).getValue()) !== 'id') head.setValues([t.cols]);
    head.setFontWeight('bold').setBackground('#F7C15A');
    sh.setFrozenRows(1);
    t.cols.forEach(function (c, i) { if (TEXT_COLS.indexOf(c) >= 0) sh.getRange(2, i + 1, sh.getMaxRows() - 1, 1).setNumberFormat('@'); });
  });
  var imp = ss.getSheetByName('Impor_Lama') || ss.insertSheet('Impor_Lama');
  if (imp.getLastRow() === 0) {
    imp.getRange(1, 1, 1, IMPOR_COLS.length).setValues([IMPOR_COLS]).setFontWeight('bold').setBackground('#9FD3B0');
    imp.setFrozenRows(1);
    imp.getRange('A1').setNote('Satu baris = satu bulan tagihan seorang penghuni. Isi seperti tabel Excel lama, lalu jalankan menu KosKu → 2. Impor data lama. Impor aman dijalankan berulang: pembayaran yang sudah ada tidak digandakan.');
  }
  var token = PropertiesService.getScriptProperties().getProperty('TOKEN');
  if (!token) { token = Utilities.getUuid().replace(/-/g, '').slice(0, 24); PropertiesService.getScriptProperties().setProperty('TOKEN', token); }
  tampil_('Sheet siap.\n\nToken rahasia (salin ke aplikasi KosKu → Pengaturan):\n' + token + '\n\nLangkah berikutnya: Terapkan → Deployment baru → Aplikasi web (Jalankan sebagai: Saya, Akses: Siapa saja), lalu salin URL-nya ke aplikasi.');
}

function tampilkanToken() { tampil_('Token rahasia:\n' + (PropertiesService.getScriptProperties().getProperty('TOKEN') || '(belum ada, jalankan setup)')); }
function tokenBaru() {
  var token = Utilities.getUuid().replace(/-/g, '').slice(0, 24);
  PropertiesService.getScriptProperties().setProperty('TOKEN', token);
  tampil_('Token baru:\n' + token + '\n\nToken lama tidak berlaku lagi. Perbarui juga di aplikasi.');
}
function tampil_(msg) { try { SpreadsheetApp.getUi().alert(msg); } catch (e) { Logger.log(msg); } }

// ---------------- API web
function doGet(e) {
  try {
    cekToken_(e.parameter.token);
    if (e.parameter.action === 'all') return json_(bacaSemua_());
    return json_({ ok: true, aplikasi: 'KosKu' });
  } catch (err) { return json_({ error: String(err.message || err) }); }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var body = JSON.parse(e.postData.contents || '{}');
    cekToken_(body.token);
    lock.waitLock(20000);
    var ops = body.ops || [];
    var cache = {};
    ops.forEach(function (op) {
      var t = TABLES[op.table];
      if (!t) throw new Error('Tabel tidak dikenal: ' + op.table);
      if (op.action === 'upsert') simpan_(t, op.row, cache);
      else if (op.action === 'delete') hapus_(t, op.id, cache);
      else throw new Error('Aksi tidak dikenal: ' + op.action);
    });
    SpreadsheetApp.flush();
    return json_({ ok: true, applied: ops.length });
  } catch (err) {
    return json_({ error: String(err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (e2) { /* abaikan */ }
  }
}

function cekToken_(token) {
  var saved = PropertiesService.getScriptProperties().getProperty('TOKEN');
  if (!saved) throw new Error('Token belum dibuat. Jalankan setup() di Apps Script.');
  if (!token || token !== saved) throw new Error('Token salah');
}
function json_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

// ---------------- baca/tulis
function bacaSemua_() {
  var out = {};
  Object.keys(TABLES).forEach(function (k) { out[k] = bacaTabel_(TABLES[k]); });
  return out;
}

function bacaTabel_(t) {
  var sh = ss_().getSheetByName(t.sheet);
  if (!sh || sh.getLastRow() < 2) return [];
  var vals = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
  var head = vals[0].map(String);
  var rows = [];
  for (var r = 1; r < vals.length; r++) {
    if (vals[r][0] === '' || vals[r][0] === null) continue;
    var o = {};
    head.forEach(function (h, i) { if (h) o[h] = nilai_(h, vals[r][i]); });
    rows.push(o);
  }
  return rows;
}

function nilai_(col, v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, col === 'periode' ? 'yyyy-MM' : 'yyyy-MM-dd');
  if (col === 'aktif') return !(v === false || String(v).toUpperCase() === 'FALSE');
  return v;
}

function indeks_(t, cache) {
  if (cache[t.sheet]) return cache[t.sheet];
  var sh = ss_().getSheetByName(t.sheet);
  if (!sh) throw new Error('Sheet ' + t.sheet + ' tidak ada. Jalankan setup().');
  var n = sh.getLastRow();
  var ids = n > 1 ? sh.getRange(2, 1, n - 1, 1).getValues().map(function (x) { return String(x[0]); }) : [];
  cache[t.sheet] = { sh: sh, ids: ids };
  return cache[t.sheet];
}

function simpan_(t, row, cache) {
  if (!row || !row.id) throw new Error('Data tanpa id');
  var ix = indeks_(t, cache);
  var vals = t.cols.map(function (c) {
    var v = row[c];
    if (v === undefined || v === null) return '';
    if (c === 'aktif') return v === false ? 'FALSE' : 'TRUE';
    return v;
  });
  var pos = ix.ids.indexOf(String(row.id));
  if (pos >= 0) ix.sh.getRange(pos + 2, 1, 1, vals.length).setValues([vals]);
  else { ix.sh.getRange(ix.ids.length + 2, 1, 1, vals.length).setValues([vals]); ix.ids.push(String(row.id)); }
}

function hapus_(t, id, cache) {
  var ix = indeks_(t, cache);
  var pos = ix.ids.indexOf(String(id));
  if (pos < 0) return;
  ix.sh.deleteRow(pos + 2);
  ix.ids.splice(pos, 1);
}

// ---------------- impor data lama dari sheet Impor_Lama
function imporLama() {
  var ss = ss_();
  var imp = ss.getSheetByName('Impor_Lama');
  if (!imp || imp.getLastRow() < 2) { tampil_('Sheet Impor_Lama masih kosong. Tempel data lama di sana dulu.'); return; }
  var vals = imp.getRange(1, 1, imp.getLastRow(), IMPOR_COLS.length).getValues();
  var head = vals[0].map(function (h) { return String(h).trim().toLowerCase(); });
  var col = function (name) { var i = head.indexOf(name.toLowerCase()); if (i < 0) throw new Error('Kolom "' + name + '" tidak ditemukan di Impor_Lama'); return i; };
  var C = {}; IMPOR_COLS.forEach(function (n) { C[n] = col(n); });

  var db = bacaSemua_();
  var cache = {};
  var hasil = { kamar: 0, penghuni: 0, bayar: 0, lewati: 0, baris: 0 };
  var errors = [];

  for (var r = 1; r < vals.length; r++) {
    var v = vals[r];
    var kode = String(v[C['Kode Kamar']]).trim(), nama = String(v[C['Nama Penghuni']]).trim();
    if (!kode || !nama) continue;
    hasil.baris++;
    try {
      var sewa = angka_(v[C['Sewa']]);
      var tglPer = parseInt(v[C['Tgl Periode']], 10) || 25;
      var tahun = parseInt(v[C['Tahun']], 10);
      var bulan = bulanKe_(v[C['Bulan']]);
      if (!tahun || !bulan) throw new Error('Tahun/Bulan tidak terbaca');
      var periode = tahun + '-' + ('0' + bulan).slice(-2);

      var kamar = db.kamar.filter(function (k) { return String(k.kode).toLowerCase() === kode.toLowerCase(); })[0];
      if (!kamar) {
        kamar = { id: 'K-' + kode.replace(/[^A-Za-z0-9]/g, ''), kode: kode, lantai: '', harga: sewa, catatan: '' };
        simpan_(TABLES.kamar, kamar, cache); db.kamar.push(kamar); hasil.kamar++;
      }
      var p = db.penghuni.filter(function (x) { return x.kamar_id === kamar.id && String(x.nama).toLowerCase() === nama.toLowerCase(); })[0];
      if (!p) {
        var lain = db.penghuni.filter(function (x) { return x.kamar_id === kamar.id && x.aktif !== false && !x.keluar; })[0];
        if (lain) throw new Error('Kamar ' + kode + ' sudah ditempati ' + lain.nama + '. Samakan nama atau kosongkan kamarnya dulu.');
        var mulai = tanggal_(v[C['Mulai']]) || awalPeriode_(periode, tglPer);
        p = { id: 'P-' + kode.replace(/[^A-Za-z0-9]/g, '') + '-' + nama.replace(/[^A-Za-z0-9]/g, '').slice(0, 12), nama: nama, kamar_id: kamar.id, hp: '', mulai: mulai,
          tgl_periode: tglPer, sewa: sewa, deposit: 0, aktif: true, keluar: '', catatan: 'Diimpor dari data lama' };
        simpan_(TABLES.penghuni, p, cache); db.penghuni.push(p); hasil.penghuni++;
      }
      [[C['Tanggal Bayar 1'], C['Nominal 1']], [C['Tanggal Bayar 2'], C['Nominal 2']]].forEach(function (pair) {
        var tgl = tanggal_(v[pair[0]]), nom = angka_(v[pair[1]]);
        if (!tgl || !nom) return;
        var id = 'IMP-' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, [p.id, periode, tgl, nom].join('|'))).slice(0, 16);
        if (db.pembayaran.some(function (b) { return b.id === id; })) { hasil.lewati++; return; }
        var b = { id: id, penghuni_id: p.id, periode: periode, tanggal: tgl, nominal: nom, metode: String(v[C['Metode']] || 'Transfer'), catatan: 'Impor data lama' };
        simpan_(TABLES.pembayaran, b, cache); db.pembayaran.push(b); hasil.bayar++;
      });
    } catch (err) { errors.push('Baris ' + (r + 1) + ': ' + err.message); }
  }
  SpreadsheetApp.flush();
  tampil_('Impor selesai.\n' + hasil.baris + ' baris dibaca\n' + hasil.kamar + ' kamar baru\n' + hasil.penghuni + ' penghuni baru\n' + hasil.bayar + ' pembayaran ditambahkan\n' +
    hasil.lewati + ' pembayaran dilewati (sudah pernah diimpor)' + (errors.length ? '\n\nPerlu dicek:\n' + errors.slice(0, 10).join('\n') : ''));
}

function angka_(v) { if (typeof v === 'number') return Math.round(v); return parseInt(String(v || '').replace(/[^\d]/g, ''), 10) || 0; }
function bulanKe_(v) {
  if (typeof v === 'number') return v >= 1 && v <= 12 ? v : 0;
  if (v instanceof Date) return v.getMonth() + 1;
  var s = String(v || '').trim().toLowerCase();
  if (/^\d+$/.test(s)) return parseInt(s, 10);
  for (var i = 0; i < 12; i++) if (BULAN[i].indexOf(s.slice(0, 3)) === 0) return i + 1;
  return 0;
}
function tanggal_(v) {
  if (!v && v !== 0) return '';
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  var s = String(v).trim();
  var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  m = s.match(/^(\d{1,2})[\s\/.-]+([A-Za-z]+|\d{1,2})[\s\/.-]+(\d{4})/);   // "02 Januari 2026" atau "02/01/2026"
  if (m) { var b = bulanKe_(m[2]); if (b) return m[3] + '-' + ('0' + b).slice(-2) + '-' + ('0' + m[1]).slice(-2); }
  return '';
}
function awalPeriode_(periode, d) {
  var y = parseInt(periode.slice(0, 4), 10), m = parseInt(periode.slice(5), 10);
  if (d <= 1) return periode + '-01';
  var dt = new Date(Date.UTC(y, m - 2, d));
  return Utilities.formatDate(dt, 'UTC', 'yyyy-MM-dd');
}
