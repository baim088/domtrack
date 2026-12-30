import type { Metadata } from "next";
import { getAccountBalances } from "@/features/accounts/queries";
import { getTransfers } from "@/features/transfers/queries";
import { TransfersManager } from "@/features/transfers/components/transfers-manager";

export const metadata: Metadata = {
  title: "Transfer Antardompet",
};

interface TransfersPageProps {
  searchParams: Promise<{ from?: string }>;
}

export default async function TransfersPage({ searchParams }: TransfersPageProps) {
  const params = await searchParams;
  const [accounts, transfers] = await Promise.all([
    getAccountBalances(false),
    getTransfers(100),
  ]);

  return (
    <TransfersManager
      accounts={accounts}
      transfers={transfers}
      initialFromAccountId={params.from}
    />
  );
}
