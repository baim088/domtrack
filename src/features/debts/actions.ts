"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError, SESSION_EXPIRED_MESSAGE, toNumber } from "@/lib/utils";
import type { ActionResult } from "@/features/accounts/actions";
import { debtPaymentSchema, debtSchema } from "./schemas";

function revalidateDebtPaths() {
  revalidatePath("/debts");
  revalidatePath("/calendar");
}

export async function createDebtAction(formData: FormData): Promise<ActionResult> {
  const parsed = debtSchema.safeParse({
    type: formData.get("type"),
    person_name: formData.get("person_name"),
    title: formData.get("title"),
    total_amount: formData.get("total_amount"),
    transaction_date: formData.get("transaction_date"),
    due_date: String(formData.get("due_date") ?? "").trim() || undefined,
    note: String(formData.get("note") ?? "").trim() || undefined,
  });

  if (!parsed.success) {
    return {
      error: "Data yang dimasukkan belum benar. Cek lagi isiannya, ya.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { error } = await supabase.from("debts").insert({
    user_id: user.id,
    type: parsed.data.type,
    person_name: parsed.data.person_name,
    title: parsed.data.title,
    total_amount: parsed.data.total_amount,
    transaction_date: parsed.data.transaction_date,
    due_date: parsed.data.due_date ?? null,
    note: parsed.data.note ?? null,
  });

  if (error) {
    return {
      error: friendlyError(error.message, "Yah, catatan belum berhasil disimpan. Coba lagi, ya."),
    };
  }

  revalidateDebtPaths();
  return {
    success:
      parsed.data.type === "debt"
        ? "Sip! Catatan utang berhasil ditambahkan."
        : "Sip! Catatan piutang berhasil ditambahkan.",
  };
}

export async function updateDebtAction(id: string, formData: FormData): Promise<ActionResult> {
  const parsed = debtSchema.safeParse({
    type: formData.get("type"),
    person_name: formData.get("person_name"),
    title: formData.get("title"),
    total_amount: formData.get("total_amount"),
    transaction_date: formData.get("transaction_date"),
    due_date: String(formData.get("due_date") ?? "").trim() || undefined,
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
    .from("debts")
    .update({
      type: parsed.data.type,
      person_name: parsed.data.person_name,
      title: parsed.data.title,
      total_amount: parsed.data.total_amount,
      transaction_date: parsed.data.transaction_date,
      due_date: parsed.data.due_date ?? null,
      note: parsed.data.note ?? null,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return {
      error: friendlyError(
        error.message,
        "Yah, perubahan catatan belum berhasil disimpan. Coba lagi, ya."
      ),
    };
  }

  revalidateDebtPaths();
  return { success: "Sip! Catatan berhasil diperbarui." };
}

export async function deleteDebtAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { error } = await supabase.from("debts").delete().eq("id", id).eq("user_id", user.id);
  if (error) {
    return {
      error: friendlyError(error.message, "Catatan belum berhasil dihapus. Coba lagi, ya."),
    };
  }

  revalidateDebtPaths();
  return { success: "Catatan beserta riwayat pembayarannya berhasil dihapus." };
}

export async function addDebtPaymentAction(formData: FormData): Promise<ActionResult> {
  const parsed = debtPaymentSchema.safeParse({
    debt_id: formData.get("debt_id"),
    amount: formData.get("amount"),
    payment_date: formData.get("payment_date"),
    note: String(formData.get("note") ?? "").trim() || undefined,
  });

  if (!parsed.success) {
    return {
      error: "Cek kembali nominal dan tanggal pembayarannya, ya.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { data: current, error: fetchError } = await supabase
    .from("debt_progress")
    .select("remaining_amount, type")
    .eq("id", parsed.data.debt_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError || !current) {
    return { error: "Catatan utang atau piutangnya tidak ditemukan." };
  }

  const remaining = toNumber(current.remaining_amount);
  if (remaining <= 0) {
    return { error: "Catatan ini sudah lunas semuanya kok." };
  }

  if (parsed.data.amount > remaining) {
    return {
      error: `Nominal pembayaran melebihi sisa tagihan (Rp${remaining.toLocaleString("id-ID")}).`,
      fieldErrors: {
        amount: ["Nominal pembayaran tidak boleh melebihi sisa belum dibayar."],
      },
    };
  }

  const { error } = await supabase.from("debt_payments").insert({
    user_id: user.id,
    debt_id: parsed.data.debt_id,
    amount: parsed.data.amount,
    payment_date: parsed.data.payment_date,
    note: parsed.data.note ?? null,
  });

  if (error) {
    return {
      error: friendlyError(error.message, "Yah, pembayaran belum berhasil dicatat. Coba lagi, ya."),
    };
  }

  revalidateDebtPaths();
  return {
    success:
      parsed.data.amount === remaining
        ? "Mantap! Pembayaran dicatat dan statusnya sekarang Lunas."
        : "Sip! Pembayaran sebagian berhasil dicatat.",
  };
}

export async function deleteDebtPaymentAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { error } = await supabase
    .from("debt_payments")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return {
      error: friendlyError(
        error.message,
        "Riwayat pembayaran belum berhasil dihapus. Coba lagi, ya."
      ),
    };
  }

  revalidateDebtPaths();
  return { success: "Riwayat pembayaran berhasil dihapus dan sisa tagihan diperbarui." };
}
