import type { Metadata } from "next";
import { getDebtsSummary } from "@/features/debts/queries";
import { DebtsManager } from "@/features/debts/components/debts-manager";

export const metadata: Metadata = {
  title: "Utang dan Piutang",
};

interface DebtsPageProps {
  searchParams: Promise<{ new?: string }>;
}

export default async function DebtsPage({ searchParams }: DebtsPageProps) {
  const [params, summary] = await Promise.all([searchParams, getDebtsSummary()]);
  return <DebtsManager summary={summary} autoOpenNew={params.new === "1"} />;
}
