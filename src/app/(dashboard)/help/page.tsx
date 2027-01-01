import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  CircleHelp,
  Coins,
  Lightbulb,
  Mail,
  PieChart,
  ReceiptText,
  Settings,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Bantuan",
};

const QUICK_STEPS = [
  {
    step: "01",
    title: "Siapkan Dompet",
    description: "Tambahkan dompet tunai, rekening bank, atau e-wallet beserta saldo awalnya.",
    href: "/accounts",
    actionLabel: "Buka Dompet",
    icon: Wallet,
    accent: "bg-[var(--primary)] text-[var(--primary-ink)]",
  },
  {
    step: "02",
    title: "Catat Transaksi",
    description:
      "Catat manual atau pakai Catat Cepat dengan AI cukup ketik kalimat santai, lengkap dengan struk bila perlu.",
    href: "/transactions",
    actionLabel: "Buka Transaksi",
    icon: ReceiptText,
    accent: "bg-[var(--success)] text-[var(--success-ink)]",
  },
  {
    step: "03",
    title: "Atur Anggaran",
    description: "Pasang batas belanja bulanan per kategori dan mulai target tabunganmu.",
    href: "/budgets",
    actionLabel: "Buka Anggaran",
    icon: PieChart,
    accent: "bg-[var(--warning)] text-[var(--ink)]",
  },
  {
    step: "04",
    title: "Pantau & Klaim Poin",
    description: "Cek pola belanja di Insight, unduh laporan, dan klaim poin dari misi bulanan.",
    href: "/insights",
    actionLabel: "Buka Insight",
    icon: Lightbulb,
    accent: "bg-[var(--reward)] text-[var(--reward-ink)]",
  },
] as const;

const FAQ_ITEMS = [
  {
    question: "Bagaimana cara kerja Catat Cepat dengan AI?",
    answer:
      "Di bagian atas halaman Transaksi, kamu cukup mengetik kalimat santai lengkap dengan nominal (misalnya: 'beli es kopi susu 28rb pake gopay' atau 'gaji masuk 5jt bca') lalu klik Isi Otomatis. AI akan menyiapkan isian form transaksi agar kamu tinjau dulu sebelum menekan Simpan Transaksi. Kuota harian dibatasi 20x per hari (reset harian WIB), dan kalimat yang lupa menyertakan nominal otomatis ditolak tanpa mengurangi kuota.",
  },
  {
    question: "Kenapa transfer antardompet tidak masuk ke pengeluaran?",
    answer:
      "Transfer hanya memindahkan uangmu sendiri dari satu dompet ke dompet lain (misalnya dari rekening bank ke e-wallet). Total kekayaanmu tidak berkurang, jadi DomTrack sengaja tidak menghitungnya sebagai pengeluaran maupun pemasukan agar laporan arus kas tetap akurat.",
  },
  {
    question: "Kenapa Total Saldo berbeda dengan Arus Kas bulan ini?",
    answer:
      "Total Saldo adalah gabungan saldo terkini dari seluruh dompet aktifmu sejak awal dipakai. Sedangkan Arus Kas, Pemasukan, dan Pengeluaran hanya menghitung transaksi pada periode bulan yang sedang kamu pilih.",
  },
  {
    question: "Bagaimana cara kerja Transaksi Rutin?",
    answer:
      "Transaksi Rutin membantu mencatat tagihan atau pemasukan berkala seperti gaji, kos, atau langganan. Jadwal yang sudah jatuh tempo bisa langsung dicatat ke daftar transaksi tanpa perlu mengetik ulang, dan DomTrack mencegah pencatatan ganda di tanggal yang sama.",
  },
  {
    question: "Bagaimana cara kerja Misi Bulanan, Poin, dan Gelar?",
    answer:
      "Setiap bulan ada 5 misi kebiasaan ringan di halaman Insight Finansial (tanpa syarat nominal besar). Setelah target terpenuhi, klik tombol Klaim untuk menambah poin dan naik jenjang gelar (Perintis hingga Maestro Finansial). Kalau ingin tampilan lebih polos, fitur ini bisa dimatikan kapan saja lewat Pengaturan.",
  },
  {
    question: "Bagaimana cara Backup dan Pulihkan data?",
    answer:
      "Masuk ke menu Pengaturan lalu buka tab Backup & Data. Kamu bisa mengunduh seluruh catatan keuanganmu dalam satu file JSON sebagai cadangan, atau memulihkannya kembali jika suatu saat dibutuhkan.",
  },
  {
    question: "Apakah data keuanganku aman?",
    answer:
      "Semua catatan keuangan, dompet, dan foto strukmu disimpan terpisah per akun dengan perlindungan akses tingkat baris (Row Level Security). Hanya akunmu yang dapat melihat dan mengubah data tersebut. Saat memakai Catat Cepat dengan AI, hanya kalimat singkat serta daftar nama dompet dan kategori aktif yang diproses, tanpa pernah mengirim email, kata sandi, ataupun saldo rekeningmu.",
  },
] as const;

