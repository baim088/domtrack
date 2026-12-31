"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { friendlyError, SESSION_EXPIRED_MESSAGE } from "@/lib/utils";
import type { ActionResult } from "@/features/accounts/actions";

const updateProfileSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(80, "Nama lengkap maksimal 80 karakter."),
});

export async function updateProfileAction(formData: FormData): Promise<ActionResult> {
  const parsed = updateProfileSchema.safeParse({
    full_name: String(formData.get("full_name") ?? ""),
  });

  if (!parsed.success) {
    return {
      error: "Nama lengkapnya belum sesuai nih. Coba periksa lagi, ya.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: SESSION_EXPIRED_MESSAGE };
  }

  const { error: upsertError } = await supabase.from("profiles").upsert(
    {
      id: user.id,
      full_name: parsed.data.full_name,
    },
    { onConflict: "id" }
  );

  if (upsertError) {
    return {
      error: friendlyError(
        upsertError.message,
        "Yah, profil belum berhasil disimpan. Coba lagi, ya."
      ),
    };
  }

  await supabase.auth.updateUser({
    data: { full_name: parsed.data.full_name },
  });

  revalidatePath("/", "layout");
  revalidatePath("/profile");

  return { success: "Sip! Profilmu berhasil diperbarui." };
}
