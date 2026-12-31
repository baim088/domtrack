"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError, SESSION_EXPIRED_MESSAGE } from "@/lib/utils";
import type { ActionResult } from "@/features/accounts/actions";
import { budgetSchema } from "./schemas";

function previousMonthISO(yearMonth: string): string {
  const [y, m] = yearMonth.split("-").map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export async function createBudgetAction(formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const parsed = budgetSchema.safeParse({
    category_id: formData.get("category_id"),
    period_month: formData.get("period_month"),
    amount: formData.get("amount"),
    warning_threshold: formData.get("warning_threshold") || 80,
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const { error } = await supabase.from("budgets").insert({
    user_id: user.id,
    ...parsed.data,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "Anggaran untuk kategori dan bulan ini sudah kamu buat sebelumnya." };
    }
    return {
      error: friendlyError(error.message, "Yah, anggaran belum berhasil disimpan. Coba lagi, ya."),
    };
  }

  revalidatePath("/");
  revalidatePath("/budgets");
  return { success: "Sip! Anggaran bulanan berhasil ditambahkan." };
}

export async function updateBudgetAction(id: string, formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const parsed = budgetSchema.safeParse({
    category_id: formData.get("category_id"),
    period_month: formData.get("period_month"),
    amount: formData.get("amount"),
    warning_threshold: formData.get("warning_threshold") || 80,
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const { error } = await supabase
    .from("budgets")
    .update(parsed.data)
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    if (error.code === "23505") {
      return { error: "Anggaran untuk kategori dan bulan ini sudah kamu buat sebelumnya." };
    }
    return {
      error: friendlyError(
        error.message,
        "Yah, perubahan anggaran belum berhasil disimpan. Coba lagi, ya."
      ),
    };
  }

  revalidatePath("/");
  revalidatePath("/budgets");
  return { success: "Sip! Anggaranmu berhasil diperbarui." };
}

export async function deleteBudgetAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { error } = await supabase.from("budgets").delete().eq("id", id).eq("user_id", user.id);

  if (error) {
    return {
      error: friendlyError(error.message, "Anggaran belum berhasil dihapus. Coba lagi, ya."),
    };
  }

  revalidatePath("/");
  revalidatePath("/budgets");
  return { success: "Anggaran berhasil dihapus." };
}

export async function copyPreviousMonthBudgetsAction(targetMonth: string): Promise<ActionResult> {
  if (!/^\d{4}-\d{2}$/.test(targetMonth)) {
    return { error: "Format bulannya belum sesuai. Coba pilih ulang, ya." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const prevMonth = previousMonthISO(targetMonth);
  const { data: prevRows, error: fetchError } = await supabase
    .from("budgets")
    .select("category_id, amount, warning_threshold")
    .eq("user_id", user.id)
    .eq("period_month", prevMonth);

  if (fetchError) {
    return {
      error: friendlyError(
        fetchError.message,
        "Ada masalah saat mengambil anggaran bulan lalu. Coba lagi, ya."
      ),
    };
  }
  if (!prevRows || prevRows.length === 0) {
    return { error: "Belum ada anggaran di bulan lalu yang bisa disalin nih." };
  }

  const { data: existingRows } = await supabase
    .from("budgets")
    .select("category_id")
    .eq("user_id", user.id)
    .eq("period_month", targetMonth);

  const existingSet = new Set((existingRows ?? []).map((r) => r.category_id));
  const toInsert = prevRows
    .filter((r) => !existingSet.has(r.category_id))
    .map((r) => ({
      user_id: user.id,
      category_id: r.category_id,
      period_month: targetMonth,
      amount: r.amount,
      warning_threshold: r.warning_threshold,
    }));

  if (toInsert.length === 0) {
    return { error: "Semua kategori anggaran dari bulan lalu sudah ada di bulan ini." };
  }

  const { error: insertError } = await supabase.from("budgets").insert(toInsert);
  if (insertError) {
    return {
      error: friendlyError(
        insertError.message,
        "Yah, anggaran bulan lalu belum berhasil disalin. Coba lagi, ya."
      ),
    };
  }

  revalidatePath("/");
  revalidatePath("/budgets");
  return { success: `Mantap! ${toInsert.length} anggaran dari bulan lalu berhasil disalin.` };
}
