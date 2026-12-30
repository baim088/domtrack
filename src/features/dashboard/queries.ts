import { createClient } from "@/lib/supabase/server";
import { getAccountBalances } from "@/features/accounts/queries";
import { getMonthlyBudgets, type MonthlyBudgetSummary } from "@/features/budgets/queries";
import { getSavingsSummary, type SavingsSummary } from "@/features/savings/queries";
import { getMonthRange } from "@/lib/format";
import { toNumber } from "@/lib/utils";
import type {
  AccountBalanceRow,
  TransactionWithRelations,
} from "@/types/database.types";
import type {
  CashflowPoint,
  CategoryBreakdownItem,
} from "@/components/charts/finance-charts";

export interface DashboardData {
  month: string;
  totalBalance: number;
  periodIncome: number;
  periodExpense: number;
  netCashflow: number;
  accounts: AccountBalanceRow[];
  recentTransactions: TransactionWithRelations[];
  cashflowTrend: CashflowPoint[];
  expenseByCategory: CategoryBreakdownItem[];
  budgetSummary: MonthlyBudgetSummary;
  savingsSummary: SavingsSummary;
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
      } else {
        periodExpense += amount;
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

  return {
    month,
    totalBalance,
    periodIncome,
    periodExpense,
    netCashflow: periodIncome - periodExpense,
    accounts,
    recentTransactions,
    cashflowTrend,
    expenseByCategory,
    budgetSummary,
    savingsSummary,
  };
}
