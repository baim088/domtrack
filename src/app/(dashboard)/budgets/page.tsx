import type { Metadata } from "next";
import { getCategoryOptions } from "@/features/categories/queries";
import { getMonthlyBudgets } from "@/features/budgets/queries";
import { BudgetsManager } from "@/features/budgets/components/budgets-manager";
import { currentMonthISO } from "@/lib/format";

export const metadata: Metadata = {
  title: "Anggaran Bulanan",
};

interface BudgetsPageProps {
  searchParams: Promise<{ month?: string; new?: string }>;
}

export default async function BudgetsPage({ searchParams }: BudgetsPageProps) {
  const params = await searchParams;
  const month =
    params.month && /^\d{4}-\d{2}$/.test(params.month) ? params.month : currentMonthISO();

  const [summary, categories] = await Promise.all([
    getMonthlyBudgets(month),
    getCategoryOptions(false),
  ]);

  const expenseCategories = categories.filter((c) => c.type === "expense");

  return (
    <BudgetsManager
      summary={summary}
      expenseCategories={expenseCategories}
      autoOpenNew={params.new === "1"}
    />
  );
}
