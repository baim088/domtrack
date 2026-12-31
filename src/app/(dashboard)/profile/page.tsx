import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  getCachedProfile,
  getCachedUser,
  resolveDisplayName,
} from "@/lib/supabase/auth-cache";
import { ProfileManager } from "@/features/profile/components/profile-manager";

export const metadata: Metadata = {
  title: "Profil Pengguna",
};

export default async function ProfilePage() {
  const user = await getCachedUser();

  if (!user) {
    redirect("/login");
  }

  const profile = await getCachedProfile();
  const fullName = resolveDisplayName(user, profile);

  return (
    <ProfileManager
      fullName={fullName}
      email={user.email ?? ""}
      currency={profile?.currency ?? "IDR"}
      createdAt={profile?.created_at ?? user.created_at ?? new Date().toISOString()}
    />
  );
}
