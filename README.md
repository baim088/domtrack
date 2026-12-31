<p align="center">
  <img src="./src/app/icon.svg" alt="Logo DomTrack" width="88" height="88" />
</p>

<h1 align="center">DomTrack</h1>

<p align="center">
  Aplikasi web pengelolaan keuangan pribadi untuk membantu kamu mencatat pemasukan, pengeluaran, memantau saldo berbagai dompet, mengatur anggaran, hingga merencanakan tabungan dalam satu tempat.
</p>

---

## Tentang DomTrack

DomTrack dirancang untuk penggunaan pribadi (personal finance) dengan antarmuka berbahasa Indonesia, mata uang Rupiah (IDR), dan tampilan responsif untuk desktop, tablet, maupun smartphone. Seluruh data keuangan tiap pengguna tersimpan terpisah dan dilindungi keamanan basis data di sisi server.

---

## Fitur yang Tersedia

### Keuangan Harian
- **Dashboard Ringkasan:** Menampilkan sapaan pengguna, total saldo seluruh dompet aktif, ringkasan pemasukan, pengeluaran, sisa anggaran, grafik arus kas 6 bulan, pembagian pengeluaran per kategori, transaksi terbaru, target tabungan, dan sorotan insight.
- **Dompet (`/accounts`):** Kelola berbagai sumber dana (Tunai, Rekening Bank, dan E-Wallet) lengkap dengan halaman detail saldo dan riwayat aktivitas per dompet. Saldo dihitung otomatis dengan rumus `Saldo Awal + Pemasukan - Pengeluaran + Transfer Masuk - Transfer Keluar`.
- **Transaksi (`/transactions`):** Catat, ubah, dan hapus pemasukan atau pengeluaran; cari berdasarkan judul/catatan; filter berdasarkan bulan, jenis, dompet, dan kategori; dilengkapi pagination (25 data per halaman) serta unggah bukti struk ke penyimpanan privat.
- **Transfer Antardompet (`/transfers`):** Pindahkan dana dari satu dompet ke dompet lain tanpa ikut terhitung sebagai pemasukan atau pengeluaran.
- **Kategori (`/categories`):** Kelola kategori pemasukan dan pengeluaran secara terpisah dengan pilihan ikon dan warna, serta fitur arsip untuk kategori yang sudah terpakai transaksi.

### Perencanaan Keuangan
- **Anggaran Bulanan (`/budgets`):** Tetapkan batas pengeluaran per kategori tiap bulan, salin anggaran dari bulan sebelumnya, dan pantau status pemakaian (`Aman`, `Hampir Habis`, `Melewati Batas`).
- **Target Tabungan (`/savings`):** Buat target tabungan lengkap dengan nominal dan tanggal target, lalu catat riwayat setoran maupun penarikan dana.
- **Transaksi Rutin (`/recurring`):** Jadwalkan pemasukan atau pengeluaran berulang (harian, mingguan, bulanan, tahunan) dan jalankan pencatatan jadwal jatuh tempo tanpa membuat transaksi ganda.
- **Utang dan Piutang (`/debts`):** Catat uang yang dipinjam maupun dipinjamkan, tanggal jatuh tempo, pembayaran cicilan bertahap, serta sisa nominal yang belum lunas.
- **Wishlist (`/wishlist`):** Simpan daftar barang yang ingin dibeli beserta estimasi harga, prioritas, tautan produk, dan hubungkan dengan target tabungan terkait.

### Analisis, Pengingat, & Kebiasaan Baik
- **Kalender Keuangan (`/calendar`):** Lihat seluruh aktivitas finansial (transaksi, transfer, jadwal rutin, jatuh tempo utang, target tabungan) berdasarkan tanggal per bulan.
- **Insight Finansial (`/insights`):** Ringkasan kebiasaan belanja berbasis data transaksi (rasio pengeluaran, perbandingan dengan bulan lalu, rata-rata harian, kategori terbesar, hari tanpa pengeluaran, serta sorotan tindakan).
- **Misi Bulan Ini, Poin, & Gelar (Opsional):** 5 misi bulanan ringan berbasis kebiasaan mencatat dan berhemat untuk mengumpulkan poin dan membuka 5 tingkat gelar (*Perintis* hingga *Maestro Finansial*) di halaman Profil. Fitur ini bisa diaktifkan atau dimatikan lewat Pengaturan.
- **Laporan Keuangan (`/reports`):** Laporan harian, mingguan, bulanan, dan tahunan dengan grafik arus kas, rincian kategori, perbandingan periode sebelumnya, serta ekspor ke format Excel (SpreadsheetML) dan cetak PDF.
- **Notifikasi & Pengingat (`/notifications`):** Pengingat anggaran mendekati/melewati batas, peringatan lonjakan belanja dibanding bulan lalu, jadwal rutin jatuh tempo, jatuh tempo utang, dan target tabungan. Tersedia juga dropdown lonceng di bar atas yang menampilkan 5 notifikasi terbaru.

