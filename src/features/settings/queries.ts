import {
  DEFAULT_CACHED_PREFERENCES,
  getCachedPreferences,
  getCachedProfile,
  getCachedUser,
  getServerSupabase,
  resolveDisplayName,
} from "@/lib/supabase/auth-cache";
import type { DateFormatPreference, ThemePreference } from "@/types/database.types";

export interface UserPreferencesView {
  theme: ThemePreference;
  date_format: DateFormatPreference;
  currency: string;
  notify_budget: boolean;
  notify_recurring: boolean;
  notify_debt: boolean;
  notify_savings: boolean;
  gamification_enabled: boolean;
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

export const DEFAULT_PREFERENCES: UserPreferencesView = DEFAULT_CACHED_PREFERENCES;

export async function getUserPreferences(): Promise<{
  preferences: UserPreferencesView;
  migrationMissing: boolean;
}> {
  return getCachedPreferences();
}

export async function getUserSettingsData(): Promise<SettingsPageData> {
  const user = await getCachedUser();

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

  const supabase = await getServerSupabase();
  const rpcClient = supabase as unknown as {
    rpc: (fn: string) => Promise<{
      data: Partial<BackupCounts> | null;
      error: { code?: string; message?: string } | null;
    }>;
  };

  const [profile, prefState, countsRpcRes] = await Promise.all([
    getCachedProfile(),
    getCachedPreferences(),
    rpcClient.rpc("get_user_record_counts"),
  ]);

  let counts: BackupCounts;
  if (!countsRpcRes.error && countsRpcRes.data) {
    const c = countsRpcRes.data;
    counts = {
      accounts: Number(c.accounts ?? 0),
      categories: Number(c.categories ?? 0),
      transactions: Number(c.transactions ?? 0),
      transfers: Number(c.transfers ?? 0),
      budgets: Number(c.budgets ?? 0),
      savings_goals: Number(c.savings_goals ?? 0),
      recurring_transactions: Number(c.recurring_transactions ?? 0),
      debts: Number(c.debts ?? 0),
      wishlists: Number(c.wishlists ?? 0),
    };
  } else {
    // Graceful fallback when migration 0008 RPC has not been applied yet
    const [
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
      supabase.from("accounts").select("id", { count: "exact", head: true }).eq("user_id", user.id),
      supabase
        .from("categories")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id),
      supabase
        .from("transactions")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id),
      supabase
        .from("transfers")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id),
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
      supabase
        .from("wishlists")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id),
    ]);

    counts = {
      accounts: accountsRes.error ? 0 : (accountsRes.count ?? 0),
      categories: categoriesRes.error ? 0 : (categoriesRes.count ?? 0),
      transactions: txRes.error ? 0 : (txRes.count ?? 0),
      transfers: transfersRes.error ? 0 : (transfersRes.count ?? 0),
      budgets: budgetsRes.error ? 0 : (budgetsRes.count ?? 0),
      savings_goals: goalsRes.error ? 0 : (goalsRes.count ?? 0),
      recurring_transactions: recurringRes.error ? 0 : (recurringRes.count ?? 0),
      debts: debtsRes.error ? 0 : (debtsRes.count ?? 0),
      wishlists: wishlistRes.error ? 0 : (wishlistRes.count ?? 0),
    };
  }

  const fullName = resolveDisplayName(user, profile);

  return {
    fullName,
    email: user.email ?? "",
    createdAt: profile?.created_at ?? user.created_at ?? new Date().toISOString(),
    preferences: prefState.preferences,
    counts,
    migrationMissing: prefState.migrationMissing,
  };
}
