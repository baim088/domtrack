"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError, SESSION_EXPIRED_MESSAGE } from "@/lib/utils";
import type { ActionResult } from "@/features/accounts/actions";
import { syncAndGetNotifications } from "./queries";

function revalidateNotificationPaths() {
  revalidatePath("/", "layout");
  revalidatePath("/notifications");
}

export async function markNotificationReadAction(
  id: string,
  isRead: boolean
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: isRead })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return {
      error: friendlyError(
        error.message,
        "Status notifikasi belum berhasil diperbarui. Coba lagi, ya."
      ),
    };
  }

  revalidateNotificationPaths();
  return {
    success: isRead ? "Notifikasi ditandai sudah dibaca." : "Notifikasi ditandai belum dibaca.",
  };
}

export async function markAllNotificationsReadAction(): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", user.id)
    .eq("is_read", false);

  if (error) {
    return {
      error: friendlyError(error.message, "Gagal memperbarui status notifikasi. Coba lagi, ya."),
    };
  }

  revalidateNotificationPaths();
  return { success: "Sip! Semua notifikasi sudah ditandai terbaca." };
}

export async function deleteNotificationAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { error } = await supabase
    .from("notifications")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return {
      error: friendlyError(error.message, "Notifikasi belum berhasil dihapus. Coba lagi, ya."),
    };
  }

  revalidateNotificationPaths();
  return { success: "Notifikasi berhasil dihapus." };
}

export async function refreshNotificationsAction(): Promise<ActionResult> {
  try {
    const res = await syncAndGetNotifications();
    revalidateNotificationPaths();
    if (res.migrationMissing) {
      return {
        error:
          "Tabel notifikasi belum tersedia. Jalankan migrasi Phase 3 dulu di Supabase SQL Editor, ya.",
      };
    }
    return { success: "Sip! Semua pengingat keuanganmu sudah diperiksa ulang." };
  } catch {
    return { error: "Ada masalah saat memeriksa pengingat. Coba beberapa saat lagi, ya." };
  }
}
