"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { toNumber } from "@/lib/utils";
import type { ActionResult } from "@/features/accounts/actions";
import { savingContributionSchema, savingGoalSchema } from "./schemas";

export async function createSavingGoalAction(formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sesi berakhir. Silakan masuk kembali." };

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

  if (error) return { error: error.message };

  revalidatePath("/");
  revalidatePath("/savings");
  return { success: "Target tabungan berhasil dibuat." };
}

export async function updateSavingGoalAction(
  id: string,
  formData: FormData
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sesi berakhir. Silakan masuk kembali." };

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

  if (error) return { error: error.message };

  revalidatePath("/");
  revalidatePath("/savings");
  return { success: "Target tabungan berhasil diperbarui." };
}

export async function deleteSavingGoalAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sesi berakhir. Silakan masuk kembali." };

  const { error } = await supabase
    .from("savings_goals")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/");
  revalidatePath("/savings");
  return { success: "Target tabungan beserta riwayat kontribusinya berhasil dihapus." };
}

export async function addSavingContributionAction(formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sesi berakhir. Silakan masuk kembali." };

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

  if (error) return { error: error.message };

  revalidatePath("/");
  revalidatePath("/savings");
  return {
    success:
      parsed.data.type === "deposit"
        ? "Dana berhasil ditambahkan ke target tabungan."
        : "Penarikan dana dari target tabungan berhasil dicatat.",
  };
}

export async function deleteSavingContributionAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sesi berakhir. Silakan masuk kembali." };

  const { error } = await supabase
    .from("savings_contributions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/");
  revalidatePath("/savings");
  return { success: "Riwayat kontribusi dihapus dan progres tabungan diperbarui." };
}
