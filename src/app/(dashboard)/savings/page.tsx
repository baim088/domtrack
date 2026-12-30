import type { Metadata } from "next";
import { getSavingsSummary } from "@/features/savings/queries";
import { SavingsManager } from "@/features/savings/components/savings-manager";

export const metadata: Metadata = {
  title: "Target Tabungan",
};

export default async function SavingsPage() {
  const summary = await getSavingsSummary();
  return <SavingsManager summary={summary} />;
}
