import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, PieChart, Plus } from "lucide-react";
import type { MonthlyBudgetSummary } from "@/features/budgets/queries";
import { formatIDR, formatMonthLabel } from "@/lib/format";
import { getContrastInk, getLucideIcon } from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/skeleton";

interface BudgetOverviewCardProps {
  month: string;
  budgetSummary: MonthlyBudgetSummary;
}

export function BudgetOverviewCard({ month, budgetSummary }: BudgetOverviewCardProps) {
  const monthLabel = formatMonthLabel(month);
  const visibleBudgets = budgetSummary.budgets.slice(0, 5);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="min-w-0">Batas Anggaran</CardTitle>
          <Link
            href={`/budgets?month=${month}`}
            className="group font-display -my-2 -mr-2 inline-flex min-h-[44px] shrink-0 items-center gap-1.5 border-2 border-transparent px-2 py-1 text-xs font-bold uppercase tracking-[0.05em] text-[var(--ink)] transition-[background-color,border-color,box-shadow] duration-150 ease-out hover:border-[var(--border-ink)] hover:bg-[var(--primary-soft)] hover:shadow-[2px_2px_0_var(--shadow-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:-my-1 lg:min-h-[36px]"
          >
            Lihat Semua
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>
        <CardDescription>
          {budgetSummary.budgets.length > 0
            ? `Terpakai ${formatIDR(budgetSummary.totalSpent)} dari total ${formatIDR(budgetSummary.totalBudget)} pada ${monthLabel}`
            : `Pantau batas pengeluaran per kategori untuk ${monthLabel}`}
        </CardDescription>
      </CardHeader>

      <CardContent>
        {budgetSummary.budgets.length === 0 ? (
          <EmptyState
            icon={PieChart}
            title={`Kamu belum punya anggaran di ${monthLabel}`}
            description="Yuk, mulai atur batas pengeluaran per kategori supaya keuanganmu tetap terkontrol!"
            className="py-8"
            action={
              <Button asChild size="sm">
                <Link href={`/budgets?month=${month}&new=1`}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Tambah Anggaran
                </Link>
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            {budgetSummary.exceededCount > 0 || budgetSummary.warningCount > 0 ? (
              <div
                role="status"
                className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-2 border-[var(--border-ink)] px-3 py-2 text-xs font-semibold sm:px-3.5 sm:py-2.5 ${
                  budgetSummary.exceededCount > 0
                    ? "bg-[var(--danger-soft)]"
                    : "bg-[var(--warning-soft)]"
                }`}
              >
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <AlertTriangle
                    className="h-4 w-4 shrink-0 text-[var(--expense-text)]"
                    aria-hidden="true"
                  />
                  <span>
                    {budgetSummary.exceededCount > 0
                      ? `${budgetSummary.exceededCount} anggaran melewati batas`
                      : null}
                    {budgetSummary.exceededCount > 0 && budgetSummary.warningCount > 0
                      ? " dan "
                      : null}
                    {budgetSummary.warningCount > 0
                      ? `${budgetSummary.warningCount} anggaran hampir mencapai batas`
                      : null}
                    .
                  </span>
                </span>
                <Link
                  href={`/budgets?month=${month}`}
                  className="font-display -my-2 inline-flex min-h-[44px] shrink-0 items-center font-bold uppercase tracking-[0.05em] underline underline-offset-2 lg:-my-1 lg:min-h-[32px]"
                >
                  Cek Anggaran
                </Link>
              </div>
            ) : null}

            <div className="space-y-4">
              {visibleBudgets.map((budget) => {
                const CatIcon = getLucideIcon(budget.category?.icon);
                const barWidth = Math.min(
                  100,
                  Math.max(budget.spent_amount > 0 ? 3 : 0, budget.percentage)
                );
                const barColor =
                  budget.status === "exceeded"
                    ? "var(--danger)"
                    : budget.status === "warning"
                      ? "var(--warning)"
                      : "var(--success)";

                return (
                  <div key={budget.id} className="space-y-2">
                    <div className="flex flex-col gap-1.5">
                      <div className="flex min-w-0 items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="flex h-7 w-7 shrink-0 items-center justify-center border-2 border-[var(--border-ink)]"
                            style={{
                              backgroundColor: budget.category?.color ?? "#D4CFC4",
                              color: getContrastInk(budget.category?.color ?? "#D4CFC4"),
                            }}
                          >
                            <CatIcon className="h-3.5 w-3.5" />
                          </span>
                          <span className="truncate text-sm font-bold text-[var(--ink)]">
                            {budget.category?.name ?? "Kategori"}
                          </span>
                        </div>
                        {budget.status === "exceeded" ? (
                          <Badge variant="expense" className="shrink-0">
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            Melewati Batas
                          </Badge>
                        ) : budget.status === "warning" ? (
                          <Badge variant="warning" className="shrink-0">
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            Hampir Habis
                          </Badge>
                        ) : (
                          <Badge variant="income" className="shrink-0">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Aman
                          </Badge>
                        )}
                      </div>

                      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-2 gap-y-0.5 text-xs sm:flex sm:items-center sm:justify-between sm:gap-3">
                        <span className="font-money col-span-2 font-semibold text-[var(--ink-muted)]">
                          {formatIDR(budget.spent_amount)} / {formatIDR(budget.amount)}
                        </span>
                        <div className="contents sm:flex sm:shrink-0 sm:items-center sm:gap-3">
                          <span
                            className={`font-money min-w-0 font-extrabold ${
                              budget.remaining_amount < 0
                                ? "text-[var(--expense-text)]"
                                : "text-[var(--income-text)]"
                            }`}
                          >
                            {budget.remaining_amount < 0
                              ? `Lebih ${formatIDR(Math.abs(budget.remaining_amount))}`
                              : `Sisa ${formatIDR(budget.remaining_amount)}`}
                          </span>
                          <span className="font-mono text-right font-bold text-[var(--ink)] sm:min-w-[3.25rem]">
                            {Math.round(budget.percentage)}%
                          </span>
                        </div>
                      </div>
                    </div>

                    <div
                      role="progressbar"
                      aria-valuenow={Math.min(100, Math.round(budget.percentage))}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Progres anggaran ${budget.category?.name ?? ""}`}
                      className="h-3.5 w-full border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)]"
                    >
                      <div
                        className="h-full border-r-2 border-[var(--border-ink)] transition-[width] duration-200"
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

            {budgetSummary.budgets.length > visibleBudgets.length ? (
              <p className="pt-1 font-mono text-xs text-[var(--ink-muted)]">
                Menampilkan {visibleBudgets.length} dari {budgetSummary.budgets.length} anggaran
                aktif.
              </p>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
