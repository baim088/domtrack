# DomTrack — Personal Finance Management System

Aplikasi web pengelolaan keuangan pribadi berbasis **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, dan **Supabase** dengan gaya antarmuka **Raw Neubrutalism** (sudut `0px`, border solid, offset shadow tegas, palet warna *calm*).

## Fitur Phase 1 (Core Finance Management)
- **Authentication**: Registrasi, login, logout, lupa password, reset password, dan proteksi sesi via Supabase SSR + middleware.
- **Dashboard**: Total saldo seluruh akun, total pemasukan & pengeluaran per periode, arus kas bersih, grafik Pemasukan vs Pengeluaran (6 bulan), grafik Pengeluaran per Kategori, dan transaksi terbaru.
- **Akun & Dompet (`Accounts`)**: Kelola sumber dana `Tunai`, `Rekening Bank`, dan `E-Wallet`, halaman detail riwayat per akun, serta perhitungan saldo otomatis (`Saldo Awal + Pemasukan - Pengeluaran + Transfer Masuk - Transfer Keluar`).
- **Kategori (`Categories`)**: Pemisahan ketat kategori Pemasukan dan Pengeluaran dengan ikon Lucide & palet warna, serta sistem arsip (`is_archived`) untuk kategori yang sudah terpakai transaksi.
- **Transaksi (`Transactions`)**: Pencatatan pemasukan/pengeluaran, pencarian & filter (periode, jenis, akun, kategori), serta unggah bukti transaksi/struk ke bucket privat Supabase Storage (`receipts`).
- **Transfer Antar-Akun (`Transfers`)**: Pemindahan saldo antar-akun yang terpisah dari perhitungan pemasukan/pengeluaran.
- **Laporan Keuangan Dasar (`Reports`)**: Laporan harian, mingguan, bulanan, dan tahunan dengan grafik arus kas dan rincian kategori.

## Setup Lokal

### 1. Install Dependencies
```bash
npm install
```

### 2. Konfigurasi Supabase
1. Buat project baru di [Supabase](https://supabase.com).
2. Buka **Project Settings → API**, lalu salin `Project URL` dan `anon public key` ke file `.env.local` (lihat contoh di `.env.example`):
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```
3. Buka **SQL Editor** di Supabase Dashboard, lalu jalankan isi file `supabase/migrations/0001_phase1_core.sql`.
   Migration ini otomatis menyiapkan:
   - Tabel `profiles`, `accounts`, `categories`, `transactions`, dan `transfers`
   - View `account_balances` (`security_invoker = true`) untuk perhitungan saldo akurat
   - Trigger validasi integritas kepemilikan & jenis kategori
   - Trigger auto-seed akun `Tunai` dan kategori dasar saat user baru mendaftar
   - Kebijakan Row Level Security (RLS) ketat per `auth.uid()`
   - Bucket privat `receipts` beserta RLS policy Supabase Storage

### 3. Jalankan Aplikasi
```bash
npm run dev
```
Buka `http://localhost:3000`.
