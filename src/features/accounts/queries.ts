import { cache } from "react";
import { getServerSupabase } from "@/lib/supabase/auth-cache";
import { isUuid, toNumber } from "@/lib/utils";
import type {
  AccountBalanceRow,
  TransactionWithRelations,
  TransferWithAccounts,
} from "@/types/database.types";

function normalizeBalanceRow(row: Record<string, unknown>): AccountBalanceRow {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    name: String(row.name),
    type: row.type as AccountBalanceRow["type"],
    initial_balance: toNumber(row.initial_balance),
    icon: String(row.icon ?? "wallet"),
    color: String(row.color ?? "#3B82D6"),
    is_archived: Boolean(row.is_archived),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    total_income: toNumber(row.total_income),
    total_expense: toNumber(row.total_expense),
    total_transfer_in: toNumber(row.total_transfer_in),
    total_transfer_out: toNumber(row.total_transfer_out),
    current_balance: toNumber(row.current_balance),
    activity_count: toNumber(row.activity_count),
  };
}

export async function getAccountBalances(includeArchived = false): Promise<AccountBalanceRow[]> {
  const supabase = await getServerSupabase();
  let query = supabase
    .from("account_balances")
    .select(
      "id, user_id, name, type, initial_balance, icon, color, is_archived, created_at, updated_at, total_income, total_expense, total_transfer_in, total_transfer_out, current_balance, activity_count"
    )
    .order("is_archived", { ascending: true })
    .order("created_at", { ascending: true });

  if (!includeArchived) {
    query = query.eq("is_archived", false);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => normalizeBalanceRow(row as unknown as Record<string, unknown>));
}

/**
 * Lightweight account list for dropdowns (no aggregate balance view scan).
 */
export async function getAccountOptions(includeArchived = false): Promise<AccountBalanceRow[]> {
  const supabase = await getServerSupabase();
  let query = supabase
    .from("accounts")
    .select(
      "id, user_id, name, type, initial_balance, icon, color, is_archived, created_at, updated_at"
    )
    .order("is_archived", { ascending: true })
    .order("created_at", { ascending: true });

  if (!includeArchived) {
    query = query.eq("is_archived", false);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  return (data ?? []).map((row) =>
    normalizeBalanceRow({
      ...(row as unknown as Record<string, unknown>),
      total_income: 0,
      total_expense: 0,
      total_transfer_in: 0,
      total_transfer_out: 0,
      current_balance: row.initial_balance,
      activity_count: 0,
    })
  );
}

export const getAccountDetail = cache(
  async (
    accountId: string
  ): Promise<{
    account: AccountBalanceRow | null;
    transactions: TransactionWithRelations[];
    transfers: TransferWithAccounts[];
  }> => {
    if (!isUuid(accountId)) {
      return { account: null, transactions: [], transfers: [] };
    }

    const supabase = await getServerSupabase();

    const { data: accountData, error: accountError } = await supabase
      .from("account_balances")
      .select(
        "id, user_id, name, type, initial_balance, icon, color, is_archived, created_at, updated_at, total_income, total_expense, total_transfer_in, total_transfer_out, current_balance, activity_count"
      )
      .eq("id", accountId)
      .maybeSingle();

    if (accountError) throw new Error(accountError.message);
    if (!accountData) {
      return { account: null, transactions: [], transfers: [] };
    }

    const [{ data: txData, error: txError }, { data: trData, error: trError }] = await Promise.all([
      supabase
        .from("transactions")
        .select(
          "id, user_id, account_id, category_id, type, amount, transaction_date, title, note, receipt_path, created_at, updated_at, account:accounts(id, name, type, icon, color), category:categories(id, name, type, icon, color)"
        )
        .eq("account_id", accountId)
        .order("transaction_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("transfers")
        .select(
          "id, user_id, from_account_id, to_account_id, amount, transfer_date, note, created_at, updated_at, from_account:accounts!transfers_from_account_id_fkey(id, name, type, icon, color), to_account:accounts!transfers_to_account_id_fkey(id, name, type, icon, color)"
        )
        .or(`from_account_id.eq.${accountId},to_account_id.eq.${accountId}`)
        .order("transfer_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(100),
    ]);

    if (txError) throw new Error(txError.message);
    if (trError) throw new Error(trError.message);

    const transactions = (txData ?? []).map((tx) => ({
      ...(tx as unknown as TransactionWithRelations),
      amount: toNumber(tx.amount),
    }));

    const transfers = (trData ?? []).map((tr) => ({
      ...(tr as unknown as TransferWithAccounts),
      amount: toNumber(tr.amount),
    }));

    return {
      account: normalizeBalanceRow(accountData as unknown as Record<string, unknown>),
      transactions,
      transfers,
    };
  }
);
