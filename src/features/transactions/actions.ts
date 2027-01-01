"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { friendlyError, SESSION_EXPIRED_MESSAGE } from "@/lib/utils";
import type { ActionResult } from "@/features/accounts/actions";
import { syncNotificationsSafe } from "@/features/notifications/queries";
import { parseTransactionWithGemini, type AiQuickAddResult } from "./ai-quick-add";
import { RECEIPT_ALLOWED_TYPES, RECEIPT_MAX_BYTES, transactionSchema } from "./schemas";

function getExtensionFromMime(mime: string): string {
  switch (mime) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "application/pdf":
      return "pdf";
    default:
      return "bin";
  }
}

function validateReceiptFile(file: File | null): string | null {
  if (!file || file.size === 0) return null;
  if (file.size > RECEIPT_MAX_BYTES) {
    return "Ukuran file bukti transaksi maksimal 5 MB.";
  }
  if (!RECEIPT_ALLOWED_TYPES.includes(file.type as (typeof RECEIPT_ALLOWED_TYPES)[number])) {
    return "Format bukti transaksi harus JPG, PNG, WebP, atau PDF.";
  }
  return null;
}

export async function createTransactionAction(formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const parsed = transactionSchema.safeParse({
    type: formData.get("type"),
    title: formData.get("title"),
    amount: formData.get("amount"),
    account_id: formData.get("account_id"),
    category_id: formData.get("category_id"),
    transaction_date: formData.get("transaction_date"),
    note: formData.get("note") || null,
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const rawFile = formData.get("receipt");
  const receiptFile = rawFile instanceof File && rawFile.size > 0 ? rawFile : null;
  const fileError = validateReceiptFile(receiptFile);
  if (fileError) {
    return { fieldErrors: { receipt: [fileError] } };
  }

  let uploadedPath: string | null = null;
  if (receiptFile) {
    const ext = getExtensionFromMime(receiptFile.type);
    const filePath = `${user.id}/${crypto.randomUUID()}.${ext}`;
    const arrayBuffer = await receiptFile.arrayBuffer();
    const { error: uploadError } = await supabase.storage
      .from("receipts")
      .upload(filePath, arrayBuffer, {
        contentType: receiptFile.type,
        upsert: false,
      });

    if (uploadError) {
      return { error: "Yah, lampiran struk belum berhasil diunggah. Coba lagi, ya." };
    }
    uploadedPath = filePath;
  }

  const { error } = await supabase.from("transactions").insert({
    user_id: user.id,
    ...parsed.data,
    receipt_path: uploadedPath,
  });

  if (error) {
    if (uploadedPath) {
      await supabase.storage.from("receipts").remove([uploadedPath]);
    }
    return {
      error: friendlyError(error.message, "Yah, transaksi belum berhasil disimpan. Coba lagi, ya."),
    };
  }

  after(() => syncNotificationsSafe());

  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/accounts");
  revalidatePath(`/accounts/${parsed.data.account_id}`);
  revalidatePath("/reports");
  revalidatePath("/insights");
  revalidatePath("/notifications");
  return { success: "Sip! Transaksi berhasil disimpan." };
}

export async function updateTransactionAction(
  id: string,
  formData: FormData
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const parsed = transactionSchema.safeParse({
    type: formData.get("type"),
    title: formData.get("title"),
    amount: formData.get("amount"),
    account_id: formData.get("account_id"),
    category_id: formData.get("category_id"),
    transaction_date: formData.get("transaction_date"),
    note: formData.get("note") || null,
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const { data: existing } = await supabase
    .from("transactions")
    .select("account_id, receipt_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!existing) return { error: "Transaksi tidak ditemukan." };

  const rawFile = formData.get("receipt");
  const receiptFile = rawFile instanceof File && rawFile.size > 0 ? rawFile : null;
  const removeReceipt = formData.get("remove_receipt") === "true";

  const fileError = validateReceiptFile(receiptFile);
  if (fileError) {
    return { fieldErrors: { receipt: [fileError] } };
  }

  let nextReceiptPath = existing.receipt_path;
  let newlyUploadedPath: string | null = null;

  if (receiptFile) {
    const ext = getExtensionFromMime(receiptFile.type);
    const filePath = `${user.id}/${crypto.randomUUID()}.${ext}`;
    const arrayBuffer = await receiptFile.arrayBuffer();
    const { error: uploadError } = await supabase.storage
      .from("receipts")
      .upload(filePath, arrayBuffer, {
        contentType: receiptFile.type,
        upsert: false,
      });

    if (uploadError) {
      return { error: "Yah, lampiran struk baru belum berhasil diunggah. Coba lagi, ya." };
    }
    newlyUploadedPath = filePath;
    nextReceiptPath = filePath;
  } else if (removeReceipt) {
    nextReceiptPath = null;
  }

  const { error } = await supabase
    .from("transactions")
    .update({
      ...parsed.data,
      receipt_path: nextReceiptPath,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    if (newlyUploadedPath) {
      await supabase.storage.from("receipts").remove([newlyUploadedPath]);
    }
    return {
      error: friendlyError(
        error.message,
        "Yah, perubahan transaksimu belum berhasil disimpan. Coba lagi, ya."
      ),
    };
  }

  if (existing.receipt_path && (newlyUploadedPath || removeReceipt)) {
    await supabase.storage.from("receipts").remove([existing.receipt_path]);
  }

  after(() => syncNotificationsSafe());

  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/accounts");
  revalidatePath(`/accounts/${existing.account_id}`);
  revalidatePath(`/accounts/${parsed.data.account_id}`);
  revalidatePath("/reports");
  revalidatePath("/insights");
  revalidatePath("/notifications");
  return { success: "Sip! Transaksimu berhasil diperbarui." };
}

export async function deleteTransactionAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const { data: existing } = await supabase
    .from("transactions")
    .select("account_id, receipt_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!existing) return { error: "Transaksi tidak ditemukan." };

  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return {
      error: friendlyError(error.message, "Yah, transaksi belum berhasil dihapus. Coba lagi, ya."),
    };
  }

  if (existing.receipt_path) {
    await supabase.storage.from("receipts").remove([existing.receipt_path]);
  }

  revalidatePath("/");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/accounts");
  revalidatePath(`/accounts/${existing.account_id}`);
  revalidatePath("/reports");
  return { success: "Sip! Transaksi sudah dihapus dan saldo dompetmu disesuaikan." };
}

export async function parseQuickTransactionAction(rawText: string): Promise<AiQuickAddResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  const [accountsRes, categoriesRes] = await Promise.all([
    supabase
      .from("accounts")
      .select("id, name, type")
      .eq("user_id", user.id)
      .eq("is_archived", false)
      .order("created_at", { ascending: true }),
    supabase
      .from("categories")
      .select("id, name, type")
      .eq("user_id", user.id)
      .eq("is_archived", false)
      .order("name", { ascending: true }),
  ]);

  if (accountsRes.error || categoriesRes.error) {
    return { error: "Yah, data dompet dan kategori gagal dimuat. Coba lagi sebentar, ya." };
  }

  return parseTransactionWithGemini({
    text: rawText,
    userId: user.id,
    accounts: (accountsRes.data ?? []).map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
    })),
    categories: (categoriesRes.data ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type as "income" | "expense",
    })),
  });
}
