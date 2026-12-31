"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  HandCoins,
  PiggyBank,
  Plus,
  Repeat,
} from "lucide-react";
import type {
  CalendarEvent,
  CalendarEventKind,
  CalendarMonthData,
} from "@/features/calendar/queries";
import {
  currentMonthISO,
  formatCompactIDR,
  formatIDR,
  formatMonthLabel,
  formatSignedIDR,
  todayISO,
} from "@/lib/format";
import { getContrastInk, getLucideIcon } from "@/lib/icons";
import { useDateFormat } from "@/components/preferences/date-format-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/skeleton";

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

type FilterKind = "all" | CalendarEventKind;

const FILTER_OPTIONS: Array<{ value: FilterKind; label: string }> = [
  { value: "all", label: "Semua" },
  { value: "transaction", label: "Transaksi" },
  { value: "recurring_scheduled", label: "Jadwal Rutin" },
  { value: "debt_due", label: "Jatuh Tempo" },
  { value: "transfer", label: "Transfer" },
  { value: "savings_target", label: "Target Tabungan" },
];

function shiftYearMonth(yearMonth: string, delta: number): string {
  const [y, m] = yearMonth.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function buildCalendarCells(yearMonth: string): Array<string | null> {
  const [y, m] = yearMonth.split("-").map(Number);
  const firstDay = new Date(Date.UTC(y, m - 1, 1));
  const totalDays = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const mondayBasedStart = (firstDay.getUTCDay() + 6) % 7;

  const cells: Array<string | null> = [];
  for (let i = 0; i < mondayBasedStart; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= totalDays; day += 1) {
    cells.push(`${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

function getEventBadge(event: CalendarEvent): {
  label: string;
  variant: "income" | "expense" | "info" | "warning" | "default";
} {
  if (event.kind === "transaction") {
    return event.txType === "income"
      ? { label: "Pemasukan", variant: "income" }
      : { label: "Pengeluaran", variant: "expense" };
  }
  if (event.kind === "transfer") {
    return { label: "Transfer", variant: "info" };
  }
  if (event.kind === "recurring_scheduled") {
    return { label: "Jadwal Rutin", variant: "warning" };
  }
  if (event.kind === "debt_due") {
    return { label: "Jatuh Tempo", variant: "expense" };
  }
  return { label: "Target Tabungan", variant: "income" };
}

export function CalendarView({ data }: { data: CalendarMonthData }) {
  const router = useRouter();
  const { formatDate } = useDateFormat();
  const today = todayISO();
  const defaultSelected = today.startsWith(data.month) ? today : `${data.month}-01`;

  const [selectedDate, setSelectedDate] = React.useState(defaultSelected);
  const [filterKind, setFilterKind] = React.useState<FilterKind>("all");

  React.useEffect(() => {
    const nextDefault = today.startsWith(data.month) ? today : `${data.month}-01`;
    setSelectedDate(nextDefault);
  }, [data.month, today]);

  const cells = React.useMemo(() => buildCalendarCells(data.month), [data.month]);

  const navigateMonth = (nextMonth: string) => {
    if (!nextMonth) return;
    router.push(`/calendar?month=${nextMonth}`);
  };

  const selectedDayData = data.days[selectedDate];
  const selectedEvents = (selectedDayData?.events ?? []).filter(
    (ev) => filterKind === "all" || ev.kind === filterKind
  );

  return (
    <div className="space-y-6 nb-enter">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Kalender Keuangan &middot; {formatMonthLabel(data.month)}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Kalender Keuangan</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Yuk, cek semua transaksi, jadwal rutin, jatuh tempo, dan target tabunganmu berdasarkan
            tanggal.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <div className="flex items-end gap-1.5">
            <Button
              type="button"
              variant="secondary"
              size="icon"
              aria-label="Bulan sebelumnya"
              onClick={() => navigateMonth(shiftYearMonth(data.month, -1))}
              className="h-11 w-11 sm:h-11 sm:w-11"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <div className="min-w-0 max-w-full">
              <Label htmlFor="cal-month" className="mb-1">
                Periode
              </Label>
              <Input
                id="cal-month"
                type="month"
                value={data.month}
                onChange={(e) => navigateMonth(e.target.value)}
                className="w-44 sm:w-48"
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              size="icon"
              aria-label="Bulan berikutnya"
              onClick={() => navigateMonth(shiftYearMonth(data.month, 1))}
              className="h-11 w-11 sm:h-11 sm:w-11"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          {data.month !== currentMonthISO() ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigateMonth(currentMonthISO())}
            >
              Bulan Ini
            </Button>
          ) : null}

          <Button asChild>
            <Link href="/transactions?new=1">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Transaksi
            </Link>
          </Button>
        </div>
      </div>

      {data.recurringMigrationMissing ? (
        <div
          role="alert"
          className="border-2 border-[var(--border-ink)] bg-[var(--warning-soft)] p-4 text-sm"
        >
          <p className="font-bold">Tabel transaksi rutin (Phase 2B) belum aktif di database.</p>
          <p className="mt-1 text-[var(--ink-muted)]">
            Transaksi, transfer, dan target tabungan tetap tampil normal. Jalankan{" "}
            <code className="font-mono font-bold">
              supabase/migrations/0003_phase2b_recurring_calendar.sql
            </code>{" "}
            di Supabase SQL Editor untuk menampilkan jadwal transaksi rutin di kalender.
          </p>
        </div>
      ) : null}

      <div className="grid gap-3.5 sm:gap-4 md:grid-cols-3">
        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
            <div>
              <Badge variant="income">Pemasukan Bulan Ini</Badge>
            </div>
            <div>
              <p className="font-money text-2xl font-extrabold text-[var(--income-text)]">
                +{formatIDR(data.totalIncome)}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                Periode {formatMonthLabel(data.month)}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
            <div>
              <Badge variant="expense">Pengeluaran Bulan Ini</Badge>
            </div>
            <div>
              <p className="font-money text-2xl font-extrabold text-[var(--expense-text)]">
                -{formatIDR(data.totalExpense)}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                Periode {formatMonthLabel(data.month)}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
            <div>
              <Badge variant="warning">Total Aktivitas</Badge>
            </div>
            <div>
              <p className="font-money text-2xl font-extrabold text-[var(--ink)]">
                {data.totalEvents}{" "}
                <span className="text-sm font-bold text-[var(--ink-muted)]">aktivitas</span>
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                {data.scheduledCount} jadwal rutin &middot; {data.savingsTargetCount} target
                tabungan
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div role="tablist" aria-label="Filter aktivitas kalender" className="flex flex-wrap gap-2">
        {FILTER_OPTIONS.map((opt) => {
          const active = filterKind === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilterKind(opt.value)}
              className={`font-display min-h-[44px] border-2 border-[var(--border-ink)] px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.05em] transition-[transform,box-shadow,background-color] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:min-h-[40px] ${
                active
                  ? "bg-[var(--primary)] text-[var(--ink)] shadow-[3px_3px_0_var(--shadow-ink)]"
                  : "bg-[var(--surface)] text-[var(--ink)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[var(--primary-soft)] hover:shadow-[2px_2px_0_var(--shadow-ink)]"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle>{formatMonthLabel(data.month)}</CardTitle>
              <CardDescription>
                Klik tanggal untuk melihat rincian aktivitas hari itu.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold uppercase text-[var(--ink-muted)]">
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 border border-[var(--border-ink)] bg-[var(--success)]" />
                Masuk
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 border border-[var(--border-ink)] bg-[var(--danger)]" />
                Keluar
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 border border-[var(--border-ink)] bg-[var(--warning)]" />
                Jadwal
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 border border-[var(--border-ink)] bg-[var(--info)]" />
                Transfer
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="grid grid-cols-7 border-y-2 border-[var(--border-ink)] bg-[var(--surface-subtle)]">
              {WEEKDAYS.map((dayName) => (
                <div
                  key={dayName}
                  className="border-r border-[var(--border-ink)] px-2 py-2 text-center font-mono text-xs font-bold uppercase last:border-r-0"
                >
                  {dayName}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {cells.map((dateISO, idx) => {
                if (!dateISO) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="min-h-[68px] border-b border-r border-[var(--border-ink)] bg-[var(--canvas)]/60 last:border-r-0 sm:min-h-[92px]"
                    />
                  );
                }

                const dayNum = Number(dateISO.slice(8, 10));
                const daySummary = data.days[dateISO];
                const filteredDayEvents = (daySummary?.events ?? []).filter(
                  (ev) => filterKind === "all" || ev.kind === filterKind
                );
                const isToday = dateISO === today;
                const isSelected = dateISO === selectedDate;

                const dayIncome = filteredDayEvents
                  .filter((e) => e.kind === "transaction" && e.txType === "income")
                  .reduce((s, e) => s + e.amount, 0);
                const dayExpense = filteredDayEvents
                  .filter((e) => e.kind === "transaction" && e.txType === "expense")
                  .reduce((s, e) => s + e.amount, 0);
                const hasTransfer = filteredDayEvents.some((e) => e.kind === "transfer");
                const hasScheduled = filteredDayEvents.some(
                  (e) => e.kind === "recurring_scheduled"
                );
                const hasTarget = filteredDayEvents.some((e) => e.kind === "savings_target");

                return (
                  <button
                    key={dateISO}
                    type="button"
                    onClick={() => setSelectedDate(dateISO)}
                    aria-pressed={isSelected}
                    aria-label={`${formatDate(dateISO)}, ${filteredDayEvents.length} aktivitas`}
                    className={`flex min-h-[68px] flex-col justify-between border-b border-r border-[var(--border-ink)] p-1.5 text-left transition-[background-color,box-shadow] duration-150 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--focus-ring)] sm:min-h-[92px] sm:p-2 ${
                      isSelected
                        ? "bg-[var(--warning-soft)] ring-2 ring-inset ring-[var(--border-ink)]"
                        : "bg-[var(--surface)] hover:bg-[var(--primary-soft)]/55 hover:shadow-[inset_0_0_0_2px_var(--border-ink)]"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span
                        className={`inline-flex h-6 min-w-[24px] items-center justify-center px-1 font-mono text-xs font-bold ${
                          isToday
                            ? "border-2 border-[var(--border-ink)] bg-[var(--primary)] text-[var(--ink)]"
                            : "text-[var(--ink)]"
                        }`}
                      >
                        {dayNum}
                      </span>
                      {filteredDayEvents.length > 0 ? (
                        <span className="font-mono text-[10px] font-bold text-[var(--ink-muted)]">
                          {filteredDayEvents.length}
                        </span>
                      ) : null}
                    </div>

                    {filteredDayEvents.length > 0 ? (
                      <>
                        <div className="mt-1 hidden space-y-0.5 sm:block">
                          {dayIncome > 0 ? (
                            <p className="font-money truncate text-[10px] font-extrabold text-[var(--income-text)]">
                              +{formatCompactIDR(dayIncome)}
                            </p>
                          ) : null}
                          {dayExpense > 0 ? (
                            <p className="font-money truncate text-[10px] font-extrabold text-[var(--expense-text)]">
                              -{formatCompactIDR(dayExpense)}
                            </p>
                          ) : null}
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {hasScheduled ? (
                              <span className="inline-block h-2 w-2 border border-[var(--border-ink)] bg-[var(--warning)]" />
                            ) : null}
                            {hasTransfer ? (
                              <span className="inline-block h-2 w-2 border border-[var(--border-ink)] bg-[var(--info)]" />
                            ) : null}
                            {hasTarget ? (
                              <span className="inline-block h-2 w-2 border border-[var(--border-ink)] bg-[var(--success)]" />
                            ) : null}
                          </div>
                        </div>

                        <div className="mt-1 flex flex-wrap gap-1 sm:hidden">
                          {dayIncome > 0 ? (
                            <span className="inline-block h-2 w-2 border border-[var(--border-ink)] bg-[var(--success)]" />
                          ) : null}
                          {dayExpense > 0 ? (
                            <span className="inline-block h-2 w-2 border border-[var(--border-ink)] bg-[var(--danger)]" />
                          ) : null}
                          {hasScheduled ? (
                            <span className="inline-block h-2 w-2 border border-[var(--border-ink)] bg-[var(--warning)]" />
                          ) : null}
                          {hasTransfer ? (
                            <span className="inline-block h-2 w-2 border border-[var(--border-ink)] bg-[var(--info)]" />
                          ) : null}
                          {hasTarget ? (
                            <span className="inline-block h-2 w-2 border border-[var(--border-ink)] bg-[var(--success)]" />
                          ) : null}
                        </div>
                      </>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card elevation="flat" className="flex flex-col xl:col-span-4">
          <CardHeader>
            <CardTitle>{formatDate(selectedDate)}</CardTitle>
            <CardDescription>
              {selectedEvents.length > 0
                ? `${selectedEvents.length} aktivitas tercatat pada tanggal ini`
                : "Tidak ada aktivitas pada tanggal ini"}
            </CardDescription>
          </CardHeader>

          <CardContent className="flex-1 space-y-4">
            {selectedDayData && (selectedDayData.income > 0 || selectedDayData.expense > 0) ? (
              <div className="grid grid-cols-2 gap-2 border-2 border-[var(--border-ink)] bg-[var(--canvas)] p-3 text-xs">
                <div>
                  <p className="font-bold uppercase text-[var(--ink-muted)]">Masuk</p>
                  <p className="font-money mt-0.5 font-extrabold text-[var(--income-text)]">
                    +{formatIDR(selectedDayData.income)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold uppercase text-[var(--ink-muted)]">Keluar</p>
                  <p className="font-money mt-0.5 font-extrabold text-[var(--expense-text)]">
                    -{formatIDR(selectedDayData.expense)}
                  </p>
                </div>
              </div>
            ) : null}

            {selectedEvents.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="Belum ada aktivitas di tanggal ini"
                description="Yuk, catat transaksi baru atau atur jadwal rutinmu supaya semua tetap tercatat rapi."
                className="py-8"
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button asChild size="sm">
                      <Link href="/transactions?new=1">
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Tambah Transaksi
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="secondary">
                      <Link href="/recurring?new=1">
                        <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                        Tambah Jadwal
                      </Link>
                    </Button>
                  </div>
                }
              />
            ) : (
              <div className="space-y-3">
                {selectedEvents.map((event) => {
                  const badge = getEventBadge(event);
                  const IconComp =
                    event.kind === "transfer"
                      ? ArrowLeftRight
                      : event.kind === "debt_due"
                        ? HandCoins
                        : event.kind === "savings_target"
                          ? PiggyBank
                          : getLucideIcon(event.icon);

                  return (
                    <div
                      key={event.id}
                      className="border-2 border-[var(--border-ink)] bg-[var(--surface)] p-3"
                    >
                      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 flex-1 items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[var(--border-ink)]"
                            style={{
                              backgroundColor: event.color,
                              color: getContrastInk(event.color),
                            }}
                          >
                            <IconComp className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <Badge variant={badge.variant}>{badge.label}</Badge>
                            <p className="mt-1 break-words text-sm font-bold text-[var(--ink)]">
                              {event.title}
                            </p>
                            <p className="break-words text-xs text-[var(--ink-muted)]">
                              {event.subtitle}
                            </p>
                            {event.note ? (
                              <p className="mt-1 break-words text-xs text-[var(--ink-muted)]">
                                {event.note}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center justify-between gap-2 border-t-2 border-[var(--border-ink)]/15 pt-2 sm:block sm:border-t-0 sm:pt-0 sm:text-right">
                          <p
                            className={`font-money text-sm font-extrabold ${
                              event.txType === "income"
                                ? "text-[var(--income-text)]"
                                : event.txType === "expense"
                                  ? "text-[var(--expense-text)]"
                                  : "text-[var(--ink)]"
                            }`}
                          >
                            {event.txType
                              ? formatSignedIDR(event.amount, event.txType)
                              : formatIDR(event.amount)}
                          </p>
                          {event.href ? (
                            <Link
                              href={event.href}
                              className="font-display -my-2 inline-flex min-h-[44px] items-center px-1 text-xs font-bold uppercase tracking-[0.04em] text-[var(--info-text)] underline underline-offset-2 sm:my-0 sm:mt-1 sm:min-h-[28px] sm:px-0 sm:text-[11px]"
                            >
                              Buka
                            </Link>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
