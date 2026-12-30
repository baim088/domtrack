import type { Metadata } from "next";
import { getFinancialInsights } from "@/features/insights/queries";
import { InsightsView } from "@/features/insights/components/insights-view";

export const metadata: Metadata = {
  title: "Insight Finansial",
};

interface InsightsPageProps {
  searchParams: Promise<{ month?: string }>;
}

export default async function InsightsPage({ searchParams }: InsightsPageProps) {
  const { month } = await searchParams;
  const data = await getFinancialInsights(month);
  return <InsightsView data={data} />;
}
