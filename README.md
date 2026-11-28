# KosKu — Aplikasi Pemilik Kos (v1.2)

Aplikasi HP (PWA) untuk mencatat kamar, penghuni, tagihan sewa, pembayaran (bisa dicicil), dan pengeluaran kos.
Hanya dipakai pemilik. Data tersimpan di Google Sheet milik Anda lewat Google Apps Script, tanpa server sendiri.

## Isi folder

| File | Fungsi |
|---|---|
| `index.html`, `css/`, `js/`, `icons/`, `manifest.webmanifest`, `sw.js` | Aplikasinya. Unggah semuanya ke GitHub Pages. |
| `apps-script/Code.gs` | Backend. Ditempel di Apps Script milik Google Sheet. |
| `template/impor_pembayaran_lama.csv` | Data pembayaran lama Anda (Jan–Des 2026, sewa Rp 1.250.000, periode tgl 25–24), siap diimpor. |

## Fitur

- **Beranda**: sapaan, hari & tanggal, deretan tanggal mingguan dengan tanggal merah 2026–2027 (SKB 3 Menteri), pemasukan & laba bulan ini, ringkasan kamar, daftar penghuni yang menunggak.
- **Kamar**: denah kamar dengan status lunas / bulan ini belum / menunggak / kosong; tambah & ubah kamar; isi kamar kosong dengan penghuni baru.
- **Penghuni**: data sewa, periode, deposit; tunggakan; riwayat bayar per bulan (cicilan tampil satu per satu, bisa diubah/dihapus); catat keluar kos.
- **Tagihan**: per bulan tagihan, siapa yang belum lunas dan sisanya; ketuk untuk mencatat bayar.
- **Catat Bayar** (tombol tengah): otomatis memilih bulan tertua yang belum lunas dan mengisi sisa tagihannya.
- **Pengeluaran**: per bulan dan per kategori, laba bersih.
- **Pengaturan**: 5 tema (Klasik Pastel, Rose Gold, Kaca Pastel, Hijau Kaca, Kuning Ceria), profil, sambungan Google Sheet, unduh cadangan JSON.
- **Tetap jalan tanpa sinyal**: data terakhir tetap tampil; catatan yang dibuat saat offline disimpan di HP dan dikirim otomatis saat online.

Cara hitung tagihan sama dengan tabel Excel lama: dengan tanggal periode 25, tagihan **Januari** = 25 Des – 24 Jan.
"Tunggakan" menghitung bulan yang sudah lewat jatuh tempo. Jatuh tempo default tanggal 5 setiap periode (periode 25 Nov–24 Des → jatuh tempo 5 Des), bisa diubah di Pengaturan → Aturan tagihan.

## Pemasangan

### 1. Google Sheet + Apps Script
1. Buat Google Sheet baru, beri nama mis. **KosKu Data**.
2. **Ekstensi → Apps Script**. Hapus isi `Code.gs`, tempel isi `apps-script/Code.gs`, simpan.
3. Pilih fungsi `setup` lalu **Jalankan**. Izinkan akses (akun Anda sendiri).
   Sheet Kamar, Penghuni, Pembayaran, Pengeluaran, dan Impor_Lama dibuat, dan **token rahasia** muncul. Simpan tokennya.
   Token bisa dilihat lagi dari menu **KosKu → Tampilkan token** di Google Sheet.
4. **Terapkan → Deployment baru → jenis: Aplikasi web**.
   - Jalankan sebagai: **Saya**
   - Yang memiliki akses: **Siapa saja**
   Salin **URL aplikasi web** (berakhiran `/exec`).
   Tanpa token yang benar, URL ini tidak memberi data apa pun.

### 2. Impor data pembayaran lama
1. Di Google Sheet, buka sheet **Impor_Lama**.
2. **File → Impor → Unggah** `template/impor_pembayaran_lama.csv` → pilih *Ganti sheet saat ini*.
3. Ganti `(isi nama)` dengan nama penghuni kamar A-02 (dan kode kamar bila berbeda).
4. Menu **KosKu → 2. Impor data lama**. Kamar, penghuni, dan 14 pembayaran dibuat.
   Aman dijalankan ulang: pembayaran yang sama tidak digandakan.
   Untuk penghuni lain, tambahkan baris dengan format yang sama (satu baris = satu bulan; kolom Tanggal Bayar 2/Nominal 2 untuk cicilan kedua).

### 3. Pasang aplikasi di GitHub Pages
1. Buat repository baru (mis. `kosku`), unggah semua file kecuali folder `apps-script` dan `template` (boleh ikut diunggah, tidak dipakai).
2. **Settings → Pages → Branch: main / root → Save**. Tunggu sampai alamat `https://<username>.github.io/kosku/` aktif.
3. Buka alamat itu di Chrome HP → menu ⋮ → **Tambahkan ke layar utama / Instal aplikasi**.

### 4. Sambungkan
Di aplikasi: **Beranda → ikon palet → Pengaturan → Data**, tempel URL `/exec` dan token, lalu **Uji & sambungkan**.
Sebelum disambungkan, aplikasi berjalan dalam **mode demo** berisi data contoh (termasuk riwayat A-02 dari Excel) yang hanya tersimpan di HP.

## Memperbarui
- **Apps Script**: setelah mengubah `Code.gs`, pilih **Terapkan → Kelola deployment → ✎ → Versi: Baru → Terapkan** agar URL tetap sama.
- **Aplikasi**: unggah file baru ke GitHub, lalu naikkan `VERSI` di `sw.js` (mis. `kosku-v1.0.1`) supaya HP mengambil versi terbaru.
- **Tanggal merah 2028**: tambahkan di `LIBUR` dalam `js/core.js` setelah SKB 3 Menteri terbit. Tanggal Idulfitri/Iduladha mengikuti keputusan Menteri Agama, jadi periksa kembali bila ada perubahan.

## Struktur data di Google Sheet

| Sheet | Kolom |
|---|---|
| Kamar | id, kode, lantai, harga, catatan |
| Penghuni | id, nama, kamar_id, hp, mulai, tgl_periode, sewa, deposit, aktif, keluar, catatan |
| Pembayaran | id, penghuni_id, periode (YYYY-MM = bulan tagihan), tanggal, nominal, metode, catatan |
| Pengeluaran | id, tanggal, kategori, nominal, keterangan |

Tanggal disimpan sebagai teks `YYYY-MM-DD` supaya tidak bergeser zona waktu. Sebaiknya ubah data lewat aplikasi; bila mengubah langsung di Sheet, jangan ubah kolom `id`.
