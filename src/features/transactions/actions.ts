"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/features/accounts/actions";
import {
  RECEIPT_ALLOWED_TYPES,
  RECEIPT_MAX_BYTES,
  transactionSchema,
} from "./schemas";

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

  if (!user) return { error: "Sesi berakhir. Silakan masuk kembali." };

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
      return { error: `Gagal mengunggah bukti transaksi: ${uploadError.message}` };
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
    return { error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/accounts");
  revalidatePath(`/accounts/${parsed.data.account_id}`);
  revalidatePath("/reports");
  return { success: "Transaksi berhasil disimpan." };
}

export async function updateTransactionAction(
  id: string,
  formData: FormData
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sesi berakhir. Silakan masuk kembali." };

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
      return { error: `Gagal mengunggah bukti transaksi baru: ${uploadError.message}` };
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
    return { error: error.message };
  }

  if (existing.receipt_path && (newlyUploadedPath || removeReceipt)) {
    await supabase.storage.from("receipts").remove([existing.receipt_path]);
  }

  revalidatePath("/");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/accounts");
  revalidatePath(`/accounts/${existing.account_id}`);
  revalidatePath(`/accounts/${parsed.data.account_id}`);
  revalidatePath("/reports");
  return { success: "Transaksi berhasil diperbarui." };
}

export async function deleteTransactionAction(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Sesi berakhir. Silakan masuk kembali." };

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

  if (error) return { error: error.message };

  if (existing.receipt_path) {
    await supabase.storage.from("receipts").remove([existing.receipt_path]);
  }

  revalidatePath("/");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/accounts");
  revalidatePath(`/accounts/${existing.account_id}`);
  revalidatePath("/reports");
  return { success: "Transaksi berhasil dihapus dan saldo akun disesuaikan." };
}
