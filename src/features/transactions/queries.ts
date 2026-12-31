import { getServerSupabase } from "@/lib/supabase/auth-cache";
import { getMonthRange } from "@/lib/format";
import { toNumber } from "@/lib/utils";
import type { TransactionWithRelations } from "@/types/database.types";

const TX_COLUMNS =
  "id, user_id, account_id, category_id, type, amount, transaction_date, title, note, receipt_path, created_at, updated_at, account:accounts(id, name, type, icon, color), category:categories(id, name, type, icon, color)";

export const TRANSACTIONS_PAGE_SIZE = 25;

export interface TransactionFilters {
  search?: string;
  type?: string;
  accountId?: string;
  categoryId?: string;
  month?: string; // YYYY-MM or "all"
  page?: number;
  pageSize?: number;
}

export interface PaginatedTransactionsResult {
  items: TransactionWithRelations[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  totalIncome: number;
  totalExpense: number;
}

function applyTransactionFilters<T>(query: T, filters: TransactionFilters): T {
  let q = query as unknown as {
    eq: (col: string, val: string) => unknown;
    gte: (col: string, val: string) => unknown;
    lte: (col: string, val: string) => unknown;
    or: (expr: string) => unknown;
  };

  if (filters.type === "income" || filters.type === "expense") {
    q = q.eq("type", filters.type) as typeof q;
  }

  if (filters.accountId && filters.accountId !== "all") {
    q = q.eq("account_id", filters.accountId) as typeof q;
  }

  if (filters.categoryId && filters.categoryId !== "all") {
    q = q.eq("category_id", filters.categoryId) as typeof q;
  }

  if (filters.month && filters.month !== "all" && /^\d{4}-\d{2}$/.test(filters.month)) {
    const { start, end } = getMonthRange(filters.month);
    q = q.gte("transaction_date", start) as typeof q;
    q = q.lte("transaction_date", end) as typeof q;
  }

  if (filters.search && filters.search.trim().length > 0) {
    const sanitized = filters.search.trim().replace(/[,%()]/g, "");
    if (sanitized.length > 0) {
      q = q.or(`title.ilike.%${sanitized}%,note.ilike.%${sanitized}%`) as typeof q;
    }
  }

  return q as unknown as T;
}

export async function getTransactionsPage(
  filters: TransactionFilters = {}
): Promise<PaginatedTransactionsResult> {
  const supabase = await getServerSupabase();
  const pageSize = Math.max(10, Math.min(100, filters.pageSize ?? TRANSACTIONS_PAGE_SIZE));
  const requestedPage = Math.max(1, Math.floor(filters.page ?? 1));
  const from = (requestedPage - 1) * pageSize;
  const to = from + pageSize - 1;

  const pageQuery = applyTransactionFilters(
    supabase
      .from("transactions")
      .select(TX_COLUMNS, { count: "exact" })
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false })
      .range(from, to),
    filters
  );

  const summaryQuery = applyTransactionFilters(
    supabase.from("transactions").select("type, amount"),
    filters
  );

  const [pageRes, summaryRes] = await Promise.all([pageQuery, summaryQuery]);

  if (pageRes.error) throw new Error(pageRes.error.message);
  if (summaryRes.error) throw new Error(summaryRes.error.message);

  const totalCount = pageRes.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const page = Math.min(requestedPage, totalPages);

  let totalIncome = 0;
  let totalExpense = 0;
  for (const row of summaryRes.data ?? []) {
    const amt = toNumber(row.amount);
    if (row.type === "income") totalIncome += amt;
    else totalExpense += amt;
  }

  const rows: TransactionWithRelations[] = (pageRes.data ?? []).map((tx) => ({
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

  return {
    items: rows,
    page,
    pageSize,
    totalCount,
    totalPages,
    totalIncome,
    totalExpense,
  };
}

export async function getTransactions(
  filters: TransactionFilters = {}
): Promise<TransactionWithRelations[]> {
  const result = await getTransactionsPage({ ...filters, page: 1, pageSize: 100 });
  return result.items;
}
