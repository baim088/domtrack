import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  Compass,
  Crown,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { DashboardData } from "@/features/dashboard/queries";
import type { DashboardGamificationPill } from "@/features/quests/queries";
import { formatMonthLabel } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { BudgetOverviewCard } from "./budget-overview-card";
import { DashboardGreeting, DashboardMonthPicker } from "./dashboard-header-controls";
import { FinancialChartsSection } from "./financial-charts-section";
import { FinancialSummaryCards } from "./financial-summary-cards";
import { RecentTransactionsCard } from "./recent-transactions-card";
import { SecondaryInfoSection } from "./secondary-info-section";
import { TotalBalanceHero } from "./total-balance-hero";

function getTierIcon(level: number) {
  switch (level) {
    case 1:
      return Compass;
    case 2:
      return SlidersHorizontal;
    case 3:
      return ShieldCheck;
    case 4:
      return Sparkles;
    default:
      return Crown;
  }
}

export function DashboardView({
  data,
  userName = "Teman",
  gamificationPill = null,
}: {
  data: DashboardData;
  userName?: string;
  gamificationPill?: DashboardGamificationPill | null;
}) {
  const TierIcon = gamificationPill ? getTierIcon(gamificationPill.level) : null;

  return (
    <div className="space-y-6 nb-enter">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Ringkasan Keuangan &middot; {formatMonthLabel(data.month)}
          </p>
          <DashboardGreeting userName={userName} />
          {gamificationPill && TierIcon ? (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Link
                href="/profile"
                className="font-display inline-flex min-h-[36px] items-center gap-1.5 border-2 border-[var(--border-ink)] bg-[var(--reward)] px-2.5 py-1 text-xs font-bold uppercase tracking-[0.05em] text-[var(--reward-ink)] shadow-[2px_2px_0_var(--shadow-ink)] transition-[transform,box-shadow,background-color] duration-150 ease-out hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[var(--reward-hover)] hover:shadow-[3px_3px_0_var(--shadow-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:min-h-[32px]"
              >
                <TierIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Lv {gamificationPill.level} &middot; {gamificationPill.levelTitle}
                </span>
              </Link>

              <Link
                href={`/insights?month=${data.month}`}
                className={`group font-display inline-flex min-h-[36px] items-center gap-1.5 border-2 border-[var(--border-ink)] px-2.5 py-1 text-xs font-bold uppercase tracking-[0.05em] shadow-[2px_2px_0_var(--shadow-ink)] transition-[transform,box-shadow,background-color] duration-150 ease-out hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_var(--shadow-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:min-h-[32px] ${
                  gamificationPill.claimableCount > 0
                    ? "bg-[var(--success)] text-[var(--success-ink)] hover:bg-[var(--success-hover)]"
                    : gamificationPill.claimedCount >= gamificationPill.totalQuests
                      ? "bg-[var(--success-soft)] text-[var(--income-text)]"
                      : "bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--reward-soft)]"
                }`}
              >
                {gamificationPill.claimableCount > 0 ? (
                  <>
                    <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Misi {gamificationPill.claimedCount}/{gamificationPill.totalQuests} &middot;{" "}
                      {gamificationPill.claimableCount} Siap Diklaim
                    </span>
                  </>
                ) : gamificationPill.claimedCount >= gamificationPill.totalQuests ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Misi {gamificationPill.claimedCount}/{gamificationPill.totalQuests} Selesai
                    </span>
                  </>
                ) : (
                  <>
                    <Trophy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Misi {gamificationPill.claimedCount}/{gamificationPill.totalQuests}
                    </span>
                  </>
                )}
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 ease-out group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          ) : null}
          <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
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
