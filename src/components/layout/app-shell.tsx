"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  LogOut,
  Menu,
  PieChart,
  PiggyBank,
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
  { href: "/budgets", label: "Anggaran", icon: PieChart },
  { href: "/savings", label: "Tabungan", icon: PiggyBank },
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
  const [isLoggingOut, startLogout] = React.useTransition();
  const mobileMenuTriggerRef = React.useRef<HTMLButtonElement>(null);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = () => {
    startLogout(async () => {
      await logoutAction();
    });
  };

  return (
    <div className="min-h-[100dvh] bg-[var(--canvas)] md:grid md:grid-cols-[260px_1fr]">
      <a href="#main-content" className="skip-link">
        Langsung ke konten utama
      </a>

      <aside className="hidden md:flex md:flex-col md:border-r-[3px] md:border-[var(--border-ink)] md:bg-[var(--surface)] md:sticky md:top-0 md:h-[100dvh]">
        <div className="flex items-center justify-between border-b-2 border-[var(--border-ink)] bg-[var(--surface)] px-5 py-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--primary)] font-mono text-base font-bold text-[var(--ink)] shadow-[2px_2px_0_var(--shadow-ink)]"
            >
              DT
            </span>
            <div>
              <p className="font-display text-lg font-bold uppercase leading-none tracking-[0.04em] text-[var(--ink)]">
                DOMTRACK
              </p>
              <p className="mt-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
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
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[44px] items-center gap-3 border-2 px-3.5 py-2.5 text-sm transition-[transform,box-shadow,background-color] duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]",
                  active
                    ? "font-display border-[var(--border-ink)] bg-[var(--primary)] font-bold text-[var(--ink)] shadow-[3px_3px_0_var(--shadow-ink)]"
                    : "border-transparent font-medium text-[var(--ink)] hover:border-[var(--border-ink)] hover:bg-[var(--surface-subtle)]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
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
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isLoggingOut}
            onClick={handleLogout}
            className="w-full justify-center"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {isLoggingOut ? "Keluar..." : "Keluar"}
          </Button>
        </div>
      </aside>

      <header className="sticky top-0 z-[100] flex items-center justify-between border-b-[3px] border-[var(--border-ink)] bg-[var(--surface)] px-4 py-2.5 md:hidden">
        <Link href="/" className="flex min-h-[44px] items-center gap-2">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--primary)] font-mono text-sm font-bold shadow-[2px_2px_0_var(--shadow-ink)]"
          >
            DT
          </span>
          <span className="font-display text-base font-bold uppercase tracking-[0.04em]">
            DOMTRACK
          </span>
        </Link>

        <Button
          ref={mobileMenuTriggerRef}
          type="button"
          variant="secondary"
          size="sm"
          aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(true)}
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
          Menu
        </Button>

        <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className="fixed inset-0 z-[200] bg-black/50 md:hidden" />
            <DialogPrimitive.Content
              aria-label="Menu navigasi mobile"
              onCloseAutoFocus={(event) => {
                event.preventDefault();
                mobileMenuTriggerRef.current?.focus();
              }}
              className="fixed inset-y-0 left-0 z-[300] flex w-72 max-w-[85vw] flex-col border-r-[3px] border-[var(--border-ink)] bg-[var(--surface)] focus:outline-none md:hidden"
            >
              <div className="flex items-center justify-between border-b-2 border-[var(--border-ink)] bg-[var(--surface)] px-4 py-3">
                <DialogPrimitive.Title className="font-display text-base font-bold uppercase tracking-[0.04em]">
                  DOMTRACK
                </DialogPrimitive.Title>
                <DialogPrimitive.Close
                  aria-label="Tutup menu"
                  className="flex h-11 w-11 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </DialogPrimitive.Close>
              </div>
              <nav aria-label="Navigasi mobile" className="flex-1 space-y-1.5 overflow-y-auto p-4">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex min-h-[44px] items-center gap-3 border-2 px-3.5 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]",
                        active
                          ? "font-display border-[var(--border-ink)] bg-[var(--primary)] font-bold shadow-[3px_3px_0_var(--shadow-ink)]"
                          : "border-transparent font-medium hover:border-[var(--border-ink)] hover:bg-[var(--surface-subtle)]"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
              <div className="border-t-2 border-[var(--border-ink)] bg-[var(--canvas)] p-4">
                <p className="truncate text-sm font-bold">{userName}</p>
                <p className="mb-3 truncate font-mono text-xs text-[var(--ink-muted)]">{userEmail}</p>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isLoggingOut}
                  onClick={handleLogout}
                  className="w-full"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  {isLoggingOut ? "Keluar..." : "Keluar"}
                </Button>
              </div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
      </header>

      <main id="main-content" className="min-w-0">
        <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">{children}</div>
      </main>
    </div>
  );
}
