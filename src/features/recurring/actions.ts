"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/format";
import { friendlyError, SESSION_EXPIRED_MESSAGE, toNumber } from "@/lib/utils";
import type { ActionResult } from "@/features/accounts/actions";
import { recurringSchema } from "./schemas";
import { advanceOccurrenceDate, getDueOccurrences } from "./schedule";

function revalidateRecurringPaths() {
  revalidatePath("/recurring");
  revalidatePath("/calendar");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/accounts");
  revalidatePath("/reports");
  revalidatePath("/");
}

export async function createRecurringAction(formData: FormData): Promise<ActionResult> {
  const parsed = recurringSchema.safeParse({
    type: formData.get("type"),
    title: formData.get("title"),
    amount: formData.get("amount"),
    frequency: formData.get("frequency"),
    account_id: formData.get("account_id"),
    category_id: formData.get("category_id"),
    start_date: formData.get("start_date"),
    end_date: String(formData.get("end_date") ?? "").trim() || undefined,
    note: String(formData.get("note") ?? "").trim() || undefined,
  });

  if (!parsed.success) {
    return {
      error: "Periksa kembali data jadwal transaksi rutinnya, ya.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { error } = await supabase.from("recurring_transactions").insert({
    user_id: user.id,
    type: parsed.data.type,
    title: parsed.data.title,
    amount: parsed.data.amount,
    frequency: parsed.data.frequency,
    account_id: parsed.data.account_id,
    category_id: parsed.data.category_id,
    start_date: parsed.data.start_date,
    end_date: parsed.data.end_date ?? null,
    next_run_date: parsed.data.start_date,
    is_active: true,
    note: parsed.data.note ?? null,
  });

  if (error) {
    return {
      error: friendlyError(
        error.message,
        "Yah, jadwal transaksi rutin belum berhasil disimpan. Coba lagi, ya."
      ),
    };
  }

  revalidateRecurringPaths();
  return { success: "Sip! Jadwal transaksi rutin berhasil ditambahkan." };
}

export async function updateRecurringAction(id: string, formData: FormData): Promise<ActionResult> {
  const parsed = recurringSchema.safeParse({
    type: formData.get("type"),
    title: formData.get("title"),
    amount: formData.get("amount"),
    frequency: formData.get("frequency"),
    account_id: formData.get("account_id"),
    category_id: formData.get("category_id"),
    start_date: formData.get("start_date"),
    end_date: String(formData.get("end_date") ?? "").trim() || undefined,
    note: String(formData.get("note") ?? "").trim() || undefined,
  });

  if (!parsed.success) {
    return {
      error: "Periksa kembali perubahan jadwal transaksi rutinnya, ya.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { data: existing, error: fetchError } = await supabase
    .from("recurring_transactions")
    .select("start_date, next_run_date, last_run_date")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError || !existing) {
    return { error: "Jadwal transaksi rutinnya tidak ditemukan." };
  }

  let nextRunDate = existing.next_run_date;
  if (!existing.last_run_date && parsed.data.start_date !== existing.start_date) {
    nextRunDate = parsed.data.start_date;
  } else if (nextRunDate < parsed.data.start_date) {
    nextRunDate = parsed.data.start_date;
  }

  const { error } = await supabase
    .from("recurring_transactions")
    .update({
      type: parsed.data.type,
      title: parsed.data.title,
      amount: parsed.data.amount,
      frequency: parsed.data.frequency,
      account_id: parsed.data.account_id,
      category_id: parsed.data.category_id,
      start_date: parsed.data.start_date,
      end_date: parsed.data.end_date ?? null,
      next_run_date: nextRunDate,
      note: parsed.data.note ?? null,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return {
      error: friendlyError(error.message, "Yah, jadwal belum berhasil diperbarui. Coba lagi, ya."),
    };
  }

  revalidateRecurringPaths();
  return { success: "Sip! Jadwal transaksi rutin berhasil diperbarui." };
}

export async function toggleRecurringActiveAction(
  id: string,
  nextActive: boolean
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { error } = await supabase
    .from("recurring_transactions")
    .update({ is_active: nextActive })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return {
      error: friendlyError(
        error.message,
        "Yah, status jadwal belum berhasil diubah. Coba lagi, ya."
      ),
    };
  }

  revalidateRecurringPaths();
  return {
    success: nextActive
      ? "Sip! Jadwal transaksi rutin aktif lagi."
      : "Oke, jadwal transaksi rutin dijeda sementara.",
  };
}

export async function deleteRecurringAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { error } = await supabase
    .from("recurring_transactions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return {
      error: friendlyError(error.message, "Yah, jadwal belum berhasil dihapus. Coba lagi, ya."),
    };
  }

  revalidateRecurringPaths();
  return {
    success: "Oke, jadwal sudah dihapus. Transaksi yang pernah tercatat tetap tersimpan aman.",
  };
}

