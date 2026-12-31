import { getServerSupabase } from "@/lib/supabase/auth-cache";
import { todayISO } from "@/lib/format";
import { toNumber } from "@/lib/utils";
import type { DebtPaymentRow, DebtProgressRow } from "@/types/database.types";

export type DebtWithPayments = DebtProgressRow & {
  percentage: number;
  is_overdue: boolean;
  payments: DebtPaymentRow[];
};

export interface DebtsSummary {
  items: DebtWithPayments[];
  totalDebtRemaining: number;
  totalReceivableRemaining: number;
  activeCount: number;
  paidCount: number;
  overdueCount: number;
  migrationMissing?: boolean;
}

function isMissingPhase2c(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = error.code ?? "";
  const msg = (error.message ?? "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("debt_progress") ||
    msg.includes("debts")
  );
}

export async function getDebtsSummary(): Promise<DebtsSummary> {
  const supabase = await getServerSupabase();
  const today = todayISO();

  const { data: rawDebts, error: debtsError } = await supabase
    .from("debt_progress")
    .select(
      "id, user_id, type, person_name, title, total_amount, transaction_date, due_date, note, created_at, updated_at, paid_amount, remaining_amount, payment_count, status"
    )
    .order("created_at", { ascending: false });

  if (debtsError) {
    if (isMissingPhase2c(debtsError)) {
      return {
        items: [],
        totalDebtRemaining: 0,
        totalReceivableRemaining: 0,
        activeCount: 0,
        paidCount: 0,
        overdueCount: 0,
        migrationMissing: true,
      };
    }
    throw new Error(debtsError.message);
  }

  const debtRows = rawDebts ?? [];
  const debtIds = debtRows.map((d) => d.id);

  const paymentsMap = new Map<string, DebtPaymentRow[]>();
  if (debtIds.length > 0) {
    const { data: rawPayments, error: payError } = await supabase
      .from("debt_payments")
      .select("*")
      .in("debt_id", debtIds)
      .order("payment_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (payError && !isMissingPhase2c(payError)) {
      throw new Error(payError.message);
    }

    for (const p of rawPayments ?? []) {
      const list = paymentsMap.get(p.debt_id) ?? [];
      list.push({
        ...p,
        amount: toNumber(p.amount),
      });
      paymentsMap.set(p.debt_id, list);
    }
  }

  const items: DebtWithPayments[] = debtRows
    .map((row) => {
      const total = toNumber(row.total_amount);
      const paid = toNumber(row.paid_amount);
      const remaining = toNumber(row.remaining_amount);
      const percentage = total > 0 ? Math.min(100, (paid / total) * 100) : 0;
      const isOverdue = Boolean(row.due_date && row.status !== "paid" && row.due_date < today);

      return {
        ...row,
        total_amount: total,
        paid_amount: paid,
        remaining_amount: remaining,
        percentage,
        is_overdue: isOverdue,
        payments: paymentsMap.get(row.id) ?? [],
      };
    })
    .sort((a, b) => {
      if (a.status === "paid" && b.status !== "paid") return 1;
      if (a.status !== "paid" && b.status === "paid") return -1;
      if (a.is_overdue && !b.is_overdue) return -1;
      if (!a.is_overdue && b.is_overdue) return 1;
      if (a.due_date && b.due_date) return a.due_date.localeCompare(b.due_date);
      if (a.due_date) return -1;
      if (b.due_date) return 1;
      return b.created_at.localeCompare(a.created_at);
    });

  const activeItems = items.filter((i) => i.status !== "paid");
  const totalDebtRemaining = activeItems
    .filter((i) => i.type === "debt")
    .reduce((sum, i) => sum + i.remaining_amount, 0);
  const totalReceivableRemaining = activeItems
    .filter((i) => i.type === "receivable")
    .reduce((sum, i) => sum + i.remaining_amount, 0);

  return {
    items,
    totalDebtRemaining,
    totalReceivableRemaining,
    activeCount: activeItems.length,
    paidCount: items.length - activeItems.length,
    overdueCount: activeItems.filter((i) => i.is_overdue).length,
  };
}
