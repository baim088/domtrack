"use client";

import * as React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("Global error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--canvas)] p-6">
      <Card className="w-full max-w-md border-[3px]">
        <CardContent className="space-y-4 p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center border-2 border-black bg-[var(--danger)] text-[var(--ink)] shadow-[3px_3px_0_#000]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold">Ada Masalah Saat Memuat Halaman</h1>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Yah, data belum berhasil dimuat. Coba periksa koneksi internetmu lalu coba lagi, ya.
            </p>
          </div>
          <Button type="button" onClick={reset} className="w-full">
            <RotateCcw className="h-4 w-4" />
            Coba Lagi
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
