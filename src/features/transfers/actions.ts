"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError, SESSION_EXPIRED_MESSAGE } from "@/lib/utils";
import { transferSchema } from "./schemas";
import type { ActionResult } from "@/features/accounts/actions";

export async function createTransferAction(formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const parsed = transferSchema.safeParse({
    from_account_id: formData.get("from_account_id"),
    to_account_id: formData.get("to_account_id"),
    amount: formData.get("amount"),
    transfer_date: formData.get("transfer_date"),
    note: formData.get("note") || null,
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const { error } = await supabase.from("transfers").insert({
    user_id: user.id,
    ...parsed.data,
  });

  if (error) {
    return {
      error: friendlyError(error.message, "Yah, transfer belum berhasil dicatat. Coba lagi, ya."),
    };
  }

  revalidatePath("/");
  revalidatePath("/accounts");
  revalidatePath(`/accounts/${parsed.data.from_account_id}`);
  revalidatePath(`/accounts/${parsed.data.to_account_id}`);
  revalidatePath("/transfers");
  return { success: "Sip! Transfer antardompet berhasil dicatat." };
}

export async function deleteTransferAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { error } = await supabase
    .from("transfers")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return {
      error: friendlyError(
        error.message,
        "Yah, riwayat transfer belum berhasil dihapus. Coba lagi, ya."
      ),
    };
  }

  revalidatePath("/");
  revalidatePath("/accounts");
  revalidatePath("/transfers");
  return { success: "Oke, riwayat transfer sudah dihapus dan saldo dompetmu disesuaikan lagi." };
}
