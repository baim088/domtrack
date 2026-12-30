import { createClient } from "@/lib/supabase/server";
import { toNumber } from "@/lib/utils";
import type { TransferWithAccounts } from "@/types/database.types";

export async function getTransfers(limit = 100): Promise<TransferWithAccounts[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transfers")
    .select(
      "*, from_account:accounts!transfers_from_account_id_fkey(id, name, type, icon, color), to_account:accounts!transfers_to_account_id_fkey(id, name, type, icon, color)"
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
