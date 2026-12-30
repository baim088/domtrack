import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function NotFound() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--canvas)] p-6">
      <Card className="w-full max-w-md border-[3px]">
        <CardContent className="space-y-4 p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center border-2 border-black bg-[var(--primary)] shadow-[3px_3px_0_#000]">
            <SearchX className="h-6 w-6" />
          </div>
          <div>
            <p className="font-mono text-xs font-bold uppercase text-[var(--ink-muted)]">404</p>
            <h1 className="mt-1 text-2xl font-extrabold">Halaman Tidak Ditemukan</h1>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Wah, halaman yang kamu cari nggak ketemu nih. Yuk, kembali ke halaman utama.
            </p>
          </div>
          <Button asChild className="w-full">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Dashboard
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
