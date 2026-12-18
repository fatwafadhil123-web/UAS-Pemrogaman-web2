# BayarKita

> Bayar apa aja, tinggal klik.

**BayarKita** adalah aplikasi web frontend untuk mensimulasikan pembayaran tagihan rutin (listrik PLN, PDAM, internet, seminar), biaya kuliah/SPP, serta pengisian pulsa dan paket data. Seluruh aplikasi berjalan di sisi klien tanpa backend, dibuat dengan HTML5, CSS3, dan Vanilla JavaScript (ES6+). Data disimpan di `localStorage`.

Dibuat untuk tugas mata kuliah **Pemrograman Web 2**.

| | |
|---|---|
| Nama | Fatwa Fadhil Ramadhani |
| NIM | 231011401061 |
| Kelas | 07 TPLE 017 |
| Program Studi | Teknik Informatika, Universitas Pamulang |
| Dosen Pengampu | Fajar Agung Nugroho, S.Kom, M.Kom |
| Fokus tampilan | Desktop (NIM ganjil), tetap responsif untuk tablet dan mobile |

> Semua transaksi hanya simulasi. Tidak ada uang sungguhan yang berpindah.

## Cara menjalankan

1. Unduh atau clone repositori ini.
2. Buka file `index.html` langsung di browser (Chrome, Edge, atau Firefox terbaru). Tidak perlu server, `npm`, atau instalasi apa pun.
3. Gunakan koneksi internet saat pertama kali membuka, karena font, ikon, dan library (Font Awesome, qrcode.js, jsPDF, Chart.js) dimuat lewat CDN.

Opsional: jalankan server lokal, misalnya `python -m http.server 8000`, lalu buka `http://localhost:8000`.

## Daftar fitur

**Halaman (SPA dengan hash router)**
- **Beranda**: saldo simulasi, statistik, akses cepat 6 layanan, carousel promo, 5 transaksi terakhir.
- **Bayar Tagihan**: tab PLN, PDAM, Internet, dan Seminar. Alur: input nomor, Cek Tagihan, hasil tagihan (pokok, denda, total, jatuh tempo), pilih metode, bayar, struk.
- **Biaya Kuliah / SPP**: input NIM (12 digit), daftar 6-8 cicilan dengan checkbox, total otomatis, bayar beberapa cicilan sekaligus, plus cek detail Kode Tagihan (15 digit).
- **Isi Pulsa & Paket**: 6 provider (Telkomsel, XL, Indosat, Tri, Smartfren, Axis), deteksi provider otomatis dari prefix nomor, nominal preset atau custom, paket data, preview pembelian.
- **Riwayat Transaksi**: tabel dengan filter (kata kunci, kategori, metode, rentang tanggal), grafik donut pengeluaran per kategori, klik baris untuk melihat struk, hapus riwayat.
- **Profil**: login pura-pura (nama dan NIM), top up saldo simulasi, reset semua data.
- **Bantuan**: FAQ accordion dan info kontak.

**Metode pembayaran (3 metode)**
- **Virtual Account**: pilih bank (BCA, BNI, Mandiri, BRI), nomor VA unik, tombol salin, instruksi transfer ATM dan m-banking. Biaya admin Rp2.500.
- **QRIS**: QR code simulasi dengan countdown 5 menit, bisa dibuat ulang setelah kedaluwarsa. Gratis biaya admin.
- **Teller / Kasir**: kode pembayaran 8 karakter dan daftar lokasi kantor. Biaya admin Rp5.000.

**Fitur pendukung**
- Validasi form real-time dan saat submit dengan pesan error yang spesifik.
- Loading state (spinner dan overlay), simulasi API dengan `setTimeout` 800-1500 ms.
- Toast notifikasi (sukses, error, info, peringatan) dan modal konfirmasi.
- Struk pembayaran: cetak (`window.print()` dengan CSS print) dan unduh PDF (jsPDF).
- Dark mode dan light mode (tersimpan, mengikuti preferensi sistem saat pertama kali).
- Dynamic content: semua data tagihan, tabel, dan riwayat dirender lewat JavaScript.
- Aksesibilitas: HTML semantik, atribut ARIA, navigasi keyboard, focus trap pada modal, dukungan `prefers-reduced-motion`.
- Responsif: sidebar tetap di desktop, drawer di tablet dan mobile.

**Edge case yang ditangani**
NIM tidak terdaftar, tagihan sudah lunas, nomor HP tidak valid, nomor HP tidak cocok dengan provider, klik bayar tanpa memilih metode atau cicilan, QRIS kedaluwarsa, nomor pelanggan atau kode tagihan tidak ditemukan, hapus riwayat.

## Data uji (dummy)

| Kategori | Contoh yang bisa dicoba |
|---|---|
| PLN | `532100123456` (biasa), `532100345678` (kena denda), `532100567890` (sudah lunas) |
| PDAM | `4410023001`, `4410023002` (kena denda), `4410023003` |
| Internet | `120345678901`, `230456789012`, `340567890123` (kena denda) |
| Seminar | `SEM-2026-A01`, `SEM-2026-B07`, `SEM-2026-C15` |
| NIM SPP | `231011401061` (7 cicilan), `231011401072` (6 cicilan), `231011401085` (8 cicilan, semua lunas) |
| Kode tagihan | `986248962486438` (Tagihan UTS, Semester 20252, Belum Lunas) |
| Nomor HP | `081234567890` (Telkomsel), `0817...` (XL), `0895...` (Tri) |

## Struktur proyek

```
bayarkita/
├── index.html
├── README.md
├── assets/
│   ├── img/            # logo, banner, logo provider
│   └── screenshots/    # gambar untuk README
├── css/
│   ├── variables.css   # token desain (warna, radius, bayangan, dark mode)
│   ├── base.css        # reset dan tipografi
│   ├── layout.css      # sidebar, topbar, grid, responsif
│   ├── components.css  # tombol, kartu, form, tabel, badge
│   ├── modal-toast.css # modal, toast, overlay loading
│   ├── pages.css       # gaya khusus tiap halaman
│   └── print.css       # gaya cetak struk
└── js/
    ├── data/           # data dummy: bills, spp, providers, payments, faq
    ├── utils/          # format, validators, dom, storage, generators, delay
    ├── core/           # state, router, events
    ├── components/     # modal, toast, spinner, theme, payment-method, receipt
    ├── views/          # dashboard, bills, spp, topup, history, profile, help
    └── main.js         # titik masuk aplikasi
```

Aplikasi memakai satu namespace global `window.BK` dan tidak memakai ES modules, sehingga bisa dibuka langsung dengan protokol `file://`.

## Teknologi

HTML5, CSS3 (Flexbox, Grid, Custom Properties), Vanilla JavaScript ES6+, `localStorage`. Library via CDN: Font Awesome 6, qrcode.js, jsPDF, Chart.js, dan font Plus Jakarta Sans.

## Penyimpanan data (`localStorage`)

`bk_user`, `bk_balance`, `bk_transactions`, `bk_paid_bills`, `bk_spp_paid`, `bk_theme`. Semua data bisa dihapus dari halaman Profil lewat tombol **Reset semua data**.

## Screenshot

ada di github
assets/
│   ├── img/            # logo, banner, logo provider
│   └── screenshots/    # screenshots untuk README
          └── MOBILE/
          └── DEKSTOP/

## Tautan

- Demo: https://fatwafadhil123-web.github.io/UAS-Pemrogaman-web2 
- Video tutorial (maks. 5 menit): https://www.youtube.com/watch?v=kw5OcIQsDQo
- Repositori: https://github.com/fatwafadhil123-web/UAS-Pemrogaman-web2
