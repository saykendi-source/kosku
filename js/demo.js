/* KosKu — data contoh untuk mode demo (dipakai sebelum aplikasi disambungkan ke Google Sheet). */
(function (root) {
  'use strict';
  function demoData() {
    const kamar = [];
    ['A', 'B'].forEach((blok, bi) => {
      for (let i = 1; i <= 8; i++) {
        kamar.push({ id: 'K-' + blok + i, kode: blok + '-0' + i, lantai: String(bi + 1), harga: bi ? 1100000 : 1250000, catatan: '' });
      }
    });
    const nama = { A1: 'Fajar', A2: 'Nadia', A3: 'Rizky', A4: 'Putri', A5: 'Bagas', A7: 'Dimas', A8: 'Laras',
      B1: 'Yoga', B2: 'Sinta', B3: 'Hana', B5: 'Arif', B6: 'Wulan', B7: 'Kevin', B8: 'Salsa' };
    const penghuni = Object.keys(nama).map((k) => ({
      id: 'P-' + k, nama: nama[k], kamar_id: 'K-' + k, hp: '', mulai: k === 'A2' ? '2025-12-25' : '2026-08-25',
      tgl_periode: 25, sewa: k[0] === 'A' ? 1250000 : 1100000, deposit: 500000, aktif: true, keluar: '', catatan: ''
    }));
    const pembayaran = [];
    const add = (pid, periode, tanggal, nominal, metode) => pembayaran.push({ id: 'B-' + (pembayaran.length + 1), penghuni_id: pid, periode, tanggal, nominal, metode: metode || 'Transfer', catatan: '' });
    // Riwayat A-02 sesuai tabel Excel pemilik (Januari–November 2026)
    [['2026-01', '2026-01-02', 625000], ['2026-01', '2026-01-07', 625000], ['2026-02', '2026-02-02', 1000000],
      ['2026-03', '2026-03-07', 1250000], ['2026-04', '2026-04-02', 625000], ['2026-04', '2026-04-13', 250000],
      ['2026-05', '2026-05-01', 625000], ['2026-06', '2026-06-03', 625000], ['2026-07', '2026-07-10', 625000],
      ['2026-08', '2026-08-05', 625000], ['2026-09', '2026-09-01', 1250000], ['2026-10', '2026-10-03', 625000],
      ['2026-10', '2026-10-29', 625000], ['2026-11', '2026-11-22', 1000000]
    ].forEach((r) => add('P-A2', r[0], r[1], r[2]));
    // Penghuni lain: lunas September–November, beberapa sudah bayar Desember
    penghuni.filter((p) => p.id !== 'P-A2').forEach((p, i) => {
      ['2026-09', '2026-10', '2026-11'].forEach((lb, j) => {
        if (p.id === 'P-A3' && lb === '2026-11') return;            // Rizky belum bayar November
        if (p.id === 'P-B5' && lb === '2026-11') { add(p.id, lb, '2026-11-08', 600000, 'Tunai'); return; }
        const mm = lb.slice(5); const day = String(3 + ((i + j) % 6)).padStart(2, '0');
        const prevMonth = String(Number(mm) - 1).padStart(2, '0');
        add(p.id, lb, '2026-' + (Number(day) >= 25 ? prevMonth : mm) + '-' + day, p.sewa, i % 3 ? 'Transfer' : 'QRIS');
      });
      if (i % 2 === 0) add(p.id, '2026-12', '2026-11-' + String(25 + (i % 3)).padStart(2, '0'), p.sewa, 'Transfer');
    });
    const pengeluaran = [
      ['2026-11-05', 'Listrik', 2150000, 'Token & tagihan PLN'], ['2026-11-07', 'Air', 420000, 'Tagihan PDAM'],
      ['2026-11-10', 'Wi-Fi', 650000, 'Internet 2 lantai'], ['2026-11-15', 'Perbaikan', 350000, 'Servis pompa air'],
      ['2026-11-18', 'Kebersihan', 125000, 'Sabun, pel, kantong sampah'], ['2026-11-25', 'Kebersihan', 800000, 'Honor petugas kebersihan'],
      ['2026-10-05', 'Listrik', 2080000, 'Token & tagihan PLN'], ['2026-10-07', 'Air', 395000, 'Tagihan PDAM'],
      ['2026-10-10', 'Wi-Fi', 650000, 'Internet 2 lantai'], ['2026-10-25', 'Kebersihan', 800000, 'Honor petugas kebersihan']
    ].map((r, i) => ({ id: 'E-' + (i + 1), tanggal: r[0], kategori: r[1], nominal: r[2], keterangan: r[3] }));
    return { kamar, penghuni, pembayaran, pengeluaran };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = demoData;
  root.KosDemo = demoData;
})(typeof window !== 'undefined' ? window : globalThis);
