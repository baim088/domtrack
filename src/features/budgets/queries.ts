import { getServerSupabase } from "@/lib/supabase/auth-cache";
import { getMonthRange } from "@/lib/format";
import { toNumber } from "@/lib/utils";
import type { BudgetWithProgress } from "@/types/database.types";

export interface MonthlyBudgetSummary {
  month: string;
  budgets: BudgetWithProgress[];
  totalBudget: number;
  totalSpent: number;
  totalRemaining: number;
  warningCount: number;
  exceededCount: number;
  migrationMissing?: boolean;
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    Boolean(error.message?.includes("Could not find the table"))
  );
}

export async function getMonthlyBudgets(month: string): Promise<MonthlyBudgetSummary> {
  const supabase = await getServerSupabase();
  const { start, end } = getMonthRange(month);

  const [{ data: budgetRows, error: budgetError }, { data: expenseRows, error: txError }] =
    await Promise.all([
      supabase
        .from("budgets")
        .select(
          "id, user_id, category_id, period_month, amount, warning_threshold, created_at, updated_at, category:categories(id, name, icon, color, is_archived)"
        )
        .eq("period_month", month)
        .order("created_at", { ascending: true }),
      supabase
        .from("transactions")
        .select("category_id, amount")
        .eq("type", "expense")
        .gte("transaction_date", start)
        .lte("transaction_date", end),
    ]);

  if (isMissingTableError(budgetError)) {
    return {
      month,
      budgets: [],
      totalBudget: 0,
      totalSpent: 0,
      totalRemaining: 0,
      warningCount: 0,
      exceededCount: 0,
      migrationMissing: true,
    };
  }

  if (budgetError) throw new Error(budgetError.message);
  if (txError) throw new Error(txError.message);

  const spentByCategory = new Map<string, number>();
  for (const row of expenseRows ?? []) {
    spentByCategory.set(
      row.category_id,
      (spentByCategory.get(row.category_id) ?? 0) + toNumber(row.amount)
    );
  }

  let totalBudget = 0;
  let totalSpent = 0;
  let warningCount = 0;
  let exceededCount = 0;

  const budgets: BudgetWithProgress[] = (budgetRows ?? []).map((row) => {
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

  return {
    month,
    budgets,
    totalBudget,
    totalSpent,
    totalRemaining: totalBudget - totalSpent,
    warningCount,
    exceededCount,
  };
}
