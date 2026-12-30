"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  PieChart,
  PiggyBank,
  Plus,
  ReceiptText,
  Wallet,
} from "lucide-react";
import type { DashboardData } from "@/features/dashboard/queries";
import {
  formatDateID,
  formatIDR,
  formatMonthLabel,
  formatSignedIDR,
} from "@/lib/format";
import { ACCOUNT_TYPE_LABELS, getContrastInk, getLucideIcon } from "@/lib/icons";
import {
  ExpenseCategoryChart,
  IncomeExpenseBarChart,
} from "@/components/charts/finance-charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/skeleton";

export function DashboardView({ data }: { data: DashboardData }) {
  const router = useRouter();

  const handleMonthChange = (value: string) => {
    if (!value) return;
    router.push(`/?month=${value}`);
  };

  return (
    <div className="space-y-6 nb-enter">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Ringkasan Keuangan &middot; {formatMonthLabel(data.month)}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Dashboard Keuangan</h1>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <div>
            <Label htmlFor="dash-month" className="mb-1">
              Periode
            </Label>
            <Input
              id="dash-month"
              type="month"
              value={data.month}
              onChange={(e) => handleMonthChange(e.target.value)}
              className="w-44"
            />
          </div>
          <Button asChild variant="secondary">
            <Link href="/transfers">
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
              Transfer
            </Link>
          </Button>
          <Button asChild>
            <Link href="/transactions?new=1">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Transaksi
            </Link>
          </Button>
        </div>
      </div>

      <section aria-label="Ringkasan saldo dan arus kas" className="grid gap-4 md:grid-cols-12">
        <Card elevation="hero" className="bg-[var(--surface)] md:col-span-6">
          <CardContent className="flex h-full flex-col justify-between gap-4 p-5 sm:p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  Total Saldo Seluruh Akun
                </p>
                <Badge variant="default">
                  {data.accounts.length} Akun Aktif
                </Badge>
              </div>
              <p className="font-money mt-2 text-3xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl">
                {formatIDR(data.totalBalance)}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[var(--border-ink)] pt-3 text-xs">
              <span className="font-semibold text-[var(--ink-muted)]">
                Arus kas bersih ({formatMonthLabel(data.month)}):
              </span>
              <span
                className={`font-money border-2 border-[var(--border-ink)] px-2 py-0.5 font-extrabold text-[var(--ink)] ${
                  data.netCashflow >= 0 ? "bg-[var(--success-soft)]" : "bg-[var(--danger-soft)]"
                }`}
              >
                {data.netCashflow >= 0 ? "+" : ""}
                {formatIDR(data.netCashflow)}
              </span>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 md:col-span-6">
          <Card className="flex flex-col justify-between">
            <CardContent className="p-5">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="income">Pemasukan</Badge>
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--success-soft)]"
                >
                  <ArrowDownLeft className="h-4 w-4 text-[var(--income-text)]" />
                </span>
              </div>
              <p className="font-money mt-3 text-2xl font-extrabold text-[var(--income-text)]">
                +{formatIDR(data.periodIncome)}
              </p>
              <p className="mt-2 text-xs text-[var(--ink-muted)]">
                Periode {formatMonthLabel(data.month)}
              </p>
            </CardContent>
          </Card>

          <Card className="flex flex-col justify-between">
            <CardContent className="p-5">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="expense">Pengeluaran</Badge>
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--danger-soft)]"
                >
                  <ArrowUpRight className="h-4 w-4 text-[var(--expense-text)]" />
                </span>
              </div>
              <p className="font-money mt-3 text-2xl font-extrabold text-[var(--expense-text)]">
                -{formatIDR(data.periodExpense)}
              </p>
              <p className="mt-2 text-xs text-[var(--ink-muted)]">
                {data.periodIncome > 0
                  ? `${Math.round((data.periodExpense / data.periodIncome) * 100)}% dari pemasukan`
                  : `Periode ${formatMonthLabel(data.month)}`}
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {data.budgetSummary.exceededCount > 0 || data.budgetSummary.warningCount > 0 ? (
        <div
          role="status"
          className={`flex flex-wrap items-center justify-between gap-3 border-2 border-[var(--border-ink)] px-4 py-3 text-sm ${
            data.budgetSummary.exceededCount > 0
              ? "bg-[var(--danger-soft)]"
              : "bg-[var(--warning-soft)]"
          }`}
        >
          <div className="flex items-center gap-2.5 font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--expense-text)]" aria-hidden="true" />
            <span>
              {data.budgetSummary.exceededCount > 0
                ? `${data.budgetSummary.exceededCount} anggaran melewati batas`
                : null}
              {data.budgetSummary.exceededCount > 0 && data.budgetSummary.warningCount > 0
                ? " dan "
                : null}
              {data.budgetSummary.warningCount > 0
                ? `${data.budgetSummary.warningCount} anggaran hampir mencapai batas`
                : null}{" "}
              bulan ini.
            </span>
          </div>
          <Button asChild variant="secondary" size="sm">
            <Link href={`/budgets?month=${data.month}`}>Cek Anggaran</Link>
          </Button>
        </div>
      ) : null}

      <section className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Batas Anggaran</CardTitle>
              <CardDescription>
                {data.budgetSummary.totalBudget > 0
                  ? `Sisa anggaran ${formatIDR(data.budgetSummary.totalRemaining)} dari ${formatIDR(data.budgetSummary.totalBudget)}`
                  : `Pantau pengeluaran per kategori untuk ${formatMonthLabel(data.month)}`}
              </CardDescription>
            </div>
            <Button asChild variant="secondary" size="sm">
              <Link href={`/budgets?month=${data.month}`}>Kelola</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {data.budgetSummary.budgets.length === 0 ? (
              <EmptyState
                icon={PieChart}
                title="Belum ada anggaran bulan ini"
                description="Atur batas pengeluaran per kategori agar kondisi anggaran selalu terpantau di Dashboard."
                className="py-8"
                action={
                  <Button asChild size="sm">
                    <Link href={`/budgets?month=${data.month}&new=1`}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Tambah Anggaran
                    </Link>
                  </Button>
                }
              />
            ) : (
              <div className="space-y-4">
                {data.budgetSummary.budgets.slice(0, 4).map((b) => {
                  const barWidth = Math.min(100, Math.max(b.spent_amount > 0 ? 3 : 0, b.percentage));
                  const barColor =
                    b.status === "exceeded"
                      ? "var(--danger)"
                      : b.status === "warning"
                        ? "var(--warning)"
                        : "var(--primary)";
                  return (
                    <div key={b.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-bold text-[var(--ink)]">
                          {b.category?.name ?? "Kategori"}
                        </span>
                        <span className="font-mono shrink-0 text-[var(--ink-muted)]">
                          {Math.round(b.percentage)}% &middot; {formatIDR(b.spent_amount)} /{" "}
                          {formatIDR(b.amount)}
                        </span>
                      </div>
                      <div className="h-3 w-full border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)]">
                        <div
                          className="h-full border-r-2 border-[var(--border-ink)]"
                          style={{
                            width: `${barWidth}%`,
                            backgroundColor: barColor,
                            borderRightWidth: barWidth >= 100 || barWidth === 0 ? 0 : 2,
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

        <Card elevation="flat" className="lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Target Tabungan</CardTitle>
              <CardDescription>
                {data.savingsSummary.goals.length > 0
                  ? `Terkumpul ${formatIDR(data.savingsSummary.totalSaved)} dari ${formatIDR(data.savingsSummary.totalTarget)}`
                  : "Rencanakan dan pantau dana tabungan"}
              </CardDescription>
            </div>
            <Button asChild variant="secondary" size="sm">
              <Link href="/savings">Kelola</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {data.savingsSummary.goals.length === 0 ? (
              <EmptyState
                icon={PiggyBank}
                title="Belum ada target tabungan"
                description="Buat target tabungan untuk memantau progres pengumpulan dana kamu."
                className="py-8"
                action={
                  <Button asChild size="sm">
                    <Link href="/savings?new=1">
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Tambah Target
                    </Link>
                  </Button>
                }
              />
            ) : (
              <div className="space-y-4">
                {data.savingsSummary.goals.slice(0, 3).map((goal) => {
                  const barWidth = Math.min(100, Math.max(goal.current_amount > 0 ? 3 : 0, goal.percentage));
                  return (
                    <div key={goal.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-bold text-[var(--ink)]">{goal.name}</span>
                        <span className="font-mono shrink-0 text-[var(--ink-muted)]">
                          {Math.round(goal.percentage)}%
                        </span>
                      </div>
                      <p className="font-money text-xs text-[var(--ink-muted)]">
                        {formatIDR(goal.current_amount)} / {formatIDR(goal.target_amount)}
                      </p>
                      <div className="h-3 w-full border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)]">
                        <div
                          className="h-full border-r-2 border-[var(--border-ink)]"
                          style={{
                            width: `${barWidth}%`,
                            backgroundColor: goal.color,
                            borderRightWidth: barWidth >= 100 || barWidth === 0 ? 0 : 2,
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
      </section>

      <section className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Pemasukan vs Pengeluaran</CardTitle>
              <CardDescription>Tren 6 bulan terakhir hingga {formatMonthLabel(data.month)}</CardDescription>
            </div>
            <Button asChild variant="secondary" size="sm">
              <Link href="/reports">Lihat Laporan</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <IncomeExpenseBarChart data={data.cashflowTrend} />
          </CardContent>
        </Card>

        <Card elevation="flat" className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Pengeluaran per Kategori</CardTitle>
            <CardDescription>Distribusi periode {formatMonthLabel(data.month)}</CardDescription>
          </CardHeader>
          <CardContent>
            <ExpenseCategoryChart items={data.expenseByCategory} />
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Transaksi Terbaru</CardTitle>
              <CardDescription>Aktivitas terakhir pada {formatMonthLabel(data.month)}</CardDescription>
            </div>
            <Button asChild variant="secondary" size="sm">
              <Link href={`/transactions?month=${data.month}`}>Semua Transaksi</Link>
            </Button>
          </CardHeader>
          <CardContent className={data.recentTransactions.length > 0 ? "p-0" : undefined}>
            {data.recentTransactions.length === 0 ? (
              <EmptyState
                icon={ReceiptText}
                title="Belum ada transaksi di periode ini"
                description="Mulai catat pemasukan atau pengeluaran agar ringkasan dashboard terisi otomatis."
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
              <div className="divide-y-2 divide-black">
                {data.recentTransactions.map((tx) => {
                  const CatIcon = getLucideIcon(tx.category?.icon);
                  return (
                    <div
                      key={tx.id}
                      className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3.5 sm:px-5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-[var(--border-ink)]"
                          style={{
                            backgroundColor: tx.category?.color ?? "#D4CFC4",
                            color: getContrastInk(tx.category?.color ?? "#D4CFC4"),
                          }}
                        >
                          <CatIcon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[var(--ink)]">{tx.title}</p>
                          <p className="truncate text-xs text-[var(--ink-muted)]">
                            {formatDateID(tx.transaction_date)} &middot;{" "}
                            {tx.category?.name ?? "Kategori"} &middot; {tx.account?.name ?? "Akun"}
                          </p>
                        </div>
                      </div>
                      <p
                        className={`font-money shrink-0 text-sm font-extrabold ${
                          tx.type === "income"
                            ? "text-[var(--income-text)]"
                            : "text-[var(--expense-text)]"
                        }`}
                      >
                        {formatSignedIDR(tx.amount, tx.type)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card elevation="flat" className="lg:col-span-4">
          <CardHeader className="flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Sumber Dana</CardTitle>
              <CardDescription>Saldo terkini per akun</CardDescription>
            </div>
            <Button asChild variant="secondary" size="sm">
              <Link href="/accounts">Kelola</Link>
            </Button>
          </CardHeader>
          <CardContent className={data.accounts.length > 0 ? "p-0" : undefined}>
            {data.accounts.length === 0 ? (
              <EmptyState
                icon={Wallet}
                title="Belum ada akun"
                description="Tambahkan dompet atau rekening bank kamu."
                action={
                  <Button asChild size="sm">
                    <Link href="/accounts?new=1">
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Tambah Akun
                    </Link>
                  </Button>
                }
              />
            ) : (
              <div className="divide-y-2 divide-black">
                {data.accounts.map((acc) => {
                  const AccIcon = getLucideIcon(acc.icon);
                  return (
                    <Link
                      key={acc.id}
                      href={`/accounts/${acc.id}`}
                      className="flex min-h-[56px] items-center justify-between gap-3 bg-white px-4 py-3 transition-colors duration-200 hover:bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--info)]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[var(--border-ink)]"
                          style={{
                            backgroundColor: acc.color,
                            color: getContrastInk(acc.color),
                          }}
                        >
                          <AccIcon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-black">{acc.name}</p>
                          <p className="text-[11px] font-semibold uppercase text-[var(--ink-muted)]">
                            {ACCOUNT_TYPE_LABELS[acc.type]}
                          </p>
                        </div>
                      </div>
                      <p className="font-money shrink-0 text-sm font-extrabold text-black">
                        {formatIDR(acc.current_balance)}
                      </p>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
