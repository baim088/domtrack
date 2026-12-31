import { getServerSupabase } from "@/lib/supabase/auth-cache";
import { toNumber } from "@/lib/utils";
import type {
  SavingsContributionRow,
  SavingsGoalProgressRow,
} from "@/types/database.types";

export interface SavingGoalWithContributions extends SavingsGoalProgressRow {
  percentage: number;
  is_completed: boolean;
  contributions: SavingsContributionRow[];
}

export interface SavingsSummary {
  goals: SavingGoalWithContributions[];
  totalSaved: number;
  totalTarget: number;
  totalRemaining: number;
  completedCount: number;
  migrationMissing?: boolean;
}

function isMissingRelationError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    Boolean(error.message?.includes("Could not find the table"))
  );
}

export async function getSavingsSummary(): Promise<SavingsSummary> {
  const supabase = await getServerSupabase();

  const [{ data: goalRows, error: goalError }, { data: contribRows, error: contribError }] =
    await Promise.all([
      supabase
        .from("savings_goal_progress")
        .select(
          "id, user_id, name, target_amount, target_date, icon, color, note, is_archived, created_at, updated_at, total_deposit, total_withdraw, current_amount, remaining_amount, contribution_count"
        )
        .eq("is_archived", false)
        .order("created_at", { ascending: false }),
      supabase
        .from("savings_contributions")
        .select("id, user_id, goal_id, type, amount, contribution_date, note, created_at")
        .order("contribution_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(200),
    ]);

  if (isMissingRelationError(goalError) || isMissingRelationError(contribError)) {
    return {
      goals: [],
      totalSaved: 0,
      totalTarget: 0,
      totalRemaining: 0,
      completedCount: 0,
      migrationMissing: true,
    };
  }

  if (goalError) throw new Error(goalError.message);
  if (contribError) throw new Error(contribError.message);

  const contribByGoal = new Map<string, SavingsContributionRow[]>();
  for (const row of contribRows ?? []) {
    const normalized: SavingsContributionRow = {
      ...row,
      amount: toNumber(row.amount),
    };
    const list = contribByGoal.get(row.goal_id) ?? [];
    list.push(normalized);
    contribByGoal.set(row.goal_id, list);
  }

  let totalSaved = 0;
  let totalTarget = 0;
  let totalRemaining = 0;
  let completedCount = 0;

  const goals: SavingGoalWithContributions[] = (goalRows ?? []).map((raw) => {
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
      contributions: contribByGoal.get(raw.id) ?? [],
    };
  });

  return {
    goals,
    totalSaved,
    totalTarget,
    totalRemaining,
    completedCount,
  };
}
