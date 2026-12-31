import { getServerSupabase } from "@/lib/supabase/auth-cache";
import { getMonthRange } from "@/lib/format";
import { toNumber } from "@/lib/utils";
import { FREQUENCY_LABELS, getScheduledDatesInMonth } from "@/features/recurring/schedule";
import type { RecurringFrequency, TransactionType } from "@/types/database.types";

export type CalendarEventKind =
  | "transaction"
  | "transfer"
  | "recurring_scheduled"
  | "savings_target"
  | "debt_due";

export interface CalendarEvent {
  id: string;
  date: string;
  kind: CalendarEventKind;
  title: string;
  subtitle: string;
  amount: number;
  txType?: TransactionType;
  color: string;
  icon: string;
  note?: string | null;
  href?: string;
}

export interface CalendarDaySummary {
  date: string;
  income: number;
  expense: number;
  transferTotal: number;
  scheduledCount: number;
  savingsTargetCount: number;
  events: CalendarEvent[];
}

export interface CalendarMonthData {
  month: string;
  days: Record<string, CalendarDaySummary>;
  totalIncome: number;
  totalExpense: number;
  totalEvents: number;
  scheduledCount: number;
  savingsTargetCount: number;
  recurringMigrationMissing?: boolean;
}

function isMissingTable(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = error.code ?? "";
  const msg = (error.message ?? "").toLowerCase();
  return code === "42P01" || code === "PGRST205" || msg.includes("does not exist");
}

