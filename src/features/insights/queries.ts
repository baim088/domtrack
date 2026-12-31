import { getServerSupabase } from "@/lib/supabase/auth-cache";
import {
  currentMonthISO,
  formatIDR,
  formatMonthLabel,
  getMonthRange,
  todayISO,
} from "@/lib/format";
import { toNumber } from "@/lib/utils";

export interface CategoryInsightMover {
  id: string;
  name: string;
  icon: string;
  color: string;
  currentTotal: number;
  prevTotal: number;
  deltaAmount: number;
  deltaPercent: number | null;
  sharePercent: number;
  count: number;
}

export interface InsightHighlight {
  id: string;
  tone: "positive" | "warning" | "info" | "neutral";
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}

export interface TransactionHabits {
  busiestWeekday: {
    dayName: string;
    count: number;
    total: number;
  } | null;
  largestExpense: {
    id: string;
    title: string;
    amount: number;
    transaction_date: string;
    categoryName: string;
  } | null;
  elapsedDays: number;
  spendDays: number;
  noSpendDays: number;
  weekdayExpense: number;
  weekendExpense: number;
}

export interface FinancialInsightsData {
  month: string;
  prevMonth: string;
  monthLabel: string;
  prevMonthLabel: string;
  income: number;
  expense: number;
  netCashflow: number;
  prevIncome: number;
  prevExpense: number;
  txCount: number;
  incomeCount: number;
  expenseCount: number;
  expenseToIncomeRatio: number | null;
  expenseChangePercent: number | null;
  dailyAverageExpense: number;
  topCategory: CategoryInsightMover | null;
  categoryMovers: CategoryInsightMover[];
  habits: TransactionHabits;
  highlights: InsightHighlight[];
}

const WEEKDAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;

