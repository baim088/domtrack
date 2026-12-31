"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCheck,
  CheckCircle2,
  Flame,
  HandCoins,
  PieChart,
  PiggyBank,
  Repeat,
  TrendingUp,
} from "lucide-react";
import type { NotificationKind, NotificationRow } from "@/types/database.types";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/features/notifications/actions";
import { useDateFormat } from "@/components/preferences/date-format-provider";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

function getKindMeta(kind: NotificationKind) {
  switch (kind) {
    case "budget_exceeded":
      return {
        label: "Anggaran",
        iconBox: "bg-[var(--danger)] text-[var(--danger-ink)]",
        unreadRow: "border-l-[5px] border-l-[var(--alert-critical-border)] bg-[var(--danger-soft)]",
        icon: AlertTriangle,
      };
    case "budget_warning":
      return {
        label: "Anggaran",
        iconBox: "bg-[var(--warning)] text-[var(--primary-ink)]",
        unreadRow: "border-l-[5px] border-l-[var(--alert-warning-border)] bg-[var(--warning-soft)]",
        icon: PieChart,
      };
    case "overspend_deficit":
      return {
        label: "Over-Konsumtif",
        iconBox: "bg-[var(--danger)] text-[var(--danger-ink)]",
        unreadRow: "border-l-[5px] border-l-[var(--alert-critical-border)] bg-[var(--danger-soft)]",
        icon: Flame,
      };
    case "overspend_spike":
      return {
        label: "Lonjakan Belanja",
        iconBox: "bg-[var(--warning)] text-[var(--primary-ink)]",
        unreadRow: "border-l-[5px] border-l-[var(--alert-warning-border)] bg-[var(--warning-soft)]",
        icon: TrendingUp,
      };
    case "recurring_due":
      return {
        label: "Rutin",
        iconBox: "bg-[var(--primary-soft)] text-[var(--ink)]",
        unreadRow: "border-l-[5px] border-l-[var(--primary)] bg-[var(--surface)]",
        icon: Repeat,
      };
    case "debt_overdue":
      return {
        label: "Jatuh Tempo",
        iconBox: "bg-[var(--danger)] text-[var(--danger-ink)]",
        unreadRow: "border-l-[5px] border-l-[var(--alert-critical-border)] bg-[var(--danger-soft)]",
        icon: HandCoins,
      };
    case "debt_due":
      return {
        label: "Jatuh Tempo",
        iconBox: "bg-[var(--warning)] text-[var(--primary-ink)]",
        unreadRow: "border-l-[5px] border-l-[var(--alert-warning-border)] bg-[var(--warning-soft)]",
        icon: HandCoins,
      };
    case "saving_goal_completed":
      return {
        label: "Tabungan",
        iconBox: "bg-[var(--success)] text-[var(--success-ink)]",
        unreadRow: "border-l-[5px] border-l-[var(--alert-positive-border)] bg-[var(--success-soft)]",
        icon: CheckCircle2,
      };
    case "saving_goal_reminder":
    default:
      return {
        label: "Tabungan",
        iconBox: "bg-[var(--primary-soft)] text-[var(--ink)]",
        unreadRow: "border-l-[5px] border-l-[var(--primary)] bg-[var(--surface)]",
        icon: PiggyBank,
      };
  }
}

interface NotificationBellMenuProps {
  unreadCount: number;
  recentItems: NotificationRow[];
  isActiveRoute?: boolean;
  triggerClassName?: string;
}

