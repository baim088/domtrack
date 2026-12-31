"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError, SESSION_EXPIRED_MESSAGE } from "@/lib/utils";
import type { ActionResult } from "@/features/accounts/actions";
import type { ThemePreference } from "@/types/database.types";
import { backupPayloadSchema, changePasswordSchema, preferencesSchema } from "./schemas";

export async function updatePreferencesAction(formData: FormData): Promise<ActionResult> {
  const parsed = preferencesSchema.safeParse({
    theme: formData.get("theme"),
    date_format: formData.get("date_format"),
    notify_budget: formData.get("notify_budget") === "true",
    notify_recurring: formData.get("notify_recurring") === "true",
    notify_debt: formData.get("notify_debt") === "true",
    notify_savings: formData.get("notify_savings") === "true",
    gamification_enabled: formData.get("gamification_enabled") !== "false",
  });

  if (!parsed.success) {
    return { error: "Preferensi yang dipilih belum valid. Coba cek lagi, ya." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const basePayload = {
    user_id: user.id,
    theme: parsed.data.theme,
    date_format: parsed.data.date_format,
    currency: "IDR",
    notify_budget: parsed.data.notify_budget,
    notify_recurring: parsed.data.notify_recurring,
    notify_debt: parsed.data.notify_debt,
    notify_savings: parsed.data.notify_savings,
  };

  const { error } = await supabase.from("user_preferences").upsert(
    {
      ...basePayload,
      gamification_enabled: parsed.data.gamification_enabled,
    },
    { onConflict: "user_id" }
  );

  if (error) {
    const msg = error.message.toLowerCase();
    // Graceful fallback when migration 0009 has not added gamification_enabled yet
    if (error.code === "42703" || error.code === "PGRST204" || msg.includes("gamification_enabled")) {
      const fallback = await supabase
        .from("user_preferences")
        .upsert(basePayload, { onConflict: "user_id" });

      if (!fallback.error) {
        revalidatePath("/", "layout");
        revalidatePath("/settings");
        revalidatePath("/notifications");
        return {
          success:
            "Preferensi dasar tersimpan. Jalankan migrasi 0009_gamification_quests.sql dulu untuk menyimpan pengaturan Misi & Poin, ya.",
        };
      }
    }
    if (error.code === "42P01" || error.code === "PGRST205" || msg.includes("schema cache")) {
      return {
        error: "Tabel preferensi belum tersedia. Jalankan migrasi Phase 3 dulu di Supabase SQL Editor, ya.",
      };
    }
    return {
      error: friendlyError(error.message, "Yah, preferensi belum berhasil disimpan. Coba lagi, ya."),
    };
  }

  revalidatePath("/", "layout");
  revalidatePath("/settings");
  revalidatePath("/notifications");
  revalidatePath("/insights");
  revalidatePath("/profile");
  return { success: "Sip! Preferensi tampilan dan notifikasimu berhasil disimpan." };
}

export async function quickUpdateThemeAction(theme: ThemePreference): Promise<void> {
  if (theme !== "light" && theme !== "dark" && theme !== "system") return;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("user_preferences").upsert(
    {
      user_id: user.id,
      theme,
    },
    { onConflict: "user_id" }
  );
}

export async function changePasswordAction(formData: FormData): Promise<ActionResult> {
  const parsed = changePasswordSchema.safeParse({
    new_password: String(formData.get("new_password") ?? ""),
    confirm_password: String(formData.get("confirm_password") ?? ""),
  });

  if (!parsed.success) {
    return {
      error: "Periksa lagi kata sandi barumu, ya.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.new_password,
  });

  if (error) {
    return {
      error: friendlyError(
        error.message,
        "Yah, kata sandi belum berhasil diperbarui. Pastikan kata sandi baru berbeda dari sebelumnya."
      ),
    };
  }

  return { success: "Sip! Kata sandi akunmu berhasil diperbarui." };
}

export async function restoreBackupAction(rawJson: string): Promise<ActionResult> {
  if (!rawJson || rawJson.length > 10 * 1024 * 1024) {
    return { error: "Ukuran file backup terlalu besar (maksimal 10 MB) atau kosong." };
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawJson);
  } catch {
    return { error: "File backup bukan format JSON yang valid." };
  }

  const validated = backupPayloadSchema.safeParse(parsedJson);
  if (!validated.success) {
    return {
      error:
        "Format file backup tidak sesuai standar DomTrack v1. Pastikan kamu memilih file hasil ekspor DomTrack.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const d = validated.data.data;
  const uid = user.id;

  const steps: Array<{
    label: string;
    run: () => PromiseLike<{ error: { code?: string; message: string } | null }>;
    count: number;
  }> = [
    {
      label: "dompet",
      count: d.accounts.length,
      run: () =>
        supabase
          .from("accounts")
          .upsert(
            d.accounts.map((row) => ({ ...row, user_id: uid })),
            { onConflict: "id", ignoreDuplicates: true }
          ),
    },
    {
      label: "kategori",
      count: d.categories.length,
      run: () =>
        supabase
          .from("categories")
          .upsert(
            d.categories.map((row) => ({ ...row, user_id: uid })),
            { onConflict: "id", ignoreDuplicates: true }
          ),
    },
    {
      label: "target tabungan",
      count: d.savings_goals.length,
      run: () =>
        supabase
          .from("savings_goals")
          .upsert(
            d.savings_goals.map((row) => ({
              ...row,
              user_id: uid,
              target_date: row.target_date ?? null,
              note: row.note ?? null,
            })),
            { onConflict: "id", ignoreDuplicates: true }
          ),
    },
    {
      label: "transaksi rutin",
      count: d.recurring_transactions.length,
      run: () =>
        supabase
          .from("recurring_transactions")
          .upsert(
            d.recurring_transactions.map((row) => ({
              ...row,
              user_id: uid,
              end_date: row.end_date ?? null,
              last_run_date: row.last_run_date ?? null,
              note: row.note ?? null,
            })),
            { onConflict: "id", ignoreDuplicates: true }
          ),
    },
    {
      label: "transaksi",
      count: d.transactions.length,
      run: () =>
        supabase
          .from("transactions")
          .upsert(
            d.transactions.map((row) => ({
              ...row,
              user_id: uid,
              note: row.note ?? null,
              receipt_path: row.receipt_path ?? null,
              recurring_id: row.recurring_id ?? null,
              recurring_occurrence_date: row.recurring_occurrence_date ?? null,
            })),
            { onConflict: "id", ignoreDuplicates: true }
          ),
    },
    {
      label: "transfer",
      count: d.transfers.length,
      run: () =>
        supabase
          .from("transfers")
          .upsert(
            d.transfers.map((row) => ({
              ...row,
              user_id: uid,
              note: row.note ?? null,
            })),
            { onConflict: "id", ignoreDuplicates: true }
          ),
    },
    {
      label: "anggaran",
      count: d.budgets.length,
      run: () =>
        supabase
          .from("budgets")
          .upsert(
            d.budgets.map((row) => ({ ...row, user_id: uid })),
            { onConflict: "id", ignoreDuplicates: true }
          ),
    },
    {
      label: "mutasi tabungan",
      count: d.savings_contributions.length,
      run: () =>
        supabase
          .from("savings_contributions")
          .upsert(
            d.savings_contributions.map((row) => ({
              ...row,
              user_id: uid,
              note: row.note ?? null,
            })),
            { onConflict: "id", ignoreDuplicates: true }
          ),
    },
    {
      label: "utang & piutang",
      count: d.debts.length,
      run: () =>
        supabase
          .from("debts")
          .upsert(
            d.debts.map((row) => ({
              ...row,
              user_id: uid,
              due_date: row.due_date ?? null,
              note: row.note ?? null,
            })),
            { onConflict: "id", ignoreDuplicates: true }
          ),
    },
    {
      label: "pembayaran utang",
      count: d.debt_payments.length,
      run: () =>
        supabase
          .from("debt_payments")
          .upsert(
            d.debt_payments.map((row) => ({
              ...row,
              user_id: uid,
              note: row.note ?? null,
            })),
            { onConflict: "id", ignoreDuplicates: true }
          ),
    },
    {
      label: "wishlist",
      count: d.wishlists.length,
      run: () =>
        supabase
          .from("wishlists")
          .upsert(
            d.wishlists.map((row) => ({
              ...row,
              user_id: uid,
              product_url: row.product_url ?? null,
              target_date: row.target_date ?? null,
              savings_goal_id: row.savings_goal_id ?? null,
              purchased_at: row.purchased_at ?? null,
              note: row.note ?? null,
            })),
            { onConflict: "id", ignoreDuplicates: true }
          ),
    },
  ];

  let processedTotal = 0;

  for (const step of steps) {
    if (step.count === 0) continue;
    const { error } = await step.run();
    if (error) {
      return {
        error: friendlyError(
          error.message,
          `Pemulihan terhenti pada data ${step.label}. Pastikan tidak ada konflik nama unik atau coba lagi, ya.`
        ),
      };
    }
    processedTotal += step.count;
  }

  revalidatePath("/", "layout");
  revalidatePath("/settings");
  return {
    success: `Mantap! ${processedTotal} baris data dari file backup berhasil dipulihkan tanpa membuat duplikat.`,
  };
}
