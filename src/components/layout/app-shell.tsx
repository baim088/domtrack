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
  CircleHelp,
  Coins,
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
import type { NotificationRow } from "@/types/database.types";
import { logoutAction } from "@/features/auth/actions";
import { quickUpdateThemeAction } from "@/features/settings/actions";
import { DomTrackLogo } from "@/components/brand/domtrack-logo";
import { NotificationBellMenu } from "@/components/layout/notification-bell-menu";
import { ThemeToggleButton } from "@/components/theme/theme-provider";
import { Button } from "@/components/ui/button";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

interface NavGroup {
  id: string;
  title?: string;
  items: readonly NavItem[];
}

const NAV_GROUPS: readonly NavGroup[] = [
  {
    id: "home",
    items: [{ href: "/", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    id: "finance",
    title: "Keuangan",
    items: [
      { href: "/transactions", label: "Transaksi", icon: ReceiptText },
      { href: "/transfers", label: "Transfer", icon: ArrowLeftRight },
      { href: "/recurring", label: "Rutin", icon: Repeat },
      { href: "/accounts", label: "Dompet", icon: Wallet },
      { href: "/categories", label: "Kategori", icon: Tags },
      { href: "/budgets", label: "Anggaran", icon: PieChart },
      { href: "/savings", label: "Tabungan", icon: PiggyBank },
      { href: "/wishlist", label: "Wishlist", icon: Heart },
      { href: "/debts", label: "Utang", icon: HandCoins },
    ],
  },
  {
    id: "analytics",
    title: "Analisis",
    items: [
      { href: "/calendar", label: "Kalender", icon: CalendarDays },
      { href: "/insights", label: "Insight", icon: Lightbulb },
      { href: "/reports", label: "Laporan", icon: BarChart3 },
    ],
  },
  {
    id: "other",
    title: "Lainnya",
    items: [
      { href: "/notifications", label: "Notifikasi", icon: Bell },
      { href: "/settings", label: "Pengaturan", icon: Settings },
      { href: "/help", label: "Bantuan", icon: CircleHelp },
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
  recentNotifications?: NotificationRow[];
  gamificationBadge?: {
    totalPoints: number;
    level: number;
    levelTitle: string;
  } | null;
  children: React.ReactNode;
}

export function AppShell({
  userName,
  userEmail,
  unreadNotifications = 0,
  recentNotifications = [],
  gamificationBadge = null,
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
    <div className="min-h-[100dvh] bg-[var(--canvas)] lg:grid lg:grid-cols-[220px_1fr]">
      <a href="#main-content" className="skip-link">
        Langsung ke konten utama
      </a>

      <aside className="hidden lg:flex lg:flex-col lg:border-r-[3px] lg:border-[var(--border-ink)] lg:bg-[var(--surface)] lg:sticky lg:top-0 lg:h-[100dvh]">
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
          className="flex-1 space-y-3 overflow-y-auto p-3"
        >
          {NAV_GROUPS.map((group, idx) => (
            <div
              key={group.id}
              className={idx > 0 ? "border-t border-[var(--border-ink)]/15 pt-3" : undefined}
            >
              {group.title ? (
                <p className="mb-1 px-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.09em] text-[var(--ink-muted)]">
                  {group.title}
                </p>
              ) : null}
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

      <header className="sticky top-0 z-[100] flex min-h-14 items-center justify-between gap-2 border-b-[3px] border-[var(--border-ink)] bg-[var(--surface)] pb-1.5 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-[max(0.375rem,env(safe-area-inset-top))] sm:px-4 lg:hidden">
        <Link
          href="/"
          aria-label="DomTrack Beranda"
          className="flex min-h-[44px] min-w-0 shrink items-center"
        >
          <DomTrackLogo size="sm" interactive hideWordmarkOnMobile />
        </Link>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {gamificationBadge ? (
            <Link
              href="/profile"
              title={`${gamificationBadge.totalPoints.toLocaleString("id-ID")} Poin · Lv ${gamificationBadge.level} (${gamificationBadge.levelTitle})`}
              aria-label={`Poin kamu ${gamificationBadge.totalPoints.toLocaleString("id-ID")}, Level ${gamificationBadge.level}. Buka profil`}
              className="font-money inline-flex h-11 shrink-0 items-center gap-1 border-2 border-[var(--border-ink)] bg-[var(--reward)] px-2 text-xs font-extrabold text-[var(--reward-ink)] shadow-[2px_2px_0_var(--shadow-ink)] transition-[transform,box-shadow,background-color] duration-150 ease-out hover:bg-[var(--reward-hover)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] sm:gap-1.5 sm:px-2.5"
            >
              <Coins className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{gamificationBadge.totalPoints.toLocaleString("id-ID")}</span>
            </Link>
          ) : null}

          <ThemeToggleButton
            className="h-11 w-11 shadow-[2px_2px_0_var(--shadow-ink)]"
            onThemeChange={handleThemePersist}
          />

          <NotificationBellMenu
            unreadCount={unreadNotifications}
            recentItems={recentNotifications}
            isActiveRoute={isNotificationsActive}
            triggerClassName="h-11 w-11 shadow-[2px_2px_0_var(--shadow-ink)]"
          />

          <Link
            href="/profile"
            title={`${userName} (${userEmail})`}
            aria-label={`Buka profil ${userName}`}
            aria-current={isProfileActive ? "page" : undefined}
            className={cn(
              "nb-avatar-circle font-display flex h-11 w-11 shrink-0 items-center justify-center border-2 border-[var(--border-ink)] text-xs font-bold uppercase tracking-wider text-[var(--primary-ink)] shadow-[2px_2px_0_var(--shadow-ink)] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]",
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
            className="h-11 w-11 shrink-0 px-0 sm:w-auto sm:px-3"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Menu</span>
          </Button>
        </div>

        <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className="fixed inset-0 z-[200] bg-black/50 lg:hidden" />
            <DialogPrimitive.Content
              aria-label="Menu navigasi mobile"
              onCloseAutoFocus={(event) => {
                event.preventDefault();
                mobileMenuTriggerRef.current?.focus();
              }}
              className="fixed inset-y-0 left-0 z-[300] flex w-64 max-w-[85vw] flex-col border-r-[3px] border-[var(--border-ink)] bg-[var(--surface)] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] focus:outline-none lg:hidden"
            >
              <div className="flex h-14 items-center justify-between border-b-2 border-[var(--border-ink)] bg-[var(--surface)] px-4">
                <DialogPrimitive.Title className="sr-only">
                  DomTrack
                </DialogPrimitive.Title>
                <DomTrackLogo size="sm" />
                <DialogPrimitive.Close
                  aria-label="Tutup menu"
                  className="flex h-11 w-11 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)] text-[var(--ink)] hover:bg-[var(--primary-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </DialogPrimitive.Close>
              </div>
              <nav
                aria-label="Navigasi mobile"
                className="flex-1 space-y-3.5 overflow-y-auto p-3.5"
              >
                {NAV_GROUPS.map((group, idx) => (
                  <div
                    key={group.id}
                    className={idx > 0 ? "border-t border-[var(--border-ink)]/15 pt-3.5" : undefined}
                  >
                    {group.title ? (
                      <p className="mb-1 px-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.09em] text-[var(--ink-muted)]">
                        {group.title}
                      </p>
                    ) : null}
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
        <header className="sticky top-0 z-[90] hidden h-14 shrink-0 items-center justify-between border-b-2 border-[var(--border-ink)] bg-[var(--surface)] px-6 lg:flex lg:px-8">
          <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
            <span>DomTrack</span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="text-[var(--ink)]">{sectionLabel}</span>
          </p>

          <div className="flex items-center gap-2.5">
            {gamificationBadge ? (
              <Link
                href="/profile"
                title={`${gamificationBadge.totalPoints.toLocaleString("id-ID")} Poin · Lv ${gamificationBadge.level} (${gamificationBadge.levelTitle})`}
                aria-label={`Poin kamu ${gamificationBadge.totalPoints.toLocaleString("id-ID")}, Level ${gamificationBadge.level}. Buka profil`}
                className="font-money inline-flex h-9 shrink-0 items-center gap-1.5 border-2 border-[var(--border-ink)] bg-[var(--reward)] px-2.5 text-xs font-extrabold text-[var(--reward-ink)] shadow-[3px_3px_0_var(--shadow-ink)] transition-[transform,box-shadow,background-color] duration-150 ease-out hover:translate-x-[1.5px] hover:translate-y-[1.5px] hover:bg-[var(--reward-hover)] hover:shadow-[1px_1px_0_var(--shadow-ink)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <Coins className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{gamificationBadge.totalPoints.toLocaleString("id-ID")}</span>
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.05em]">
                  Poin
                </span>
              </Link>
            ) : null}

            <ThemeToggleButton onThemeChange={handleThemePersist} />

            <NotificationBellMenu
              unreadCount={unreadNotifications}
              recentItems={recentNotifications}
              isActiveRoute={isNotificationsActive}
            />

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
          <div className="mx-auto max-w-[1280px] pb-[calc(1.5rem+env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-6 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
