import { createClient } from "@/lib/supabase/server";
import { toNumber } from "@/lib/utils";
import type {
  CashflowPoint,
  CategoryBreakdownItem,
} from "@/components/charts/finance-charts";

export type ReportPeriod = "daily" | "weekly" | "monthly" | "yearly";

export interface ReportData {
  period: ReportPeriod;
  anchorDate: string;
  rangeLabel: string;
  startDate: string;
  endDate: string;
  totalIncome: number;
  totalExpense: number;
  netCashflow: number;
  transactionCount: number;
  series: CashflowPoint[];
  expenseByCategory: CategoryBreakdownItem[];
  incomeByCategory: CategoryBreakdownItem[];
}

function toISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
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

    const fmt = new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" });
    return {
      startDate: toISO(monday),
      endDate: toISO(sunday),
      rangeLabel: `${fmt.format(monday)} – ${fmt.format(sunday)}`,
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

  // Monthly (default): grouped into weeks of the month (Minggu 1..5)
  const year = validBase.getFullYear();
  const month = validBase.getMonth();
  const lastDay = new Date(year, month + 1, 0).getDate();
  const startDate = `${year}-${String(month + 1).padStart(2, "0")}-01`;
  const endDate = `${year}-${String(month + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  const buckets = [
    { key: "W1", label: "Tgl 1–7" },
    { key: "W2", label: "Tgl 8–14" },
    { key: "W3", label: "Tgl 15–21" },
    { key: "W4", label: `Tgl 22–${lastDay}` },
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
  const supabase = await createClient();
  const win = getPeriodWindow(period, anchorDate);

  const { data, error } = await supabase
    .from("transactions")
    .select("id, type, amount, transaction_date, category:categories(id, name, color)")
    .gte("transaction_date", win.startDate)
    .lte("transaction_date", win.endDate);

  if (error) throw new Error(error.message);

  const seriesMap = new Map<string, { label: string; income: number; expense: number }>();
  for (const b of win.buckets) {
    seriesMap.set(b.key, { label: b.label, income: 0, expense: 0 });
  }

  let totalIncome = 0;
  let totalExpense = 0;
  const expenseMap = new Map<string, { id: string; name: string; color: string; total: number; count: number }>();
  const incomeMap = new Map<string, { id: string; name: string; color: string; total: number; count: number }>();

  for (const row of data ?? []) {
    const amount = toNumber(row.amount);
    const key = getBucketKey(period, String(row.transaction_date));
    const bucket = seriesMap.get(key);
    const cat = row.category as unknown as { id: string; name: string; color: string } | null;
    const catId = cat?.id ?? "uncategorized";

    if (row.type === "income") {
      totalIncome += amount;
      if (bucket) bucket.income += amount;
      const prev = incomeMap.get(catId) ?? {
        id: catId,
        name: cat?.name ?? "Lainnya",
        color: cat?.color ?? "#2E9E5B",
        total: 0,
        count: 0,
      };
      prev.total += amount;
      prev.count += 1;
      incomeMap.set(catId, prev);
    } else {
      totalExpense += amount;
      if (bucket) bucket.expense += amount;
      const prev = expenseMap.get(catId) ?? {
        id: catId,
        name: cat?.name ?? "Lainnya",
        color: cat?.color ?? "#E5534B",
        total: 0,
        count: 0,
      };
      prev.total += amount;
      prev.count += 1;
      expenseMap.set(catId, prev);
    }
  }

  const toBreakdown = (
    map: Map<string, { id: string; name: string; color: string; total: number; count: number }>,
    denom: number
  ): CategoryBreakdownItem[] =>
    [...map.values()]
      .sort((a, b) => b.total - a.total)
      .map((item) => ({
        ...item,
        percentage: denom > 0 ? (item.total / denom) * 100 : 0,
      }));

  return {
    period,
    anchorDate,
    rangeLabel: win.rangeLabel,
    startDate: win.startDate,
    endDate: win.endDate,
    totalIncome,
    totalExpense,
    netCashflow: totalIncome - totalExpense,
    transactionCount: (data ?? []).length,
    series: [...seriesMap.values()],
    expenseByCategory: toBreakdown(expenseMap, totalExpense),
    incomeByCategory: toBreakdown(incomeMap, totalIncome),
  };
}
