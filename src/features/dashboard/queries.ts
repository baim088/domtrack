import { createClient } from "@/lib/supabase/server";
import { getAccountBalances } from "@/features/accounts/queries";
import { getMonthlyBudgets, type MonthlyBudgetSummary } from "@/features/budgets/queries";
import { getSavingsSummary, type SavingsSummary } from "@/features/savings/queries";
import { formatIDR, getMonthRange } from "@/lib/format";
import { toNumber } from "@/lib/utils";
import type {
  AccountBalanceRow,
  TransactionWithRelations,
} from "@/types/database.types";
import type {
  CashflowPoint,
  CategoryBreakdownItem,
} from "@/components/charts/finance-charts";

export type InsightTone = "positive" | "warning" | "danger" | "neutral";

export interface DashboardInsight {
  id: string;
  tone: InsightTone;
  title: string;
  detail: string;
}

export interface DashboardData {
  month: string;
  totalBalance: number;
  periodIncome: number;
  periodExpense: number;
  periodIncomeCount: number;
  periodExpenseCount: number;
  netCashflow: number;
  accounts: AccountBalanceRow[];
  recentTransactions: TransactionWithRelations[];
  cashflowTrend: CashflowPoint[];
  expenseByCategory: CategoryBreakdownItem[];
  budgetSummary: MonthlyBudgetSummary;
  savingsSummary: SavingsSummary;
  insights: DashboardInsight[];
}

