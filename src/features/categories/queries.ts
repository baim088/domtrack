import { getServerSupabase } from "@/lib/supabase/auth-cache";
import { toNumber } from "@/lib/utils";
import type { CategoryRow } from "@/types/database.types";

const CATEGORY_COLUMNS =
  "id, user_id, name, type, icon, color, is_archived, created_at, updated_at";

export interface CategoryWithUsage extends CategoryRow {
  usage_count: number;
}

/**
 * Lightweight category list for dropdowns/filters (does NOT scan transactions table).
 */
export async function getCategoryOptions(includeArchived = false): Promise<CategoryRow[]> {
  const supabase = await getServerSupabase();

  let query = supabase
    .from("categories")
    .select(CATEGORY_COLUMNS)
    .order("is_archived", { ascending: true })
    .order("type", { ascending: true })
    .order("name", { ascending: true });

  if (!includeArchived) {
    query = query.eq("is_archived", false);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  return (data ?? []) as CategoryRow[];
}

export async function getCategories(includeArchived = false): Promise<CategoryWithUsage[]> {
  const supabase = await getServerSupabase();

  let query = supabase
    .from("categories")
    .select(CATEGORY_COLUMNS)
    .order("is_archived", { ascending: true })
    .order("type", { ascending: true })
    .order("name", { ascending: true });

  if (!includeArchived) {
    query = query.eq("is_archived", false);
  }

  const [{ data: categories, error: catError }, rpcRes] = await Promise.all([
    query,
    (
      supabase as unknown as {
        rpc: (fn: string) => Promise<{
          data: Array<{ category_id: string; usage_count: number }> | null;
          error: { code?: string; message?: string } | null;
        }>;
      }
    ).rpc("get_category_usage_counts"),
  ]);

  if (catError) throw new Error(catError.message);

  const counts = new Map<string, number>();

  if (!rpcRes.error && Array.isArray(rpcRes.data)) {
    for (const row of rpcRes.data) {
      counts.set(row.category_id, toNumber(row.usage_count));
    }
  } else {
    // Graceful fallback when migration 0008 has not been applied yet
    const { data: txRows, error: txError } = await supabase
      .from("transactions")
      .select("category_id");
    if (txError) throw new Error(txError.message);
    for (const row of txRows ?? []) {
      counts.set(row.category_id, (counts.get(row.category_id) ?? 0) + 1);
    }
  }

  return ((categories ?? []) as CategoryRow[]).map((cat) => ({
    ...cat,
    usage_count: counts.get(cat.id) ?? 0,
  }));
}
