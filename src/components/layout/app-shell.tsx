"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  CalendarDays,
  ChevronRight,
  HandCoins,
  Heart,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Menu,
  PieChart,
  PiggyBank,
  ReceiptText,
  Repeat,
  Settings,
  Tags,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/features/auth/actions";
import { quickUpdateThemeAction } from "@/features/settings/actions";
import { DomTrackLogo } from "@/components/brand/domtrack-logo";
import { ThemeToggleButton } from "@/components/theme/theme-provider";
import { Button } from "@/components/ui/button";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

interface NavGroup {
  title: string;
  items: readonly NavItem[];
}

const NAV_GROUPS: readonly NavGroup[] = [
  {
    title: "Ringkasan",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard },
      { href: "/insights", label: "Insight", icon: Lightbulb },
      { href: "/calendar", label: "Kalender", icon: CalendarDays },
      { href: "/reports", label: "Laporan", icon: BarChart3 },
    ],
  },
  {
    title: "Aktivitas",
    items: [
      { href: "/transactions", label: "Transaksi", icon: ReceiptText },
      { href: "/recurring", label: "Rutin", icon: Repeat },
      { href: "/transfers", label: "Transfer", icon: ArrowLeftRight },
      { href: "/debts", label: "Utang", icon: HandCoins },
    ],
  },
  {
    title: "Perencanaan",
    items: [
      { href: "/budgets", label: "Anggaran", icon: PieChart },
      { href: "/savings", label: "Tabungan", icon: PiggyBank },
      { href: "/wishlist", label: "Wishlist", icon: Heart },
    ],
  },
  {
    title: "Kelola",
    items: [
      { href: "/accounts", label: "Dompet", icon: Wallet },
      { href: "/categories", label: "Kategori", icon: Tags },
      { href: "/notifications", label: "Notifikasi", icon: Bell },
      { href: "/settings", label: "Pengaturan", icon: Settings },
    ],
  },
];

