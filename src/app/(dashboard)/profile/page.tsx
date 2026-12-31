import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  getCachedPreferences,
  getCachedProfile,
  getCachedUser,
  resolveDisplayName,
} from "@/lib/supabase/auth-cache";
import { ProfileManager } from "@/features/profile/components/profile-manager";
import { getProfileGamificationData } from "@/features/quests/queries";
import { ProfileGamificationCard } from "@/features/quests/components/profile-gamification-card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Profil Pengguna",
};

export default async function ProfilePage() {
  const user = await getCachedUser();

  if (!user) {
    redirect("/login");
  }

  const [profile, prefState] = await Promise.all([
    getCachedProfile(),
    getCachedPreferences(),
  ]);

  const gamification = prefState.preferences.gamification_enabled
    ? await getProfileGamificationData()
    : null;

  const fullName = resolveDisplayName(user, profile);

  return (
    <div className="space-y-6">
      <ProfileManager
        fullName={fullName}
        email={user.email ?? ""}
        currency={profile?.currency ?? "IDR"}
        createdAt={profile?.created_at ?? user.created_at ?? new Date().toISOString()}
        gamificationBadge={
          gamification
            ? {
                totalPoints: gamification.levelInfo.totalPoints,
                level: gamification.levelInfo.level,
                levelTitle: gamification.levelInfo.title,
              }
            : null
        }
      />
      {gamification ? <ProfileGamificationCard data={gamification} /> : null}
    </div>
  );
}
