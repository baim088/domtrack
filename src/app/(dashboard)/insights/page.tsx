import * as React from "react";
import type { Metadata } from "next";
import { getCachedPreferences } from "@/lib/supabase/auth-cache";
import { getFinancialInsights } from "@/features/insights/queries";
import { InsightsView } from "@/features/insights/components/insights-view";
import { buildMonthlyQuestsData, fetchQuestMonthExtras } from "@/features/quests/queries";
import { PageSkeleton } from "@/components/ui/skeleton";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Insight Finansial",
};

interface InsightsPageProps {
  searchParams: Promise<{ month?: string }>;
}

async function InsightsContent({ month }: { month?: string }) {
  // Already deduplicated by DashboardLayout via React.cache(), so this resolves with zero extra DB cost
  const { preferences } = await getCachedPreferences();

  const [data, questExtras] = await Promise.all([
    getFinancialInsights(month),
    preferences.gamification_enabled ? fetchQuestMonthExtras(month) : Promise.resolve(null),
  ]);

  let quests = null;
  if (questExtras) {
    const expenseByCategory = new Map<string, number>();
    for (const cat of data.categoryMovers) {
      if (cat.currentTotal > 0) {
        expenseByCategory.set(cat.id, cat.currentTotal);
      }
    }
    quests = buildMonthlyQuestsData(data.month, questExtras, {
      txCount: data.txCount,
      noSpendDays: data.habits.noSpendDays,
      expenseByCategory,
    });
  }

  return <InsightsView data={data} quests={quests} />;
}

export default async function InsightsPage({ searchParams }: InsightsPageProps) {
  const { month } = await searchParams;
  return (
    <React.Suspense key={month ?? "current"} fallback={<PageSkeleton />}>
      <InsightsContent month={month} />
    </React.Suspense>
  );
}
