# BankSampah (UAS) - Next.js + Tailwind CSS + Supabase

Aplikasi web bank sampah sesuai dokumen *Rancangan Sistem Aplikasi Web Bank Sampah (UAS)*.
Dua peran: **nasabah** dan **petugas**. Aturan utama: minimal tarik Rp20.000, saldo tersisa minimal Rp5.000,
7 jenis sampah (kg dan liter), harga dapat berubah, penjualan ke pengepul tiap 2 minggu (laba Rp500 per kg/liter) masuk kas operasional.

## Status pengujian (baca dulu)
Sudah diperiksa di lingkungan penyusun:
- `npm test`: 13 uji aturan bisnis lolos (semua skenario penarikan, perhitungan setoran Rp45.000, laba Rp112.500, impor CSV).
- Semua 48 berkas JavaScript/JSX lolos pemeriksaan sintaks dan seluruh import lokal terselesaikan.
- Komponen utama (form penarikan, setoran, penjualan, profil, sidebar, impor CSV) berhasil dirender dengan React.

**Belum** diperiksa (tidak ada internet/Supabase di lingkungan penyusun): `npm install`, `npm run build`, dan koneksi ke
Supabase sungguhan. Jalankan langkah di bawah dan, bila ada galat, perbaiki bertahap. Kemungkinan terbesar ada di
nama versi paket dan konfigurasi Supabase, bukan di logika aplikasi.

## Langkah menjalankan
1. **Buat proyek Supabase** (supabase.com), catat *Project URL* dan *anon/publishable key* (Project Settings > API).
2. **Database**: buka SQL Editor, jalankan `supabase/01-skrip-database.sql` **bagian demi bagian** (ada 5 bagian bertanda
   komentar `BAGIAN 1..5`), lalu jalankan `supabase/02-tambahan-untuk-aplikasi.sql`.
3. **Auth** (Authentication > URL Configuration): isi *Site URL* `http://localhost:3000` dan tambahkan
   *Redirect URLs* `http://localhost:3000/auth/confirm`. Untuk demo cepat, matikan *Confirm email*
   (Authentication > Sign In / Providers > Email). Bila dibiarkan aktif, nasabah harus klik tautan di email.
4. Salin `.env.example` menjadi `.env.local`, isi URL dan kunci publik. **Jangan** memakai service_role key.
5. `npm install` lalu `npm run dev`, buka http://localhost:3000.
6. **Buat akun petugas**: daftar lewat halaman `/daftar` (atau Authentication > Users > Add user), lalu di SQL Editor:
   `select jadikan_petugas('email-petugas@contoh.com');` Login ulang, Anda masuk ke dashboard petugas.
7. **Data awal**: login sebagai petugas > Data Nasabah > "Impor nasabah dari CSV", pakai `data-contoh-nasabah.csv`
   (atau data 142 nasabah Anda dengan kolom `nama,email,no_hp,alamat`).
8. **Deploy** (opsional): impor repo ke Vercel, isi 3 variabel `.env`, lalu ubah *Site URL* dan *Redirect URLs* di
   Supabase ke alamat Vercel.

## Rute
| Rute | Peran | Halaman |
|---|---|---|
| `/login`, `/daftar`, `/auth/confirm` | umum | Login, Buat Akun, tujuan tautan verifikasi email |
| `/nasabah/dashboard` | nasabah | Saldo, bisa ditarik, total sampah, jadwal setor, transaksi terbaru |
| `/nasabah/harga` | nasabah | Harga beli terkini |
| `/nasabah/riwayat-setoran` | nasabah | Riwayat setoran dengan filter tanggal |
| `/nasabah/penarikan` | nasabah | Ajukan penarikan + riwayat |
| `/nasabah/profil`, `/petugas/profil` | keduanya | Edit profil, ganti password |
| `/petugas/dashboard` | petugas | Ringkasan dan pengajuan menunggu |
| `/petugas/data-nasabah` | petugas | Kelola nasabah, impor CSV |
| `/petugas/jenis-sampah` | petugas | Jenis, satuan, harga |
| `/petugas/setoran` | petugas | Catat setoran + nota |
| `/petugas/penarikan` | petugas | Konfirmasi/tolak, penarikan langsung, tutup rekening |
| `/petugas/penjualan` | petugas | Penjualan ke pengepul (stok, laba) |
| `/petugas/kas` | petugas | Saldo kas, pengeluaran |
| `/petugas/laporan` | petugas | Laporan + cetak PDF |
| `/petugas/nota/[setoran|penarikan]/[id]` | petugas | Nota cetak |

(URL pada mockup di dokumen hanya ilustrasi; rute di atas yang dipakai aplikasi.)

## Di mana aturan bisnis diterapkan
- **Database (sumber kebenaran)**: fungsi `ajukan_penarikan`, `proses_penarikan`, `simpan_penarikan`, `tutup_rekening`,
  `simpan_setoran`, `simpan_penjualan`, `catat_kas_keluar`, `ubah_profil`. Aturan nominal dibaca dari tabel `pengaturan`.
- **Form** (`lib/aturan.js`): validasi yang sama hanya untuk umpan balik cepat; diuji di `tests/aturan.test.js`.
- **Keamanan**: RLS di semua tabel; kolom `saldo` dan `role` tidak bisa diubah langsung dari klien.

## Struktur singkat
```
app/            halaman (App Router), server actions di app/actions
components/     komponen bersama dan form klien
lib/            aturan bisnis, format, klien Supabase, helper auth
supabase/       skrip SQL 01 (inti) dan 02 (tambahan aplikasi)
tests/          uji aturan bisnis (node --test)
```

## Pemecahan masalah
- **`npm install` gagal karena versi `@supabase/ssr`**: jalankan `npm install @supabase/ssr@latest`.
- **"Ringkasan belum tersedia"** di dashboard petugas: skrip 02 belum dijalankan.
- **Nasabah tidak bisa login setelah daftar**: email belum diverifikasi; matikan *Confirm email* untuk demo atau cek Spam.
- **Email verifikasi tidak terkirim/terbatas**: layanan email bawaan Supabase dibatasi jumlahnya; pakai SMTP sendiri atau matikan verifikasi untuk demo.
- **Galat izin saat menambah nasabah**: pastikan skrip 01 bagian 5 dan skrip 02 (grant sequence) sudah dijalankan, dan akun Anda berperan petugas.
- **Dashboard petugas kosong setelah ganti peran**: logout lalu login lagi.
