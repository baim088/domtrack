import type { Metadata } from "next";
import { getCalendarMonthData } from "@/features/calendar/queries";
import { CalendarView } from "@/features/calendar/components/calendar-view";
import { currentMonthISO } from "@/lib/format";

export const metadata: Metadata = {
  title: "Kalender Keuangan",
};

interface CalendarPageProps {
  searchParams: Promise<{ month?: string }>;
}

export default async function CalendarPage({ searchParams }: CalendarPageProps) {
  const params = await searchParams;
  const month =
    params.month && /^\d{4}-\d{2}$/.test(params.month) ? params.month : currentMonthISO();

  const data = await getCalendarMonthData(month);
  return <CalendarView data={data} />;
}
