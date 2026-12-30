"use client";

import * as React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface DashboardErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function DashboardError({ error, reset }: DashboardErrorProps) {
  React.useEffect(() => {
    console.error("Dashboard route error:", error);
  }, [error]);

  return (
    <Card elevation="hero" className="bg-[var(--surface)]">
      <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--danger)] shadow-[3px_3px_0_var(--shadow-ink)]">
          <AlertTriangle className="h-6 w-6 text-[var(--ink)]" aria-hidden="true" />
        </div>
        <h2 className="text-xl font-bold text-[var(--ink)]">Gagal Memuat Data Keuangan</h2>
        <p className="mt-2 max-w-md text-sm text-[var(--ink-muted)]">
          Terjadi kendala saat mengambil data dari server. Periksa koneksi internet kamu lalu coba
          muat ulang halaman.
        </p>
        <div className="mt-5">
          <Button type="button" onClick={reset}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Coba Lagi
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
