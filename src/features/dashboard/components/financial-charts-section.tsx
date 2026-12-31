import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  LazyExpenseCategoryChart,
  LazyIncomeExpenseBarChart,
  type CashflowPoint,
  type CategoryBreakdownItem,
} from "@/components/charts/finance-charts-lazy";
import { formatMonthLabel } from "@/lib/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface FinancialChartsSectionProps {
  month: string;
  cashflowTrend: CashflowPoint[];
  expenseByCategory: CategoryBreakdownItem[];
}

export function FinancialChartsSection({
  month,
  cashflowTrend,
  expenseByCategory,
}: FinancialChartsSectionProps) {
  const monthLabel = formatMonthLabel(month);

  return (
    <section
      aria-label="Grafik arus kas dan kategori pengeluaran"
      className="grid gap-6 xl:grid-cols-2"
    >
      <Card className="flex flex-col">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="min-w-0">Pemasukan vs Pengeluaran</CardTitle>
            <Link
              href="/reports"
              className="group font-display -my-2 -mr-2 inline-flex min-h-[44px] shrink-0 items-center gap-1 border-2 border-transparent px-2 py-1 text-xs font-bold uppercase tracking-[0.05em] text-[var(--ink)] transition-[background-color,border-color,box-shadow] duration-150 ease-out hover:border-[var(--border-ink)] hover:bg-[var(--primary-soft)] hover:shadow-[2px_2px_0_var(--shadow-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:-my-1 lg:min-h-[36px]"
            >
              Laporan
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
          <CardDescription>Perbandingan 6 bulan hingga {monthLabel}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col justify-between gap-4">
          <LazyIncomeExpenseBarChart data={cashflowTrend} height={270} />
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
          <CardTitle>Pengeluaran per Kategori</CardTitle>
          <CardDescription>Distribusi biaya khusus pengeluaran pada {monthLabel}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col justify-between gap-4">
          <LazyExpenseCategoryChart items={expenseByCategory} maxItems={4} compact />
          {expenseByCategory.length > 0 ? (
            <div className="flex items-center justify-between gap-2 border-t-2 border-[var(--border-ink)] pt-2.5 text-xs font-bold uppercase tracking-[0.04em] text-[var(--ink-muted)] sm:pt-3">
              <span>{expenseByCategory.length} kategori pengeluaran aktif</span>
              <Link
                href="/reports"
                className="group font-display -my-2 -mr-2 inline-flex min-h-[44px] items-center gap-1 border-2 border-transparent px-2 py-0.5 text-[var(--ink)] transition-[background-color,border-color,box-shadow] duration-150 ease-out hover:border-[var(--border-ink)] hover:bg-[var(--primary-soft)] hover:shadow-[2px_2px_0_var(--shadow-ink)] lg:-my-1 lg:min-h-[36px]"
              >
                Rincian
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </section>
  );
}
