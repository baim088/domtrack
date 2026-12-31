"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError, SESSION_EXPIRED_MESSAGE, toNumber } from "@/lib/utils";
import type { ActionResult } from "@/features/accounts/actions";
import { savingContributionSchema, savingGoalSchema } from "./schemas";

export async function createSavingGoalAction(formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const parsed = savingGoalSchema.safeParse({
    name: formData.get("name"),
    target_amount: formData.get("target_amount"),
    target_date: formData.get("target_date") ?? "",
    icon: formData.get("icon") || "wallet",
    color: formData.get("color") || "#8CD1B3",
    note: formData.get("note") || null,
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const { error } = await supabase.from("savings_goals").insert({
    user_id: user.id,
    ...parsed.data,
  });

  if (error) {
    return {
      error: friendlyError(
        error.message,
        "Yah, target tabungan belum berhasil dibuat. Coba lagi, ya."
      ),
    };
  }

  revalidatePath("/");
  revalidatePath("/savings");
  return { success: "Sip! Target tabungan berhasil dibuat." };
}

export async function updateSavingGoalAction(
  id: string,
  formData: FormData
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const parsed = savingGoalSchema.safeParse({
    name: formData.get("name"),
    target_amount: formData.get("target_amount"),
    target_date: formData.get("target_date") ?? "",
    icon: formData.get("icon") || "wallet",
    color: formData.get("color") || "#8CD1B3",
    note: formData.get("note") || null,
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const { error } = await supabase
    .from("savings_goals")
    .update(parsed.data)
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return {
      error: friendlyError(
        error.message,
        "Yah, target tabungan belum berhasil diperbarui. Coba lagi, ya."
      ),
    };
  }

  revalidatePath("/");
  revalidatePath("/savings");
  return { success: "Sip! Target tabunganmu berhasil diperbarui." };
}

export async function deleteSavingGoalAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { error } = await supabase
    .from("savings_goals")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return {
      error: friendlyError(error.message, "Target tabungan belum berhasil dihapus. Coba lagi, ya."),
    };
  }

  revalidatePath("/");
  revalidatePath("/savings");
  return { success: "Target tabungan beserta riwayat setorannya berhasil dihapus." };
}

export async function addSavingContributionAction(formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const parsed = savingContributionSchema.safeParse({
    goal_id: formData.get("goal_id"),
    type: formData.get("type"),
    amount: formData.get("amount"),
    contribution_date: formData.get("contribution_date"),
    note: formData.get("note") || null,
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  if (parsed.data.type === "withdraw") {
    const { data: progress } = await supabase
      .from("savings_goal_progress")
      .select("current_amount")
      .eq("id", parsed.data.goal_id)
      .eq("user_id", user.id)
      .maybeSingle();

    const available = toNumber(progress?.current_amount);
    if (parsed.data.amount > available) {
      return {
        fieldErrors: {
          amount: ["Nominal penarikan melebihi dana yang terkumpul saat ini."],
        },
      };
    }
  }

  const { error } = await supabase.from("savings_contributions").insert({
    user_id: user.id,
    ...parsed.data,
  });

  if (error) {
    return {
      error: friendlyError(
        error.message,
        "Yah, mutasi dana tabungan belum berhasil dicatat. Coba lagi, ya."
      ),
    };
  }

  revalidatePath("/");
  revalidatePath("/savings");
  return {
    success:
      parsed.data.type === "deposit"
        ? "Mantap! Dana berhasil ditambahkan ke target tabunganmu."
        : "Oke, penarikan dana dari target tabungan sudah dicatat.",
  };
}

export async function deleteSavingContributionAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { error } = await supabase
    .from("savings_contributions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return {
      error: friendlyError(error.message, "Riwayat mutasi belum berhasil dihapus. Coba lagi, ya."),
    };
  }

  revalidatePath("/");
  revalidatePath("/savings");
  return { success: "Riwayat mutasi dihapus dan progres tabungan sudah diperbarui." };
}
