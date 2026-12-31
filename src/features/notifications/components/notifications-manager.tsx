"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  Flame,
  HandCoins,
  PieChart,
  PiggyBank,
  RefreshCw,
  Repeat,
  Settings,
  Trash2,
  TrendingUp,
} from "lucide-react";
import type { NotificationKind, NotificationRow } from "@/types/database.types";
import type { ActionResult } from "@/features/accounts/actions";
import type { NotificationsSummary } from "@/features/notifications/queries";
import {
  deleteNotificationAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
  refreshNotificationsAction,
} from "@/features/notifications/actions";
import { useDateFormat } from "@/components/preferences/date-format-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/skeleton";
import { FeedbackBanner } from "@/components/ui/feedback-banner";

type NotificationFilter = "all" | "unread" | "budget" | "schedule" | "savings";

function getKindMeta(kind: NotificationKind) {
  switch (kind) {
    case "budget_exceeded":
      return {
        label: "Anggaran",
        variant: "expense" as const,
        icon: AlertTriangle,
        iconBox: "bg-[var(--danger)] text-[var(--danger-ink)]",
        unreadCard:
          "border-l-[6px] border-l-[var(--alert-critical-border)] bg-[var(--danger-soft)]",
      };
    case "budget_warning":
      return {
        label: "Anggaran",
        variant: "warning" as const,
        icon: PieChart,
        iconBox: "bg-[var(--warning)] text-[var(--primary-ink)]",
        unreadCard:
          "border-l-[6px] border-l-[var(--alert-warning-border)] bg-[var(--warning-soft)]",
      };
    case "overspend_deficit":
      return {
        label: "Over-Konsumtif",
        variant: "expense" as const,
        icon: Flame,
        iconBox: "bg-[var(--danger)] text-[var(--danger-ink)]",
        unreadCard:
          "border-l-[6px] border-l-[var(--alert-critical-border)] bg-[var(--danger-soft)]",
      };
    case "overspend_spike":
      return {
        label: "Lonjakan Belanja",
        variant: "warning" as const,
        icon: TrendingUp,
        iconBox: "bg-[var(--warning)] text-[var(--primary-ink)]",
        unreadCard:
          "border-l-[6px] border-l-[var(--alert-warning-border)] bg-[var(--warning-soft)]",
      };
    case "recurring_due":
      return {
        label: "Rutin",
        variant: "info" as const,
        icon: Repeat,
        iconBox: "bg-[var(--primary-soft)] text-[var(--ink)]",
        unreadCard: "border-l-[6px] border-l-[var(--primary)] bg-[var(--surface)]",
      };
    case "debt_overdue":
      return {
        label: "Jatuh Tempo",
        variant: "expense" as const,
        icon: HandCoins,
        iconBox: "bg-[var(--danger)] text-[var(--danger-ink)]",
        unreadCard:
          "border-l-[6px] border-l-[var(--alert-critical-border)] bg-[var(--danger-soft)]",
      };
    case "debt_due":
      return {
        label: "Jatuh Tempo",
        variant: "warning" as const,
        icon: HandCoins,
        iconBox: "bg-[var(--warning)] text-[var(--primary-ink)]",
        unreadCard:
          "border-l-[6px] border-l-[var(--alert-warning-border)] bg-[var(--warning-soft)]",
      };
    case "saving_goal_completed":
      return {
        label: "Tabungan",
        variant: "income" as const,
        icon: CheckCircle2,
        iconBox: "bg-[var(--success)] text-[var(--success-ink)]",
        unreadCard:
          "border-l-[6px] border-l-[var(--alert-positive-border)] bg-[var(--success-soft)]",
      };
    case "saving_goal_reminder":
    default:
      return {
        label: "Tabungan",
        variant: "primary" as const,
        icon: PiggyBank,
        iconBox: "bg-[var(--primary-soft)] text-[var(--ink)]",
        unreadCard: "border-l-[6px] border-l-[var(--primary)] bg-[var(--surface)]",
      };
  }
}

