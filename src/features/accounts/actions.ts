"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError, isUuid, SESSION_EXPIRED_MESSAGE } from "@/lib/utils";
import { accountSchema } from "./schemas";

export interface ActionResult {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string[]>;
}

export async function createAccountAction(formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const parsed = accountSchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
    initial_balance: formData.get("initial_balance"),
    icon: formData.get("icon") || "wallet",
    color: formData.get("color") || "#3B82D6",
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const { error } = await supabase.from("accounts").insert({
    user_id: user.id,
    ...parsed.data,
  });

  if (error) {
    return {
      error: friendlyError(
        error.message,
        "Yah, dompet baru belum berhasil disimpan. Coba lagi, ya."
      ),
    };
  }

  revalidatePath("/");
  revalidatePath("/accounts");
  revalidatePath("/transactions");
  revalidatePath("/transfers");
  return { success: "Sip! Dompet baru berhasil ditambahkan." };
}

export async function updateAccountAction(id: string, formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const parsed = accountSchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type"),
    initial_balance: formData.get("initial_balance"),
    icon: formData.get("icon") || "wallet",
    color: formData.get("color") || "#3B82D6",
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const { error } = await supabase
    .from("accounts")
    .update(parsed.data)
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return {
      error: friendlyError(
        error.message,
        "Yah, info dompet belum berhasil diperbarui. Coba lagi, ya."
      ),
    };
  }

  revalidatePath("/");
  revalidatePath("/accounts");
  revalidatePath(`/accounts/${id}`);
  revalidatePath("/transactions");
  revalidatePath("/transfers");
  return { success: "Sip! Info dompetmu berhasil diperbarui." };
}

export async function deleteOrArchiveAccountAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };
  if (!isUuid(id)) return { error: "Dompet tidak valid." };

  const [{ count: txCount }, { count: trCount }] = await Promise.all([
    supabase
      .from("transactions")
      .select("id", { count: "exact", head: true })
      .eq("account_id", id)
      .eq("user_id", user.id),
    supabase
      .from("transfers")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .or(`from_account_id.eq.${id},to_account_id.eq.${id}`),
  ]);

  const hasHistory = (txCount ?? 0) + (trCount ?? 0) > 0;

  if (hasHistory) {
    const { error } = await supabase
      .from("accounts")
      .update({ is_archived: true })
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      return {
        error: friendlyError(error.message, "Dompet belum berhasil diarsipkan. Coba lagi, ya."),
      };
    }

    revalidatePath("/");
    revalidatePath("/accounts");
    revalidatePath("/transactions");
    revalidatePath("/transfers");
    return {
      success:
        "Dompet ini diarsipkan karena sudah punya riwayat transaksi, supaya saldomu tetap akurat.",
    };
  }

  const { error } = await supabase.from("accounts").delete().eq("id", id).eq("user_id", user.id);
  if (error) {
    return {
      error: friendlyError(error.message, "Dompet belum berhasil dihapus. Coba lagi, ya."),
    };
  }

  revalidatePath("/");
  revalidatePath("/accounts");
  revalidatePath("/transactions");
  revalidatePath("/transfers");
  return { success: "Dompet berhasil dihapus permanen." };
}

export async function restoreAccountAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { error } = await supabase
    .from("accounts")
    .update({ is_archived: false })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return {
      error: friendlyError(
        error.message,
        "Dompet belum berhasil diaktifkan kembali. Coba lagi, ya."
      ),
    };
  }

  revalidatePath("/");
  revalidatePath("/accounts");
  revalidatePath("/transactions");
  revalidatePath("/transfers");
  return { success: "Sip! Dompet aktif kembali dan siap dipakai." };
}
