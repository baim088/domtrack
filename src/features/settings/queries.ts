import { createClient } from "@/lib/supabase/server";
import type { DateFormatPreference, ThemePreference } from "@/types/database.types";

export interface UserPreferencesView {
  theme: ThemePreference;
  date_format: DateFormatPreference;
  currency: string;
  notify_budget: boolean;
  notify_recurring: boolean;
  notify_debt: boolean;
  notify_savings: boolean;
}

export interface BackupCounts {
  accounts: number;
  categories: number;
  transactions: number;
  transfers: number;
  budgets: number;
  savings_goals: number;
  recurring_transactions: number;
  debts: number;
  wishlists: number;
}

export interface SettingsPageData {
  fullName: string;
  email: string;
  createdAt: string;
  preferences: UserPreferencesView;
  counts: BackupCounts;
  migrationMissing: boolean;
}

export const DEFAULT_PREFERENCES: UserPreferencesView = {
  theme: "light",
  date_format: "dd MMM yyyy",
  currency: "IDR",
  notify_budget: true,
  notify_recurring: true,
  notify_debt: true,
  notify_savings: true,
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

export async function getUserPreferences(): Promise<{
  preferences: UserPreferencesView;
  migrationMissing: boolean;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { preferences: DEFAULT_PREFERENCES, migrationMissing: false };
  }

  const { data, error } = await supabase
    .from("user_preferences")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (isMissingTableError(error)) {
    return { preferences: DEFAULT_PREFERENCES, migrationMissing: true };
  }

  if (!data) {
    return { preferences: DEFAULT_PREFERENCES, migrationMissing: false };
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
    },
    migrationMissing: false,
  };
}

export async function getUserSettingsData(): Promise<SettingsPageData> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      fullName: "Pengguna",
      email: "",
      createdAt: new Date().toISOString(),
      preferences: DEFAULT_PREFERENCES,
      counts: {
        accounts: 0,
        categories: 0,
        transactions: 0,
        transfers: 0,
        budgets: 0,
        savings_goals: 0,
        recurring_transactions: 0,
        debts: 0,
        wishlists: 0,
      },
      migrationMissing: false,
    };
  }

  const [
    profileRes,
    prefState,
    accountsRes,
    categoriesRes,
    txRes,
    transfersRes,
    budgetsRes,
    goalsRes,
    recurringRes,
    debtsRes,
    wishlistRes,
  ] = await Promise.all([
    supabase.from("profiles").select("full_name, created_at").eq("id", user.id).maybeSingle(),
    getUserPreferences(),
    supabase.from("accounts").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("categories").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase
      .from("transactions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase.from("transfers").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("budgets").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase
      .from("savings_goals")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase
      .from("recurring_transactions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase.from("debts").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("wishlists").select("id", { count: "exact", head: true }).eq("user_id", user.id),
  ]);

  const fullName =
    profileRes.data?.full_name ||
    (typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : null) ||
    user.email?.split("@")[0] ||
    "Pengguna";

  return {
    fullName,
    email: user.email ?? "",
    createdAt: profileRes.data?.created_at ?? user.created_at ?? new Date().toISOString(),
    preferences: prefState.preferences,
    counts: {
      accounts: accountsRes.error ? 0 : (accountsRes.count ?? 0),
      categories: categoriesRes.error ? 0 : (categoriesRes.count ?? 0),
      transactions: txRes.error ? 0 : (txRes.count ?? 0),
      transfers: transfersRes.error ? 0 : (transfersRes.count ?? 0),
      budgets: budgetsRes.error ? 0 : (budgetsRes.count ?? 0),
      savings_goals: goalsRes.error ? 0 : (goalsRes.count ?? 0),
      recurring_transactions: recurringRes.error ? 0 : (recurringRes.count ?? 0),
      debts: debtsRes.error ? 0 : (debtsRes.count ?? 0),
      wishlists: wishlistRes.error ? 0 : (wishlistRes.count ?? 0),
    },
    migrationMissing: prefState.migrationMissing,
  };
}