export function NotificationsManager({ summary }: { summary: NotificationsSummary }) {
  const { formatDate } = useDateFormat();
  const [filter, setFilter] = React.useState<NotificationFilter>("all");
  const [feedback, setFeedback] = React.useState<ActionResult | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const filteredItems = summary.items.filter((item) => {
    if (filter === "unread") return !item.is_read;
    if (filter === "budget") {
      return (
        item.kind === "budget_warning" ||
        item.kind === "budget_exceeded" ||
        item.kind === "overspend_deficit" ||
        item.kind === "overspend_spike"
      );
    }
    if (filter === "schedule") {
      return (
        item.kind === "recurring_due" || item.kind === "debt_due" || item.kind === "debt_overdue"
      );
    }
    if (filter === "savings") {
      return item.kind === "saving_goal_reminder" || item.kind === "saving_goal_completed";
    }
    return true;
  });

  const handleRefresh = () => {
    startTransition(async () => {
      const res = await refreshNotificationsAction();
      setFeedback(res);
    });
  };

  const handleMarkAllRead = () => {
    startTransition(async () => {
      const res = await markAllNotificationsReadAction();
      setFeedback(res);
    });
  };

  const handleToggleRead = (item: NotificationRow) => {
    if (summary.migrationMissing) return;
    startTransition(async () => {
      const res = await markNotificationReadAction(item.id, !item.is_read);
      setFeedback(res);
    });
  };

  const handleDelete = (item: NotificationRow) => {
    if (summary.migrationMissing) return;
    startTransition(async () => {
      const res = await deleteNotificationAction(item.id);
      setFeedback(res);
    });
  };

  return (
    <div className="space-y-6 nb-enter">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Pengingat Keuangan
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Notifikasi</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Pantau pengingat batas anggaran, transaksi rutin, jatuh tempo utang, dan target
            tabunganmu di sini.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" disabled={isPending} onClick={handleRefresh}>
            <RefreshCw
              className={`h-4 w-4 ${isPending ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Periksa Pengingat
          </Button>
          {summary.unreadCount > 0 && !summary.migrationMissing ? (
            <Button type="button" disabled={isPending} onClick={handleMarkAllRead}>
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              Tandai Semua Dibaca
            </Button>
          ) : null}
        </div>
      </div>

      {summary.migrationMissing ? (
        <div
          role="alert"
          className="border-2 border-[var(--border-ink)] bg-[var(--warning-soft)] p-4 text-sm"
        >
          <p className="font-bold">Tabel Phase 3 belum tersedia di database.</p>
          <p className="mt-1 text-[var(--ink-muted)]">
            Jalankan file{" "}
            <code className="font-mono font-bold">
              supabase/migrations/0005_phase3_notifications_preferences.sql
            </code>{" "}
            di Supabase SQL Editor supaya status baca dan riwayat notifikasi bisa tersimpan.
          </p>
        </div>
      ) : null}

      <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <div className="grid gap-3.5 sm:gap-4 md:grid-cols-3">
        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
            <div>
              <Badge variant={summary.unreadCount > 0 ? "primary" : "income"}>Belum Dibaca</Badge>
            </div>
            <div>
              <p className="font-money text-2xl font-extrabold text-[var(--ink)]">
                {summary.unreadCount}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                {summary.unreadCount > 0
                  ? "Pengingat aktif yang menunggu kamu cek"
                  : "Semua pengingat sudah kamu baca"}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
            <div>
              <Badge variant="default">Total Notifikasi</Badge>
            </div>
            <div>
              <p className="font-money text-2xl font-extrabold text-[var(--ink)]">
                {summary.totalCount}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                Bebas duplikasi untuk kejadian yang sama
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
            <div>
              <Badge variant="info">Preferensi Pengingat</Badge>
            </div>
            <div>
              <p className="font-display text-base font-bold text-[var(--ink)]">
                Atur jenis notifikasi
              </p>
              <Link
                href="/settings"
                className="group font-display -my-1.5 mt-0.5 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold uppercase tracking-[0.05em] text-[var(--info-text)] underline-offset-4 hover:underline lg:-my-1 lg:min-h-[32px]"
              >
                <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                Buka Pengaturan
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      <div role="tablist" aria-label="Filter notifikasi" className="flex flex-wrap gap-2">
        {(
          [
            { value: "all", label: `Semua (${summary.totalCount})` },
            { value: "unread", label: `Belum Dibaca (${summary.unreadCount})` },
            { value: "budget", label: "Anggaran & Belanja" },
            { value: "schedule", label: "Jadwal & Tagihan" },
            { value: "savings", label: "Tabungan" },
          ] as const
        ).map((tab) => {
          const active = filter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.value)}
              className={`font-display min-h-[44px] border-2 border-[var(--border-ink)] px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.05em] transition-[transform,box-shadow,background-color] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:min-h-[40px] ${
                active
                  ? "bg-[var(--primary)] text-[var(--primary-ink)] shadow-[3px_3px_0_var(--shadow-ink)]"
                  : "bg-[var(--surface)] text-[var(--ink)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[var(--primary-soft)] hover:shadow-[2px_2px_0_var(--shadow-ink)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {filteredItems.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={
            summary.totalCount === 0
              ? "Belum ada notifikasi baru nih"
              : "Tidak ada notifikasi di kategori ini"
          }
          description={
            summary.totalCount === 0
              ? "Semua anggaran, jadwal rutin, dan tagihanmu dalam kondisi aman. Kamu bisa klik Periksa Pengingat kapan saja."
              : "Coba pilih filter tab lain untuk melihat riwayat pengingatmu, ya."
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const meta = getKindMeta(item.kind);
            const Icon = meta.icon;
            return (
              <Card key={item.id} className={item.is_read ? "opacity-80" : meta.unreadCard}>
                <CardContent className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:p-5">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[var(--border-ink)] ${meta.iconBox}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                        {!item.is_read ? <Badge variant="primary">Baru</Badge> : null}
                        <span className="font-mono text-xs text-[var(--ink-muted)]">
                          {formatDate(item.created_at.slice(0, 10))}
                        </span>
                      </div>
                      <h2 className="font-display mt-1.5 break-words text-base font-bold leading-snug text-[var(--ink)] sm:mt-2">
                        {item.title}
                      </h2>
                      <p className="mt-1 break-words text-xs leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                        {item.message}
                      </p>

                      {item.href ? (
                        <div className="mt-2">
                          <Link
                            href={item.href}
                            className="group font-display -my-2 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold uppercase tracking-[0.05em] text-[var(--ink)] underline-offset-4 hover:underline lg:-my-1 lg:min-h-[32px]"
                          >
                            Lihat Detail
                            <ArrowRight
                              className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-1"
                              aria-hidden="true"
                            />
                          </Link>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {!summary.migrationMissing && !item.id.startsWith("overspend-preview-") ? (
                    <div className="flex shrink-0 items-center justify-end gap-2 border-t-2 border-[var(--border-ink)]/15 pt-3 sm:border-t-0 sm:pt-0">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={isPending}
                        onClick={() => handleToggleRead(item)}
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.is_read ? "Belum Dibaca" : "Sudah Dibaca"}
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon"
                        disabled={isPending}
                        aria-label={`Hapus notifikasi ${item.title}`}
                        onClick={() => handleDelete(item)}
                      >
                        <Trash2 className="h-4 w-4 text-[var(--expense-text)]" aria-hidden="true" />
                      </Button>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
