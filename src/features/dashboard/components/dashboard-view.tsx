import Link from "next/link";
import { ArrowLeftRight, Plus } from "lucide-react";
import type { DashboardData } from "@/features/dashboard/queries";
import { formatMonthLabel } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { BudgetOverviewCard } from "./budget-overview-card";
import { DashboardGreeting, DashboardMonthPicker } from "./dashboard-header-controls";
import { FinancialChartsSection } from "./financial-charts-section";
import { FinancialSummaryCards } from "./financial-summary-cards";
import { RecentTransactionsCard } from "./recent-transactions-card";
import { SecondaryInfoSection } from "./secondary-info-section";
import { TotalBalanceHero } from "./total-balance-hero";

export function DashboardView({
  data,
  userName = "Teman",
}: {
  data: DashboardData;
  userName?: string;
}) {
  return (
    <div className="space-y-6 nb-enter">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Ringkasan Keuangan &middot; {formatMonthLabel(data.month)}
          </p>
          <DashboardGreeting userName={userName} />
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Yuk, lihat kondisi saldo, arus kas, dan anggaranmu periode ini.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <DashboardMonthPicker month={data.month} />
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
      </header>

      <TotalBalanceHero
        totalBalance={data.totalBalance}
        accounts={data.accounts}
        netCashflow={data.netCashflow}
        hasPeriodTransactions={data.periodIncomeCount > 0 || data.periodExpenseCount > 0}
        month={data.month}
      />

      <FinancialSummaryCards
        month={data.month}
        periodIncome={data.periodIncome}
        periodExpense={data.periodExpense}
        periodIncomeCount={data.periodIncomeCount}
        periodExpenseCount={data.periodExpenseCount}
        budgetSummary={data.budgetSummary}
      />

      <FinancialChartsSection
        month={data.month}
        cashflowTrend={data.cashflowTrend}
        expenseByCategory={data.expenseByCategory}
      />

      <BudgetOverviewCard month={data.month} budgetSummary={data.budgetSummary} />

      <SecondaryInfoSection
        savingsSummary={data.savingsSummary}
        insights={data.insights}
      />

      <RecentTransactionsCard month={data.month} transactions={data.recentTransactions} />
    </div>
  );
}
