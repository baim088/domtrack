import { getServerSupabase } from "@/lib/supabase/auth-cache";
import { toNumber } from "@/lib/utils";
import type { WishlistRow } from "@/types/database.types";

export interface WishlistItemWithGoal extends WishlistRow {
  linked_goal: {
    id: string;
    name: string;
    current_amount: number;
    target_amount: number;
    color: string;
    percentage: number;
  } | null;
}

export interface WishlistSummary {
  items: WishlistItemWithGoal[];
  savingsGoals: Array<{
    id: string;
    name: string;
    current_amount: number;
    target_amount: number;
    color: string;
  }>;
  totalPendingEstimate: number;
  totalPurchasedEstimate: number;
  pendingCount: number;
  purchasedCount: number;
  highPriorityCount: number;
  migrationMissing?: boolean;
}

function isMissingWishlistTable(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = error.code ?? "";
  const msg = (error.message ?? "").toLowerCase();
  return code === "42P01" || code === "PGRST205" || msg.includes("wishlists");
}

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 } as const;

export async function getWishlistSummary(): Promise<WishlistSummary> {
  const supabase = await getServerSupabase();

  const [wishRes, goalsRes] = await Promise.all([
    supabase
      .from("wishlists")
      .select(
        "id, user_id, name, estimated_price, priority, product_url, target_date, savings_goal_id, is_purchased, purchased_at, note, created_at, updated_at"
      )
      .order("is_purchased", { ascending: true })
      .order("created_at", { ascending: false }),
    supabase
      .from("savings_goal_progress")
      .select("id, name, current_amount, target_amount, color")
      .eq("is_archived", false)
      .order("created_at", { ascending: false }),
  ]);

  const savingsGoals = (goalsRes.data ?? []).map((g) => ({
    id: g.id,
    name: g.name,
    current_amount: toNumber(g.current_amount),
    target_amount: toNumber(g.target_amount),
    color: g.color,
  }));

  if (wishRes.error) {
    if (isMissingWishlistTable(wishRes.error)) {
      return {
        items: [],
        savingsGoals,
        totalPendingEstimate: 0,
        totalPurchasedEstimate: 0,
        pendingCount: 0,
        purchasedCount: 0,
        highPriorityCount: 0,
        migrationMissing: true,
      };
    }
    throw new Error(wishRes.error.message);
  }

  const goalMap = new Map(savingsGoals.map((g) => [g.id, g]));

  const items: WishlistItemWithGoal[] = (wishRes.data ?? [])
    .map((row) => {
      const price = toNumber(row.estimated_price);
      const goal = row.savings_goal_id ? (goalMap.get(row.savings_goal_id) ?? null) : null;
      return {
        ...row,
        estimated_price: price,
        linked_goal: goal
          ? {
              ...goal,
              percentage: price > 0 ? Math.min(100, (goal.current_amount / price) * 100) : 0,
            }
          : null,
      };
    })
    .sort((a, b) => {
      if (a.is_purchased !== b.is_purchased) return a.is_purchased ? 1 : -1;
      if (PRIORITY_RANK[a.priority] !== PRIORITY_RANK[b.priority]) {
        return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      }
      return b.created_at.localeCompare(a.created_at);
    });

  const pendingItems = items.filter((i) => !i.is_purchased);
  const purchasedItems = items.filter((i) => i.is_purchased);

  return {
    items,
    savingsGoals,
    totalPendingEstimate: pendingItems.reduce((sum, i) => sum + i.estimated_price, 0),
    totalPurchasedEstimate: purchasedItems.reduce((sum, i) => sum + i.estimated_price, 0),
    pendingCount: pendingItems.length,
    purchasedCount: purchasedItems.length,
    highPriorityCount: pendingItems.filter((i) => i.priority === "high").length,
  };
}
