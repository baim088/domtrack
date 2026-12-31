import { getServerSupabase } from "@/lib/supabase/auth-cache";
import { getAccountBalances } from "@/features/accounts/queries";
import type { MonthlyBudgetSummary } from "@/features/budgets/queries";
import type { SavingGoalWithContributions, SavingsSummary } from "@/features/savings/queries";
import { formatIDR, getMonthRange } from "@/lib/format";
import { toNumber } from "@/lib/utils";
import type {
  AccountBalanceRow,
  BudgetWithProgress,
  SavingsGoalProgressRow,
  TransactionWithRelations,
} from "@/types/database.types";
import type { CashflowPoint, CategoryBreakdownItem } from "@/components/charts/finance-charts";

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

interface TrendRpcRow {
  ym: string;
  total_income: number | string;
  total_expense: number | string;
  income_count: number;
  expense_count: number;
}

interface CategoryBreakdownRpcRow {
  category_id: string | null;
  category_name: string;
  category_icon: string;
  category_color: string;
  total: number | string;
  tx_count: number;
}

function isMissingRelation(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    Boolean(error.message?.includes("Could not find the table"))
  );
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
  const supabase = await getServerSupabase();
  const rpcClient = supabase as unknown as {
    rpc: <T>(
      fn: string,
      args: Record<string, unknown>
    ) => Promise<{ data: T[] | null; error: { code?: string; message?: string } | null }>;
  };
  const { start, end } = getMonthRange(month);

  const trendMonths = Array.from({ length: 6 }, (_, i) => shiftMonth(month, i - 5));
  const trendStart = getMonthRange(trendMonths[0]).start;

  const [accounts, trendRpcRes, catBreakdownRpcRes, recentTxRes, budgetsRes, savingsGoalsRes] =
    await Promise.all([
      getAccountBalances(false),
      rpcClient.rpc<TrendRpcRow>("get_dashboard_monthly_trend", {
        p_start: trendStart,
        p_end: end,
      }),
      rpcClient.rpc<CategoryBreakdownRpcRow>("get_period_category_breakdown", {
        p_start: start,
        p_end: end,
        p_type: "expense",
      }),
      supabase
        .from("transactions")
        .select(
          "id, user_id, account_id, category_id, type, amount, transaction_date, title, note, receipt_path, created_at, updated_at, account:accounts(id, name, type, icon, color), category:categories(id, name, type, icon, color)"
        )
        .gte("transaction_date", start)
        .lte("transaction_date", end)
        .order("transaction_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(8),
      supabase
        .from("budgets")
        .select(
          "id, user_id, category_id, period_month, amount, warning_threshold, created_at, updated_at, category:categories(id, name, icon, color, is_archived)"
        )
        .eq("period_month", month)
        .order("created_at", { ascending: true }),
      supabase
        .from("savings_goal_progress")
        .select(
          "id, user_id, name, target_amount, target_date, icon, color, note, is_archived, created_at, updated_at, total_deposit, total_withdraw, current_amount, remaining_amount, contribution_count"
        )
        .eq("is_archived", false)
        .order("created_at", { ascending: false }),
    ]);

  if (recentTxRes.error) throw new Error(recentTxRes.error.message);

  const totalBalance = accounts.reduce((sum, a) => sum + a.current_balance, 0);

  const trendMap = new Map<
    string,
    { income: number; expense: number; incomeCount: number; expenseCount: number }
  >();
  for (const ym of trendMonths) {
    trendMap.set(ym, { income: 0, expense: 0, incomeCount: 0, expenseCount: 0 });
  }

  let periodIncome = 0;
  let periodExpense = 0;
  let periodIncomeCount = 0;
  let periodExpenseCount = 0;
  const spentByCategory = new Map<string, number>();
  let expenseByCategory: CategoryBreakdownItem[] = [];

  if (
    !trendRpcRes.error &&
    Array.isArray(trendRpcRes.data) &&
    !catBreakdownRpcRes.error &&
    Array.isArray(catBreakdownRpcRes.data)
  ) {
    for (const row of trendRpcRes.data) {
      const bucket = trendMap.get(row.ym);
      const inc = toNumber(row.total_income);
      const exp = toNumber(row.total_expense);
      const incCount = toNumber(row.income_count);
      const expCount = toNumber(row.expense_count);
      if (bucket) {
        bucket.income = inc;
        bucket.expense = exp;
        bucket.incomeCount = incCount;
        bucket.expenseCount = expCount;
      }
      if (row.ym === month) {
        periodIncome = inc;
        periodExpense = exp;
        periodIncomeCount = incCount;
        periodExpenseCount = expCount;
      }
    }

    expenseByCategory = catBreakdownRpcRes.data.map((row) => {
      const total = toNumber(row.total);
      const catId = row.category_id ?? "uncategorized";
      if (row.category_id) {
        spentByCategory.set(row.category_id, total);
      }
      return {
        id: catId,
        name: row.category_name,
        color: row.category_color,
        total,
        count: toNumber(row.tx_count),
        percentage: periodExpense > 0 ? (total / periodExpense) * 100 : 0,
      };
    });
  } else {
    // Graceful fallback when migration 0008 RPCs have not been applied yet (single scan, reused for budgets)
    const { data: trendTx, error: trendError } = await supabase
      .from("transactions")
      .select("type, amount, transaction_date, category_id, category:categories(id, name, color)")
      .gte("transaction_date", trendStart)
      .lte("transaction_date", end);

    if (trendError) throw new Error(trendError.message);

    const catTotals = new Map<
      string,
      { id: string; name: string; color: string; total: number; count: number }
    >();

    for (const row of trendTx ?? []) {
      const amount = toNumber(row.amount);
      const ym = String(row.transaction_date).slice(0, 7);
      const bucket = trendMap.get(ym);
      if (bucket) {
        if (row.type === "income") {
          bucket.income += amount;
          bucket.incomeCount += 1;
        } else {
          bucket.expense += amount;
          bucket.expenseCount += 1;
        }
      }

      if (ym === month) {
        if (row.type === "income") {
          periodIncome += amount;
          periodIncomeCount += 1;
        } else {
          periodExpense += amount;
          periodExpenseCount += 1;
          if (row.category_id) {
            spentByCategory.set(
              row.category_id,
              (spentByCategory.get(row.category_id) ?? 0) + amount
            );
          }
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

    expenseByCategory = [...catTotals.values()]
      .sort((a, b) => b.total - a.total)
      .map((item) => ({
        ...item,
        percentage: periodExpense > 0 ? (item.total / periodExpense) * 100 : 0,
      }));
  }

  const cashflowTrend: CashflowPoint[] = trendMonths.map((ym) => {
    const val = trendMap.get(ym) ?? { income: 0, expense: 0 };
    return {
      label: shortMonthName(ym),
      income: val.income,
      expense: val.expense,
    };
  });

  const recentTransactions = (recentTxRes.data ?? []).map((tx) => ({
    ...(tx as unknown as TransactionWithRelations),
    amount: toNumber(tx.amount),
  }));

  // Build MonthlyBudgetSummary reusing spentByCategory (eliminates duplicate transactions query)
  let normalizedBudgetSummary: MonthlyBudgetSummary;
  if (isMissingRelation(budgetsRes.error)) {
    normalizedBudgetSummary = {
      month,
      budgets: [],
      totalBudget: 0,
      totalSpent: 0,
      totalRemaining: 0,
      warningCount: 0,
      exceededCount: 0,
      migrationMissing: true,
    };
  } else {
    if (budgetsRes.error) throw new Error(budgetsRes.error.message);
    let totalBudget = 0;
    let totalSpent = 0;
    let warningCount = 0;
    let exceededCount = 0;

    const budgets: BudgetWithProgress[] = (budgetsRes.data ?? []).map((row) => {
      const limit = toNumber(row.amount);
      const spent = spentByCategory.get(row.category_id) ?? 0;
      const remaining = limit - spent;
      const percentage = limit > 0 ? (spent / limit) * 100 : 0;
      const threshold = toNumber(row.warning_threshold) || 80;

      let status: BudgetWithProgress["status"] = "safe";
      if (percentage >= 100) {
        status = "exceeded";
        exceededCount += 1;
      } else if (percentage >= threshold) {
        status = "warning";
        warningCount += 1;
      }

      totalBudget += limit;
      totalSpent += spent;

      return {
        ...(row as unknown as BudgetWithProgress),
        amount: limit,
        warning_threshold: threshold,
        spent_amount: spent,
        remaining_amount: remaining,
        percentage,
        status,
      };
    });

    budgets.sort((a, b) => b.percentage - a.percentage);

    normalizedBudgetSummary = {
      month,
      budgets,
      totalBudget,
      totalSpent,
      totalRemaining: totalBudget - totalSpent,
      warningCount,
      exceededCount,
    };
  }

  // Build SavingsSummary from savings_goal_progress without fetching 200 unused contribution rows
  let savingsSummary: SavingsSummary;
  if (isMissingRelation(savingsGoalsRes.error)) {
    savingsSummary = {
      goals: [],
      totalSaved: 0,
      totalTarget: 0,
      totalRemaining: 0,
      completedCount: 0,
      migrationMissing: true,
    };
  } else {
    if (savingsGoalsRes.error) throw new Error(savingsGoalsRes.error.message);
    let totalSaved = 0;
    let totalTarget = 0;
    let totalRemaining = 0;
    let completedCount = 0;

    const goals: SavingGoalWithContributions[] = (savingsGoalsRes.data ?? []).map((raw) => {
      const targetAmount = toNumber(raw.target_amount);
      const currentAmount = toNumber(raw.current_amount);
      const remainingAmount = toNumber(raw.remaining_amount);
      const percentage = targetAmount > 0 ? Math.min(100, (currentAmount / targetAmount) * 100) : 0;
      const isCompleted = currentAmount >= targetAmount && targetAmount > 0;

      totalSaved += currentAmount;
      totalTarget += targetAmount;
      totalRemaining += remainingAmount;
      if (isCompleted) completedCount += 1;

      return {
        ...(raw as unknown as SavingsGoalProgressRow),
        target_amount: targetAmount,
        total_deposit: toNumber(raw.total_deposit),
        total_withdraw: toNumber(raw.total_withdraw),
        current_amount: currentAmount,
        remaining_amount: remainingAmount,
        contribution_count: toNumber(raw.contribution_count),
        percentage,
        is_completed: isCompleted,
        contributions: [],
      };
    });

    savingsSummary = {
      goals,
      totalSaved,
      totalTarget,
      totalRemaining,
      completedCount,
    };
  }

  const sortedBudgets = normalizedBudgetSummary.budgets;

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
    const activeGoal = savingsSummary.goals.find((g) => !g.is_completed) ?? savingsSummary.goals[0];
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
