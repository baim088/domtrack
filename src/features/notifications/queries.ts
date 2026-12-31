import {
  getCachedPreferences,
  getCachedUser,
  getServerSupabase,
} from "@/lib/supabase/auth-cache";
import {
  currentMonthISO,
  formatDateID,
  formatIDR,
  formatMonthLabel,
  getMonthRange,
  todayISO,
} from "@/lib/format";
import { toNumber } from "@/lib/utils";
import { getMonthlyBudgets } from "@/features/budgets/queries";
import type { NotificationKind, NotificationRow } from "@/types/database.types";

const NOTIFICATION_COLUMNS =
  "id, user_id, dedupe_key, kind, title, message, href, is_read, created_at";

export interface NotificationsSummary {
  items: NotificationRow[];
  unreadCount: number;
  totalCount: number;
  migrationMissing: boolean;
}

interface CandidateNotification {
  dedupe_key: string;
  kind: NotificationKind;
  title: string;
  message: string;
  href: string;
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("schema cache")
  );
}

function addDaysISO(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00`);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function previousMonthISO(yearMonth: string): string {
  const [y, m] = yearMonth.split("-").map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export async function syncAndGetNotifications(): Promise<NotificationsSummary> {
  const user = await getCachedUser();

  if (!user) {
    return { items: [], unreadCount: 0, totalCount: 0, migrationMissing: false };
  }

  const supabase = await getServerSupabase();
  const today = todayISO();
  const currentMonth = currentMonthISO();
  const prevMonth = previousMonthISO(currentMonth);
  const currRange = getMonthRange(currentMonth);
  const prevRange = getMonthRange(prevMonth);
  const next7Days = addDaysISO(today, 7);
  const next14Days = addDaysISO(today, 14);

  const { preferences: prefs } = await getCachedPreferences();

  const candidates: CandidateNotification[] = [];

  const rpcClient = supabase as unknown as {
    rpc: <T>(
      fn: string,
      args: Record<string, unknown>
    ) => Promise<{ data: T[] | null; error: { code?: string; message?: string } | null }>;
  };

  type TotalsRow = {
    total_income: number | string;
    total_expense: number | string;
    income_count: number;
    expense_count: number;
  };

  const [budgetSummary, currTotalsRpc, prevTotalsRpc, recurringRes, debtRes, savingsRes] =
    await Promise.all([
      prefs.notify_budget ? getMonthlyBudgets(currentMonth) : Promise.resolve(null),
      prefs.notify_budget
        ? rpcClient.rpc<TotalsRow>("get_period_totals", {
            p_start: currRange.start,
            p_end: currRange.end,
          })
        : Promise.resolve({ data: null, error: null }),
      prefs.notify_budget
        ? rpcClient.rpc<TotalsRow>("get_period_totals", {
            p_start: prevRange.start,
            p_end: prevRange.end,
          })
        : Promise.resolve({ data: null, error: null }),
      prefs.notify_recurring
        ? supabase
            .from("recurring_transactions")
            .select("id, title, amount, next_run_date")
            .eq("user_id", user.id)
            .eq("is_active", true)
            .lte("next_run_date", today)
        : Promise.resolve({ data: null, error: null }),
      prefs.notify_debt
        ? supabase
            .from("debt_progress")
            .select("id, type, person_name, title, remaining_amount, due_date, status")
            .eq("user_id", user.id)
            .neq("status", "paid")
            .not("due_date", "is", null)
            .lte("due_date", next7Days)
        : Promise.resolve({ data: null, error: null }),
      prefs.notify_savings
        ? supabase
            .from("savings_goal_progress")
            .select("id, name, target_amount, current_amount, remaining_amount, target_date")
            .eq("user_id", user.id)
            .eq("is_archived", false)
        : Promise.resolve({ data: null, error: null }),
    ]);

  if (budgetSummary && !budgetSummary.migrationMissing) {
    for (const b of budgetSummary.budgets) {
      const catName = b.category?.name ?? "Kategori";
      const pct = Math.round(b.percentage);
      if (b.status === "exceeded") {
        candidates.push({
          dedupe_key: `budget_exceeded:${b.id}:${b.period_month}`,
          kind: "budget_exceeded",
          title: `Anggaran ${catName} melewati batas`,
          message: `Pemakaian bulan ini mencapai ${pct}% (${formatIDR(b.spent_amount)} dari batas ${formatIDR(b.amount)}). Yuk, tinjau pengeluaran kategori ini.`,
          href: `/budgets?month=${b.period_month}`,
        });
      } else if (b.status === "warning") {
        candidates.push({
          dedupe_key: `budget_warning:${b.id}:${b.period_month}`,
          kind: "budget_warning",
          title: `Anggaran ${catName} hampir mencapai batas`,
          message: `Sudah terpakai ${pct}% (${formatIDR(b.spent_amount)} dari ${formatIDR(b.amount)}). Sisa anggaran tinggal ${formatIDR(b.remaining_amount)}.`,
          href: `/budgets?month=${b.period_month}`,
        });
      }
    }
  }

  if (prefs.notify_budget) {
    let currIncome = 0;
    let currExpense = 0;
    let prevExpense = 0;

    if (!currTotalsRpc.error && Array.isArray(currTotalsRpc.data) && currTotalsRpc.data[0]) {
      currIncome = toNumber(currTotalsRpc.data[0].total_income);
      currExpense = toNumber(currTotalsRpc.data[0].total_expense);
    } else if (currTotalsRpc.error) {
      const { data: currRows } = await supabase
        .from("transactions")
        .select("type, amount")
        .eq("user_id", user.id)
        .gte("transaction_date", currRange.start)
        .lte("transaction_date", currRange.end);
      for (const row of currRows ?? []) {
        const amount = toNumber(row.amount);
        if (row.type === "income") currIncome += amount;
        else currExpense += amount;
      }
    }

    if (!prevTotalsRpc.error && Array.isArray(prevTotalsRpc.data) && prevTotalsRpc.data[0]) {
      prevExpense = toNumber(prevTotalsRpc.data[0].total_expense);
    } else if (prevTotalsRpc.error) {
      const { data: prevRows } = await supabase
        .from("transactions")
        .select("amount")
        .eq("user_id", user.id)
        .eq("type", "expense")
        .gte("transaction_date", prevRange.start)
        .lte("transaction_date", prevRange.end);
      prevExpense = (prevRows ?? []).reduce((sum, row) => sum + toNumber(row.amount), 0);
    }

    const monthLabel = formatMonthLabel(currentMonth);

    if (currIncome > 0 && currExpense > currIncome) {
      const ratio = Math.round((currExpense / currIncome) * 100);
      candidates.push({
        dedupe_key: `overspend_deficit:${currentMonth}`,
        kind: "overspend_deficit",
        title: `Pengeluaran ${monthLabel} melebihi pemasukan`,
        message: `Total pengeluaranmu sudah ${formatIDR(currExpense)} (${ratio}% dari pemasukan ${formatIDR(currIncome)}). Yuk, cek pos belanja terbesar di Insight.`,
        href: `/insights?month=${currentMonth}`,
      });
    }

    if (prevExpense > 0 && currExpense > prevExpense) {
      const spikePercent = Math.round(((currExpense - prevExpense) / prevExpense) * 100);
      if (spikePercent >= 25) {
        const prevMonthLabel = formatMonthLabel(prevMonth);
        candidates.push({
          dedupe_key: `overspend_spike:${currentMonth}`,
          kind: "overspend_spike",
          title: `Pengeluaran naik ${spikePercent}% dibanding ${prevMonthLabel}`,
          message: `Total keluar di ${monthLabel} mencapai ${formatIDR(currExpense)}, lebih tinggi ${formatIDR(currExpense - prevExpense)} dari bulan lalu (${formatIDR(prevExpense)}). Rem pelan-pelan biar akhir bulan tetap aman, ya.`,
          href: `/insights?month=${currentMonth}`,
        });
      }
    }
  }

  if (recurringRes.data && !recurringRes.error) {
    for (const rule of recurringRes.data) {
      candidates.push({
        dedupe_key: `recurring_due:${rule.id}:${rule.next_run_date}`,
        kind: "recurring_due",
        title: `Jadwal rutin "${rule.title}" sudah jatuh tempo`,
        message: `Transaksi rutin sebesar ${formatIDR(toNumber(rule.amount))} terjadwal pada ${formatDateID(rule.next_run_date, prefs.date_format)}. Yuk, catat biar saldomu tetap akurat.`,
        href: "/recurring",
      });
    }
  }

  if (debtRes.data && !debtRes.error) {
    for (const debt of debtRes.data) {
      if (!debt.due_date) continue;
      const rem = toNumber(debt.remaining_amount);
      if (rem <= 0) continue;
      const label =
        debt.type === "debt" ? `Utang ke ${debt.person_name}` : `Piutang dari ${debt.person_name}`;
      if (debt.due_date < today) {
        candidates.push({
          dedupe_key: `debt_overdue:${debt.id}:${debt.due_date}`,
          kind: "debt_overdue",
          title: `Tagihan "${debt.title}" lewat jatuh tempo`,
          message: `${label} dengan sisa ${formatIDR(rem)} melewati jatuh tempo (${formatDateID(debt.due_date, prefs.date_format)}).`,
          href: "/debts",
        });
      } else {
        candidates.push({
          dedupe_key: `debt_due:${debt.id}:${debt.due_date}`,
          kind: "debt_due",
          title: `Jatuh tempo "${debt.title}" makin dekat`,
          message: `${label} sebesar ${formatIDR(rem)} jatuh tempo pada ${formatDateID(debt.due_date, prefs.date_format)}. Jangan lupa disiapkan, ya.`,
          href: "/debts",
        });
      }
    }
  }

  if (savingsRes.data && !savingsRes.error) {
    for (const goal of savingsRes.data) {
      const target = toNumber(goal.target_amount);
      const current = toNumber(goal.current_amount);
      const remaining = Math.max(0, toNumber(goal.remaining_amount));

      if (target > 0 && current >= target) {
        candidates.push({
          dedupe_key: `saving_goal_completed:${goal.id}`,
          kind: "saving_goal_completed",
          title: `Mantap! Target tabungan "${goal.name}" tercapai`,
          message: `Dana terkumpul sudah mencapai ${formatIDR(current)} dari target ${formatIDR(target)}.`,
          href: "/savings",
        });
      } else if (goal.target_date && goal.target_date <= next14Days && remaining > 0) {
        candidates.push({
          dedupe_key: `saving_goal_reminder:${goal.id}:${goal.target_date}`,
          kind: "saving_goal_reminder",
          title: `Pengingat target "${goal.name}"`,
          message: `Tenggat target pada ${formatDateID(goal.target_date, prefs.date_format)}, sisa kebutuhan tinggal ${formatIDR(remaining)}. Yuk, lanjut setor pelan-pelan.`,
          href: "/savings",
        });
      }
    }
  }

  let fallbackOverspendItems: NotificationRow[] = [];

  if (candidates.length > 0) {
    const { error: upsertError } = await supabase.from("notifications").upsert(
      candidates.map((c) => ({
        user_id: user.id,
        dedupe_key: c.dedupe_key,
        kind: c.kind,
        title: c.title,
        message: c.message,
        href: c.href,
      })),
      {
        onConflict: "user_id,dedupe_key",
        ignoreDuplicates: true,
      }
    );

    if (isMissingTableError(upsertError)) {
      const nowIso = new Date().toISOString();
      const ephemeralItems: NotificationRow[] = candidates.map((c, idx) => ({
        id: `preview-${idx}`,
        user_id: user.id,
        dedupe_key: c.dedupe_key,
        kind: c.kind,
        title: c.title,
        message: c.message,
        href: c.href,
        is_read: false,
        created_at: nowIso,
      }));
      return {
        items: ephemeralItems,
        unreadCount: ephemeralItems.length,
        totalCount: ephemeralItems.length,
        migrationMissing: true,
      };
    }

    // Graceful fallback if migration 0006 check constraint hasn't been applied yet
    if (upsertError && upsertError.code === "23514") {
      const legacyCandidates = candidates.filter(
        (c) => c.kind !== "overspend_deficit" && c.kind !== "overspend_spike"
      );
      const overspendCandidates = candidates.filter(
        (c) => c.kind === "overspend_deficit" || c.kind === "overspend_spike"
      );
      if (legacyCandidates.length > 0) {
        await supabase.from("notifications").upsert(
          legacyCandidates.map((c) => ({
            user_id: user.id,
            dedupe_key: c.dedupe_key,
            kind: c.kind,
            title: c.title,
            message: c.message,
            href: c.href,
          })),
          {
            onConflict: "user_id,dedupe_key",
            ignoreDuplicates: true,
          }
        );
      }
      const nowIso = new Date().toISOString();
      fallbackOverspendItems = overspendCandidates.map((c, idx) => ({
        id: `overspend-preview-${idx}`,
        user_id: user.id,
        dedupe_key: c.dedupe_key,
        kind: c.kind,
        title: c.title,
        message: c.message,
        href: c.href,
        is_read: false,
        created_at: nowIso,
      }));
    }
  }

  const { data: rows, error: listError } = await supabase
    .from("notifications")
    .select(NOTIFICATION_COLUMNS)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(60);

  if (isMissingTableError(listError)) {
    return { items: [], unreadCount: 0, totalCount: 0, migrationMissing: true };
  }
  if (listError) throw new Error(listError.message);

  const items = [...fallbackOverspendItems, ...((rows ?? []) as NotificationRow[])];
  const unreadCount = items.filter((n) => !n.is_read).length;

  return {
    items,
    unreadCount,
    totalCount: items.length,
    migrationMissing: false,
  };
}

export async function getNotificationsListOnly(): Promise<NotificationsSummary> {
  const user = await getCachedUser();
  if (!user) {
    return { items: [], unreadCount: 0, totalCount: 0, migrationMissing: false };
  }

  const supabase = await getServerSupabase();
  const { data: rows, error } = await supabase
    .from("notifications")
    .select(NOTIFICATION_COLUMNS)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(60);

  if (isMissingTableError(error)) {
    return { items: [], unreadCount: 0, totalCount: 0, migrationMissing: true };
  }
  if (error) throw new Error(error.message);

  const items = (rows ?? []) as NotificationRow[];
  const unreadCount = items.filter((n) => !n.is_read).length;

  return {
    items,
    unreadCount,
    totalCount: items.length,
    migrationMissing: false,
  };
}

export async function syncNotificationsSafe(): Promise<void> {
  try {
    await syncAndGetNotifications();
  } catch {
    // Non-blocking background sync; primary mutation already succeeded
  }
}

export async function getUnreadNotificationCount(): Promise<number> {
  const user = await getCachedUser();
  if (!user) return 0;

  const supabase = await getServerSupabase();
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("is_read", false);

  if (error) return 0;
  return count ?? 0;
}

export async function getNotificationBellData(limit = 5): Promise<{
  unreadCount: number;
  recentItems: NotificationRow[];
}> {
  const user = await getCachedUser();
  if (!user) return { unreadCount: 0, recentItems: [] };

  const supabase = await getServerSupabase();
  const [countRes, listRes] = await Promise.all([
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("is_read", false),
    supabase
      .from("notifications")
      .select(NOTIFICATION_COLUMNS)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(limit),
  ]);

  if (countRes.error || listRes.error) {
    return { unreadCount: 0, recentItems: [] };
  }

  return {
    unreadCount: countRes.count ?? 0,
    recentItems: (listRes.data ?? []) as NotificationRow[],
  };
}
