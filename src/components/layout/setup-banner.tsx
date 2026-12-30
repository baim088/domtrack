import { Database, KeyRound, Terminal } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function SetupBanner() {
  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-2xl items-center px-4 py-10">
      <Card className="w-full border-[3px]">
        <CardHeader className="bg-[var(--primary)]">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
            <Database className="h-4 w-4" />
            Konfigurasi Supabase Diperlukan
          </div>
          <CardTitle className="text-2xl">
            DomTrack Siap Dihubungkan ke Supabase
          </CardTitle>
          <CardDescription className="text-[var(--ink)]">
            File{" "}
            <code className="border border-black bg-white px-1 font-mono text-xs">
              .env.local
            </code>{" "}
            masih berisi nilai placeholder. Ikuti 3 langkah berikut agar
            autentikasi, database, dan penyimpanan struk aktif.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ol className="space-y-3 text-sm">
            <li className="border-2 border-black bg-[var(--canvas)] p-3">
              <div className="flex items-center gap-2 font-bold">
                <KeyRound className="h-4 w-4 shrink-0" />
                1. Isi kredensial di .env.local
              </div>
              <p className="mt-1 text-[var(--ink-muted)]">
                Salin <strong>Project URL</strong> dan <strong>Anon Key</strong>{" "}
                dari Supabase Dashboard (Project Settings &rarr; API) ke{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> dan{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>
                .
              </p>
            </li>
            <li className="border-2 border-black bg-[var(--canvas)] p-3">
              <div className="flex items-center gap-2 font-bold">
                <Terminal className="h-4 w-4 shrink-0" />
                2. Jalankan SQL Migration Phase 1
              </div>
              <p className="mt-1 text-[var(--ink-muted)]">
                Buka <strong>SQL Editor</strong> di Supabase Dashboard, lalu
                jalankan isi file{" "}
                <code className="font-mono">
                  supabase/migrations/0001_phase1_core.sql
                </code>
                . Migration ini membuat 5 tabel inti, view saldo otomatis,
                trigger auto-seed, RLS, dan bucket privat{" "}
                <code className="font-mono">receipts</code>.
              </p>
            </li>
            <li className="border-2 border-black bg-[var(--canvas)] p-3">
              <div className="font-bold">3. Restart server Next.js</div>
              <p className="mt-1 text-[var(--ink-muted)]">
                Jalankan ulang <code className="font-mono">npm run dev</code>{" "}
                lalu muat ulang halaman ini.
              </p>
            </li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
