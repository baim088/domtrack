import type { Metadata } from "next";
import { getAccountBalances } from "@/features/accounts/queries";
import { AccountsManager } from "@/features/accounts/components/accounts-manager";

export const metadata: Metadata = {
  title: "Akun & Dompet",
};

interface AccountsPageProps {
  searchParams: Promise<{ new?: string }>;
}

export default async function AccountsPage({ searchParams }: AccountsPageProps) {
  const [params, accounts] = await Promise.all([searchParams, getAccountBalances(true)]);
  return <AccountsManager accounts={accounts} autoOpenNew={params.new === "1"} />;
}
