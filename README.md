# KomisiKu — Personal Commission Tracker

Aplikasi PWA pribadi (*local-first* & *offline-first*) untuk mencatat, menghitung otomatis, dan memantau komisi pasien klinik harian, mingguan, dan bulanan.

## Fitur Utama

- **Kalkulasi Komisi Otomatis (WIB / `Asia/Jakarta`)**
  - **Shift Pagi (`09:00–16:59`)**: `Rp100.000` / pasien
  - **Shift Malam (`17:00–21:00`)**: `Rp150.000` / pasien
  - Peringatan otomatis di luar jam operasional tanpa mengisi komisi otomatis.
- **Input Cepat (< 5 Detik)** — tombol **Input Cepat 1-Tap** dan form `+ Tambah Pasien` dengan proteksi anti-duplikasi.
- **Dashboard & Laporan Interaktif** — ringkasan harian, mingguan, bulanan, custom date range, grafik 7 hari terakhir, dan grafik perbandingan Shift Pagi vs Malam.
- **Riwayat Lengkap** — pengelompokan per tanggal (`DD/MM/YYYY`), pencarian tanggal, filter shift, edit manual, dan hapus dengan konfirmasi.
- **Export & Backup Lokal** — Export CSV, Export Excel (`.xlsx`), Export Laporan Bulanan, serta Backup & Restore Database (`.json`).
- **100% Local-First & Offline** — semua data tersimpan lokal di `IndexedDB` perangkat (Dexie.js) + Service Worker PWA. Tidak memerlukan login atau backend.

## Deploy Cepat ke Vercel / Netlify

### Vercel
1. Masuk ke [vercel.com](https://vercel.com) → **Add New… → Project**.
2. Pilih repository GitHub ini lalu klik **Deploy** (Build Command `npm run build` dan Output Directory `dist` terdeteksi otomatis).

### Netlify
1. Masuk ke [app.netlify.com](https://app.netlify.com) → **Add new site → Import an existing project**.
2. Pilih repository GitHub ini → Build command: `npm run build`, Publish directory: `dist` → **Deploy site**.

## Cara Install di iPhone (Add to Home Screen)

1. Buka link HTTPS hasil deploy (Vercel/Netlify) menggunakan **Safari** di iPhone.
2. Ketuk ikon **Bagikan (Share)** (kotak dengan panah ke atas di bagian bawah Safari).
3. Gulir ke bawah dan pilih **Add to Home Screen (Tambah ke Layar Utama)**.
4. Ketuk **Add (Tambah)**.
5. Buka aplikasi dari Home Screen sekali saat terhubung internet agar cache offline aktif — setelah itu aplikasi dapat dipakai **100% offline**.

## Pengembangan Lokal

```bash
npm install
npm run dev
npm test
npm run build
```
