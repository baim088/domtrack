import type { RecurringFrequency } from "@/types/database.types";

export const FREQUENCY_LABELS: Record<RecurringFrequency, string> = {
  daily: "Harian",
  weekly: "Mingguan",
  monthly: "Bulanan",
  yearly: "Tahunan",
};

function parseISODate(iso: string): [number, number, number] {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return [y, m, d];
}

function formatISODate(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function daysInMonth(year: number, month1Based: number): number {
  return new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
}

export function advanceOccurrenceDate(
  dateISO: string,
  frequency: RecurringFrequency,
  anchorDay?: number
): string {
  const [y, m, d] = parseISODate(dateISO);
  const targetDay = anchorDay ?? d;

  if (frequency === "daily") {
    const dt = new Date(Date.UTC(y, m - 1, d + 1));
    return formatISODate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }

  if (frequency === "weekly") {
    const dt = new Date(Date.UTC(y, m - 1, d + 7));
    return formatISODate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }

  if (frequency === "monthly") {
    const totalMonths = y * 12 + (m - 1) + 1;
    const ny = Math.floor(totalMonths / 12);
    const nm = (totalMonths % 12) + 1;
    const nd = Math.min(targetDay, daysInMonth(ny, nm));
    return formatISODate(ny, nm, nd);
  }

  const ny = y + 1;
  const nd = Math.min(targetDay, daysInMonth(ny, m));
  return formatISODate(ny, m, nd);
}

export function getDueOccurrences(
  rule: {
    frequency: RecurringFrequency;
    start_date: string;
    end_date: string | null;
    next_run_date: string;
    is_active: boolean;
  },
  upToISO: string,
  maxBatch = 31
): string[] {
  if (!rule.is_active) return [];

  const upperBound = rule.end_date && rule.end_date < upToISO ? rule.end_date : upToISO;
  const [, , anchorDay] = parseISODate(rule.start_date);
  const dates: string[] = [];
  let cursor = rule.next_run_date;

  while (cursor <= upperBound && dates.length < maxBatch) {
    dates.push(cursor);
    cursor = advanceOccurrenceDate(cursor, rule.frequency, anchorDay);
  }

  return dates;
}

export function getScheduledDatesInMonth(
  rule: {
    frequency: RecurringFrequency;
    start_date: string;
    end_date: string | null;
    next_run_date: string;
    is_active: boolean;
  },
  yearMonth: string
): string[] {
  if (!rule.is_active) return [];

  const [y, m] = yearMonth.split("-").map(Number);
  const monthStart = formatISODate(y, m, 1);
  const monthEnd = formatISODate(y, m, daysInMonth(y, m));

  if (rule.start_date > monthEnd) return [];
  if (rule.end_date && rule.end_date < monthStart) return [];

  const [, , anchorDay] = parseISODate(rule.start_date);
  const upperBound = rule.end_date && rule.end_date < monthEnd ? rule.end_date : monthEnd;
  let cursor = rule.next_run_date;

  if (cursor > upperBound) return [];

  const dates: string[] = [];
  let safety = 0;
  while (cursor <= upperBound && safety < 400) {
    if (cursor >= monthStart) {
      dates.push(cursor);
    }
    cursor = advanceOccurrenceDate(cursor, rule.frequency, anchorDay);
    safety += 1;
  }

  return dates;
}

export function estimateMonthlyAmount(amount: number, frequency: RecurringFrequency): number {
  switch (frequency) {
    case "daily":
      return amount * 30;
    case "weekly":
      return amount * 4;
    case "monthly":
      return amount;
    case "yearly":
      return Math.round(amount / 12);
  }
}
