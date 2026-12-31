"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Info,
  Lightbulb,
  Plus,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { FinancialInsightsData, InsightHighlight } from "@/features/insights/queries";
import type { MonthlyQuestsData } from "@/features/quests/queries";
import { MonthlyQuestsCard } from "@/features/quests/components/monthly-quests-card";
import { formatIDR } from "@/lib/format";
import { getContrastInk, getLucideIcon } from "@/lib/icons";
import { useDateFormat } from "@/components/preferences/date-format-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/skeleton";

function shiftMonthISO(yearMonth: string, offset: number): string {
  const [y, m] = yearMonth.split("-").map(Number);
  const d = new Date(y, m - 1 + offset, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function getToneMeta(tone: InsightHighlight["tone"]) {
  switch (tone) {
    case "positive":
      return {
        badgeVariant: "income" as const,
        badgeLabel: "Positif",
        bg: "bg-[var(--success-soft)]",
        icon: CheckCircle2,
      };
    case "warning":
      return {
        badgeVariant: "warning" as const,
        badgeLabel: "Perlu Perhatian",
        bg: "bg-[var(--warning-soft)]",
        icon: AlertTriangle,
      };
    case "info":
      return {
        badgeVariant: "info" as const,
        badgeLabel: "Ringkasan",
        bg: "bg-[var(--info-soft)]",
        icon: Info,
      };
    default:
      return {
        badgeVariant: "default" as const,
        badgeLabel: "Catatan",
        bg: "bg-[var(--surface-subtle)]",
        icon: Lightbulb,
      };
  }
}

export function InsightsView({
  data,
  quests,
}: {
  data: FinancialInsightsData;
  quests?: MonthlyQuestsData | null;
}) {
  const router = useRouter();
  const { formatDate } = useDateFormat();

  const navigateMonth = (nextMonth: string) => {
    if (!nextMonth) return;
    router.push(`/insights?month=${nextMonth}`);
  };

  const totalWeekSplit = data.habits.weekdayExpense + data.habits.weekendExpense;
  const weekdayPct =
    totalWeekSplit > 0 ? Math.round((data.habits.weekdayExpense / totalWeekSplit) * 100) : 0;
  const weekendPct = totalWeekSplit > 0 ? 100 - weekdayPct : 0;

  return (
    <div className="space-y-6 nb-enter">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Analisis Keuangan &middot; {data.monthLabel}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Insight Finansial</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Pahami pola pengeluaran dan kebiasaan transaksimu dari data nyata bulan ini.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-0 max-w-full">
            <Label htmlFor="insights-month" className="mb-1">
              Periode
            </Label>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="secondary"
                size="icon"
                aria-label="Bulan sebelumnya"
                onClick={() => navigateMonth(shiftMonthISO(data.month, -1))}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Input
                id="insights-month"
                type="month"
                value={data.month}
                onChange={(e) => navigateMonth(e.target.value)}
                className="w-44 sm:w-48"
              />
              <Button
                type="button"
                variant="secondary"
                size="icon"
                aria-label="Bulan berikutnya"
                onClick={() => navigateMonth(shiftMonthISO(data.month, 1))}
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {data.txCount === 0 ? (
        <EmptyState
          icon={Lightbulb}
          title={`Belum ada data di ${data.monthLabel} untuk dianalisis nih`}
          description="Yuk, catat pemasukan dan pengeluaranmu dulu supaya DomTrack bisa merangkum pola keuanganmu di sini."
          action={
            <Button asChild>
              <Link href="/transactions?new=1">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Tambah Transaksi
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-3.5 sm:gap-4 md:grid-cols-3">
            <Card className="flex flex-col justify-between">
              <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <Badge
                    variant={
                      data.expenseToIncomeRatio === null
                        ? "default"
                        : data.expenseToIncomeRatio > 100
                          ? "expense"
                          : data.expenseToIncomeRatio > 75
                            ? "warning"
                            : "income"
                    }
                  >
                    Rasio Pengeluaran
                  </Badge>
                </div>
                <div>
                  <p className="font-money text-2xl font-extrabold text-[var(--ink)]">
                    {data.expenseToIncomeRatio !== null ? `${data.expenseToIncomeRatio}%` : "-"}
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                    {data.expenseToIncomeRatio !== null
                      ? `Keluar ${formatIDR(data.expense)} dari masuk ${formatIDR(data.income)}`
                      : "Belum ada pemasukan tercatat di bulan ini"}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="flex flex-col justify-between">
              <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <Badge
                    variant={
                      data.expenseChangePercent === null
                        ? "default"
                        : data.expenseChangePercent > 0
                          ? "expense"
                          : "income"
                    }
                  >
                    Vs {data.prevMonthLabel}
                  </Badge>
                  {data.expenseChangePercent !== null ? (
                    data.expenseChangePercent > 0 ? (
                      <TrendingUp
                        className="h-4 w-4 text-[var(--expense-text)]"
                        aria-hidden="true"
                      />
                    ) : (
                      <TrendingDown
                        className="h-4 w-4 text-[var(--income-text)]"
                        aria-hidden="true"
                      />
                    )
                  ) : null}
                </div>
                <div>
                  <p
                    className={`font-money text-2xl font-extrabold ${
                      data.expenseChangePercent === null
                        ? "text-[var(--ink)]"
                        : data.expenseChangePercent > 0
                          ? "text-[var(--expense-text)]"
                          : "text-[var(--income-text)]"
                    }`}
                  >
                    {data.expenseChangePercent !== null
                      ? `${data.expenseChangePercent > 0 ? "+" : ""}${data.expenseChangePercent}%`
                      : "Baru"}
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                    {data.prevExpense > 0
                      ? `Bulan lalu keluar ${formatIDR(data.prevExpense)}`
                      : `Belum ada data pengeluaran di ${data.prevMonthLabel}`}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="flex flex-col justify-between">
              <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
                <div>
                  <Badge variant="primary">Rata-rata Harian</Badge>
                </div>
                <div>
                  <p className="font-money text-2xl font-extrabold text-[var(--ink)]">
                    {formatIDR(data.dailyAverageExpense)}
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                    Dari {data.expenseCount} pengeluaran selama {data.habits.elapsedDays} hari
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {data.highlights.length > 0 ? (
            <section className="space-y-3" aria-label="Sorotan analisis keuangan">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[var(--ink)]" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                  Sorotan keuangan bulan ini
                </h2>
              </div>
              <div className="grid gap-3.5 sm:gap-4 md:grid-cols-2">
                {data.highlights.map((item) => {
                  const meta = getToneMeta(item.tone);
                  const ToneIcon = meta.icon;
                  return (
                    <Card key={item.id} className="flex flex-col justify-between">
                      <CardContent className="flex h-full flex-col justify-between gap-3 p-3.5 sm:gap-4 sm:p-5">
                        <div className="space-y-1.5 sm:space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <Badge variant={meta.badgeVariant}>{meta.badgeLabel}</Badge>
                            <span
                              aria-hidden="true"
                              className={`flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[var(--border-ink)] ${meta.bg}`}
                            >
                              <ToneIcon className="h-4 w-4 text-[var(--ink)]" />
                            </span>
                          </div>
                          <h3 className="font-display text-base font-bold leading-snug text-[var(--ink)]">
                            {item.title}
                          </h3>
                          <p className="text-xs leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                            {item.description}
                          </p>
                        </div>

                        {item.actionHref && item.actionLabel ? (
                          <div className="border-t-2 border-[var(--border-ink)] pt-2.5 sm:pt-3">
                            <Link
                              href={item.actionHref}
                              className="group font-display -my-2 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold uppercase tracking-[0.05em] text-[var(--ink)] underline-offset-4 hover:underline lg:-my-1 lg:min-h-[32px]"
                            >
                              {item.actionLabel}
                              <ArrowRight
                                className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-1"
                                aria-hidden="true"
                              />
                            </Link>
                          </div>
                        ) : null}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </section>
          ) : null}

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Perubahan per Kategori</CardTitle>
                <CardDescription>
                  Perbandingan pengeluaran {data.monthLabel} terhadap {data.prevMonthLabel}.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.categoryMovers.length === 0 ? (
                  <p className="text-sm text-[var(--ink-muted)]">
                    Belum ada pengeluaran yang bisa dibandingkan antarperiode nih.
                  </p>
                ) : (
                  data.categoryMovers.map((cat) => {
                    const Icon = getLucideIcon(cat.icon);
                    const isUp = cat.deltaAmount > 0;
                    const isDown = cat.deltaAmount < 0;
                    return (
                      <div
                        key={cat.id}
                        className="flex flex-col gap-2 border-2 border-[var(--border-ink)] bg-[var(--canvas)] p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <span
                            aria-hidden="true"
                            className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-[var(--border-ink)]"
                            style={{
                              backgroundColor: cat.color,
                              color: getContrastInk(cat.color),
                            }}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-[var(--ink)]">
                              {cat.name}
                            </p>
                            <p className="font-mono text-xs text-[var(--ink-muted)]">
                              {cat.prevTotal > 0
                                ? `Bulan lalu: ${formatIDR(cat.prevTotal)}`
                                : "Baru muncul di bulan ini"}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0 pl-12 text-right sm:pl-0">
                          <p className="font-money text-sm font-extrabold text-[var(--ink)]">
                            {formatIDR(cat.currentTotal)}
                          </p>
                          <p
                            className={`font-mono text-xs font-bold ${
                              isUp
                                ? "text-[var(--expense-text)]"
                                : isDown
                                  ? "text-[var(--income-text)]"
                                  : "text-[var(--ink-muted)]"
                            }`}
                          >
                            {isUp ? "+" : ""}
                            {formatIDR(cat.deltaAmount)}
                            {cat.deltaPercent !== null
                              ? ` (${cat.deltaPercent > 0 ? "+" : ""}${cat.deltaPercent}%)`
                              : ""}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Kebiasaan Transaksi</CardTitle>
                <CardDescription>Pola belanja kamu sepanjang {data.monthLabel}.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="border-2 border-[var(--border-ink)] bg-[var(--canvas)] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--ink-muted)]">
                      <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                      Hari Paling Sering Belanja
                    </span>
                  </div>
                  {data.habits.busiestWeekday ? (
                    <>
                      <p className="font-display mt-1.5 text-lg font-bold text-[var(--ink)]">
                        {data.habits.busiestWeekday.dayName}
                      </p>
                      <p className="font-mono text-xs text-[var(--ink-muted)]">
                        {data.habits.busiestWeekday.count} transaksi &middot; Total{" "}
                        {formatIDR(data.habits.busiestWeekday.total)}
                      </p>
                    </>
                  ) : (
                    <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                      Belum ada transaksi pengeluaran di bulan ini.
                    </p>
                  )}
                </div>

                <div className="border-2 border-[var(--border-ink)] bg-[var(--canvas)] p-3.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[var(--ink-muted)]">
                    <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                    Pengeluaran Terbesar
                  </span>
                  {data.habits.largestExpense ? (
                    <>
                      <p className="font-display mt-1.5 truncate text-base font-bold text-[var(--ink)]">
                        {data.habits.largestExpense.title}
                      </p>
                      <p className="font-money mt-0.5 text-sm font-extrabold text-[var(--expense-text)]">
                        -{formatIDR(data.habits.largestExpense.amount)}
                      </p>
                      <p className="font-mono mt-0.5 text-xs text-[var(--ink-muted)]">
                        {data.habits.largestExpense.categoryName} &middot;{" "}
                        {formatDate(data.habits.largestExpense.transaction_date)}
                      </p>
                    </>
                  ) : (
                    <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                      Belum ada pengeluaran tercatat.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="border-2 border-[var(--border-ink)] bg-[var(--canvas)] p-3">
                    <p className="text-[11px] font-bold uppercase text-[var(--ink-muted)]">
                      Hari Tanpa Keluar
                    </p>
                    <p className="font-money mt-1 text-xl font-extrabold text-[var(--income-text)]">
                      {data.habits.noSpendDays}
                    </p>
                    <p className="text-[11px] text-[var(--ink-muted)]">
                      dari {data.habits.elapsedDays} hari
                    </p>
                  </div>

                  <div className="border-2 border-[var(--border-ink)] bg-[var(--canvas)] p-3">
                    <p className="text-[11px] font-bold uppercase text-[var(--ink-muted)]">
                      Kerja vs Akhir Pekan
                    </p>
                    <p className="font-money mt-1 text-xl font-extrabold text-[var(--ink)]">
                      {totalWeekSplit > 0 ? `${weekdayPct}% / ${weekendPct}%` : "-"}
                    </p>
                    <p className="text-[11px] text-[var(--ink-muted)]">Sen–Jum / Sab–Min</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {quests ? <MonthlyQuestsCard data={quests} /> : null}
    </div>
  );
}
