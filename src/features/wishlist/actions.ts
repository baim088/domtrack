"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/format";
import { friendlyError, SESSION_EXPIRED_MESSAGE } from "@/lib/utils";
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
      error: "Data yang dimasukkan belum benar. Cek lagi isian wishlist-mu, ya.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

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

  if (error) {
    return {
      error: friendlyError(
        error.message,
        "Yah, item wishlist belum berhasil disimpan. Coba lagi, ya."
      ),
    };
  }

  revalidatePath("/wishlist");
  return { success: "Sip! Item baru berhasil masuk ke wishlist kamu." };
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
      error: "Data yang dimasukkan belum benar. Cek lagi perubahannya, ya.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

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

  if (error) {
    return {
      error: friendlyError(
        error.message,
        "Yah, perubahan wishlist belum berhasil disimpan. Coba lagi, ya."
      ),
    };
  }

  revalidatePath("/wishlist");
  return { success: "Sip! Item wishlist berhasil diperbarui." };
}

export async function toggleWishlistPurchasedAction(
  id: string,
  nextPurchased: boolean
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { error } = await supabase
    .from("wishlists")
    .update({
      is_purchased: nextPurchased,
      purchased_at: nextPurchased ? todayISO() : null,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return {
      error: friendlyError(error.message, "Status item belum berhasil diperbarui. Coba lagi, ya."),
    };
  }

  revalidatePath("/wishlist");
  return {
    success: nextPurchased
      ? "Asyik! Item ini sudah ditandai terbeli."
      : "Oke, item dikembalikan ke daftar belum dibeli.",
  };
}

export async function deleteWishlistAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { error } = await supabase.from("wishlists").delete().eq("id", id).eq("user_id", user.id);

  if (error) {
    return {
      error: friendlyError(error.message, "Item wishlist belum berhasil dihapus. Coba lagi, ya."),
    };
  }

  revalidatePath("/wishlist");
  return { success: "Item wishlist berhasil dihapus." };
}
