"use client";

import Link from "next/link";
import { ArrowRight, Plus, ReceiptText } from "lucide-react";
import type { TransactionWithRelations } from "@/types/database.types";
import { formatMonthLabel, formatSignedIDR } from "@/lib/format";
import { getContrastInk, getLucideIcon } from "@/lib/icons";
import { useDateFormat } from "@/components/preferences/date-format-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/skeleton";

interface RecentTransactionsCardProps {
  month: string;
  transactions: TransactionWithRelations[];
}

export function RecentTransactionsCard({ month, transactions }: RecentTransactionsCardProps) {
  const { formatDate } = useDateFormat();
  const monthLabel = formatMonthLabel(month);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="min-w-0">Transaksi Terbaru</CardTitle>
          <Link
            href={`/transactions?month=${month}`}
            className="group font-display -my-2 -mr-2 inline-flex min-h-[44px] shrink-0 items-center gap-1.5 border-2 border-transparent px-2 py-1 text-xs font-bold uppercase tracking-[0.05em] text-[var(--ink)] transition-[background-color,border-color,box-shadow] duration-150 ease-out hover:border-[var(--border-ink)] hover:bg-[var(--primary-soft)] hover:shadow-[2px_2px_0_var(--shadow-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:-my-1 lg:min-h-[36px]"
          >
            Semua Transaksi
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>
        <CardDescription>Aktivitas pemasukan dan pengeluaran pada {monthLabel}</CardDescription>
      </CardHeader>

      <CardContent className={transactions.length > 0 ? "p-0" : undefined}>
        {transactions.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="Belum ada catatan nih!"
            description="Yuk, mulai catat pemasukan dan pengeluaranmu supaya ringkasan keuangan langsung terisi."
            className="py-8"
            action={
              <Button asChild size="sm">
                <Link href="/transactions?new=1">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Tambah Transaksi
                </Link>
              </Button>
            }
          />
        ) : (
          <div className="divide-y-2 divide-[var(--border-ink)]">
            {transactions.map((tx) => {
              const CatIcon = getLucideIcon(tx.category?.icon);
              return (
                <div
                  key={tx.id}
                  className="flex flex-col gap-2 border-l-4 border-l-transparent bg-[var(--surface)] px-3.5 py-3 transition-[background-color,border-color] duration-150 ease-out hover:border-l-[var(--primary)] hover:bg-[var(--primary-soft)]/50 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-5 sm:py-3.5"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-[var(--border-ink)]"
                      style={{
                        backgroundColor: tx.category?.color ?? "#D4CFC4",
                        color: getContrastInk(tx.category?.color ?? "#D4CFC4"),
                      }}
                    >
                      <CatIcon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-bold text-[var(--ink)]">{tx.title}</p>
                        <Badge variant={tx.type === "income" ? "income" : "expense"}>
                          {tx.category?.name ?? "Kategori"}
                        </Badge>
                      </div>
                      <p className="mt-0.5 truncate font-mono text-xs text-[var(--ink-muted)]">
                        {formatDate(tx.transaction_date)} &middot; {tx.account?.name ?? "Dompet"}
                      </p>
                    </div>
                  </div>

                  <p
                    className={`font-money shrink-0 pl-12 text-right text-sm font-extrabold sm:pl-0 sm:text-base ${
                      tx.type === "income"
                        ? "text-[var(--income-text)]"
                        : "text-[var(--expense-text)]"
                    }`}
                  >
                    {formatSignedIDR(tx.amount, tx.type)}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
