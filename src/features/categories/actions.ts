"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { categorySchema } from "./schemas";
import type { ActionResult } from "@/features/accounts/actions";

export async function createCategoryAction(formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sesi berakhir. Silakan masuk kembali." };

  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
    icon: formData.get("icon") || "tag",
    color: formData.get("color") || "#E5534B",
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const { error } = await supabase.from("categories").insert({
    user_id: user.id,
    ...parsed.data,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "Kategori dengan nama dan jenis yang sama sudah ada." };
    }
    return { error: error.message };
  }

  revalidatePath("/categories");
  revalidatePath("/transactions");
  return { success: "Kategori berhasil ditambahkan." };
}

export async function updateCategoryAction(id: string, formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sesi berakhir. Silakan masuk kembali." };

  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
    icon: formData.get("icon") || "tag",
    color: formData.get("color") || "#E5534B",
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const { data: existing } = await supabase
    .from("categories")
    .select("type")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!existing) return { error: "Kategori tidak ditemukan." };

  if (existing.type !== parsed.data.type) {
    const { count } = await supabase
      .from("transactions")
      .select("id", { count: "exact", head: true })
      .eq("category_id", id)
      .eq("user_id", user.id);

    if ((count ?? 0) > 0) {
      return {
        error: "Jenis kategori tidak dapat diubah karena sudah digunakan pada transaksi.",
      };
    }
  }

  const { error } = await supabase
    .from("categories")
    .update(parsed.data)
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    if (error.code === "23505") {
      return { error: "Kategori dengan nama dan jenis yang sama sudah ada." };
    }
    return { error: error.message };
  }

  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/");
  revalidatePath("/reports");
  return { success: "Kategori berhasil diperbarui." };
}

export async function deleteOrArchiveCategoryAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sesi berakhir. Silakan masuk kembali." };

  const { count } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("category_id", id)
    .eq("user_id", user.id);

  if ((count ?? 0) > 0) {
    const { error } = await supabase
      .from("categories")
      .update({ is_archived: true })
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { error: error.message };

    revalidatePath("/categories");
    revalidatePath("/transactions");
    return {
      success: "Kategori sudah dipakai transaksi sehingga diarsipkan agar histori tetap utuh.",
    };
  }

  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/categories");
  revalidatePath("/transactions");
  return { success: "Kategori berhasil dihapus permanen." };
}

export async function restoreCategoryAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sesi berakhir. Silakan masuk kembali." };

  const { error } = await supabase
    .from("categories")
    .update({ is_archived: false })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/categories");
  revalidatePath("/transactions");
  return { success: "Kategori diaktifkan kembali." };
}
