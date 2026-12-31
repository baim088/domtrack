import * as React from "react";
import type { Metadata } from "next";
import {
  getCachedProfile,
  getCachedUser,
  resolveDisplayName,
} from "@/lib/supabase/auth-cache";
import { getDashboardData } from "@/features/dashboard/queries";
import { DashboardView } from "@/features/dashboard/components/dashboard-view";
import { getDashboardGamificationPill } from "@/features/quests/queries";
import { PageSkeleton } from "@/components/ui/skeleton";
import { currentMonthISO } from "@/lib/format";

export const metadata: Metadata = {
  title: "Dashboard",
};

interface DashboardPageProps {
  searchParams: Promise<{ month?: string }>;
}

function getFirstName(fullName: string): string {
  const first = fullName.trim().split(/\s+/).filter(Boolean)[0];
  return first || "Teman";
}

async function DashboardContent({ month }: { month: string }) {
  const [data, user, profile, gamificationPill] = await Promise.all([
    getDashboardData(month),
    getCachedUser(),
    getCachedProfile(),
    getDashboardGamificationPill(month),
  ]);

  const displayName = user ? getFirstName(resolveDisplayName(user, profile)) : "Teman";

  return (
    <DashboardView data={data} userName={displayName} gamificationPill={gamificationPill} />
  );
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const params = await searchParams;
  const month =
    params.month && /^\d{4}-\d{2}$/.test(params.month)
      ? params.month
      : currentMonthISO();

  return (
    <React.Suspense key={month} fallback={<PageSkeleton />}>
      <DashboardContent month={month} />
    </React.Suspense>
  );
}
