import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProfileManager } from "@/features/profile/components/profile-manager";

export const metadata: Metadata = {
  title: "Profil Pengguna",
};

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, currency, created_at")
    .eq("id", user.id)
    .maybeSingle();

  const fullName =
    profile?.full_name ||
    (typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : null) ||
    user.email?.split("@")[0] ||
    "Pengguna";

  return (
    <ProfileManager
      fullName={fullName}
      email={user.email ?? ""}
      currency={profile?.currency ?? "IDR"}
      createdAt={profile?.created_at ?? user.created_at ?? new Date().toISOString()}
    />
  );
}
