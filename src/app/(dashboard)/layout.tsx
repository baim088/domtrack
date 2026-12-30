import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/utils";
import { getNotificationBellData } from "@/features/notifications/queries";
import { getUserPreferences } from "@/features/settings/queries";
import { AppShell } from "@/components/layout/app-shell";
import { SetupBanner } from "@/components/layout/setup-banner";
import { DateFormatProvider } from "@/components/preferences/date-format-provider";
import { ThemeSync } from "@/components/theme/theme-provider";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) {
    return <SetupBanner />;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, notificationBell, prefState] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    getNotificationBellData(5),
    getUserPreferences(),
  ]);

  const userName =
    profile?.full_name ||
    (typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : null) ||
    user.email?.split("@")[0] ||
    "Pengguna";

  return (
    <DateFormatProvider initialFormat={prefState.preferences.date_format}>
      {!prefState.migrationMissing ? (
        <ThemeSync serverTheme={prefState.preferences.theme} />
      ) : null}
      <AppShell
        userName={userName}
        userEmail={user.email ?? ""}
        unreadNotifications={notificationBell.unreadCount}
        recentNotifications={notificationBell.recentItems}
      >
        {children}
      </AppShell>
    </DateFormatProvider>
  );
}