export function NotificationBellMenu({
  unreadCount: initialUnread,
  recentItems: initialItems,
  isActiveRoute = false,
  triggerClassName,
}: NotificationBellMenuProps) {
  const router = useRouter();
  const { formatDate } = useDateFormat();
  const [open, setOpen] = React.useState(false);
  const [items, setItems] = React.useState<NotificationRow[]>(initialItems);
  const [unreadCount, setUnreadCount] = React.useState<number>(initialUnread);
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    setItems(initialItems);
    setUnreadCount(initialUnread);
  }, [initialItems, initialUnread]);

  const unreadLabel = unreadCount > 9 ? "9+" : String(unreadCount);

  const handleMarkAllRead = () => {
    if (unreadCount === 0 || isPending) return;
    setItems((prev) => prev.map((item) => ({ ...item, is_read: true })));
    setUnreadCount(0);

    startTransition(async () => {
      await markAllNotificationsReadAction();
    });
  };

  const handleItemClick = (item: NotificationRow) => {
    setOpen(false);

    if (!item.is_read) {
      setItems((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, is_read: true } : row))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      startTransition(async () => {
        await markNotificationReadAction(item.id, true);
      });
    }

    router.push(item.href || "/notifications");
  };

  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen} modal={false}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          suppressHydrationWarning
          title="Notifikasi & Pengingat"
          aria-label={
            unreadCount > 0
              ? `Buka notifikasi (${unreadCount} belum dibaca)`
              : "Buka notifikasi"
          }
          className={cn(
            "relative flex h-11 w-11 items-center justify-center border-2 border-[var(--border-ink)] shadow-[3px_3px_0_var(--shadow-ink)] transition-[transform,box-shadow,background-color] duration-150 ease-out hover:translate-x-[1.5px] hover:translate-y-[1.5px] hover:shadow-[1px_1px_0_var(--shadow-ink)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:h-9 lg:w-9",
            isActiveRoute || open
              ? "bg-[var(--primary)] text-[var(--primary-ink)]"
              : "bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--primary-soft)]",
            triggerClassName
          )}
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {unreadCount > 0 ? (
            <span className="font-mono absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--danger)] px-1 text-[10px] font-bold text-[var(--danger-ink)]">
              {unreadLabel}
            </span>
          ) : null}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-[350] w-[340px] max-w-[calc(100vw-1.5rem)] border-2 border-[var(--border-ink)] bg-[var(--surface)] text-[var(--ink)] shadow-[4px_4px_0_var(--shadow-ink)] focus:outline-none sm:w-[380px]"
        >
          <div className="flex items-center justify-between gap-2 border-b-2 border-[var(--border-ink)] bg-[var(--surface-subtle)] px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <p className="font-display text-sm font-bold text-[var(--ink)]">Notifikasi</p>
              {unreadCount > 0 ? (
                <Badge variant="primary">{unreadCount} Baru</Badge>
              ) : null}
            </div>

            {unreadCount > 0 ? (
              <button
                type="button"
                disabled={isPending}
                onClick={handleMarkAllRead}
                className="font-display inline-flex items-center gap-1 border-2 border-transparent px-2 py-1 text-[11px] font-bold uppercase tracking-[0.04em] text-[var(--ink)] transition-colors duration-150 hover:border-[var(--border-ink)] hover:bg-[var(--primary-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:opacity-50"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Tandai Dibaca
              </button>
            ) : null}
          </div>

          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-5 py-8 text-center">
              <span
                aria-hidden="true"
                className="mb-3 flex h-10 w-10 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)]"
              >
                <Bell className="h-5 w-5 text-[var(--ink-muted)]" />
              </span>
              <p className="font-display text-sm font-bold text-[var(--ink)]">
                Belum ada notifikasi baru nih
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                Semua anggaran, jadwal rutin, dan tagihanmu lagi dalam kondisi aman.
              </p>
            </div>
          ) : (
            <div className="max-h-[360px] divide-y-2 divide-[var(--border-ink)] overflow-y-auto">
              {items.map((item) => {
                const meta = getKindMeta(item.kind);
                const Icon = meta.icon;
                return (
                  <DropdownMenu.Item
                    key={item.id}
                    onSelect={(event) => {
                      event.preventDefault();
                      handleItemClick(item);
                    }}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 px-3.5 py-3 text-left outline-none transition-colors duration-150 hover:bg-[var(--primary-soft)] focus:bg-[var(--primary-soft)]",
                      !item.is_read
                        ? meta.unreadRow
                        : "bg-[var(--surface)] opacity-80"
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[var(--border-ink)]",
                        meta.iconBox
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.05em] text-[var(--ink-muted)]">
                          {meta.label} &middot; {formatDate(item.created_at.slice(0, 10))}
                        </span>
                        {!item.is_read ? (
                          <span className="font-mono shrink-0 border border-[var(--border-ink)] bg-[var(--primary)] px-1 text-[9px] font-bold uppercase text-[var(--primary-ink)]">
                            Baru
                          </span>
                        ) : null}
                      </div>
                      <p className="font-display mt-0.5 line-clamp-1 text-xs font-bold text-[var(--ink)]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-[var(--ink-muted)]">
                        {item.message}
                      </p>
                    </div>
                  </DropdownMenu.Item>
                );
              })}
            </div>
          )}

          <div className="border-t-2 border-[var(--border-ink)] bg-[var(--canvas)] p-2">
            <DropdownMenu.Item asChild>
              <Link
                href="/notifications"
                onClick={() => setOpen(false)}
                className="group font-display flex min-h-[38px] w-full items-center justify-center gap-1.5 border-2 border-[var(--border-ink)] bg-[var(--surface)] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.05em] text-[var(--ink)] shadow-[2px_2px_0_var(--shadow-ink)] outline-none transition-[transform,box-shadow,background-color] duration-150 ease-out hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-[var(--primary)] hover:text-[var(--primary-ink)] hover:shadow-[1px_1px_0_var(--shadow-ink)] focus:bg-[var(--primary)] focus:text-[var(--primary-ink)]"
              >
                Lihat Semua Notifikasi
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </DropdownMenu.Item>
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
