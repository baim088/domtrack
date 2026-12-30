import { createClient } from "@/lib/supabase/server";
import { getMonthRange } from "@/lib/format";
import { toNumber } from "@/lib/utils";
import type { TransactionWithRelations } from "@/types/database.types";

export interface TransactionFilters {
  search?: string;
  type?: string;
  accountId?: string;
  categoryId?: string;
  month?: string; // YYYY-MM or "all"
}

export async function getTransactions(
  filters: TransactionFilters = {}
): Promise<TransactionWithRelations[]> {
  const supabase = await createClient();

  let query = supabase
    .from("transactions")
    .select(
      "*, account:accounts(id, name, type, icon, color), category:categories(id, name, type, icon, color)"
    )
    .order("transaction_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(200);

  if (filters.type === "income" || filters.type === "expense") {
    query = query.eq("type", filters.type);
  }

  if (filters.accountId && filters.accountId !== "all") {
    query = query.eq("account_id", filters.accountId);
  }

  if (filters.categoryId && filters.categoryId !== "all") {
    query = query.eq("category_id", filters.categoryId);
  }

  if (filters.month && filters.month !== "all" && /^\d{4}-\d{2}$/.test(filters.month)) {
    const { start, end } = getMonthRange(filters.month);
    query = query.gte("transaction_date", start).lte("transaction_date", end);
  }

  if (filters.search && filters.search.trim().length > 0) {
    const sanitized = filters.search.trim().replace(/[,%()]/g, "");
    if (sanitized.length > 0) {
      query = query.or(`title.ilike.%${sanitized}%,note.ilike.%${sanitized}%`);
    }
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const rows: TransactionWithRelations[] = (data ?? []).map((tx) => ({
    ...(tx as unknown as TransactionWithRelations),
    amount: toNumber(tx.amount),
    receipt_signed_url: null,
  }));

  const receiptPaths = rows
    .map((r) => r.receipt_path)
    .filter((p): p is string => Boolean(p));

  if (receiptPaths.length > 0) {
    const { data: signedList } = await supabase.storage
      .from("receipts")
      .createSignedUrls(receiptPaths, 3600);

    if (signedList) {
      const urlMap = new Map<string, string>();
      for (const item of signedList) {
        if (item.path && item.signedUrl) {
          urlMap.set(item.path, item.signedUrl);
        }
      }
      for (const row of rows) {
        if (row.receipt_path) {
          row.receipt_signed_url = urlMap.get(row.receipt_path) ?? null;
        }
      }
    }
  }

  return rows;
}
