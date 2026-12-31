import * as React from "react";
import type { Metadata } from "next";
import {
  getFinancialReport,
  type ReportPeriod,
} from "@/features/reports/queries";
import { ReportsView } from "@/features/reports/components/reports-view";
import { PageSkeleton } from "@/components/ui/skeleton";
import { todayISO } from "@/lib/format";

export const metadata: Metadata = {
  title: "Laporan Keuangan",
};

interface ReportsPageProps {
  searchParams: Promise<{ period?: string; date?: string }>;
}

const VALID_PERIODS: ReportPeriod[] = ["daily", "weekly", "monthly", "yearly"];

async function ReportsContent({
  period,
  anchorDate,
}: {
  period: ReportPeriod;
  anchorDate: string;
}) {
  const report = await getFinancialReport(period, anchorDate);
  return <ReportsView report={report} />;
}

export default async function ReportsPage({ searchParams }: ReportsPageProps) {
  const params = await searchParams;
  const period: ReportPeriod = VALID_PERIODS.includes(params.period as ReportPeriod)
    ? (params.period as ReportPeriod)
    : "monthly";

  const anchorDate =
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : todayISO();

  return (
    <React.Suspense key={`${period}-${anchorDate}`} fallback={<PageSkeleton />}>
      <ReportsContent period={period} anchorDate={anchorDate} />
    </React.Suspense>
  );
}
