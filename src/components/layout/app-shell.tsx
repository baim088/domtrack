"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  Tags,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Transaksi", icon: ReceiptText },
  { href: "/accounts", label: "Akun & Dompet", icon: Wallet },
  { href: "/transfers", label: "Transfer", icon: ArrowLeftRight },
  { href: "/categories", label: "Kategori", icon: Tags },
  { href: "/reports", label: "Laporan", icon: BarChart3 },
] as const;

interface AppShellProps {
  userName: string;
  userEmail: string;
  children: React.ReactNode;
}

export function AppShell({ userName, userEmail, children }: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-[100dvh] bg-[var(--canvas)] md:grid md:grid-cols-[260px_1fr]">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:border-r-[3px] md:border-[var(--border-ink)] md:bg-[var(--surface)] md:sticky md:top-0 md:h-[100dvh]">
        <div className="flex items-center justify-between border-b-[3px] border-[var(--border-ink)] bg-[var(--primary)] px-5 py-4">
          <Link href="/" className="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black">
            <span className="flex h-9 w-9 items-center justify-center border-2 border-black bg-white font-mono text-base font-bold shadow-[2px_2px_0_#000]">
              DT
            </span>
            <div>
              <p className="font-display text-lg font-bold uppercase leading-none tracking-[0.04em] text-black">
                DOMTRACK
              </p>
              <p className="mt-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-black/80">
                Personal Finance
              </p>
            </div>
          </Link>
        </div>

        <nav aria-label="Navigasi utama" className="flex-1 space-y-1.5 overflow-y-auto p-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 border-2 px-3.5 py-2.5 text-sm transition-[transform,box-shadow,background-color] duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--info)]",
                  active
                    ? "font-display border-[var(--border-ink)] bg-[var(--primary)] font-bold text-[var(--ink)] shadow-[3px_3px_0_var(--shadow-ink)]"
                    : "border-transparent font-medium text-[var(--ink)] hover:border-[var(--border-ink)] hover:bg-[var(--surface-subtle)]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t-2 border-[var(--border-ink)] bg-[var(--canvas)] p-4">
          <div className="mb-3 border-2 border-[var(--border-ink)] bg-[var(--surface)] px-3 py-2">
            <p className="truncate text-sm font-bold text-[var(--ink)]">{userName}</p>
            <p className="truncate font-mono text-xs text-[var(--ink-muted)]">{userEmail}</p>
          </div>
          <form action={logoutAction}>
            <Button type="submit" variant="secondary" size="sm" className="w-full justify-center">
              <LogOut className="h-4 w-4" />
              Keluar
            </Button>
          </form>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-[100] flex items-center justify-between border-b-[3px] border-[var(--border-ink)] bg-[var(--surface)] px-4 py-3 md:hidden">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center border-2 border-black bg-[var(--primary)] font-mono text-sm font-bold shadow-[2px_2px_0_#000]">
            DT
          </span>
          <span className="font-display text-base font-bold uppercase tracking-[0.04em]">
            DOMTRACK
          </span>
        </Link>
        <Button
          type="button"
          variant="secondary"
          size="icon"
          aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-[200] md:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r-[3px] border-black bg-[var(--surface)]">
            <div className="flex items-center justify-between border-b-[3px] border-black bg-[var(--primary)] px-4 py-3.5">
              <span className="font-display text-base font-bold uppercase tracking-[0.04em]">
                DOMTRACK
              </span>
              <button
                type="button"
                aria-label="Tutup menu"
                onClick={() => setMobileOpen(false)}
                className="flex h-8 w-8 items-center justify-center border-2 border-black bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav aria-label="Navigasi mobile" className="flex-1 space-y-1.5 overflow-y-auto p-4">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 border-2 px-3.5 py-2.5 text-sm",
                      active
                        ? "border-black bg-[var(--primary)] font-bold shadow-[3px_3px_0_#000]"
                        : "border-transparent font-medium hover:border-black hover:bg-[var(--surface-subtle)]"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="border-t-2 border-black bg-[var(--canvas)] p-4">
              <p className="truncate text-sm font-bold">{userName}</p>
              <p className="mb-3 truncate font-mono text-xs text-[var(--ink-muted)]">{userEmail}</p>
              <form action={logoutAction}>
                <Button type="submit" variant="secondary" size="sm" className="w-full">
                  <LogOut className="h-4 w-4" />
                  Keluar
                </Button>
              </form>
            </div>
          </div>
        </div>
      ) : null}

      {/* Main Content */}
      <main className="min-w-0">
        <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">{children}</div>
      </main>
    </div>
  );
}
