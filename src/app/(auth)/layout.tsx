import type { Metadata } from "next";
import { ShieldCheck, Wallet, ArrowLeftRight, BarChart3 } from "lucide-react";
import { DomTrackLogo } from "@/components/brand/domtrack-logo";

export const metadata: Metadata = {
  title: "Autentikasi",
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-[100dvh] grid-cols-1 bg-[var(--canvas)] md:grid-cols-12">
      <section className="flex flex-col justify-between border-b-[3px] border-[var(--border-ink)] bg-[var(--surface-subtle)] p-6 sm:p-10 md:col-span-5 md:border-b-0 md:border-r-[3px] lg:col-span-6">
        <DomTrackLogo size="lg" subtitle="Kelola Uangmu Lebih Mudah" />

        <div className="my-8 space-y-6 md:my-0">
          <h1 className="max-w-md text-3xl font-bold leading-tight tracking-tight text-black sm:text-4xl">
            Ngatur Uang Nggak Harus Ribet.
          </h1>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="border-2 border-black bg-white p-3.5 shadow-[2px_2px_0_#000]">
              <Wallet className="mb-2 h-5 w-5 text-black" aria-hidden="true" />
              <p className="font-display text-sm font-bold text-black">Semua Dompet di Satu Tempat</p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Saldo tunai, bank, dan e-wallet langsung terhitung otomatis.
              </p>
            </div>
            <div className="border-2 border-black bg-white p-3.5 shadow-[2px_2px_0_#000]">
              <ArrowLeftRight className="mb-2 h-5 w-5 text-black" aria-hidden="true" />
              <p className="font-display text-sm font-bold text-black">Pindah Saldo Tetap Rapi</p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Transfer antardompet nggak bakal bikin laporan pengeluaranmu berantakan.
              </p>
            </div>
            <div className="border-2 border-black bg-white p-3.5 shadow-[2px_2px_0_#000]">
              <BarChart3 className="mb-2 h-5 w-5 text-black" aria-hidden="true" />
              <p className="font-display text-sm font-bold text-black">Laporan Mudah Dibaca</p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Pantau arus kas harian sampai tahunan dengan grafik yang jelas.
              </p>
            </div>
            <div className="border-2 border-black bg-white p-3.5 shadow-[2px_2px_0_#000]">
              <ShieldCheck className="mb-2 h-5 w-5 text-black" aria-hidden="true" />
              <p className="font-display text-sm font-bold text-black">Privasi Terjaga</p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Semua catatan keuangan dan struk tersimpan aman khusus untuk akunmu.
              </p>
            </div>
          </div>
        </div>

        <p className="font-mono text-xs font-semibold text-black/80">
          DOMTRACK &middot; TEMAN KELOLA KEUANGAN PRIBADI
        </p>
      </section>

      <main className="flex items-center justify-center p-6 sm:p-10 md:col-span-7 lg:col-span-6">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