const COLOR_LEGEND = [
  {
    label: "Hijau (Mint)",
    meaning: "Pemasukan, surplus arus kas, target aman, atau misi selesai.",
    swatch: "bg-[var(--success)]",
  },
  {
    label: "Merah (Coral)",
    meaning: "Pengeluaran, anggaran melewati batas, atau tagihan jatuh tempo.",
    swatch: "bg-[var(--danger)]",
  },
  {
    label: "Biru (Sky)",
    meaning: "Menu aktif, tombol utama, dan informasi pendukung.",
    swatch: "bg-[var(--primary)]",
  },
  {
    label: "Emas (Warm Gold)",
    meaning: "Jumlah poin, misi siap diklaim, dan jenjang gelar akun.",
    swatch: "bg-[var(--reward)]",
  },
] as const;

const SUPPORT_EMAIL = "baimibrahim088@gmail.com";

export default function HelpPage() {
  return (
    <div className="space-y-6 nb-enter">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Panduan Pengguna
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Pusat Bantuan</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Butuh panduan cepat atau ada fitur yang bikin bingung? Semua ringkasannya ada di sini.
          </p>
        </div>

        <Button asChild variant="secondary">
          <Link href="/settings">
            <Settings className="h-4 w-4" aria-hidden="true" />
            Buka Pengaturan
          </Link>
        </Button>
      </div>

      <section aria-label="Panduan cepat memulai" className="space-y-3">
        <div className="flex items-center gap-2">
          <CircleHelp className="h-4 w-4 text-[var(--ink)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[var(--ink)]">
            Mulai Cepat dalam 4 Langkah
          </h2>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step} className="flex flex-col justify-between">
                <CardContent className="flex h-full flex-col justify-between gap-3 p-3.5 sm:p-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        aria-hidden="true"
                        className={`flex h-9 w-9 shrink-0 items-center justify-center border-2 border-[var(--border-ink)] shadow-[2px_2px_0_var(--shadow-ink)] ${item.accent}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <Badge variant="default">Langkah {item.step}</Badge>
                    </div>
                    <h3 className="font-display text-base font-bold text-[var(--ink)]">
                      {item.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                      {item.description}
                    </p>
                  </div>

                  <div className="border-t-2 border-[var(--border-ink)]/15 pt-2.5">
                    <Link
                      href={item.href}
                      className="group font-display -my-2 inline-flex min-h-[44px] items-center gap-1 text-xs font-bold uppercase tracking-[0.05em] text-[var(--info-text)] underline-offset-4 hover:underline lg:-my-1 lg:min-h-[32px]"
                    >
                      {item.actionLabel}
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Pertanyaan yang Sering Ditanyakan</CardTitle>
          <CardDescription>
            Klik pertanyaan di bawah untuk melihat penjelasan singkatnya.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {FAQ_ITEMS.map((item) => (
            <details
              key={item.question}
              className="group border-2 border-[var(--border-ink)] bg-[var(--canvas)] open:bg-[var(--surface)] open:shadow-[2px_2px_0_var(--shadow-ink)]"
            >
              <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-bold text-[var(--ink)] transition-colors hover:bg-[var(--primary-soft)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--focus-ring)] [&::-webkit-details-marker]:hidden">
                <span>{item.question}</span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-150 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="border-t-2 border-[var(--border-ink)]/15 px-3.5 py-3 text-xs leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                {item.answer}
              </div>
            </details>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-12">
        <Card elevation="flat" className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Coins className="h-4 w-4 shrink-0" aria-hidden="true" />
              Arti Warna di DomTrack
            </CardTitle>
            <CardDescription>
              Panduan cepat membaca penanda warna di kartu, grafik, dan notifikasi.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2.5 sm:grid-cols-2">
            {COLOR_LEGEND.map((item) => (
              <div
                key={item.label}
                className="flex items-start gap-2.5 border-2 border-[var(--border-ink)] bg-[var(--canvas)] p-3"
              >
                <span
                  aria-hidden="true"
                  className={`mt-0.5 h-5 w-5 shrink-0 border-2 border-[var(--border-ink)] ${item.swatch}`}
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[var(--ink)]">{item.label}</p>
                  <p className="mt-0.5 text-xs leading-snug text-[var(--ink-muted)]">
                    {item.meaning}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card elevation="hero" className="bg-[var(--surface)] lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
              Masih Butuh Bantuan?
            </CardTitle>
            <CardDescription>
              Ketemu kendala, bug, atau punya saran fitur? Langsung kirim pesan lewat email, ya.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5">
            <div className="border-2 border-[var(--border-ink)] bg-[var(--canvas)] p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Email Dukungan
              </p>
              <p className="mt-1 break-all font-mono text-sm font-bold text-[var(--ink)]">
                {SUPPORT_EMAIL}
              </p>
            </div>

            <Button asChild className="w-full justify-center">
              <a href={`mailto:${SUPPORT_EMAIL}?subject=Bantuan%20DomTrack`}>
                <Mail className="h-4 w-4" aria-hidden="true" />
                Kirim Email Bantuan
              </a>
            </Button>

            <p className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--ink-muted)]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              DomTrack Personal Finance &middot; Jangan sertakan kata sandi di email.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
