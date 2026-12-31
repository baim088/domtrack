import { getServerSupabase } from "@/lib/supabase/auth-cache";
import { toNumber } from "@/lib/utils";
import type { TransferWithAccounts } from "@/types/database.types";

export async function getTransfers(limit = 100): Promise<TransferWithAccounts[]> {
  const supabase = await getServerSupabase();
  const { data, error } = await supabase
    .from("transfers")
    .select(
      "id, user_id, from_account_id, to_account_id, amount, transfer_date, note, created_at, updated_at, from_account:accounts!transfers_from_account_id_fkey(id, name, type, icon, color), to_account:accounts!transfers_to_account_id_fkey(id, name, type, icon, color)"
    )
    .order("transfer_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => ({
    ...(row as unknown as TransferWithAccounts),
    amount: toNumber(row.amount),
  }));
}
