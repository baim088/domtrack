"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  FileText,
  Plus,
  ReceiptText,
} from "lucide-react";
import type { ReportData, ReportPeriod } from "@/features/reports/queries";
import { formatIDR, todayISO } from "@/lib/format";
import { getContrastInk, getLucideIcon } from "@/lib/icons";
import { useDateFormat } from "@/components/preferences/date-format-provider";
import {
  LazyExpenseCategoryChart,
  LazyIncomeExpenseBarChart,
} from "@/components/charts/finance-charts-lazy";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/skeleton";

const PERIOD_OPTIONS: Array<{ value: ReportPeriod; label: string }> = [
  { value: "daily", label: "Harian" },
  { value: "weekly", label: "Mingguan" },
  { value: "monthly", label: "Bulanan" },
  { value: "yearly", label: "Tahunan" },
];

function shiftAnchorClient(period: ReportPeriod, anchorDate: string, delta: number): string {
  const [y, m, d] = anchorDate.split("-").map(Number);
  if (!y || !m || !d) return todayISO();

  const fmt = (date: Date) =>
    `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(
      date.getUTCDate()
    ).padStart(2, "0")}`;

  if (period === "daily") {
    return fmt(new Date(Date.UTC(y, m - 1, d + delta)));
  }
  if (period === "weekly") {
    return fmt(new Date(Date.UTC(y, m - 1, d + delta * 7)));
  }
  if (period === "yearly") {
    const ny = y + delta;
    const maxDay = new Date(Date.UTC(ny, m, 0)).getUTCDate();
    return fmt(new Date(Date.UTC(ny, m - 1, Math.min(d, maxDay))));
  }

  const totalMonths = y * 12 + (m - 1) + delta;
  const ny = Math.floor(totalMonths / 12);
  const nm = ((totalMonths % 12) + 12) % 12;
  const maxDay = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  return fmt(new Date(Date.UTC(ny, nm, Math.min(d, maxDay))));
}

