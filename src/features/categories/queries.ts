import { createClient } from "@/lib/supabase/server";
import type { CategoryRow } from "@/types/database.types";

export interface CategoryWithUsage extends CategoryRow {
  usage_count: number;
}

export async function getCategories(includeArchived = false): Promise<CategoryWithUsage[]> {
  const supabase = await createClient();

  let query = supabase
    .from("categories")
    .select("*")
    .order("is_archived", { ascending: true })
    .order("type", { ascending: true })
    .order("name", { ascending: true });

  if (!includeArchived) {
    query = query.eq("is_archived", false);
  }

  const [{ data: categories, error: catError }, { data: txRows, error: txError }] = await Promise.all([
    query,
    supabase.from("transactions").select("category_id"),
  ]);

  if (catError) throw new Error(catError.message);
  if (txError) throw new Error(txError.message);

  const counts = new Map<string, number>();
  for (const row of txRows ?? []) {
    counts.set(row.category_id, (counts.get(row.category_id) ?? 0) + 1);
  }

  return (categories ?? []).map((cat) => ({
    ...cat,
    usage_count: counts.get(cat.id) ?? 0,
  }));
}