### Keamanan, Preferensi, & Bantuan
- **Autentikasi Lengkap:** Daftar, masuk, keluar, lupa kata sandi (dengan pemeriksaan email terdaftar di server), dan atur ulang kata sandi.
- **Profil & Pengaturan (`/profile`, `/settings`):** Ubah nama profil, ubah kata sandi, pilih tema (**Terang**, **Gelap**, atau **Sistem**), atur format tanggal (`31 Des 2026`, `31/12/2026`, atau `2026-12-31`), atur preferensi notifikasi, dan aktif/nonaktifkan Misi & Poin.
- **Backup & Restore JSON:** Unduh seluruh data keuanganmu ke file JSON dan pulihkan kembali kapan saja (mendukung pemulihan lintas akun tanpa duplikasi kategori atau dompet bawaan).
- **Pusat Bantuan (`/help`):** Panduan mulai cepat 4 langkah, pertanyaan yang sering ditanyakan (FAQ), arti warna di aplikasi, dan kontak bantuan.

---

## Teknologi yang Digunakan

| Teknologi | Peran dalam Project |
| :--- | :--- |
| **Next.js 15 (App Router)** | Kerangka kerja web berbasis React yang menjalankan tampilan antarmuka (frontend) sekaligus logika server (backend) dalam satu project. |
| **TypeScript** | Bahasa pemrograman berbasis JavaScript dengan pengecekan tipe data agar kesalahan kode lebih cepat terdeteksi. |
| **Tailwind CSS v4** | Kerangka kerja CSS untuk menata tampilan, responsivitas mobile, dan mode Terang/Gelap melalui variabel warna. |
| **Radix UI** | Komponen antarmuka siap pakai yang aksesibel untuk dialog (popup), dropdown, dan menu pilihan. |
| **Zod** | Pustaka validasi untuk memastikan data form dan file backup sesuai format sebelum disimpan ke database. |
| **Supabase (PostgreSQL, Auth, Storage)** | Layanan backend untuk database (PostgreSQL), sistem login/akun (Auth), dan penyimpanan file struk privat (Storage). Keamanan data tiap pengguna diatur lewat **RLS (Row Level Security)**, yaitu aturan database agar akun hanya bisa mengakses datanya sendiri. |
| **Recharts** | Pustaka pembuat grafik batang dan grafik lingkaran untuk Dashboard dan Laporan. |
| **Lucide React** | Kumpulan ikon ringan yang digunakan di seluruh tombol dan menu aplikasi. |
| **Vercel** | Platform hosting untuk men-deploy aplikasi Next.js ke internet. |

---

## Cara Menjalankan di Komputer Lokal

