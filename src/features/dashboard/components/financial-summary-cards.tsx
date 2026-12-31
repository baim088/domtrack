import Link from "next/link";
import { ArrowDownLeft, ArrowRight, ArrowUpRight, PieChart } from "lucide-react";
import type { MonthlyBudgetSummary } from "@/features/budgets/queries";
import { formatIDR, formatMonthLabel } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

interface FinancialSummaryCardsProps {
  month: string;
  periodIncome: number;
  periodExpense: number;
  periodIncomeCount: number;
  periodExpenseCount: number;
  budgetSummary: MonthlyBudgetSummary;
}

export function FinancialSummaryCards({
  month,
  periodIncome,
  periodExpense,
  periodIncomeCount,
  periodExpenseCount,
  budgetSummary,
}: FinancialSummaryCardsProps) {
  const monthLabel = formatMonthLabel(month);
  const hasBudgets = budgetSummary.budgets.length > 0;
  const budgetUsedPercent =
    budgetSummary.totalBudget > 0
      ? Math.round((budgetSummary.totalSpent / budgetSummary.totalBudget) * 100)
      : 0;

  return (
    <section
      aria-label="Ringkasan pemasukan, pengeluaran, dan sisa anggaran"
      className="grid gap-3.5 sm:gap-4 md:grid-cols-3"
    >
      <Card className="flex flex-col justify-between">
        <CardContent className="flex h-full flex-col justify-between gap-2.5 p-3.5 sm:gap-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="income">Pemasukan</Badge>
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--success-soft)]"
            >
              <ArrowDownLeft className="h-4 w-4 text-[var(--income-text)]" />
            </span>
          </div>

          {periodIncomeCount === 0 ? (
            <div className="space-y-1.5 sm:space-y-2">
              <p className="font-display text-base font-bold text-[var(--ink)]">
                Belum ada pemasukan nih
              </p>
              <p className="text-xs text-[var(--ink-muted)]">
                Yuk, catat pemasukan pertamamu di {monthLabel}.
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
            <div className="min-w-0">
              <p className="font-money break-words text-xl font-extrabold text-[var(--income-text)] xl:text-2xl">
                +{formatIDR(periodIncome)}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                {periodIncomeCount} transaksi &middot; {monthLabel}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="flex flex-col justify-between">
        <CardContent className="flex h-full flex-col justify-between gap-2.5 p-3.5 sm:gap-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="expense">Pengeluaran</Badge>
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--danger-soft)]"
            >
              <ArrowUpRight className="h-4 w-4 text-[var(--expense-text)]" />
            </span>
          </div>

          {periodExpenseCount === 0 ? (
            <div className="space-y-1.5 sm:space-y-2">
              <p className="font-display text-base font-bold text-[var(--ink)]">
                Belum ada pengeluaran nih
              </p>
              <p className="text-xs text-[var(--ink-muted)]">
                Yuk, mulai catat pengeluaranmu di {monthLabel}.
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
            <div className="min-w-0">
              <p className="font-money break-words text-xl font-extrabold text-[var(--expense-text)] xl:text-2xl">
                -{formatIDR(periodExpense)}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                {periodIncome > 0
                  ? `${Math.round((periodExpense / periodIncome) * 100)}% dari pemasukan (${periodExpenseCount} transaksi)`
                  : `${periodExpenseCount} transaksi · ${monthLabel}`}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="flex flex-col justify-between">
        <CardContent className="flex h-full flex-col justify-between gap-2.5 p-3.5 sm:gap-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <Badge
              variant={
                !hasBudgets
                  ? "default"
                  : budgetSummary.totalRemaining < 0
                    ? "expense"
                    : budgetUsedPercent >= 80
                      ? "warning"
                      : "info"
              }
            >
              Sisa Anggaran
            </Badge>
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--info-soft)]"
            >
              <PieChart className="h-4 w-4 text-[var(--info-text)]" />
            </span>
          </div>

          {!hasBudgets ? (
            <div className="space-y-1.5 sm:space-y-2">
              <p className="font-display text-base font-bold text-[var(--ink)]">
                Kamu belum punya anggaran
              </p>
              <p className="text-xs text-[var(--ink-muted)]">
                Yuk, atur batas pengeluaran biar keuanganmu tetap terkontrol.
              </p>
              <Link
                href={`/budgets?month=${month}&new=1`}
                className="group font-display -my-1.5 inline-flex min-h-[44px] items-center gap-1 text-xs font-bold uppercase tracking-[0.05em] text-[var(--info-text)] underline-offset-4 hover:underline lg:-my-1 lg:min-h-[32px]"
              >
                Tambah Anggaran
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          ) : (
            <div className="min-w-0">
              <p
                className={`font-money break-words text-xl font-extrabold xl:text-2xl ${
                  budgetSummary.totalRemaining < 0
                    ? "text-[var(--expense-text)]"
                    : "text-[var(--ink)]"
                }`}
              >
                {budgetSummary.totalRemaining < 0
                  ? `-${formatIDR(Math.abs(budgetSummary.totalRemaining))}`
                  : formatIDR(budgetSummary.totalRemaining)}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                Terpakai {budgetUsedPercent}% dari total {formatIDR(budgetSummary.totalBudget)}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
