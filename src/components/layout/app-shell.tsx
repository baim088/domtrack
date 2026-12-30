"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  ArrowLeftRight,
  BarChart3,
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Menu,
  PieChart,
  PiggyBank,
  ReceiptText,
  Repeat,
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
  { href: "/recurring", label: "Berulang", icon: Repeat },
  { href: "/calendar", label: "Kalender", icon: CalendarDays },
  { href: "/budgets", label: "Anggaran", icon: PieChart },
  { href: "/savings", label: "Tabungan", icon: PiggyBank },
  { href: "/accounts", label: "Akun & Dompet", icon: Wallet },
  { href: "/transfers", label: "Transfer", icon: ArrowLeftRight },
  { href: "/categories", label: "Kategori", icon: Tags },
  { href: "/reports", label: "Laporan", icon: BarChart3 },
] as const;

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getSectionLabel(pathname: string): string {
  if (pathname === "/profile" || pathname.startsWith("/profile/")) {
    return "Profil";
  }
  const found = NAV_ITEMS.find((item) =>
    item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`)
  );
  return found?.label ?? "DomTrack";
}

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

  const initials = getInitials(userName);
  const sectionLabel = getSectionLabel(pathname);
  const isProfileActive = pathname === "/profile" || pathname.startsWith("/profile/");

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
        <div className="flex h-[68px] shrink-0 items-center justify-between border-b-2 border-[var(--border-ink)] bg-[var(--surface)] px-5">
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
                  "flex min-h-[44px] items-center gap-3 border-2 px-3.5 py-2.5 text-sm transition-[transform,box-shadow,background-color,border-color] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]",
                  active
                    ? "font-display border-[var(--border-ink)] bg-[var(--primary)] font-bold text-[var(--ink)] shadow-[3px_3px_0_var(--shadow-ink)]"
                    : "border-transparent font-medium text-[var(--ink)] hover:translate-x-0.5 hover:border-[var(--border-ink)] hover:bg-[var(--warning-soft)] hover:shadow-[3px_3px_0_var(--shadow-ink)]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="shrink-0 border-t-2 border-[var(--border-ink)] bg-[var(--canvas)] p-4">
          <Button
            type="button"
            variant="danger"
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

        <div className="flex items-center gap-2">
          <Link
            href="/profile"
            title={`${userName} (${userEmail})`}
            aria-label={`Buka profil ${userName}`}
            aria-current={isProfileActive ? "page" : undefined}
            className={cn(
              "nb-avatar-circle font-display flex h-11 w-11 items-center justify-center border-2 border-[var(--border-ink)] text-xs font-bold uppercase tracking-wider text-[var(--ink)] shadow-[2px_2px_0_var(--shadow-ink)] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]",
              isProfileActive
                ? "bg-[var(--warning)]"
                : "bg-[var(--primary)] hover:bg-[var(--primary-hover)]"
            )}
          >
            {initials}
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
        </div>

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
                        "flex min-h-[44px] items-center gap-3 border-2 px-3.5 py-2.5 text-sm transition-[transform,box-shadow,background-color,border-color] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]",
                        active
                          ? "font-display border-[var(--border-ink)] bg-[var(--primary)] font-bold shadow-[3px_3px_0_var(--shadow-ink)]"
                          : "border-transparent font-medium hover:translate-x-0.5 hover:border-[var(--border-ink)] hover:bg-[var(--warning-soft)] hover:shadow-[3px_3px_0_var(--shadow-ink)]"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
              <div className="shrink-0 border-t-2 border-[var(--border-ink)] bg-[var(--canvas)] p-4">
                <Button
                  type="button"
                  variant="danger"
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

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-[90] hidden h-[68px] shrink-0 items-center justify-between border-b-2 border-[var(--border-ink)] bg-[var(--surface)] px-6 md:flex lg:px-8">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
            DomTrack / <span className="text-[var(--ink)]">{sectionLabel}</span>
          </p>

          <Link
            href="/profile"
            title={`${userName} (${userEmail})`}
            aria-label={`Buka profil ${userName}`}
            aria-current={isProfileActive ? "page" : undefined}
            className={cn(
              "nb-avatar-circle font-display flex h-10 w-10 items-center justify-center border-2 border-[var(--border-ink)] text-xs font-bold uppercase tracking-wider text-[var(--ink)] shadow-[3px_3px_0_var(--shadow-ink)] transition-[transform,box-shadow,background-color] duration-150 ease-out hover:translate-x-[1.5px] hover:translate-y-[1.5px] hover:shadow-[1px_1px_0_var(--shadow-ink)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]",
              isProfileActive
                ? "bg-[var(--warning)]"
                : "bg-[var(--primary)] hover:bg-[var(--warning)]"
            )}
          >
            {initials}
          </Link>
        </header>

        <main id="main-content" className="min-w-0 flex-1">
          <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