export async function getCalendarMonthData(month: string): Promise<CalendarMonthData> {
  const supabase = await getServerSupabase();
  const { start, end } = getMonthRange(month);

  const [txRes, transferRes, recurringRes, savingsRes, debtRes] = await Promise.all([
    supabase
      .from("transactions")
      .select(
        "id, type, amount, transaction_date, title, note, recurring_id, recurring_occurrence_date, account:accounts(id, name, color), category:categories(id, name, icon, color)"
      )
      .gte("transaction_date", start)
      .lte("transaction_date", end)
      .order("transaction_date", { ascending: true })
      .order("created_at", { ascending: false }),
    supabase
      .from("transfers")
      .select(
        "id, amount, transfer_date, note, from_account:accounts!transfers_from_account_id_fkey(id, name), to_account:accounts!transfers_to_account_id_fkey(id, name)"
      )
      .gte("transfer_date", start)
      .lte("transfer_date", end)
      .order("transfer_date", { ascending: true }),
    supabase
      .from("recurring_transactions")
      .select(
        "id, type, title, amount, frequency, start_date, end_date, next_run_date, is_active, note, account:accounts(id, name), category:categories(id, name, icon, color)"
      )
      .eq("is_active", true),
    supabase
      .from("savings_goals")
      .select("id, name, target_amount, target_date, icon, color, note")
      .eq("is_archived", false)
      .gte("target_date", start)
      .lte("target_date", end),
    supabase
      .from("debt_progress")
      .select("id, type, person_name, title, remaining_amount, due_date, status, note")
      .neq("status", "paid")
      .gte("due_date", start)
      .lte("due_date", end),
  ]);

  if (txRes.error) throw new Error(txRes.error.message);
  if (transferRes.error) throw new Error(transferRes.error.message);

  const recurringMigrationMissing = Boolean(recurringRes.error && isMissingTable(recurringRes.error));
  if (recurringRes.error && !recurringMigrationMissing) {
    throw new Error(recurringRes.error.message);
  }
  if (savingsRes.error && !isMissingTable(savingsRes.error)) {
    throw new Error(savingsRes.error.message);
  }
  if (debtRes.error && !isMissingTable(debtRes.error)) {
    throw new Error(debtRes.error.message);
  }

  const days: Record<string, CalendarDaySummary> = {};
  const ensureDay = (date: string): CalendarDaySummary => {
    if (!days[date]) {
      days[date] = {
        date,
        income: 0,
        expense: 0,
        transferTotal: 0,
        scheduledCount: 0,
        savingsTargetCount: 0,
        events: [],
      };
    }
    return days[date];
  };

  let totalIncome = 0;
  let totalExpense = 0;
  let totalEvents = 0;
  let scheduledCount = 0;
  let savingsTargetCount = 0;

  const recordedRecurringKeys = new Set<string>();

  for (const rawTx of txRes.data ?? []) {
    const amount = toNumber(rawTx.amount);
    const txDate = String(rawTx.transaction_date).slice(0, 10);
    const day = ensureDay(txDate);
    const txType = rawTx.type as TransactionType;
    const cat = rawTx.category as unknown as {
      name: string;
      icon: string;
      color: string;
    } | null;
    const acc = rawTx.account as unknown as { name: string } | null;

    if (txType === "income") {
      day.income += amount;
      totalIncome += amount;
    } else {
      day.expense += amount;
      totalExpense += amount;
    }

    const recId = (rawTx as { recurring_id?: string | null }).recurring_id;
    const recOccDate = (rawTx as { recurring_occurrence_date?: string | null })
      .recurring_occurrence_date;
    if (recId && recOccDate) {
      recordedRecurringKeys.add(`${recId}:${String(recOccDate).slice(0, 10)}`);
    }

    day.events.push({
      id: `tx-${rawTx.id}`,
      date: txDate,
      kind: "transaction",
      title: rawTx.title,
      subtitle: `${cat?.name ?? "Kategori"} · ${acc?.name ?? "Dompet"}`,
      amount,
      txType,
      color: cat?.color ?? (txType === "income" ? "#B8E6C1" : "#F5A6A6"),
      icon: cat?.icon ?? "tag",
      note: rawTx.note,
      href: `/transactions?month=${month}`,
    });
    totalEvents += 1;
  }

  for (const rawTr of transferRes.data ?? []) {
    const amount = toNumber(rawTr.amount);
    const trDate = String(rawTr.transfer_date).slice(0, 10);
    const day = ensureDay(trDate);
    const fromAcc = rawTr.from_account as unknown as { name: string } | null;
    const toAcc = rawTr.to_account as unknown as { name: string } | null;

    day.transferTotal += amount;
    day.events.push({
      id: `tr-${rawTr.id}`,
      date: trDate,
      kind: "transfer",
      title: `${fromAcc?.name ?? "Dompet Asal"} -> ${toAcc?.name ?? "Dompet Tujuan"}`,
      subtitle: "Transfer antardompet",
      amount,
      color: "#C1E8FF",
      icon: "wallet",
      note: rawTr.note,
      href: "/transfers",
    });
    totalEvents += 1;
  }

  if (!recurringMigrationMissing) {
    for (const rawRec of recurringRes.data ?? []) {
      const amount = toNumber(rawRec.amount);
      const frequency = rawRec.frequency as RecurringFrequency;
      const txType = rawRec.type as TransactionType;
      const cat = rawRec.category as unknown as {
        name: string;
        icon: string;
        color: string;
      } | null;
      const acc = rawRec.account as unknown as { name: string } | null;

      const scheduledDates = getScheduledDatesInMonth(
        {
          frequency,
          start_date: rawRec.start_date,
          end_date: rawRec.end_date,
          next_run_date: rawRec.next_run_date,
          is_active: rawRec.is_active,
        },
        month
      );

      for (const date of scheduledDates) {
        if (recordedRecurringKeys.has(`${rawRec.id}:${date}`)) continue;
        const day = ensureDay(date);
        day.scheduledCount += 1;
        scheduledCount += 1;
        day.events.push({
          id: `rec-${rawRec.id}-${date}`,
          date,
          kind: "recurring_scheduled",
          title: rawRec.title,
          subtitle: `Jadwal ${FREQUENCY_LABELS[frequency]} · ${cat?.name ?? "Kategori"} · ${acc?.name ?? "Dompet"}`,
          amount,
          txType,
          color: "#F3D27A",
          icon: cat?.icon ?? "tag",
          note: rawRec.note,
          href: "/recurring",
        });
        totalEvents += 1;
      }
    }
  }

  for (const goal of savingsRes.data ?? []) {
    if (!goal.target_date) continue;
    const targetDate = String(goal.target_date).slice(0, 10);
    const day = ensureDay(targetDate);
    day.savingsTargetCount += 1;
    savingsTargetCount += 1;
    day.events.push({
      id: `goal-${goal.id}`,
      date: targetDate,
      kind: "savings_target",
      title: `Target: ${goal.name}`,
      subtitle: "Tanggal target tabungan",
      amount: toNumber(goal.target_amount),
      color: goal.color ?? "#8CD1B3",
      icon: goal.icon ?? "piggy-bank",
      note: goal.note,
      href: "/savings",
    });
    totalEvents += 1;
  }

  for (const debt of debtRes.data ?? []) {
    if (!debt.due_date) continue;
    const dueDate = String(debt.due_date).slice(0, 10);
    const day = ensureDay(dueDate);
    day.events.push({
      id: `debt-${debt.id}`,
      date: dueDate,
      kind: "debt_due",
      title: `${debt.type === "debt" ? "Jatuh Tempo Utang" : "Jatuh Tempo Piutang"}: ${debt.title}`,
      subtitle: `Pihak: ${debt.person_name}`,
      amount: toNumber(debt.remaining_amount),
      txType: debt.type === "debt" ? "expense" : "income",
      color: debt.type === "debt" ? "#F29A82" : "#8CD1B3",
      icon: "wallet",
      note: debt.note,
      href: "/debts",
    });
    totalEvents += 1;
  }

  return {
    month,
    days,
    totalIncome,
    totalExpense,
    totalEvents,
    scheduledCount,
    savingsTargetCount,
    recurringMigrationMissing,
  };
}