function getPercentDelta(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export function ReportsView({ report }: { report: ReportData }) {
  const router = useRouter();
  const { dateFormat } = useDateFormat();
  const [breakdownTab, setBreakdownTab] = React.useState<"expense" | "income">("expense");

  const today = todayISO();
  const navigate = (nextPeriod: ReportPeriod, nextDate: string) => {
    const params = new URLSearchParams({
      period: nextPeriod,
      date: nextDate,
    });
    router.push(`/reports?${params.toString()}`);
  };

  const expenseRatio =
    report.totalIncome > 0 ? Math.round((report.totalExpense / report.totalIncome) * 100) : null;
  const incomeDelta = getPercentDelta(report.totalIncome, report.previousIncome);
  const expenseDelta = getPercentDelta(report.totalExpense, report.previousExpense);
  const netDiff = report.netCashflow - report.previousNetCashflow;

  const activeBreakdown =
    breakdownTab === "expense" ? report.expenseByCategory : report.incomeByCategory;

  return (
    <div className="space-y-6 nb-enter">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Laporan Keuangan &middot; {report.rangeLabel}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Laporan Keuangan</h1>
          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-[var(--ink-muted)]">
            <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Lihat gambaran arus kasmu untuk{" "}
              <strong className="text-[var(--ink)]">{report.rangeLabel}</strong> (
              {report.transactionCount} transaksi). Transfer antardompet tidak ikut dihitung.
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={report.transactionCount === 0}
            onClick={async () => {
              const { exportReportToExcel } = await import("@/features/reports/export");
              exportReportToExcel(report, dateFormat);
            }}
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            Ekspor Excel
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={report.transactionCount === 0}
            onClick={async () => {
              const { exportReportToPDF } = await import("@/features/reports/export");
              exportReportToPDF(report, dateFormat);
            }}
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            Ekspor PDF
          </Button>
        </div>
      </header>

      <Card elevation="flat">
        <CardContent className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Label>Jenis Periode</Label>
            <div
              role="tablist"
              aria-label="Pilih jenis periode laporan"
              className="flex flex-wrap border-2 border-[var(--border-ink)] bg-[var(--surface)] p-1 shadow-[2px_2px_0_var(--shadow-ink)]"
            >
              {PERIOD_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={report.period === opt.value}
                  onClick={() => navigate(opt.value, report.anchorDate)}
                  className={`font-display min-h-[44px] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.05em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:min-h-[36px] ${
                    report.period === opt.value
                      ? "border-2 border-[var(--border-ink)] bg-[var(--primary)] text-[var(--ink)]"
                      : "border-2 border-transparent text-[var(--ink)] hover:bg-[var(--primary-soft)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <Button
              type="button"
              variant="secondary"
              size="icon"
              aria-label="Periode sebelumnya"
              onClick={() =>
                navigate(report.period, shiftAnchorClient(report.period, report.anchorDate, -1))
              }
              className="h-11 w-11 sm:h-11 sm:w-11"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>

            <div className="min-w-0 max-w-full">
              <Label htmlFor="report-date" className="mb-1">
                Tanggal Acuan
              </Label>
              <Input
                id="report-date"
                type="date"
                value={report.anchorDate}
                onChange={(e) => e.target.value && navigate(report.period, e.target.value)}
                className="w-44 sm:w-48"
              />
            </div>

            <Button
              type="button"
              variant="secondary"
              size="icon"
              aria-label="Periode berikutnya"
              onClick={() =>
                navigate(report.period, shiftAnchorClient(report.period, report.anchorDate, 1))
              }
              className="h-11 w-11 sm:h-11 sm:w-11"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>

            {report.anchorDate !== today ? (
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate(report.period, today)}
              >
                Hari Ini
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card elevation="hero" className="bg-[var(--surface)]">
        <CardContent className="p-4 sm:p-6">
          {report.transactionCount === 0 ? (
            <EmptyState
              icon={BarChart3}
              title={`Belum ada catatan di ${report.rangeLabel}`}
              description="Yuk, catat pemasukan atau pengeluaranmu di periode ini biar laporan dan grafiknya langsung muncul."
              className="py-8"
              action={
                <Button asChild size="sm">
                  <Link href="/transactions?new=1">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Tambah Transaksi
                  </Link>
                </Button>
              }
            />
          ) : (
            <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                    Arus Kas Bersih &middot; {report.rangeLabel}
                  </p>
                  <Badge
                    variant={
                      report.netCashflow > 0
                        ? "income"
                        : report.netCashflow < 0
                          ? "expense"
                          : "default"
                    }
                  >
                    {report.netCashflow > 0
                      ? "Surplus"
                      : report.netCashflow < 0
                        ? "Defisit"
                        : "Seimbang"}
                  </Badge>
                </div>

                <p
                  className={`font-money mt-1.5 text-3xl font-extrabold tracking-tight sm:mt-2 sm:text-4xl ${
                    report.netCashflow < 0 ? "text-[var(--expense-text)]" : "text-[var(--ink)]"
                  }`}
                >
                  {report.netCashflow >= 0 ? "+" : "-"}
                  {formatIDR(Math.abs(report.netCashflow))}
                </p>

                <p className="mt-1.5 text-xs font-medium text-[var(--ink-muted)] sm:mt-2">
                  {expenseRatio !== null
                    ? `Rasio pengeluaran terhadap pemasukan: ${expenseRatio}%`
                    : "Belum ada pemasukan untuk menghitung rasio pengeluaran pada periode ini."}
                </p>
              </div>

              {report.previousTransactionCount > 0 ? (
                <div className="border-2 border-[var(--border-ink)] bg-[var(--canvas)] px-3 py-2 text-xs sm:px-3.5 sm:py-2.5">
                  <p className="font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                    Vs {report.previousRangeLabel}
                  </p>
                  <p
                    className={`font-money mt-1 text-sm font-extrabold ${
                      netDiff >= 0 ? "text-[var(--income-text)]" : "text-[var(--expense-text)]"
                    }`}
                  >
                    {netDiff >= 0 ? "+" : "-"}
                    {formatIDR(Math.abs(netDiff))}
                  </p>
                </div>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>

      <section
        aria-label="Total pemasukan dan pengeluaran"
        className="grid gap-3.5 sm:gap-4 md:grid-cols-2"
      >
        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2.5 p-3.5 sm:gap-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="income">Total Pemasukan</Badge>
                {incomeDelta !== null ? (
                  <Badge variant={incomeDelta >= 0 ? "income" : "warning"}>
                    {incomeDelta >= 0 ? `+${incomeDelta}%` : `${incomeDelta}%`} vs lalu
                  </Badge>
                ) : null}
              </div>
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--success-soft)]"
              >
                <ArrowDownLeft className="h-4 w-4 text-[var(--income-text)]" />
              </span>
            </div>

            {report.incomeCount === 0 ? (
              <div className="space-y-1.5">
                <p className="font-display text-base font-bold text-[var(--ink)]">
                  Belum ada pemasukan
                </p>
                <p className="text-xs text-[var(--ink-muted)]">
                  Tidak ada transaksi masuk pada {report.rangeLabel}.
                </p>
                <Link
                  href="/transactions?new=1"
                  className="group font-display -my-1.5 inline-flex min-h-[44px] items-center gap-1 text-xs font-bold uppercase tracking-[0.05em] text-[var(--income-text)] underline-offset-4 hover:underline lg:-my-1 lg:min-h-[32px]"
                >
                  Tambah Transaksi
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            ) : (
              <div>
                <p className="font-money text-2xl font-extrabold text-[var(--income-text)] sm:text-3xl">
                  +{formatIDR(report.totalIncome)}
                </p>
                <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                  {report.incomeCount} transaksi &middot; {report.incomeByCategory.length} kategori
                  pemasukan
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2.5 p-3.5 sm:gap-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="expense">Total Pengeluaran</Badge>
                {expenseDelta !== null ? (
                  <Badge variant={expenseDelta <= 0 ? "income" : "expense"}>
                    {expenseDelta > 0 ? `+${expenseDelta}%` : `${expenseDelta}%`} vs lalu
                  </Badge>
                ) : null}
              </div>
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--danger-soft)]"
              >
                <ArrowUpRight className="h-4 w-4 text-[var(--expense-text)]" />
              </span>
            </div>

            {report.expenseCount === 0 ? (
              <div className="space-y-1.5">
                <p className="font-display text-base font-bold text-[var(--ink)]">
                  Belum ada pengeluaran
                </p>
                <p className="text-xs text-[var(--ink-muted)]">
                  Tidak ada transaksi keluar pada {report.rangeLabel}.
                </p>
                <Link
                  href="/transactions?new=1"
                  className="group font-display -my-1.5 inline-flex min-h-[44px] items-center gap-1 text-xs font-bold uppercase tracking-[0.05em] text-[var(--expense-text)] underline-offset-4 hover:underline lg:-my-1 lg:min-h-[32px]"
                >
                  Tambah Transaksi
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            ) : (
              <div>
                <p className="font-money text-2xl font-extrabold text-[var(--expense-text)] sm:text-3xl">
                  -{formatIDR(report.totalExpense)}
                </p>
                <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                  {report.expenseCount} transaksi &middot; {report.expenseByCategory.length}{" "}
                  kategori pengeluaran
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <section
        aria-label="Grafik arus kas dan komposisi pengeluaran"
        className="grid gap-6 xl:grid-cols-2"
      >
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle>Tren Pemasukan vs Pengeluaran</CardTitle>
            <CardDescription>Rincian per periode pada {report.rangeLabel}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-between gap-4">
            <LazyIncomeExpenseBarChart data={report.series} height={270} />
            <div className="flex flex-wrap items-center gap-4 border-t-2 border-[var(--border-ink)] pt-3 text-xs font-bold uppercase tracking-[0.04em] text-[var(--ink-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block h-3 w-3 border-2 border-[var(--border-ink)] bg-[var(--success)]"
                />
                Pemasukan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block h-3 w-3 border-2 border-[var(--border-ink)] bg-[var(--danger)]"
                />
                Pengeluaran
              </span>
            </div>
          </CardContent>
        </Card>

        <Card elevation="flat" className="flex flex-col">
          <CardHeader>
            <CardTitle>Komposisi Pengeluaran</CardTitle>
            <CardDescription>
              Distribusi kategori pengeluaran pada {report.rangeLabel}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-between gap-4">
            <LazyExpenseCategoryChart items={report.expenseByCategory} maxItems={4} compact />
            {report.expenseByCategory.length > 0 ? (
              <p className="border-t-2 border-[var(--border-ink)] pt-3 font-mono text-xs font-bold uppercase tracking-[0.04em] text-[var(--ink-muted)]">
                Total {report.expenseByCategory.length} kategori pengeluaran aktif
              </p>
            ) : null}
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Rincian per Kategori</CardTitle>
            <CardDescription>
              Proporsi {breakdownTab === "expense" ? "pengeluaran" : "pemasukan"} pada{" "}
              {report.rangeLabel}
            </CardDescription>
          </div>

          <div
            role="tablist"
            aria-label="Pilih rincian kategori"
            className="flex border-2 border-[var(--border-ink)] bg-[var(--surface)] p-1 shadow-[2px_2px_0_var(--shadow-ink)]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={breakdownTab === "expense"}
              onClick={() => setBreakdownTab("expense")}
              className={`font-display min-h-[44px] px-3 py-1 text-xs font-bold uppercase tracking-[0.05em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:min-h-[36px] ${
                breakdownTab === "expense"
                  ? "border-2 border-[var(--border-ink)] bg-[var(--danger)] text-[var(--ink)]"
                  : "border-2 border-transparent text-[var(--ink)] hover:bg-[var(--primary-soft)]"
              }`}
            >
              Pengeluaran ({report.expenseByCategory.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={breakdownTab === "income"}
              onClick={() => setBreakdownTab("income")}
              className={`font-display min-h-[44px] px-3 py-1 text-xs font-bold uppercase tracking-[0.05em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:min-h-[36px] ${
                breakdownTab === "income"
                  ? "border-2 border-[var(--border-ink)] bg-[var(--success)] text-[var(--ink)]"
                  : "border-2 border-transparent text-[var(--ink)] hover:bg-[var(--primary-soft)]"
              }`}
            >
              Pemasukan ({report.incomeByCategory.length})
            </button>
          </div>
        </CardHeader>

        <CardContent className={activeBreakdown.length > 0 ? "p-0 sm:p-0" : undefined}>
          {activeBreakdown.length === 0 ? (
            <EmptyState
              icon={ReceiptText}
              title={`Belum ada kategori ${breakdownTab === "expense" ? "pengeluaran" : "pemasukan"}`}
              description={`Tidak ada transaksi ${breakdownTab === "expense" ? "pengeluaran" : "pemasukan"} yang tercatat pada ${report.rangeLabel}.`}
              className="py-8"
            />
          ) : (
            <div className="divide-y-2 divide-[var(--border-ink)]">
              {activeBreakdown.map((item) => {
                const IconComp = getLucideIcon(item.icon);
                const barWidth = Math.min(100, Math.max(3, item.percentage));
                return (
                  <div
                    key={item.id}
                    className="space-y-2 border-l-4 border-l-transparent bg-[var(--surface)] px-3.5 py-3 transition-[background-color,border-color] duration-150 ease-out hover:border-l-[var(--primary)] hover:bg-[var(--primary-soft)]/50 sm:px-5 sm:py-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[var(--border-ink)]"
                          style={{
                            backgroundColor: item.color,
                            color: getContrastInk(item.color),
                          }}
                        >
                          <IconComp className="h-4 w-4" />
                        </span>
                        <span className="truncate text-sm font-bold text-[var(--ink)]">
                          {item.name}
                        </span>
                        <Badge variant="default">{item.count}x</Badge>
                      </div>

                      <div className="flex shrink-0 items-baseline gap-3">
                        <span className="font-mono text-xs font-bold text-[var(--ink-muted)]">
                          {item.percentage.toFixed(1)}%
                        </span>
                        <span
                          className={`font-money text-sm font-extrabold sm:text-base ${
                            breakdownTab === "expense"
                              ? "text-[var(--expense-text)]"
                              : "text-[var(--income-text)]"
                          }`}
                        >
                          {breakdownTab === "expense" ? "-" : "+"}
                          {formatIDR(item.total)}
                        </span>
                      </div>
                    </div>

                    <div className="h-2.5 w-full border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)]">
                      <div
                        className="h-full border-r-2 border-[var(--border-ink)]"
                        style={{
                          width: `${barWidth}%`,
                          backgroundColor: item.color,
                          borderRightWidth: barWidth >= 100 ? 0 : 2,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
