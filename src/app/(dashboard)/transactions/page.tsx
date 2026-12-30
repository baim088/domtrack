import type { Metadata } from "next";
import { getAccountBalances } from "@/features/accounts/queries";
import { getCategories } from "@/features/categories/queries";
import { getTransactions } from "@/features/transactions/queries";
import { currentMonthISO } from "@/lib/format";
import { TransactionsManager } from "@/features/transactions/components/transactions-manager";

export const metadata: Metadata = {
  title: "Transaksi",
};

interface TransactionsPageProps {
  searchParams: Promise<{
    search?: string;
    type?: string;
    accountId?: string;
    categoryId?: string;
    month?: string;
    new?: string;
    prefillAccountId?: string;
  }>;
}

export default async function TransactionsPage({ searchParams }: TransactionsPageProps) {
  const params = await searchParams;
  const filters = {
    search: params.search ?? "",
    type: params.type ?? "all",
    accountId: params.accountId ?? "all",
    categoryId: params.categoryId ?? "all",
    month: params.month ?? currentMonthISO(),
  };

  const [transactions, accounts, categories] = await Promise.all([
    getTransactions(filters),
    getAccountBalances(true),
    getCategories(true),
  ]);

  return (
    <TransactionsManager
      transactions={transactions}
      accounts={accounts}
      categories={categories}
      initialFilters={filters}
      autoOpenNew={params.new === "1"}
      prefillAccountId={params.prefillAccountId}
    />
  );
}
