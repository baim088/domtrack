import type { Metadata } from "next";
import { getAccountBalances } from "@/features/accounts/queries";
import { getCategoryOptions } from "@/features/categories/queries";
import {
  AI_DAILY_LIMIT,
  getAiRemainingToday,
  isAiQuickAddEnabled,
} from "@/features/transactions/ai-quick-add";
import { getTransactionsPage } from "@/features/transactions/queries";
import { currentMonthISO } from "@/lib/format";
import { getCachedUser } from "@/lib/supabase/auth-cache";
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
    page?: string;
    new?: string;
    prefillAccountId?: string;
  }>;
}

export default async function TransactionsPage({ searchParams }: TransactionsPageProps) {
  const params = await searchParams;
  const parsedPage = Number.parseInt(params.page ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const filters = {
    search: params.search ?? "",
    type: params.type ?? "all",
    accountId: params.accountId ?? "all",
    categoryId: params.categoryId ?? "all",
    month: params.month ?? currentMonthISO(),
    page,
  };

  const [txPage, accounts, categories, user] = await Promise.all([
    getTransactionsPage(filters),
    getAccountBalances(true),
    getCategoryOptions(true),
    getCachedUser(),
  ]);

  const aiEnabled = isAiQuickAddEnabled();
  const aiRemainingToday = user ? getAiRemainingToday(user.id) : AI_DAILY_LIMIT;

  return (
    <TransactionsManager
      transactions={txPage.items}
      accounts={accounts}
      categories={categories}
      initialFilters={{
        search: filters.search,
        type: filters.type,
        accountId: filters.accountId,
        categoryId: filters.categoryId,
        month: filters.month,
      }}
      pagination={{
        page: txPage.page,
        pageSize: txPage.pageSize,
        totalCount: txPage.totalCount,
        totalPages: txPage.totalPages,
        totalIncome: txPage.totalIncome,
        totalExpense: txPage.totalExpense,
      }}
      autoOpenNew={params.new === "1"}
      prefillAccountId={params.prefillAccountId}
      aiEnabled={aiEnabled}
      aiRemainingToday={aiRemainingToday}
    />
  );
}