function previousMonthISO(yearMonth: string): string {
  const [y, m] = yearMonth.split("-").map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function getElapsedDaysInMonth(yearMonth: string): number {
  const [y, m] = yearMonth.split("-").map(Number);
  const totalDays = new Date(y, m, 0).getDate();
  const today = todayISO();
  const currentMonth = today.slice(0, 7);

  if (yearMonth === currentMonth) {
    return Math.max(1, Math.min(totalDays, Number(today.slice(8, 10))));
  }
  if (yearMonth > currentMonth) {
    return 1;
  }
  return totalDays;
}

export async function getFinancialInsights(monthInput?: string): Promise<FinancialInsightsData> {
  const month = monthInput && /^\d{4}-\d{2}$/.test(monthInput) ? monthInput : currentMonthISO();
  const prevMonth = previousMonthISO(month);
  const { start, end } = getMonthRange(month);
  const prevRange = getMonthRange(prevMonth);

  const supabase = await getServerSupabase();
  const [currRes, prevRes] = await Promise.all([
    supabase
      .from("transactions")
      .select(
        "id, title, type, amount, transaction_date, category_id, category:categories(id, name, icon, color)"
      )
      .gte("transaction_date", start)
      .lte("transaction_date", end)
      .order("transaction_date", { ascending: false }),
    supabase
      .from("transactions")
      .select("type, amount, category_id, category:categories(id, name, icon, color)")
      .gte("transaction_date", prevRange.start)
      .lte("transaction_date", prevRange.end),
  ]);

  if (currRes.error) throw new Error(currRes.error.message);
  if (prevRes.error) throw new Error(prevRes.error.message);

  let income = 0;
  let expense = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  const currCatMap = new Map<
    string,
    { id: string; name: string; icon: string; color: string; total: number; count: number }
  >();
  const prevCatMap = new Map<
    string,
    { id: string; name: string; icon: string; color: string; total: number }
  >();

  const weekdayStats = Array.from({ length: 7 }, (_, i) => ({
    dayName: WEEKDAY_NAMES[i],
    count: 0,
    total: 0,
  }));
  const spendDateSet = new Set<string>();
  let weekdayExpense = 0;
  let weekendExpense = 0;
  let largestExpense: TransactionHabits["largestExpense"] = null;

  for (const row of currRes.data ?? []) {
    const amount = toNumber(row.amount);
    const cat = Array.isArray(row.category) ? row.category[0] : row.category;

    if (row.type === "income") {
      income += amount;
      incomeCount += 1;
    } else {
      expense += amount;
      expenseCount += 1;
      spendDateSet.add(row.transaction_date);

      const d = new Date(`${row.transaction_date}T00:00:00`);
      const dow = d.getDay();
      weekdayStats[dow].count += 1;
      weekdayStats[dow].total += amount;

      if (dow === 0 || dow === 6) {
        weekendExpense += amount;
      } else {
        weekdayExpense += amount;
      }

      if (!largestExpense || amount > largestExpense.amount) {
        largestExpense = {
          id: row.id,
          title: row.title,
          amount,
          transaction_date: row.transaction_date,
          categoryName: cat?.name ?? "Kategori",
        };
      }

      const catId = cat?.id ?? row.category_id;
      const existing = currCatMap.get(catId);
      if (existing) {
        existing.total += amount;
        existing.count += 1;
      } else {
        currCatMap.set(catId, {
          id: catId,
          name: cat?.name ?? "Lainnya",
          icon: cat?.icon ?? "tag",
          color: cat?.color ?? "#F29A82",
          total: amount,
          count: 1,
        });
      }
    }
  }

  let prevIncome = 0;
  let prevExpense = 0;
  for (const row of prevRes.data ?? []) {
    const amount = toNumber(row.amount);
    if (row.type === "income") {
      prevIncome += amount;
    } else {
      prevExpense += amount;
      const cat = Array.isArray(row.category) ? row.category[0] : row.category;
      const catId = cat?.id ?? row.category_id;
      const existing = prevCatMap.get(catId);
      if (existing) {
        existing.total += amount;
      } else {
        prevCatMap.set(catId, {
          id: catId,
          name: cat?.name ?? "Lainnya",
          icon: cat?.icon ?? "tag",
          color: cat?.color ?? "#F29A82",
          total: amount,
        });
      }
    }
  }

  const allCategoryIds = new Set([...currCatMap.keys(), ...prevCatMap.keys()]);
  const categoryMovers: CategoryInsightMover[] = [];

  for (const catId of allCategoryIds) {
    const curr = currCatMap.get(catId);
    const prev = prevCatMap.get(catId);
    const currentTotal = curr?.total ?? 0;
    const prevTotal = prev?.total ?? 0;
    const deltaAmount = currentTotal - prevTotal;
    const deltaPercent =
      prevTotal > 0 ? Math.round(((currentTotal - prevTotal) / prevTotal) * 100) : null;

    categoryMovers.push({
      id: catId,
      name: curr?.name ?? prev?.name ?? "Kategori",
      icon: curr?.icon ?? prev?.icon ?? "tag",
      color: curr?.color ?? prev?.color ?? "#F29A82",
      currentTotal,
      prevTotal,
      deltaAmount,
      deltaPercent,
      sharePercent: expense > 0 ? (currentTotal / expense) * 100 : 0,
      count: curr?.count ?? 0,
    });
  }

  const sortedByCurrent = [...categoryMovers]
    .filter((c) => c.currentTotal > 0)
    .sort((a, b) => b.currentTotal - a.currentTotal);

  const topCategory = sortedByCurrent[0] ?? null;

  const sortedMovers = [...categoryMovers]
    .filter((c) => c.currentTotal > 0 || c.prevTotal > 0)
    .sort((a, b) => Math.abs(b.deltaAmount) - Math.abs(a.deltaAmount));

  const elapsedDays = getElapsedDaysInMonth(month);
  const spendDays = spendDateSet.size;
  const noSpendDays = Math.max(0, elapsedDays - spendDays);
  const dailyAverageExpense = expense > 0 ? Math.round(expense / elapsedDays) : 0;

  const busiestWeekdayRaw = [...weekdayStats]
    .filter((w) => w.count > 0)
    .sort((a, b) => b.count - a.count || b.total - a.total)[0];

  const expenseToIncomeRatio = income > 0 ? Math.round((expense / income) * 100) : null;
  const expenseChangePercent =
    prevExpense > 0 ? Math.round(((expense - prevExpense) / prevExpense) * 100) : null;

  const monthLabel = formatMonthLabel(month);
  const prevMonthLabel = formatMonthLabel(prevMonth);
  const highlights: InsightHighlight[] = [];

  if (topCategory) {
    highlights.push({
      id: "top-category",
      tone: topCategory.sharePercent >= 45 ? "warning" : "info",
      title: `Pengeluaran terbesar ada di ${topCategory.name}`,
      description: `Sebesar ${formatIDR(topCategory.currentTotal)} (${Math.round(topCategory.sharePercent)}% dari total pengeluaranmu) lewat ${topCategory.count} transaksi di ${monthLabel}.`,
      actionLabel: "Atur Anggaran",
      actionHref: `/budgets?month=${month}`,
    });
  }

  if (expenseChangePercent !== null && expense > 0) {
    if (expenseChangePercent > 10) {
      highlights.push({
        id: "mom-increase",
        tone: "warning",
        title: `Pengeluaran naik ${expenseChangePercent}% dibanding ${prevMonthLabel}`,
        description: `Total keluar bulan ini ${formatIDR(expense)}, lebih tinggi ${formatIDR(expense - prevExpense)} dari bulan lalu (${formatIDR(prevExpense)}). Yuk, cek pos yang bisa direm sedikit.`,
        actionLabel: "Lihat Laporan",
        actionHref: `/reports?period=monthly&month=${month}`,
      });
    } else if (expenseChangePercent < -5) {
      highlights.push({
        id: "mom-decrease",
        tone: "positive",
        title: `Mantap! Pengeluaran turun ${Math.abs(expenseChangePercent)}% dari ${prevMonthLabel}`,
        description: `Kamu berhasil menghemat ${formatIDR(prevExpense - expense)} dibanding bulan lalu. Selisihnya bisa banget disisihkan ke target tabunganmu.`,
        actionLabel: "Buka Tabungan",
        actionHref: "/savings",
      });
    } else {
      highlights.push({
        id: "mom-stable",
        tone: "info",
        title: `Pengeluaran cukup stabil dibanding ${prevMonthLabel}`,
        description: `Total keluar ${formatIDR(expense)} vs ${formatIDR(prevExpense)} di bulan lalu (${expenseChangePercent >= 0 ? "+" : ""}${expenseChangePercent}%). Ritme belanjamu terjaga rapi.`,
      });
    }
  }

  if (expenseToIncomeRatio !== null) {
    if (expenseToIncomeRatio > 100) {
      highlights.push({
        id: "ratio-over",
        tone: "warning",
        title: `Pengeluaran mencapai ${expenseToIncomeRatio}% dari pemasukan`,
        description: `Bulan ini pengeluaran lebih besar ${formatIDR(expense - income)} dari pemasukan. Coba tinjau transaksi terbesar atau sesuaikan anggaran bulan depan, ya.`,
        actionLabel: "Cek Transaksi",
        actionHref: `/transactions?month=${month}`,
      });
    } else if (expenseToIncomeRatio <= 70) {
      highlights.push({
        id: "ratio-healthy",
        tone: "positive",
        title: `Rasio pengeluaran sehat di ${expenseToIncomeRatio}%`,
        description: `Masih ada surplus ${formatIDR(income - expense)} di ${monthLabel}. Waktu yang pas buat isi tabungan atau dana daruratmu!`,
        actionLabel: "Isi Tabungan",
        actionHref: "/savings",
      });
    } else {
      highlights.push({
        id: "ratio-watch",
        tone: "info",
        title: `Rasio pengeluaran berada di ${expenseToIncomeRatio}%`,
        description: `Sisa ruang dari pemasukan bulan ini tinggal ${formatIDR(income - expense)}. Jaga ritme belanja biar akhir bulan tetap tenang.`,
      });
    }
  }

  const biggestSpike = sortedMovers.find(
    (m) => m.prevTotal > 0 && m.deltaAmount > 0 && (m.deltaPercent ?? 0) >= 20
  );
  if (biggestSpike) {
    highlights.push({
      id: "category-spike",
      tone: "warning",
      title: `Kategori ${biggestSpike.name} melonjak +${biggestSpike.deltaPercent}%`,
      description: `Naik dari ${formatIDR(biggestSpike.prevTotal)} di ${prevMonthLabel} menjadi ${formatIDR(biggestSpike.currentTotal)} bulan ini (+${formatIDR(biggestSpike.deltaAmount)}).`,
      actionLabel: "Lihat Transaksi",
      actionHref: `/transactions?month=${month}&type=expense`,
    });
  }

  if (expense > 0 && noSpendDays >= 3) {
    highlights.push({
      id: "no-spend-days",
      tone: "positive",
      title: `Ada ${noSpendDays} hari tanpa pengeluaran`,
      description: `Dari ${elapsedDays} hari yang berjalan di ${monthLabel}, kamu tercatat tidak mengeluarkan uang sama sekali di ${noSpendDays} hari. Kebiasaan yang oke banget!`,
    });
  }

  return {
    month,
    prevMonth,
    monthLabel,
    prevMonthLabel,
    income,
    expense,
    netCashflow: income - expense,
    prevIncome,
    prevExpense,
    txCount: incomeCount + expenseCount,
    incomeCount,
    expenseCount,
    expenseToIncomeRatio,
    expenseChangePercent,
    dailyAverageExpense,
    topCategory,
    categoryMovers: sortedMovers.slice(0, 6),
    habits: {
      busiestWeekday: busiestWeekdayRaw ?? null,
      largestExpense,
      elapsedDays,
      spendDays,
      noSpendDays,
      weekdayExpense,
      weekendExpense,
    },
    highlights,
  };
}
