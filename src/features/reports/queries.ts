import { getServerSupabase } from "@/lib/supabase/auth-cache";
import { toNumber } from "@/lib/utils";
import type {
  CashflowPoint,
  CategoryBreakdownItem,
} from "@/components/charts/finance-charts";

export type ReportPeriod = "daily" | "weekly" | "monthly" | "yearly";

export interface ReportTransactionItem {
  id: string;
  transaction_date: string;
  title: string;
  type: "income" | "expense";
  amount: number;
  category_name: string;
  account_name: string;
  note: string | null;
}

export interface ReportData {
  period: ReportPeriod;
  anchorDate: string;
  rangeLabel: string;
  startDate: string;
  endDate: string;
  totalIncome: number;
  totalExpense: number;
  incomeCount: number;
  expenseCount: number;
  netCashflow: number;
  transactionCount: number;
  previousRangeLabel: string;
  previousIncome: number;
  previousExpense: number;
  previousNetCashflow: number;
  previousTransactionCount: number;
  series: CashflowPoint[];
  expenseByCategory: CategoryBreakdownItem[];
  incomeByCategory: CategoryBreakdownItem[];
  transactions: ReportTransactionItem[];
}

function toISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function shiftAnchorDate(period: ReportPeriod, anchorDate: string, delta: number): string {
  const base = new Date(`${anchorDate}T00:00:00`);
  const valid = Number.isNaN(base.getTime()) ? new Date() : base;

  if (period === "daily") {
    const next = new Date(valid);
    next.setDate(valid.getDate() + delta);
    return toISO(next);
  }
  if (period === "weekly") {
    const next = new Date(valid);
    next.setDate(valid.getDate() + delta * 7);
    return toISO(next);
  }
  if (period === "yearly") {
    const targetYear = valid.getFullYear() + delta;
    const maxDay = new Date(targetYear, valid.getMonth() + 1, 0).getDate();
    return toISO(new Date(targetYear, valid.getMonth(), Math.min(valid.getDate(), maxDay)));
  }

  const totalMonths = valid.getFullYear() * 12 + valid.getMonth() + delta;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12;
  const maxDay = new Date(targetYear, targetMonth + 1, 0).getDate();
  return toISO(new Date(targetYear, targetMonth, Math.min(valid.getDate(), maxDay)));
}

