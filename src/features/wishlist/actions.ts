"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/format";
import type { ActionResult } from "@/features/accounts/actions";
import { wishlistSchema } from "./schemas";

export async function createWishlistAction(formData: FormData): Promise<ActionResult> {
  const rawGoal = String(formData.get("savings_goal_id") ?? "").trim();
  const parsed = wishlistSchema.safeParse({
    name: formData.get("name"),
    estimated_price: formData.get("estimated_price"),
    priority: formData.get("priority") ?? "medium",
    product_url: String(formData.get("product_url") ?? "").trim() || undefined,
    target_date: String(formData.get("target_date") ?? "").trim() || undefined,
    savings_goal_id: rawGoal && rawGoal !== "none" ? rawGoal : undefined,
    note: String(formData.get("note") ?? "").trim() || undefined,
  });

  if (!parsed.success) {
    return {
      error: "Periksa kembali data item wishlist.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sesi login telah berakhir." };

  const { error } = await supabase.from("wishlists").insert({
    user_id: user.id,
    name: parsed.data.name,
    estimated_price: parsed.data.estimated_price,
    priority: parsed.data.priority,
    product_url: parsed.data.product_url ?? null,
    target_date: parsed.data.target_date ?? null,
    savings_goal_id: parsed.data.savings_goal_id ?? null,
    note: parsed.data.note ?? null,
  });

  if (error) return { error: error.message };

  revalidatePath("/wishlist");
  return { success: "Item wishlist berhasil ditambahkan." };
}

export async function updateWishlistAction(id: string, formData: FormData): Promise<ActionResult> {
  const rawGoal = String(formData.get("savings_goal_id") ?? "").trim();
  const parsed = wishlistSchema.safeParse({
    name: formData.get("name"),
    estimated_price: formData.get("estimated_price"),
    priority: formData.get("priority") ?? "medium",
    product_url: String(formData.get("product_url") ?? "").trim() || undefined,
    target_date: String(formData.get("target_date") ?? "").trim() || undefined,
    savings_goal_id: rawGoal && rawGoal !== "none" ? rawGoal : undefined,
    note: String(formData.get("note") ?? "").trim() || undefined,
  });

  if (!parsed.success) {
    return {
      error: "Periksa kembali perubahan item wishlist.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sesi login telah berakhir." };

  const { error } = await supabase
    .from("wishlists")
    .update({
      name: parsed.data.name,
      estimated_price: parsed.data.estimated_price,
      priority: parsed.data.priority,
      product_url: parsed.data.product_url ?? null,
      target_date: parsed.data.target_date ?? null,
      savings_goal_id: parsed.data.savings_goal_id ?? null,
      note: parsed.data.note ?? null,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/wishlist");
  return { success: "Item wishlist berhasil diperbarui." };
}

export async function toggleWishlistPurchasedAction(
  id: string,
  nextPurchased: boolean
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sesi login telah berakhir." };

  const { error } = await supabase
    .from("wishlists")
    .update({
      is_purchased: nextPurchased,
      purchased_at: nextPurchased ? todayISO() : null,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/wishlist");
  return {
    success: nextPurchased
      ? "Item ditandai sudah dibeli."
      : "Item dikembalikan ke daftar belum dibeli.",
  };
}

export async function deleteWishlistAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sesi login telah berakhir." };

  const { error } = await supabase
    .from("wishlists")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/wishlist");
  return { success: "Item wishlist berhasil dihapus." };
}
