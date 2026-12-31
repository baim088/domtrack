import { getServerSupabase } from "@/lib/supabase/auth-cache";
import { todayISO } from "@/lib/format";
import { toNumber } from "@/lib/utils";
import type { RecurringTransactionWithRelations } from "@/types/database.types";
import { estimateMonthlyAmount, getDueOccurrences } from "./schedule";

export interface RecurringSummary {
  rules: RecurringTransactionWithRelations[];
  activeCount: number;
  dueRuleCount: number;
  dueOccurrenceCount: number;
  monthlyEstimatedIncome: number;
  monthlyEstimatedExpense: number;
  migrationMissing?: boolean;
}

function isMissingPhase2bSchema(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = error.code ?? "";
  const msg = (error.message ?? "").toLowerCase();
  return (
    code === "42P01" ||
    code === "42703" ||
    code === "PGRST205" ||
    msg.includes("recurring_transactions") ||
    msg.includes("recurring_id")
  );
}

export async function getRecurringSummary(): Promise<RecurringSummary> {
  const supabase = await getServerSupabase();
  const today = todayISO();

  const { data: rawRules, error: rulesError } = await supabase
    .from("recurring_transactions")
    .select(
      "id, user_id, account_id, category_id, type, title, amount, frequency, start_date, end_date, next_run_date, last_run_date, is_active, note, created_at, updated_at, account:accounts(id, name, type, icon, color), category:categories(id, name, type, icon, color)"
    )
    .order("is_active", { ascending: false })
    .order("next_run_date", { ascending: true })
    .order("created_at", { ascending: false });

  if (rulesError) {
    if (isMissingPhase2bSchema(rulesError)) {
      return {
        rules: [],
        activeCount: 0,
        dueRuleCount: 0,
        dueOccurrenceCount: 0,
        monthlyEstimatedIncome: 0,
        monthlyEstimatedExpense: 0,
        migrationMissing: true,
      };
    }
    throw new Error(rulesError.message);
  }

  const ruleRows = rawRules ?? [];
  const ruleIds = ruleRows.map((r) => r.id);

  const historyMap = new Map<
    string,
    Array<{ id: string; transaction_date: string; amount: number; title: string }>
  >();

  if (ruleIds.length > 0) {
    const { data: generated, error: genError } = await supabase
      .from("transactions")
      .select("id, recurring_id, transaction_date, amount, title")
      .in("recurring_id", ruleIds)
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (genError && !isMissingPhase2bSchema(genError)) {
      throw new Error(genError.message);
    }

    for (const tx of generated ?? []) {
      if (!tx.recurring_id) continue;
      const list = historyMap.get(tx.recurring_id) ?? [];
      list.push({
        id: tx.id,
        transaction_date: tx.transaction_date,
        amount: toNumber(tx.amount),
        title: tx.title,
      });
      historyMap.set(tx.recurring_id, list);
    }
  }

  const rules: RecurringTransactionWithRelations[] = ruleRows.map((row) => {
    const amount = toNumber(row.amount);
    const history = historyMap.get(row.id) ?? [];
    const dueDates = getDueOccurrences(
      {
        frequency: row.frequency,
        start_date: row.start_date,
        end_date: row.end_date,
        next_run_date: row.next_run_date,
        is_active: row.is_active,
      },
      today
    );

    return {
      ...(row as unknown as RecurringTransactionWithRelations),
      amount,
      generated_count: history.length,
      generated_transactions: history.slice(0, 10),
      due_dates: dueDates,
    };
  });

  const activeRules = rules.filter((r) => r.is_active);
  const dueRules = rules.filter((r) => r.due_dates.length > 0);
  const dueOccurrenceCount = dueRules.reduce((sum, r) => sum + r.due_dates.length, 0);

  const monthlyEstimatedIncome = activeRules
    .filter((r) => r.type === "income")
    .reduce((sum, r) => sum + estimateMonthlyAmount(r.amount, r.frequency), 0);
  const monthlyEstimatedExpense = activeRules
    .filter((r) => r.type === "expense")
    .reduce((sum, r) => sum + estimateMonthlyAmount(r.amount, r.frequency), 0);

  return {
    rules,
    activeCount: activeRules.length,
    dueRuleCount: dueRules.length,
    dueOccurrenceCount,
    monthlyEstimatedIncome,
    monthlyEstimatedExpense,
  };
}
