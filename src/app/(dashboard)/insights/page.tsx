import * as React from "react";
import type { Metadata } from "next";
import { getFinancialInsights } from "@/features/insights/queries";
import { InsightsView } from "@/features/insights/components/insights-view";
import { PageSkeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Insight Finansial",
};

interface InsightsPageProps {
  searchParams: Promise<{ month?: string }>;
}

async function InsightsContent({ month }: { month?: string }) {
  const data = await getFinancialInsights(month);
  return <InsightsView data={data} />;
}

export default async function InsightsPage({ searchParams }: InsightsPageProps) {
  const { month } = await searchParams;
  return (
    <React.Suspense key={month ?? "current"} fallback={<PageSkeleton />}>
      <InsightsContent month={month} />
    </React.Suspense>
  );
}
