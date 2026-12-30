import type { Metadata } from "next";
import { getDashboardData } from "@/features/dashboard/queries";
import { DashboardView } from "@/features/dashboard/components/dashboard-view";
import { currentMonthISO } from "@/lib/format";

export const metadata: Metadata = {
  title: "Dashboard",
};

interface DashboardPageProps {
  searchParams: Promise<{ month?: string }>;
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const params = await searchParams;
  const month =
    params.month && /^\d{4}-\d{2}$/.test(params.month)
      ? params.month
      : currentMonthISO();

  const data = await getDashboardData(month);
  return <DashboardView data={data} />;
}
