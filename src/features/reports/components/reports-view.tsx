"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, TrendingDown, TrendingUp } from "lucide-react";
import type { ReportData, ReportPeriod } from "@/features/reports/queries";
import { formatIDR } from "@/lib/format";
import {
  ExpenseCategoryChart,
  IncomeExpenseBarChart,
} from "@/components/charts/finance-charts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

const PERIOD_OPTIONS: Array<{ value: ReportPeriod; label: string }> = [
  { value: "daily", label: "Harian" },
  { value: "weekly", label: "Mingguan" },
  { value: "monthly", label: "Bulanan" },
  { value: "yearly", label: "Tahunan" },
];

export function ReportsView({ report }: { report: ReportData }) {
  const router = useRouter();

  const navigate = (nextPeriod: ReportPeriod, nextDate: string) => {
    const params = new URLSearchParams({
      period: nextPeriod,
      date: nextDate,
    });
    router.push(`/reports?${params.toString()}`);
  };

  const expenseRatio =
    report.totalIncome > 0 ? Math.round((report.totalExpense / report.totalIncome) * 100) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Basic Financial Reports
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Laporan Keuangan
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--ink-muted)]">
            <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Periode aktif: <strong className="text-black">{report.rangeLabel}</strong> (
              {report.transactionCount} transaksi)
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div>
            <Label>Jenis Periode</Label>
            <div
              role="tablist"
              aria-label="Pilih jenis periode laporan"
              className="flex flex-wrap border-2 border-black bg-white p-1 shadow-[2px_2px_0_#000]"
            >
              {PERIOD_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={report.period === opt.value}
                  onClick={() => navigate(opt.value, report.anchorDate)}
                  className={`font-display min-h-[44px] sm:min-h-[36px] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.05em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--info)] ${
                    report.period === opt.value
                      ? "border-2 border-black bg-[var(--primary)] text-black"
                      : "border-2 border-transparent text-black hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="report-date">Tanggal Acuan</Label>
            <Input
              id="report-date"
              type="date"
              value={report.anchorDate}
              onChange={(e) => e.target.value && navigate(report.period, e.target.value)}
              className="w-44"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-12">
        <Card elevation="hero" className="bg-[var(--primary)] md:col-span-5">
          <CardContent className="p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-black/80">
              Selisih Arus Kas Bersih
            </p>
            <p className="font-money mt-2 text-3xl font-extrabold text-black">
              {report.netCashflow >= 0 ? "+" : ""}
              {formatIDR(report.netCashflow)}
            </p>
            <p className="mt-2 text-xs font-semibold text-black/80">
              {expenseRatio !== null
                ? `Rasio pengeluaran terhadap pemasukan: ${expenseRatio}%`
                : "Transfer antar-akun dikecualikan dari laporan arus kas."}
            </p>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 md:col-span-7">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase text-[var(--ink-muted)]">
                  Total Pemasukan
                </p>
                <TrendingUp className="h-5 w-5 text-[var(--success)]" aria-hidden="true" />
              </div>
              <p className="font-money mt-2 text-2xl font-extrabold text-[var(--success)]">
                +{formatIDR(report.totalIncome)}
              </p>
              <p className="mt-2 text-xs text-[var(--ink-muted)]">
                {report.incomeByCategory.length} kategori pemasukan aktif
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase text-[var(--ink-muted)]">
                  Total Pengeluaran
                </p>
                <TrendingDown className="h-5 w-5 text-[var(--danger)]" aria-hidden="true" />
              </div>
              <p className="font-money mt-2 text-2xl font-extrabold text-[var(--danger)]">
                -{formatIDR(report.totalExpense)}
              </p>
              <p className="mt-2 text-xs text-[var(--ink-muted)]">
                {report.expenseByCategory.length} kategori pengeluaran aktif
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Grafik Pemasukan vs Pengeluaran</CardTitle>
            <CardDescription>Rincian periode {report.rangeLabel}</CardDescription>
          </CardHeader>
          <CardContent>
            <IncomeExpenseBarChart data={report.series} />
          </CardContent>
        </Card>

        <Card elevation="flat" className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Pengeluaran Berdasarkan Kategori</CardTitle>
            <CardDescription>Komposisi biaya pada {report.rangeLabel}</CardDescription>
          </CardHeader>
          <CardContent>
            <ExpenseCategoryChart items={report.expenseByCategory} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card elevation="flat">
          <CardHeader>
            <CardTitle>Rincian Kategori Pengeluaran</CardTitle>
          </CardHeader>
          <CardContent className={report.expenseByCategory.length > 0 ? "p-0" : undefined}>
            {report.expenseByCategory.length === 0 ? (
              <p className="text-sm text-[var(--ink-muted)]">
                Tidak ada transaksi pengeluaran pada periode ini.
              </p>
            ) : (
              <div className="divide-y-2 divide-black">
                {report.expenseByCategory.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 bg-white px-4 py-3 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 border-2 border-black"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate font-bold">{item.name}</span>
                      <Badge>{item.count}x</Badge>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-money font-extrabold text-[var(--danger)]">
                        {formatIDR(item.total)}
                      </p>
                      <p className="font-mono text-[11px] text-[var(--ink-muted)]">
                        {item.percentage.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card elevation="flat">
          <CardHeader>
            <CardTitle>Rincian Kategori Pemasukan</CardTitle>
          </CardHeader>
          <CardContent className={report.incomeByCategory.length > 0 ? "p-0" : undefined}>
            {report.incomeByCategory.length === 0 ? (
              <p className="text-sm text-[var(--ink-muted)]">
                Tidak ada transaksi pemasukan pada periode ini.
              </p>
            ) : (
              <div className="divide-y-2 divide-black">
                {report.incomeByCategory.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 bg-white px-4 py-3 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 border-2 border-black"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate font-bold">{item.name}</span>
                      <Badge variant="income">{item.count}x</Badge>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-money font-extrabold text-[var(--success)]">
                        {formatIDR(item.total)}
                      </p>
                      <p className="font-mono text-[11px] text-[var(--ink-muted)]">
                        {item.percentage.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
