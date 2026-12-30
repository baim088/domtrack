import type { Metadata } from "next";
import { ShieldCheck, Wallet, ArrowLeftRight, BarChart3 } from "lucide-react";

export const metadata: Metadata = {
  title: "Autentikasi",
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-[100dvh] grid-cols-1 bg-[var(--canvas)] md:grid-cols-12">
      <section className="flex flex-col justify-between border-b-[3px] border-[var(--border-ink)] bg-[var(--surface-subtle)] p-6 sm:p-10 md:col-span-5 md:border-b-0 md:border-r-[3px] lg:col-span-6">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-11 w-11 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--primary)] font-mono text-lg font-extrabold text-[var(--ink)] shadow-[3px_3px_0_var(--shadow-ink)]"
          >
            DT
          </span>
          <div>
            <p className="font-display text-xl font-bold uppercase leading-none tracking-[0.04em] text-[var(--ink)]">
              DOMTRACK
            </p>
            <p className="mt-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
              Track Your Money, Take Control
            </p>
          </div>
        </div>

        <div className="my-8 space-y-6 md:my-0">
          <h1 className="max-w-md text-3xl font-bold leading-tight tracking-tight text-black sm:text-4xl">
            Catat Setiap Rupiah, Pantau Semua Dompet.
          </h1>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="border-2 border-black bg-white p-3.5 shadow-[2px_2px_0_#000]">
              <Wallet className="mb-2 h-5 w-5 text-black" aria-hidden="true" />
              <p className="font-display text-sm font-bold text-black">Multi Sumber Dana</p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Tunai, rekening bank, dan e-wallet terhitung otomatis.
              </p>
            </div>
            <div className="border-2 border-black bg-white p-3.5 shadow-[2px_2px_0_#000]">
              <ArrowLeftRight className="mb-2 h-5 w-5 text-black" aria-hidden="true" />
              <p className="font-display text-sm font-bold text-black">Transfer Akurat</p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Pindah dana antar-akun tanpa mengacaukan arus kas.
              </p>
            </div>
            <div className="border-2 border-black bg-white p-3.5 shadow-[2px_2px_0_#000]">
              <BarChart3 className="mb-2 h-5 w-5 text-black" aria-hidden="true" />
              <p className="font-display text-sm font-bold text-black">Laporan Ringkas</p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Grafik arus kas dan kategori per periode harian hingga tahunan.
              </p>
            </div>
            <div className="border-2 border-black bg-white p-3.5 shadow-[2px_2px_0_#000]">
              <ShieldCheck className="mb-2 h-5 w-5 text-black" aria-hidden="true" />
              <p className="font-display text-sm font-bold text-black">Privasi Terlindungi</p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Data dan bukti struk diproteksi Row Level Security per akun.
              </p>
            </div>
          </div>
        </div>

        <p className="font-mono text-xs font-semibold text-black/80">
          DOMTRACK &middot; PERSONAL FINANCE SYSTEM
        </p>
      </section>

      <main className="flex items-center justify-center p-6 sm:p-10 md:col-span-7 lg:col-span-6">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
