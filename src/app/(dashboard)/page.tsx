import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getDashboardData } from "@/features/dashboard/queries";
import { DashboardView } from "@/features/dashboard/components/dashboard-view";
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

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const params = await searchParams;
  const month =
    params.month && /^\d{4}-\d{2}$/.test(params.month)
      ? params.month
      : currentMonthISO();

  const supabase = await createClient();
  const [
    data,
    {
      data: { user },
    },
  ] = await Promise.all([getDashboardData(month), supabase.auth.getUser()]);

  let displayName = "Teman";
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle();

    const fullName =
      profile?.full_name ||
      (typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : null) ||
      user.email?.split("@")[0] ||
      "Teman";
    displayName = getFirstName(fullName);
  }

  return <DashboardView data={data} userName={displayName} />;
}