function shiftMonth(yearMonth: string, offset: number): string {
  const [y, m] = yearMonth.split("-").map(Number);
  const d = new Date(y, m - 1 + offset, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function shortMonthName(yearMonth: string): string {
  const [y, m] = yearMonth.split("-").map(Number);
  const d = new Date(y, m - 1, 1);
  return new Intl.DateTimeFormat("id-ID", { month: "short", year: "2-digit" }).format(d);
}

export async function getDashboardData(month: string): Promise<DashboardData> {
  const supabase = await createClient();
  const { start, end } = getMonthRange(month);

  const trendMonths = Array.from({ length: 6 }, (_, i) => shiftMonth(month, i - 5));
  const trendStart = getMonthRange(trendMonths[0]).start;

  const [
    accounts,
    { data: trendTx, error: trendError },
    { data: recentTx, error: recentError },
    budgetSummary,
    savingsSummary,
  ] = await Promise.all([
    getAccountBalances(false),
    supabase
      .from("transactions")
      .select("id, type, amount, transaction_date, category:categories(id, name, color)")
      .gte("transaction_date", trendStart)
      .lte("transaction_date", end),
    supabase
      .from("transactions")
      .select(
        "*, account:accounts(id, name, type, icon, color), category:categories(id, name, type, icon, color)"
      )
      .gte("transaction_date", start)
      .lte("transaction_date", end)
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(8),
    getMonthlyBudgets(month),
    getSavingsSummary(),
  ]);

  if (trendError) throw new Error(trendError.message);
  if (recentError) throw new Error(recentError.message);

  const totalBalance = accounts.reduce((sum, a) => sum + a.current_balance, 0);

  const trendMap = new Map<string, { income: number; expense: number }>();
  for (const ym of trendMonths) {
    trendMap.set(ym, { income: 0, expense: 0 });
  }

  let periodIncome = 0;
  let periodExpense = 0;
  let periodIncomeCount = 0;
  let periodExpenseCount = 0;
  const catTotals = new Map<
    string,
    { id: string; name: string; color: string; total: number; count: number }
  >();

  for (const row of trendTx ?? []) {
    const amount = toNumber(row.amount);
    const ym = String(row.transaction_date).slice(0, 7);
    const bucket = trendMap.get(ym);
    if (bucket) {
      if (row.type === "income") bucket.income += amount;
      else bucket.expense += amount;
    }

    if (ym === month) {
      if (row.type === "income") {
        periodIncome += amount;
        periodIncomeCount += 1;
      } else {
        periodExpense += amount;
        periodExpenseCount += 1;
        const cat = row.category as unknown as { id: string; name: string; color: string } | null;
        const catId = cat?.id ?? "uncategorized";
        const prev = catTotals.get(catId) ?? {
          id: catId,
          name: cat?.name ?? "Lainnya",
          color: cat?.color ?? "#D4CFC4",
          total: 0,
          count: 0,
        };
        prev.total += amount;
        prev.count += 1;
        catTotals.set(catId, prev);
      }
    }
  }

  const cashflowTrend: CashflowPoint[] = trendMonths.map((ym) => {
    const val = trendMap.get(ym) ?? { income: 0, expense: 0 };
    return {
      label: shortMonthName(ym),
      income: val.income,
      expense: val.expense,
    };
  });

  const expenseByCategory: CategoryBreakdownItem[] = [...catTotals.values()]
    .sort((a, b) => b.total - a.total)
    .map((item) => ({
      ...item,
      percentage: periodExpense > 0 ? (item.total / periodExpense) * 100 : 0,
    }));

  const recentTransactions = (recentTx ?? []).map((tx) => ({
    ...(tx as unknown as TransactionWithRelations),
    amount: toNumber(tx.amount),
  }));

  const sortedBudgets = [...budgetSummary.budgets].sort((a, b) => b.percentage - a.percentage);
  const normalizedBudgetSummary: MonthlyBudgetSummary = {
    ...budgetSummary,
    budgets: sortedBudgets,
  };

  const insights: DashboardInsight[] = [];

  if (normalizedBudgetSummary.exceededCount > 0) {
    const topExceeded = sortedBudgets.find((b) => b.status === "exceeded");
    insights.push({
      id: "budget-exceeded",
      tone: "danger",
      title: `${normalizedBudgetSummary.exceededCount} anggaranmu melewati batas`,
      detail: topExceeded
        ? `Pos ${topExceeded.category?.name ?? "ini"} sudah terpakai ${Math.round(topExceeded.percentage)}% dari batas bulanan.`
        : "Yuk, cek lagi pengeluaranmu biar tetap sesuai rencana bulan ini.",
    });
  } else if (normalizedBudgetSummary.warningCount > 0) {
    const topWarning = sortedBudgets.find((b) => b.status === "warning");
    insights.push({
      id: "budget-warning",
      tone: "warning",
      title: `${normalizedBudgetSummary.warningCount} anggaran hampir mencapai batas`,
      detail: topWarning
        ? `Pos ${topWarning.category?.name ?? "ini"} sudah di ${Math.round(topWarning.percentage)}% dengan sisa ${formatIDR(topWarning.remaining_amount)}.`
        : "Beberapa pos pengeluaranmu sudah mendekati batas bulan ini.",
    });
  }

  const prevMonthKey = shiftMonth(month, -1);
  const prevMonthExpense = trendMap.get(prevMonthKey)?.expense ?? 0;
  if (periodExpenseCount > 0 && prevMonthExpense > 0) {
    const diff = periodExpense - prevMonthExpense;
    const pctChange = Math.round((Math.abs(diff) / prevMonthExpense) * 100);
    if (pctChange >= 3) {
      insights.push({
        id: "expense-mom",
        tone: diff > 0 ? "warning" : "positive",
        title:
          diff > 0
            ? `Pengeluaranmu naik ${pctChange}% dari bulan lalu`
            : `Mantap! Pengeluaranmu turun ${pctChange}% dari bulan lalu`,
        detail: `Selisihnya ${formatIDR(Math.abs(diff))} dibanding bulan sebelumnya (${formatIDR(prevMonthExpense)}).`,
      });
    }
  }

  if (expenseByCategory.length > 0 && insights.length < 3) {
    const topCat = expenseByCategory[0];
    insights.push({
      id: "top-expense-category",
      tone: "neutral",
      title: `${topCat.name} jadi pos pengeluaran terbesar`,
      detail: `Porsinya ${Math.round(topCat.percentage)}% (${formatIDR(topCat.total)}) dari total pengeluaranmu periode ini.`,
    });
  }

  if (periodIncomeCount > 0 && periodExpenseCount > 0 && insights.length < 3) {
    const net = periodIncome - periodExpense;
    const saveRatio = Math.round((net / periodIncome) * 100);
    insights.push({
      id: "cashflow-balance",
      tone: net >= 0 ? "positive" : "danger",
      title:
        net >= 0
          ? `Sip! Arus kasmu surplus ${saveRatio}% bulan ini`
          : "Pengeluaranmu lebih besar dari pemasukan bulan ini",
      detail:
        net >= 0
          ? `Ada sisa arus kas bersih +${formatIDR(net)} yang bisa kamu sisihkan ke tabungan.`
          : `Selisihnya -${formatIDR(Math.abs(net))} pada periode ini.`,
    });
  }

  if (savingsSummary.goals.length > 0 && insights.length < 3) {
    const activeGoal =
      savingsSummary.goals.find((g) => !g.is_completed) ?? savingsSummary.goals[0];
    insights.push({
      id: "savings-momentum",
      tone: activeGoal.is_completed ? "positive" : "neutral",
      title: activeGoal.is_completed
        ? `Mantap! Target "${activeGoal.name}" sudah tercapai`
        : `Progres "${activeGoal.name}" sudah ${Math.round(activeGoal.percentage)}%`,
      detail: activeGoal.is_completed
        ? `Dana terkumpul penuh sebesar ${formatIDR(activeGoal.current_amount)}.`
        : `Tinggal ${formatIDR(activeGoal.remaining_amount)} lagi buat capai targetmu.`,
    });
  }

  return {
    month,
    totalBalance,
    periodIncome,
    periodExpense,
    periodIncomeCount,
    periodExpenseCount,
    netCashflow: periodIncome - periodExpense,
    accounts,
    recentTransactions,
    cashflowTrend,
    expenseByCategory,
    budgetSummary: normalizedBudgetSummary,
    savingsSummary,
    insights: insights.slice(0, 3),
  };
}