function getPeriodWindow(period: ReportPeriod, anchorDate: string) {
  const base = new Date(`${anchorDate}T00:00:00`);
  const validBase = Number.isNaN(base.getTime()) ? new Date() : base;

  if (period === "daily") {
    const iso = toISO(validBase);
    return {
      startDate: iso,
      endDate: iso,
      rangeLabel: new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric",
      }).format(validBase),
      buckets: [{ key: iso, label: iso.slice(8, 10) }],
    };
  }

  if (period === "weekly") {
    const day = validBase.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(validBase);
    monday.setDate(validBase.getDate() + diffToMonday);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    const buckets: Array<{ key: string; label: string }> = [];
    for (let i = 0; i < 7; i++) {
      const cur = new Date(monday);
      cur.setDate(monday.getDate() + i);
      buckets.push({
        key: toISO(cur),
        label: new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "2-digit" }).format(cur),
      });
    }

    const fmt = new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    return {
      startDate: toISO(monday),
      endDate: toISO(sunday),
      rangeLabel: `${fmt.format(monday)} - ${fmt.format(sunday)}`,
      buckets,
    };
  }

  if (period === "yearly") {
    const year = validBase.getFullYear();
    const buckets: Array<{ key: string; label: string }> = [];
    for (let m = 0; m < 12; m++) {
      const d = new Date(year, m, 1);
      buckets.push({
        key: `${year}-${String(m + 1).padStart(2, "0")}`,
        label: new Intl.DateTimeFormat("id-ID", { month: "short" }).format(d),
      });
    }
    return {
      startDate: `${year}-01-01`,
      endDate: `${year}-12-31`,
      rangeLabel: `Tahun ${year}`,
      buckets,
    };
  }

  const year = validBase.getFullYear();
  const month = validBase.getMonth();
  const lastDay = new Date(year, month + 1, 0).getDate();
  const startDate = `${year}-${String(month + 1).padStart(2, "0")}-01`;
  const endDate = `${year}-${String(month + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  const buckets = [
    { key: "W1", label: "Tgl 1-7" },
    { key: "W2", label: "Tgl 8-14" },
    { key: "W3", label: "Tgl 15-21" },
    { key: "W4", label: `Tgl 22-${lastDay}` },
  ];

  return {
    startDate,
    endDate,
    rangeLabel: new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(
      new Date(year, month, 1)
    ),
    buckets,
  };
}

function getBucketKey(period: ReportPeriod, dateStr: string): string {
  if (period === "daily" || period === "weekly") return dateStr;
  if (period === "yearly") return dateStr.slice(0, 7);
  const day = Number(dateStr.slice(8, 10));
  if (day <= 7) return "W1";
  if (day <= 14) return "W2";
  if (day <= 21) return "W3";
  return "W4";
}

export async function getFinancialReport(
  period: ReportPeriod,
  anchorDate: string
): Promise<ReportData> {
  const supabase = await getServerSupabase();
  const rpcClient = supabase as unknown as {
    rpc: <T>(
      fn: string,
      args: Record<string, unknown>
    ) => Promise<{ data: T[] | null; error: { code?: string; message?: string } | null }>;
  };
  const win = getPeriodWindow(period, anchorDate);
  const prevAnchor = shiftAnchorDate(period, anchorDate, -1);
  const prevWin = getPeriodWindow(period, prevAnchor);

  const [{ data, error }, prevRpcRes] = await Promise.all([
    supabase
      .from("transactions")
      .select(
        "id, type, amount, transaction_date, title, note, account:accounts(name), category:categories(id, name, icon, color)"
      )
      .gte("transaction_date", win.startDate)
      .lte("transaction_date", win.endDate)
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false }),
    rpcClient.rpc<{
      total_income: number | string;
      total_expense: number | string;
      income_count: number;
      expense_count: number;
    }>("get_period_totals", {
      p_start: prevWin.startDate,
      p_end: prevWin.endDate,
    }),
  ]);

  if (error) throw new Error(error.message);

  let previousIncome = 0;
  let previousExpense = 0;
  let previousTransactionCount = 0;

  if (!prevRpcRes.error && Array.isArray(prevRpcRes.data) && prevRpcRes.data.length > 0) {
    const row = prevRpcRes.data[0];
    previousIncome = toNumber(row.total_income);
    previousExpense = toNumber(row.total_expense);
    previousTransactionCount = toNumber(row.income_count) + toNumber(row.expense_count);
  } else if (prevRpcRes.error) {
    // Graceful fallback when migration 0008 has not been applied yet
    const { data: prevData, error: prevError } = await supabase
      .from("transactions")
      .select("type, amount")
      .gte("transaction_date", prevWin.startDate)
      .lte("transaction_date", prevWin.endDate);
    if (prevError) throw new Error(prevError.message);
    for (const row of prevData ?? []) {
      const amount = toNumber(row.amount);
      if (row.type === "income") previousIncome += amount;
      else previousExpense += amount;
    }
    previousTransactionCount = (prevData ?? []).length;
  }

  const seriesMap = new Map<string, { label: string; income: number; expense: number }>();
  for (const b of win.buckets) {
    seriesMap.set(b.key, { label: b.label, income: 0, expense: 0 });
  }

  let totalIncome = 0;
  let totalExpense = 0;
  let incomeCount = 0;
  let expenseCount = 0;
  const expenseMap = new Map<
    string,
    { id: string; name: string; icon: string; color: string; total: number; count: number }
  >();
  const incomeMap = new Map<
    string,
    { id: string; name: string; icon: string; color: string; total: number; count: number }
  >();

  for (const row of data ?? []) {
    const amount = toNumber(row.amount);
    const key = getBucketKey(period, String(row.transaction_date));
    const bucket = seriesMap.get(key);
    const cat = row.category as unknown as {
      id: string;
      name: string;
      icon: string;
      color: string;
    } | null;
    const catId = cat?.id ?? "uncategorized";

    if (row.type === "income") {
      totalIncome += amount;
      incomeCount += 1;
      if (bucket) bucket.income += amount;
      const prev = incomeMap.get(catId) ?? {
        id: catId,
        name: cat?.name ?? "Lainnya",
        icon: cat?.icon ?? "tag",
        color: cat?.color ?? "#8CD1B3",
        total: 0,
        count: 0,
      };
      prev.total += amount;
      prev.count += 1;
      incomeMap.set(catId, prev);
    } else {
      totalExpense += amount;
      expenseCount += 1;
      if (bucket) bucket.expense += amount;
      const prev = expenseMap.get(catId) ?? {
        id: catId,
        name: cat?.name ?? "Lainnya",
        icon: cat?.icon ?? "tag",
        color: cat?.color ?? "#F29A82",
        total: 0,
        count: 0,
      };
      prev.total += amount;
      prev.count += 1;
      expenseMap.set(catId, prev);
    }
  }

  const toBreakdown = (
    map: Map<
      string,
      { id: string; name: string; icon: string; color: string; total: number; count: number }
    >,
    denom: number
  ): CategoryBreakdownItem[] =>
    [...map.values()]
      .sort((a, b) => b.total - a.total)
      .map((item) => ({
        ...item,
        percentage: denom > 0 ? (item.total / denom) * 100 : 0,
      }));

  const transactions: ReportTransactionItem[] = (data ?? []).map((row) => {
    const cat = row.category as unknown as { name: string } | null;
    const acc = row.account as unknown as { name: string } | null;
    return {
      id: row.id,
      transaction_date: String(row.transaction_date).slice(0, 10),
      title: row.title,
      type: row.type as "income" | "expense",
      amount: toNumber(row.amount),
      category_name: cat?.name ?? "Lainnya",
      account_name: acc?.name ?? "Dompet",
      note: row.note ?? null,
    };
  });

  return {
    period,
    anchorDate,
    rangeLabel: win.rangeLabel,
    startDate: win.startDate,
    endDate: win.endDate,
    totalIncome,
    totalExpense,
    incomeCount,
    expenseCount,
    netCashflow: totalIncome - totalExpense,
    transactionCount: (data ?? []).length,
    previousRangeLabel: prevWin.rangeLabel,
    previousIncome,
    previousExpense,
    previousNetCashflow: previousIncome - previousExpense,
    previousTransactionCount,
    series: [...seriesMap.values()],
    expenseByCategory: toBreakdown(expenseMap, totalExpense),
    incomeByCategory: toBreakdown(incomeMap, totalIncome),
    transactions,
  };
}
