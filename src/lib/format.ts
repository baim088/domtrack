import type { DateFormatPreference } from "@/types/database.types";

const MONTH_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

const MONTH_LONG_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

function formatGroupedDigitsID(absValue: number): string {
  const rounded = Math.round(absValue);
  return String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function formatNumberID(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  const sign = safe < 0 ? "-" : "";
  return `${sign}${formatGroupedDigitsID(Math.abs(safe))}`;
}

export function formatIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const sign = safe < 0 ? "-" : "";
  return `${sign}Rp ${formatGroupedDigitsID(Math.abs(safe))}`;
}

export function formatSignedIDR(amount: number, type: "income" | "expense"): string {
  const safe = Number.isFinite(amount) ? Math.abs(Math.round(amount)) : 0;
  const sign = type === "income" ? "+" : "-";
  return `${sign}Rp ${formatGroupedDigitsID(safe)}`;
}

export function formatCompactIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const sign = safe < 0 ? "-" : "";
  const abs = Math.abs(safe);

  if (abs >= 1_000_000_000) {
    const val = (abs / 1_000_000_000).toFixed(1).replace(/\.0$/, "").replace(".", ",");
    return `${sign}Rp${val} M`;
  }
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(1).replace(/\.0$/, "").replace(".", ",");
    return `${sign}Rp${val} jt`;
  }
  if (abs >= 1_000) {
    const val = (abs / 1_000).toFixed(1).replace(/\.0$/, "").replace(".", ",");
    return `${sign}Rp${val} rb`;
  }
  return `${sign}Rp${Math.round(abs)}`;
}

export function formatDateID(
  dateStr: string,
  format: DateFormatPreference = "dd MMM yyyy"
): string {
  const isoDay = dateStr.length >= 10 ? dateStr.slice(0, 10) : dateStr;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDay);

  let year: string;
  let month: string;
  let day: string;

  if (match) {
    [, year, month, day] = match;
  } else {
    const fallback = new Date(dateStr);
    if (Number.isNaN(fallback.getTime())) return dateStr;
    year = String(fallback.getFullYear());
    month = String(fallback.getMonth() + 1).padStart(2, "0");
    day = String(fallback.getDate()).padStart(2, "0");
  }

  if (format === "dd/MM/yyyy") {
    return `${day}/${month}/${year}`;
  }
  if (format === "yyyy-MM-dd") {
    return `${year}-${month}-${day}`;
  }

  const monthIdx = Number(month) - 1;
  const shortMonth = MONTH_SHORT_ID[monthIdx];
  if (!shortMonth) return `${day}/${month}/${year}`;
  return `${day} ${shortMonth} ${year}`;
}

export function formatMonthLabel(yearMonth: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(yearMonth);
  if (!match) return yearMonth;
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const longMonth = MONTH_LONG_ID[monthIdx];
  if (!longMonth) return yearMonth;
  return `${longMonth} ${year}`;
}

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

function getWibDateParts(now: Date = new Date()): {
  year: string;
  month: string;
  day: string;
} {
  const wib = new Date(now.getTime() + WIB_OFFSET_MS);
  return {
    year: String(wib.getUTCFullYear()),
    month: String(wib.getUTCMonth() + 1).padStart(2, "0"),
    day: String(wib.getUTCDate()).padStart(2, "0"),
  };
}

export function todayISO(): string {
  const { year, month, day } = getWibDateParts();
  return `${year}-${month}-${day}`;
}

export function currentMonthISO(): string {
  const { year, month } = getWibDateParts();
  return `${year}-${month}`;
}

export function getMonthRange(yearMonth: string): {
  start: string;
  end: string;
} {
  const [year, month] = yearMonth.split("-").map(Number);
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const end = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  return { start, end };
}

export function shiftMonthISO(yearMonth: string, offset: number): string {
  const [year, month] = yearMonth.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1 + offset, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function getElapsedDaysInMonth(yearMonth: string, futureFallback = 0): number {
  const [year, month] = yearMonth.split("-").map(Number);
  const totalDays = new Date(year, month, 0).getDate();
  const today = todayISO();
  const currentMonth = today.slice(0, 7);

  if (yearMonth === currentMonth) {
    return Math.max(1, Math.min(totalDays, Number(today.slice(8, 10))));
  }
  if (yearMonth > currentMonth) {
    return futureFallback;
  }
  return totalDays;
}
