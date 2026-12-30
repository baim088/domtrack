import type { Metadata } from "next";
import { getAccountBalances } from "@/features/accounts/queries";
import { AccountsManager } from "@/features/accounts/components/accounts-manager";

export const metadata: Metadata = {
  title: "Akun & Dompet",
};

export default async function AccountsPage() {
  const accounts = await getAccountBalances(true);
  return <AccountsManager accounts={accounts} />;
}
