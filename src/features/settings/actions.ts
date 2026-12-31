"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError, SESSION_EXPIRED_MESSAGE } from "@/lib/utils";
import type { ActionResult } from "@/features/accounts/actions";
import { syncNotificationsSafe } from "@/features/notifications/queries";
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
    if (
      error.code === "42703" ||
      error.code === "PGRST204" ||
      msg.includes("gamification_enabled")
    ) {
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
        error:
          "Tabel preferensi belum tersedia. Jalankan migrasi Phase 3 dulu di Supabase SQL Editor, ya.",
      };
    }
    return {
      error: friendlyError(
        error.message,
        "Yah, preferensi belum berhasil disimpan. Coba lagi, ya."
      ),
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

  // Pre-fetch existing rows to avoid unique-constraint conflicts when restoring into a new account
  const [existingAccountsRes, existingCategoriesRes, existingBudgetsRes, existingRecTxRes] =
    await Promise.all([
      supabase
        .from("accounts")
        .select("id, name, type, initial_balance")
        .eq("user_id", uid),
      supabase.from("categories").select("id, name, type").eq("user_id", uid),
      supabase.from("budgets").select("category_id, period_month").eq("user_id", uid),
      supabase
        .from("transactions")
        .select("recurring_id, recurring_occurrence_date")
        .eq("user_id", uid)
        .not("recurring_id", "is", null),
    ]);

  // Remove freshly auto-seeded empty placeholder accounts (e.g. default "Tunai" Rp0) that duplicate backup accounts
  if (d.accounts.length > 0 && existingAccountsRes.data) {
    const backupAccountIds = new Set(d.accounts.map((a) => a.id));
    const backupAccountKeys = new Set(d.accounts.map((a) => `${a.type}::${a.name.trim()}`));
    const placeholderCandidates = existingAccountsRes.data.filter(
      (acc) =>
        !backupAccountIds.has(acc.id) &&
        backupAccountKeys.has(`${acc.type}::${acc.name.trim()}`) &&
        Number(acc.initial_balance) === 0
    );

    for (const candidate of placeholderCandidates) {
      const [txCheck, trfCheck, recCheck] = await Promise.all([
        supabase
          .from("transactions")
          .select("id", { count: "exact", head: true })
          .eq("user_id", uid)
          .eq("account_id", candidate.id),
        supabase
          .from("transfers")
          .select("id", { count: "exact", head: true })
          .eq("user_id", uid)
          .or(`from_account_id.eq.${candidate.id},to_account_id.eq.${candidate.id}`),
        supabase
          .from("recurring_transactions")
          .select("id", { count: "exact", head: true })
          .eq("user_id", uid)
          .eq("account_id", candidate.id),
      ]);

      const totalUsage = (txCheck.count ?? 0) + (trfCheck.count ?? 0) + (recCheck.count ?? 0);
      if (totalUsage === 0) {
        await supabase.from("accounts").delete().eq("id", candidate.id).eq("user_id", uid);
      }
    }
  }

  // Remap backup categories that share (type, name) with existing categories (e.g. auto-seeded defaults)
  const existingCatById = new Set((existingCategoriesRes.data ?? []).map((c) => c.id));
  const existingCatByKey = new Map<string, string>();
  for (const cat of existingCategoriesRes.data ?? []) {
    existingCatByKey.set(`${cat.type}::${cat.name}`, cat.id);
  }

  const categoryIdMap = new Map<string, string>();
  const categoriesToUpsert: Array<(typeof d.categories)[number] & { user_id: string }> = [];

  for (const row of d.categories) {
    const key = `${row.type}::${row.name}`;
    if (existingCatById.has(row.id)) {
      categoryIdMap.set(row.id, row.id);
    } else if (existingCatByKey.has(key)) {
      categoryIdMap.set(row.id, existingCatByKey.get(key)!);
    } else {
      categoryIdMap.set(row.id, row.id);
      existingCatByKey.set(key, row.id);
      categoriesToUpsert.push({ ...row, user_id: uid });
    }
  }

  const remapCategoryId = (categoryId: string) => categoryIdMap.get(categoryId) ?? categoryId;

  // Deduplicate recurring-generated transactions against unique (user_id, recurring_id, recurring_occurrence_date)
  const existingRecTxKeys = new Set<string>();
  for (const tx of existingRecTxRes.data ?? []) {
    if (tx.recurring_id && tx.recurring_occurrence_date) {
      existingRecTxKeys.add(`${tx.recurring_id}::${tx.recurring_occurrence_date}`);
    }
  }

  const transactionsToUpsert = d.transactions
    .filter((row) => {
      if (!row.recurring_id || !row.recurring_occurrence_date) return true;
      const key = `${row.recurring_id}::${row.recurring_occurrence_date}`;
      if (existingRecTxKeys.has(key)) return false;
      existingRecTxKeys.add(key);
      return true;
    })
    .map((row) => ({
      ...row,
      user_id: uid,
      category_id: remapCategoryId(row.category_id),
      note: row.note ?? null,
      receipt_path: row.receipt_path ?? null,
      recurring_id: row.recurring_id ?? null,
      recurring_occurrence_date: row.recurring_occurrence_date ?? null,
    }));

  // Deduplicate budgets against unique (user_id, category_id, period_month) after category remapping
  const existingBudgetKeys = new Set(
    (existingBudgetsRes.data ?? []).map((b) => `${b.category_id}::${b.period_month}`)
  );
  const budgetsToUpsert = d.budgets
    .map((row) => ({
      ...row,
      user_id: uid,
      category_id: remapCategoryId(row.category_id),
    }))
    .filter((row) => {
      const key = `${row.category_id}::${row.period_month}`;
      if (existingBudgetKeys.has(key)) return false;
      existingBudgetKeys.add(key);
      return true;
    });

  const steps: Array<{
    label: string;
    run: () => PromiseLike<{ error: { code?: string; message: string } | null }>;
    count: number;
  }> = [
    {
      label: "dompet",
      count: d.accounts.length,
      run: () =>
        supabase.from("accounts").upsert(
          d.accounts.map((row) => ({ ...row, user_id: uid })),
          { onConflict: "id", ignoreDuplicates: true }
        ),
    },
    {
      label: "kategori",
      count: categoriesToUpsert.length,
      run: () =>
        supabase.from("categories").upsert(categoriesToUpsert, {
          onConflict: "id",
          ignoreDuplicates: true,
        }),
    },
    {
      label: "target tabungan",
      count: d.savings_goals.length,
      run: () =>
        supabase.from("savings_goals").upsert(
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
        supabase.from("recurring_transactions").upsert(
          d.recurring_transactions.map((row) => ({
            ...row,
            user_id: uid,
            category_id: remapCategoryId(row.category_id),
            end_date: row.end_date ?? null,
            last_run_date: row.last_run_date ?? null,
            note: row.note ?? null,
          })),
          { onConflict: "id", ignoreDuplicates: true }
        ),
    },
    {
      label: "transaksi",
      count: transactionsToUpsert.length,
      run: () =>
        supabase.from("transactions").upsert(transactionsToUpsert, {
          onConflict: "id",
          ignoreDuplicates: true,
        }),
    },
    {
      label: "transfer",
      count: d.transfers.length,
      run: () =>
        supabase.from("transfers").upsert(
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
      count: budgetsToUpsert.length,
      run: () =>
        supabase.from("budgets").upsert(budgetsToUpsert, {
          onConflict: "id",
          ignoreDuplicates: true,
        }),
    },
    {
      label: "mutasi tabungan",
      count: d.savings_contributions.length,
      run: () =>
        supabase.from("savings_contributions").upsert(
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
        supabase.from("debts").upsert(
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
        supabase.from("debt_payments").upsert(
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
        supabase.from("wishlists").upsert(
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

  await syncNotificationsSafe();

  revalidatePath("/", "layout");
  revalidatePath("/settings");
  revalidatePath("/notifications");
  return {
    success: `Mantap! ${processedTotal} baris data dari file backup berhasil dipulihkan tanpa membuat duplikat.`,
  };
}
