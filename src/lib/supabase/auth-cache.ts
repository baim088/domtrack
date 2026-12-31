import { cache } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import type { DateFormatPreference, ThemePreference } from "@/types/database.types";

export interface CachedProfile {
  full_name: string | null;
  currency: string;
  created_at: string | null;
}

export interface CachedUserPreferences {
  theme: ThemePreference;
  date_format: DateFormatPreference;
  currency: string;
  notify_budget: boolean;
  notify_recurring: boolean;
  notify_debt: boolean;
  notify_savings: boolean;
  gamification_enabled: boolean;
}

export const DEFAULT_CACHED_PREFERENCES: CachedUserPreferences = {
  theme: "light",
  date_format: "dd MMM yyyy",
  currency: "IDR",
  notify_budget: true,
  notify_recurring: true,
  notify_debt: true,
  notify_savings: true,
  gamification_enabled: true,
};

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("schema cache")
  );
}

function isMissingColumnError(
  error: { code?: string; message?: string } | null,
  columnName: string
): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    msg.includes(columnName.toLowerCase())
  );
}

/**
 * Per-request deduplicated Supabase client.
 * React.cache() scopes strictly to a single HTTP request, so user sessions never leak across requests.
 */
export const getServerSupabase = cache(async () => createClient());

/**
 * Per-request deduplicated auth lookup.
 * Eliminates duplicate auth.getUser() network roundtrips across layout, pages, and queries.
 */
export const getCachedUser = cache(async (): Promise<User | null> => {
  const supabase = await getServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ?? null;
});

/**
 * Per-request deduplicated user profile lookup.
 */
export const getCachedProfile = cache(async (): Promise<CachedProfile | null> => {
  const user = await getCachedUser();
  if (!user) return null;

  const supabase = await getServerSupabase();
  const { data } = await supabase
    .from("profiles")
    .select("full_name, currency, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (!data) return null;
  return {
    full_name: data.full_name ?? null,
    currency: data.currency ?? "IDR",
    created_at: data.created_at ?? null,
  };
});

/**
 * Per-request deduplicated user_preferences lookup.
 */
export const getCachedPreferences = cache(
  async (): Promise<{
    preferences: CachedUserPreferences;
    migrationMissing: boolean;
  }> => {
    const user = await getCachedUser();
    if (!user) {
      return { preferences: DEFAULT_CACHED_PREFERENCES, migrationMissing: false };
    }

    const supabase = await getServerSupabase();
    const { data, error } = await supabase
      .from("user_preferences")
      .select(
        "theme, date_format, currency, notify_budget, notify_recurring, notify_debt, notify_savings, gamification_enabled"
      )
      .eq("user_id", user.id)
      .maybeSingle();

    if (isMissingColumnError(error, "gamification_enabled")) {
      const legacyRes = await supabase
        .from("user_preferences")
        .select(
          "theme, date_format, currency, notify_budget, notify_recurring, notify_debt, notify_savings"
        )
        .eq("user_id", user.id)
        .maybeSingle();

      if (isMissingTableError(legacyRes.error)) {
        return { preferences: DEFAULT_CACHED_PREFERENCES, migrationMissing: true };
      }
      if (!legacyRes.data) {
        return { preferences: DEFAULT_CACHED_PREFERENCES, migrationMissing: false };
      }

      return {
        preferences: {
          theme: (legacyRes.data.theme as ThemePreference) ?? "light",
          date_format: (legacyRes.data.date_format as DateFormatPreference) ?? "dd MMM yyyy",
          currency: legacyRes.data.currency ?? "IDR",
          notify_budget: legacyRes.data.notify_budget ?? true,
          notify_recurring: legacyRes.data.notify_recurring ?? true,
          notify_debt: legacyRes.data.notify_debt ?? true,
          notify_savings: legacyRes.data.notify_savings ?? true,
          gamification_enabled: true,
        },
        migrationMissing: false,
      };
    }

    if (isMissingTableError(error)) {
      return { preferences: DEFAULT_CACHED_PREFERENCES, migrationMissing: true };
    }

    if (!data) {
      return { preferences: DEFAULT_CACHED_PREFERENCES, migrationMissing: false };
    }

    return {
      preferences: {
        theme: (data.theme as ThemePreference) ?? "light",
        date_format: (data.date_format as DateFormatPreference) ?? "dd MMM yyyy",
        currency: data.currency ?? "IDR",
        notify_budget: data.notify_budget ?? true,
        notify_recurring: data.notify_recurring ?? true,
        notify_debt: data.notify_debt ?? true,
        notify_savings: data.notify_savings ?? true,
        gamification_enabled: data.gamification_enabled ?? true,
      },
      migrationMissing: false,
    };
  }
);

export function resolveDisplayName(user: User, profile: CachedProfile | null): string {
  return (
    profile?.full_name ||
    (typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : null) ||
    user.email?.split("@")[0] ||
    "Pengguna"
  );
}
