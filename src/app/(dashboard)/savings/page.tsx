import type { Metadata } from "next";
import { getSavingsSummary } from "@/features/savings/queries";
import { SavingsManager } from "@/features/savings/components/savings-manager";

export const metadata: Metadata = {
  title: "Target Tabungan",
};

interface SavingsPageProps {
  searchParams: Promise<{ new?: string }>;
}

export default async function SavingsPage({ searchParams }: SavingsPageProps) {
  const [params, summary] = await Promise.all([searchParams, getSavingsSummary()]);
  return <SavingsManager summary={summary} autoOpenNew={params.new === "1"} />;
}
