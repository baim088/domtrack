import { redirect } from "next/navigation";
import {
  getCachedPreferences,
  getCachedProfile,
  getCachedUser,
  resolveDisplayName,
} from "@/lib/supabase/auth-cache";
import { isSupabaseConfigured } from "@/lib/utils";
import { getNotificationBellData } from "@/features/notifications/queries";
import { getCachedTopbarGamification } from "@/features/quests/queries";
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

  const user = await getCachedUser();

  if (!user) {
    redirect("/login");
  }

  const [profile, notificationBell, prefState, gamificationSummary] = await Promise.all([
    getCachedProfile(),
    getNotificationBellData(5),
    getCachedPreferences(),
    getCachedTopbarGamification(),
  ]);

  const userName = resolveDisplayName(user, profile);
  const gamificationBadge = prefState.preferences.gamification_enabled
    ? gamificationSummary
    : null;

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
        gamificationBadge={gamificationBadge}
      >
        {children}
      </AppShell>
    </DateFormatProvider>
  );
}
