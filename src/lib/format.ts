import type { DateFormatPreference } from "@/types/database.types";

const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const compactIdrFormatter = new Intl.NumberFormat("id-ID", {
  notation: "compact",
  compactDisplay: "short",
  maximumFractionDigits: 1,
});

export function formatIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return idrFormatter.format(safe);
}

export function formatSignedIDR(amount: number, type: "income" | "expense"): string {
  const abs = Math.abs(Number.isFinite(amount) ? amount : 0);
  const sign = type === "income" ? "+" : "-";
  return `${sign}${idrFormatter.format(abs)}`;
}

export function formatCompactIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (Math.abs(safe) < 1000) return `Rp${safe}`;
  return `Rp${compactIdrFormatter.format(safe)}`;
}

export function formatDateID(
  dateStr: string,
  format: DateFormatPreference = "dd MMM yyyy"
): string {
  const isoDay = dateStr.length >= 10 ? dateStr.slice(0, 10) : dateStr;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDay);
  if (!match) {
    const fallback = new Date(dateStr);
    if (Number.isNaN(fallback.getTime())) return dateStr;
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(fallback);
  }

  const [, year, month, day] = match;
  if (format === "dd/MM/yyyy") {
    return `${day}/${month}/${year}`;
  }
  if (format === "yyyy-MM-dd") {
    return `${year}-${month}-${day}`;
  }

  const date = new Date(`${isoDay}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatMonthLabel(yearMonth: string): string {
  const [year, month] = yearMonth.split("-").map(Number);
  if (!year || !month) return yearMonth;
  const date = new Date(year, month - 1, 1);
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(date);
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function currentMonthISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function getMonthRange(yearMonth: string): { start: string; end: string } {
  const [year, month] = yearMonth.split("-").map(Number);
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const end = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  return { start, end };
}
