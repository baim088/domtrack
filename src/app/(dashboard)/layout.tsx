import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/utils";
import { getUnreadNotificationCount } from "@/features/notifications/queries";
import { getUserPreferences } from "@/features/settings/queries";
import { AppShell } from "@/components/layout/app-shell";
import { SetupBanner } from "@/components/layout/setup-banner";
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

  const [{ data: profile }, unreadNotifications, prefState] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    getUnreadNotificationCount(),
    getUserPreferences(),
  ]);

  const userName =
    profile?.full_name ||
    (typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : null) ||
    user.email?.split("@")[0] ||
    "Pengguna";

  return (
    <>
      {!prefState.migrationMissing ? (
        <ThemeSync serverTheme={prefState.preferences.theme} />
      ) : null}
      <AppShell
        userName={userName}
        userEmail={user.email ?? ""}
        unreadNotifications={unreadNotifications}
      >
        {children}
      </AppShell>
    </>
  );
}
