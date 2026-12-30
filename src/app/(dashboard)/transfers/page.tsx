import type { Metadata } from "next";
import { getAccountBalances } from "@/features/accounts/queries";
import { getTransfers } from "@/features/transfers/queries";
import { TransfersManager } from "@/features/transfers/components/transfers-manager";

export const metadata: Metadata = {
  title: "Transfer Antar-Akun",
};

export default async function TransfersPage() {
  const [accounts, transfers] = await Promise.all([
    getAccountBalances(false),
    getTransfers(100),
  ]);

  return <TransfersManager accounts={accounts} transfers={transfers} />;
}