export async function processDueRecurringAction(ruleId?: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const today = todayISO();
  let query = supabase
    .from("recurring_transactions")
    .select("*")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .lte("next_run_date", today);

  if (ruleId) {
    query = query.eq("id", ruleId);
  }

  const { data: dueRules, error: fetchError } = await query;
  if (fetchError) {
    return {
      error: friendlyError(
        fetchError.message,
        "Ada masalah saat memuat jadwal rutin. Coba lagi, ya."
      ),
    };
  }

  if (!dueRules || dueRules.length === 0) {
    return { success: "Belum ada jadwal jatuh tempo yang perlu dicatat saat ini." };
  }

  let createdCount = 0;
  let skippedDuplicates = 0;

  for (const rule of dueRules) {
    const dueDates = getDueOccurrences(
      {
        frequency: rule.frequency,
        start_date: rule.start_date,
        end_date: rule.end_date,
        next_run_date: rule.next_run_date,
        is_active: rule.is_active,
      },
      today
    );

    if (dueDates.length === 0) continue;

    const anchorDay = Number(rule.start_date.slice(8, 10));
    let lastProcessedDate = rule.last_run_date;

    for (const occurrenceDate of dueDates) {
      const { error: insertError } = await supabase.from("transactions").insert({
        user_id: user.id,
        account_id: rule.account_id,
        category_id: rule.category_id,
        type: rule.type,
        amount: toNumber(rule.amount),
        transaction_date: occurrenceDate,
        title: rule.title,
        note: rule.note ?? "Dicatat otomatis dari transaksi rutin",
        recurring_id: rule.id,
        recurring_occurrence_date: occurrenceDate,
      });

      if (insertError) {
        if (insertError.code === "23505") {
          skippedDuplicates += 1;
          lastProcessedDate = occurrenceDate;
          continue;
        }
        return {
          error: friendlyError(
            insertError.message,
            "Yah, transaksi rutin belum berhasil dicatat. Coba lagi, ya."
          ),
        };
      }

      createdCount += 1;
      lastProcessedDate = occurrenceDate;
    }

    const lastDate = dueDates[dueDates.length - 1];
    const nextRun = advanceOccurrenceDate(lastDate, rule.frequency, anchorDay);
    const shouldStayActive = !rule.end_date || nextRun <= rule.end_date;

    const { error: updateError } = await supabase
      .from("recurring_transactions")
      .update({
        last_run_date: lastProcessedDate,
        next_run_date: nextRun,
        is_active: shouldStayActive,
      })
      .eq("id", rule.id)
      .eq("user_id", user.id);

    if (updateError) {
      return {
        error: friendlyError(
          updateError.message,
          "Jadwal berikutnya belum berhasil diperbarui. Coba lagi, ya."
        ),
      };
    }
  }

  revalidateRecurringPaths();

  if (createdCount === 0 && skippedDuplicates > 0) {
    return {
      success: "Sip! Semua jadwal jatuh tempo sudah tercatat sebelumnya.",
    };
  }

  return {
    success: `Sip! ${createdCount} transaksi rutin berhasil dicatat ke daftar transaksimu.`,
  };
}
