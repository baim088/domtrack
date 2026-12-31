"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError, SESSION_EXPIRED_MESSAGE } from "@/lib/utils";
import { categorySchema } from "./schemas";
import type { ActionResult } from "@/features/accounts/actions";

export async function createCategoryAction(formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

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
    return {
      error: friendlyError(
        error.message,
        "Yah, kategori baru belum berhasil disimpan. Coba lagi, ya."
      ),
    };
  }

  revalidatePath("/categories");
  revalidatePath("/transactions");
  return { success: "Sip! Kategori baru berhasil ditambahkan." };
}

export async function updateCategoryAction(id: string, formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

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

  if (!existing) return { error: "Kategorinya tidak ditemukan." };

  if (existing.type !== parsed.data.type) {
    const { count } = await supabase
      .from("transactions")
      .select("id", { count: "exact", head: true })
      .eq("category_id", id)
      .eq("user_id", user.id);

    if ((count ?? 0) > 0) {
      return {
        error: "Jenis kategori tidak bisa diubah karena sudah dipakai di transaksi.",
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
    return {
      error: friendlyError(
        error.message,
        "Yah, perubahan kategori belum berhasil disimpan. Coba lagi, ya."
      ),
    };
  }

  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/");
  revalidatePath("/reports");
  return { success: "Sip! Kategori berhasil diperbarui." };
}

export async function deleteOrArchiveCategoryAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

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

    if (error) {
      return {
        error: friendlyError(error.message, "Kategori belum berhasil diarsipkan. Coba lagi, ya."),
      };
    }

    revalidatePath("/categories");
    revalidatePath("/transactions");
    return {
      success:
        "Kategori ini diarsipkan karena sudah dipakai di transaksi, supaya riwayatmu tetap rapi.",
    };
  }

  const { error } = await supabase.from("categories").delete().eq("id", id).eq("user_id", user.id);

  if (error) {
    return {
      error: friendlyError(error.message, "Kategori belum berhasil dihapus. Coba lagi, ya."),
    };
  }

  revalidatePath("/categories");
  revalidatePath("/transactions");
  return { success: "Kategori berhasil dihapus permanen." };
}

export async function restoreCategoryAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { error } = await supabase
    .from("categories")
    .update({ is_archived: false })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return {
      error: friendlyError(
        error.message,
        "Kategori belum berhasil diaktifkan kembali. Coba lagi, ya."
      ),
    };
  }

  revalidatePath("/categories");
  revalidatePath("/transactions");
  return { success: "Sip! Kategori aktif kembali." };
}