const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => [
  ...group.items,
]);

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getSectionLabel(pathname: string): string {
  if (pathname === "/profile" || pathname.startsWith("/profile/")) {
    return "Profil";
  }
  const found = ALL_NAV_ITEMS.find((item) =>
    item.href === "/"
      ? pathname === "/"
      : pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  return found?.label ?? "DomTrack";
}

interface AppShellProps {
  userName: string;
  userEmail: string;
  unreadNotifications?: number;
  children: React.ReactNode;
}

export function AppShell({
  userName,
  userEmail,
  unreadNotifications = 0,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [isLoggingOut, startLogout] = React.useTransition();
  const mobileMenuTriggerRef = React.useRef<HTMLButtonElement>(null);

  const initials = getInitials(userName);
  const sectionLabel = getSectionLabel(pathname);
  const isProfileActive =
    pathname === "/profile" || pathname.startsWith("/profile/");
  const isNotificationsActive =
    pathname === "/notifications" || pathname.startsWith("/notifications/");
  const unreadLabel = unreadNotifications > 9 ? "9+" : String(unreadNotifications);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = () => {
    startLogout(async () => {
      await logoutAction();
    });
  };

  const handleThemePersist = (next: "light" | "dark") => {
    void quickUpdateThemeAction(next);
  };

  return (
    <div className="min-h-[100dvh] bg-[var(--canvas)] md:grid md:grid-cols-[220px_1fr]">
      <a href="#main-content" className="skip-link">
        Langsung ke konten utama
      </a>

      <aside className="hidden md:flex md:flex-col md:border-r-[3px] md:border-[var(--border-ink)] md:bg-[var(--surface)] md:sticky md:top-0 md:h-[100dvh]">
        <div className="flex h-14 shrink-0 items-center justify-between border-b-2 border-[var(--border-ink)] bg-[var(--surface)] px-3">
          <Link
            href="/"
            aria-label="DomTrack Beranda"
            className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
          >
            <DomTrackLogo size="sm" interactive />
          </Link>
        </div>

        <nav
          aria-label="Navigasi utama"
          className="flex-1 space-y-3.5 overflow-y-auto p-3"
        >
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="mb-1 px-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.09em] text-[var(--ink-muted)]">
                {group.title}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  const showBadge = item.href === "/notifications" && unreadNotifications > 0;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-[38px] items-center justify-between gap-2 border-2 px-2.5 py-1.5 text-[13px] transition-[transform,box-shadow,background-color,border-color] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]",
                        active
                          ? "font-display border-[var(--border-ink)] bg-[var(--primary)] font-bold text-[var(--primary-ink)] shadow-[3px_3px_0_var(--shadow-ink)]"
                          : "border-transparent font-medium text-[var(--ink)] hover:translate-x-0.5 hover:border-[var(--border-ink)] hover:bg-[var(--primary-soft)] hover:shadow-[3px_3px_0_var(--shadow-ink)]",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {showBadge ? (
                        <span className="font-mono shrink-0 border border-[var(--border-ink)] bg-[var(--danger)] px-1.5 py-0.2 text-[10px] font-bold text-[var(--danger-ink)]">
                          {unreadLabel}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t-2 border-[var(--border-ink)] bg-[var(--canvas)] p-3">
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

      <header className="sticky top-0 z-[100] flex h-14 items-center justify-between border-b-[3px] border-[var(--border-ink)] bg-[var(--surface)] px-4 md:hidden">
        <Link
          href="/"
          aria-label="DomTrack Beranda"
          className="flex min-h-[44px] items-center"
        >
          <DomTrackLogo size="sm" interactive />
        </Link>

        <div className="flex items-center gap-2">
          <ThemeToggleButton className="h-10 w-10" onThemeChange={handleThemePersist} />

          <Link
            href="/notifications"
            title="Notifikasi"
            aria-label={
              unreadNotifications > 0
                ? `Notifikasi (${unreadNotifications} belum dibaca)`
                : "Notifikasi"
            }
            aria-current={isNotificationsActive ? "page" : undefined}
            className={cn(
              "relative flex h-10 w-10 items-center justify-center border-2 border-[var(--border-ink)] shadow-[2px_2px_0_var(--shadow-ink)] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]",
              isNotificationsActive
                ? "bg-[var(--primary)] text-[var(--primary-ink)]"
                : "bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--primary-soft)]",
            )}
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {unreadNotifications > 0 ? (
              <span className="font-mono absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--danger)] px-1 text-[10px] font-bold text-[var(--danger-ink)]">
                {unreadLabel}
              </span>
            ) : null}
          </Link>

          <Link
            href="/profile"
            title={`${userName} (${userEmail})`}
            aria-label={`Buka profil ${userName}`}
            aria-current={isProfileActive ? "page" : undefined}
            className={cn(
              "nb-avatar-circle font-display flex h-10 w-10 items-center justify-center border-2 border-[var(--border-ink)] text-xs font-bold uppercase tracking-wider text-[var(--primary-ink)] shadow-[2px_2px_0_var(--shadow-ink)] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]",
              isProfileActive
                ? "bg-[var(--primary-hover)]"
                : "bg-[var(--primary)] hover:bg-[var(--primary-hover)]",
            )}
          >
            {initials}
          </Link>

          <Button
            ref={mobileMenuTriggerRef}
            type="button"
            variant="secondary"
            size="sm"
            aria-label={
              mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"
            }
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
              className="fixed inset-y-0 left-0 z-[300] flex w-64 max-w-[85vw] flex-col border-r-[3px] border-[var(--border-ink)] bg-[var(--surface)] focus:outline-none md:hidden"
            >
              <div className="flex h-14 items-center justify-between border-b-2 border-[var(--border-ink)] bg-[var(--surface)] px-4">
                <DialogPrimitive.Title className="sr-only">
                  DomTrack
                </DialogPrimitive.Title>
                <DomTrackLogo size="sm" />
                <DialogPrimitive.Close
                  aria-label="Tutup menu"
                  className="flex h-10 w-10 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)] text-[var(--ink)] hover:bg-[var(--primary-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </DialogPrimitive.Close>
              </div>
              <nav
                aria-label="Navigasi mobile"
                className="flex-1 space-y-4 overflow-y-auto p-3.5"
              >
                {NAV_GROUPS.map((group) => (
                  <div key={group.title}>
                    <p className="mb-1 px-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.09em] text-[var(--ink-muted)]">
                      {group.title}
                    </p>
                    <div className="space-y-1">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const active = isActive(item.href);
                        const showBadge =
                          item.href === "/notifications" && unreadNotifications > 0;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            aria-current={active ? "page" : undefined}
                            onClick={() => setMobileOpen(false)}
                            className={cn(
                              "flex min-h-[44px] items-center justify-between gap-2 border-2 px-3 py-2 text-sm transition-[transform,box-shadow,background-color,border-color] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]",
                              active
                                ? "font-display border-[var(--border-ink)] bg-[var(--primary)] font-bold text-[var(--primary-ink)] shadow-[3px_3px_0_var(--shadow-ink)]"
                                : "border-transparent font-medium text-[var(--ink)] hover:translate-x-0.5 hover:border-[var(--border-ink)] hover:bg-[var(--primary-soft)] hover:shadow-[3px_3px_0_var(--shadow-ink)]",
                            )}
                          >
                            <span className="flex items-center gap-3">
                              <Icon
                                className="h-4 w-4 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{item.label}</span>
                            </span>
                            {showBadge ? (
                              <span className="font-mono border border-[var(--border-ink)] bg-[var(--danger)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--danger-ink)]">
                                {unreadLabel}
                              </span>
                            ) : null}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </nav>
              <div className="shrink-0 border-t-2 border-[var(--border-ink)] bg-[var(--canvas)] p-3.5">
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
        <header className="sticky top-0 z-[90] hidden h-14 shrink-0 items-center justify-between border-b-2 border-[var(--border-ink)] bg-[var(--surface)] px-6 md:flex lg:px-8">
          <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
            <span>DomTrack</span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="text-[var(--ink)]">{sectionLabel}</span>
          </p>

          <div className="flex items-center gap-2.5">
            <ThemeToggleButton onThemeChange={handleThemePersist} />

            <Link
              href="/notifications"
              title="Notifikasi & Pengingat"
              aria-label={
                unreadNotifications > 0
                  ? `Buka notifikasi (${unreadNotifications} belum dibaca)`
                  : "Buka notifikasi"
              }
              aria-current={isNotificationsActive ? "page" : undefined}
              className={cn(
                "relative flex h-9 w-9 items-center justify-center border-2 border-[var(--border-ink)] shadow-[3px_3px_0_var(--shadow-ink)] transition-[transform,box-shadow,background-color] duration-150 ease-out hover:translate-x-[1.5px] hover:translate-y-[1.5px] hover:shadow-[1px_1px_0_var(--shadow-ink)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]",
                isNotificationsActive
                  ? "bg-[var(--primary)] text-[var(--primary-ink)]"
                  : "bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--primary-soft)]",
              )}
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadNotifications > 0 ? (
                <span className="font-mono absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--danger)] px-1 text-[10px] font-bold text-[var(--danger-ink)]">
                  {unreadLabel}
                </span>
              ) : null}
            </Link>

            <Link
              href="/profile"
              title={`${userName} (${userEmail})`}
              aria-label={`Buka profil ${userName}`}
              aria-current={isProfileActive ? "page" : undefined}
              className={cn(
                "nb-avatar-circle font-display flex h-9 w-9 items-center justify-center border-2 border-[var(--border-ink)] text-xs font-bold uppercase tracking-wider text-[var(--primary-ink)] shadow-[3px_3px_0_var(--shadow-ink)] transition-[transform,box-shadow,background-color] duration-150 ease-out hover:translate-x-[1.5px] hover:translate-y-[1.5px] hover:shadow-[1px_1px_0_var(--shadow-ink)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]",
                isProfileActive
                  ? "bg-[var(--primary-hover)]"
                  : "bg-[var(--primary)] hover:bg-[var(--primary-hover)]",
              )}
            >
              {initials}
            </Link>
          </div>
        </header>

        <main id="main-content" className="min-w-0 flex-1">
          <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
