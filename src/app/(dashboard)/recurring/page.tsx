import type { Metadata } from "next";
import { getAccountBalances } from "@/features/accounts/queries";
import { getCategories } from "@/features/categories/queries";
import { getRecurringSummary } from "@/features/recurring/queries";
import { RecurringManager } from "@/features/recurring/components/recurring-manager";

export const metadata: Metadata = {
  title: "Transaksi Berulang",
};

interface RecurringPageProps {
  searchParams: Promise<{ new?: string }>;
}

export default async function RecurringPage({ searchParams }: RecurringPageProps) {
  const [params, summary, accounts, categories] = await Promise.all([
    searchParams,
    getRecurringSummary(),
    getAccountBalances(true),
    getCategories(true),
  ]);

  return (
    <RecurringManager
      summary={summary}
      accounts={accounts}
      categories={categories}
      autoOpenNew={params.new === "1"}
    />
  );
}