### 1. Kebutuhan Awal
Pastikan perangkatmu sudah terpasang:
- **Node.js** (disarankan versi 20 LTS atau lebih baru) beserta **npm** (pengelola paket Node.js).
- **Git** (untuk menyalin kode project).
- Akun gratis di [Supabase](https://supabase.com) untuk database dan autentikasi.

### 2. Salin Repository & Pasang Dependensi
```bash
git clone <url-repository-github-kamu>
cd domtrack
npm install
```

### 3. Pengaturan Environment Variable
Environment variable adalah pengaturan rahasia (seperti alamat dan kunci koneksi database) yang disimpan di luar kode sumber agar tidak ikut terunggah ke GitHub.

1. Buat file baru bernama `.env.local` di folder utama project (kamu bisa menyalin dari `.env.example`).
2. Isi dengan nilai dari project Supabase milikmu (ganti contoh placeholder di bawah):
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```
   > **Cara menemukan URL & Key di Supabase:** Buka **Project Settings → Data API** untuk menyalin `Project URL`, lalu **Project Settings → API Keys → tab Legacy anon, service_role API keys** untuk menyalin kunci **`anon` `public`**. Jangan pernah memasukkan kunci `service_role` atau `secret` ke file ini.

### 4. Setup Database Supabase
1. Buat project baru di Supabase (disarankan memilih region **Southeast Asia / Singapore `ap-southeast-1`** agar akses dari Indonesia lebih cepat).
2. Buka menu **SQL Editor** di dashboard Supabase, lalu jalankan seluruh file migrasi SQL di folder `supabase/migrations/` **secara berurutan dari atas ke bawah**:
   1. `supabase/migrations/0001_phase1_core.sql` *(tabel inti, view saldo, trigger data awal akun baru, RLS, dan bucket privat `receipts`)*
   2. `supabase/migrations/0002_phase2a_budgets_savings.sql` *(anggaran bulanan & target tabungan)*
   3. `supabase/migrations/0003_phase2b_recurring_calendar.sql` *(transaksi rutin & dukungan kalender)*
   4. `supabase/migrations/0004_phase2c_debts_wishlist.sql` *(utang/piutang & wishlist)*
   5. `supabase/migrations/0005_phase3_notifications_preferences.sql` *(notifikasi & preferensi pengguna)*
   6. `supabase/migrations/0006_overspend_notifications.sql` *(jenis notifikasi lonjakan belanja)*
   7. `supabase/migrations/0007_check_registered_email.sql` *(fungsi cek email terdaftar untuk lupa kata sandi)*
   8. `supabase/migrations/0008_performance_indexes_rls_rpc.sql` *(indeks performa & fungsi agregasi SQL)*
   9. `supabase/migrations/0009_gamification_quests.sql` *(misi bulanan, poin, dan preferensi gamifikasi)*
3. Buka **Authentication → URL Configuration** di Supabase:
   - Atur **Site URL** ke `http://localhost:3000`.
   - Tambahkan `http://localhost:3000/auth/callback` ke daftar **Redirect URLs**.

### 5. Perintah Menjalankan Aplikasi
Semua perintah berikut sesuai dengan daftar `scripts` di `package.json`:

```bash
# Menjalankan server development (dengan hot reload / Turbopack)
npm run dev

# Memeriksa kualitas kode dan aturan ESLint
npm run lint

# Memeriksa kecocokan tipe data TypeScript tanpa membuat file build
npm run typecheck

# Membuat build siap produksi
npm run build

# Menjalankan aplikasi dari hasil build produksi (jalankan npm run build dulu)
npm run start
```

Setelah menjalankan `npm run dev`, buka browser dan akses `http://localhost:3000`.

---

## Struktur Folder Utama

```text
domtrack/
├── src/
│   ├── app/                  # Halaman & routing Next.js App Router
│   │   ├── (auth)/           # Halaman login, daftar, lupa & reset kata sandi
│   │   ├── (dashboard)/      # Seluruh halaman utama setelah login
│   │   ├── api/backup/       # Endpoint untuk unduh file backup JSON
│   │   ├── auth/callback/    # Penanganan callback verifikasi/reset Supabase Auth
│   │   ├── globals.css       # Variabel warna tema (Terang/Gelap) & gaya global
│   │   ├── icon.svg          # Logo & ikon aplikasi DomTrack
│   │   └── layout.tsx        # Kerangka HTML utama, font, & inisialisasi tema
│   ├── components/           # Komponen tampilan yang dipakai bersama antarfitur
│   │   ├── brand/            # Komponen logo DomTrack
│   │   ├── charts/           # Pembungkus grafik Recharts (termasuk lazy-load)
│   │   ├── layout/           # Sidebar, topbar, & menu lonceng notifikasi
│   │   ├── preferences/      # Provider format tanggal pilihan pengguna
│   │   ├── theme/            # Provider & tombol ganti mode Terang/Gelap/Sistem
│   │   └── ui/               # Komponen dasar (tombol, kartu, input, dialog, select, dll.)
│   ├── features/             # Modul per fitur (accounts, transactions, budgets, quests, dll.)
│   │                         # Masing-masing memisahkan queries, actions, schemas, & components
│   ├── lib/                  # Fungsi bantu umum (format Rupiah/tanggal WIB, ikon, utilitas,
│   │                         # serta klien, cache, & handler error Supabase)
│   ├── types/                # Definisi tipe data TypeScript & skema tabel Supabase
│   └── middleware.ts         # Pengaman sesi login & pengalihan halaman
├── supabase/
│   └── migrations/           # 9 file SQL pembentuk tabel, view, trigger, RPC, & RLS
├── .env.example              # Contoh template environment variable
├── next.config.ts            # Pengaturan Next.js (optimasi import & domain gambar)
├── package.json              # Daftar pustaka dan perintah npm
└── vercel.json               # Pengaturan region server Vercel (Singapore: sin1)
```

---

## Cara Deploy ke Vercel

1. **Unggah kode ke GitHub** (pastikan `.env.local` tidak ikut terunggah; file tersebut sudah terdaftar di `.gitignore`).
2. Masuk ke [Vercel](https://vercel.com), klik **Add New → Project**, lalu pilih repository DomTrack dari GitHub.
3. Pada bagian **Environment Variables**, tambahkan 3 variabel berikut (ganti dengan data project Supabase dan domain Vercel milikmu):
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   NEXT_PUBLIC_SITE_URL=https://your-app-domain.vercel.app
   ```
4. Klik **Deploy**. File `vercel.json` sudah mengarahkan serverless function ke region **Singapore (`sin1`)** agar dekat dengan database Supabase Singapore (`ap-southeast-1`).
5. **Perbarui URL Auth di Supabase** setelah deploy berhasil:
   - Buka **Supabase Dashboard → Authentication → URL Configuration**.
   - Ubah **Site URL** ke `https://your-app-domain.vercel.app`.
   - Tambahkan `https://your-app-domain.vercel.app/auth/callback` ke **Redirect URLs** agar tautan verifikasi email dan lupa kata sandi bekerja di domain produksi.
