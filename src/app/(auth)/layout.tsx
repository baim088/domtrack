import type { Metadata } from "next";
import { ShieldCheck, Wallet, ArrowLeftRight, BarChart3 } from "lucide-react";

export const metadata: Metadata = {
  title: "Autentikasi",
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-[100dvh] grid-cols-1 bg-[var(--canvas)] md:grid-cols-12">
      {/* Left Brand Panel */}
      <section className="flex flex-col justify-between border-b-[3px] border-black bg-[var(--primary)] p-6 sm:p-10 md:col-span-5 md:border-b-0 md:border-r-[3px] lg:col-span-6">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center border-2 border-black bg-white font-mono text-lg font-extrabold shadow-[3px_3px_0_#000]">
            DT
          </span>
          <div>
            <p className="text-xl font-extrabold leading-none tracking-tight text-black">DomTrack</p>
            <p className="mt-0.5 text-xs font-bold uppercase tracking-wider text-black/80">
              Track Your Money, Take Control
            </p>
          </div>
        </div>

        <div className="my-8 space-y-6 md:my-0">
          <h1 className="max-w-md text-3xl font-extrabold leading-tight tracking-tight text-black sm:text-4xl">
            Catat setiap rupiah, pantau semua dompet dalam satu layar.
          </h1>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="border-2 border-black bg-white p-3.5 shadow-[3px_3px_0_#000]">
              <Wallet className="mb-2 h-5 w-5 text-black" />
              <p className="text-sm font-bold text-black">Multi Sumber Dana</p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Tunai, rekening bank, dan e-wallet terhitung otomatis.
              </p>
            </div>
            <div className="border-2 border-black bg-white p-3.5 shadow-[3px_3px_0_#000]">
              <ArrowLeftRight className="mb-2 h-5 w-5 text-black" />
              <p className="text-sm font-bold text-black">Transfer Akurat</p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Pindah dana antar-akun tanpa mengacaukan arus kas.
              </p>
            </div>
            <div className="border-2 border-black bg-white p-3.5 shadow-[3px_3px_0_#000]">
              <BarChart3 className="mb-2 h-5 w-5 text-black" />
              <p className="text-sm font-bold text-black">Laporan Ringkas</p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Grafik arus kas dan kategori per periode harian hingga tahunan.
              </p>
            </div>
            <div className="border-2 border-black bg-white p-3.5 shadow-[3px_3px_0_#000]">
              <ShieldCheck className="mb-2 h-5 w-5 text-black" />
              <p className="text-sm font-bold text-black">Privasi Terlindungi</p>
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

      {/* Right Form Panel */}
      <section className="flex items-center justify-center p-6 sm:p-10 md:col-span-7 lg:col-span-6">
        <div className="w-full max-w-md">{children}</div>
      </section>
    </div>
  );
}
