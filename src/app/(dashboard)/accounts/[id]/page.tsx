import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowLeftRight, Plus, ReceiptText } from "lucide-react";
import { getAccountDetail } from "@/features/accounts/queries";
import { getUserPreferences } from "@/features/settings/queries";
import { formatDateID, formatIDR, formatSignedIDR } from "@/lib/format";
import { ACCOUNT_TYPE_LABELS, getContrastInk, getLucideIcon } from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/skeleton";

interface AccountDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: AccountDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const { account } = await getAccountDetail(id);
  return {
    title: account?.name ? `${account.name}` : "Detail Dompet",
  };
}

export default async function AccountDetailPage({ params }: AccountDetailPageProps) {
  const { id } = await params;
  const [{ account, transactions, transfers }, prefState] = await Promise.all([
    getAccountDetail(id),
    getUserPreferences(),
  ]);
  const dateFormat = prefState.preferences.date_format;

  if (!account) {
    notFound();
  }

  const Icon = getLucideIcon(account.icon);

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <Button asChild variant="secondary" size="sm">
          <Link href="/accounts">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Dompet
          </Link>
        </Button>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-[var(--border-ink)] shadow-[2px_2px_0_var(--shadow-ink)]"
              style={{
                backgroundColor: account.color,
                color: getContrastInk(account.color),
              }}
            >
              <Icon className="h-6 w-6" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">{account.name}</h1>
                <Badge>{ACCOUNT_TYPE_LABELS[account.type]}</Badge>
                {account.is_archived ? <Badge variant="warning">Arsip</Badge> : null}
              </div>
              <p className="text-sm text-[var(--ink-muted)]">
                Rincian saldo dan riwayat aktivitas dompet ini
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button asChild variant="secondary" size="sm">
              <Link href={`/transfers?from=${account.id}`}>
                <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                Transfer
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href={`/transactions?new=1&prefillAccountId=${account.id}`}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Tambah Transaksi
              </Link>
            </Button>
          </div>
        </div>
      </div>

      <div className="grid gap-3.5 sm:gap-4 md:grid-cols-12">
        <Card elevation="hero" className="bg-[var(--surface)] md:col-span-5">
          <CardContent className="py-3.5 sm:py-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
              Saldo Terkini
            </p>
            <p className="font-money mt-1 text-3xl font-extrabold text-[var(--ink)]">
              {formatIDR(account.current_balance)}
            </p>
            <p className="mt-1.5 font-mono text-xs text-[var(--ink-muted)] sm:mt-2">
              Saldo Awal: {formatIDR(account.initial_balance)}
            </p>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:col-span-7">
          <Card elevation="flat">
            <CardContent className="py-3 sm:py-4">
              <p className="text-xs font-bold uppercase text-[var(--ink-muted)]">Total Pemasukan</p>
              <p className="font-money mt-1 text-lg font-bold text-[var(--income-text)]">
                +{formatIDR(account.total_income)}
              </p>
            </CardContent>
          </Card>
          <Card elevation="flat">
            <CardContent className="py-3 sm:py-4">
              <p className="text-xs font-bold uppercase text-[var(--ink-muted)]">
                Total Pengeluaran
              </p>
              <p className="font-money mt-1 text-lg font-bold text-[var(--expense-text)]">
                -{formatIDR(account.total_expense)}
              </p>
            </CardContent>
          </Card>
          <Card elevation="flat">
            <CardContent className="py-3 sm:py-4">
              <p className="text-xs font-bold uppercase text-[var(--ink-muted)]">Transfer Masuk</p>
              <p className="font-money mt-1 text-lg font-bold text-[var(--info-text)]">
                +{formatIDR(account.total_transfer_in)}
              </p>
            </CardContent>
          </Card>
          <Card elevation="flat">
            <CardContent className="py-3 sm:py-4">
              <p className="text-xs font-bold uppercase text-[var(--ink-muted)]">Transfer Keluar</p>
              <p className="font-money mt-1 text-lg font-bold text-[var(--ink)]">
                -{formatIDR(account.total_transfer_out)}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Riwayat Transaksi ({transactions.length})</CardTitle>
          </CardHeader>
          <CardContent className={transactions.length > 0 ? "p-0" : undefined}>
            {transactions.length === 0 ? (
              <EmptyState
                icon={ReceiptText}
                title="Belum ada transaksi di dompet ini"
                description="Transaksi pemasukan dan pengeluaran yang pakai dompet ini bakal muncul di sini."
              />
            ) : (
              <div className="divide-y-2 divide-black">
                {transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex flex-col gap-1.5 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-black">{tx.title}</p>
                      <p className="mt-0.5 break-words text-xs text-[var(--ink-muted)]">
                        {formatDateID(tx.transaction_date, dateFormat)} &middot;{" "}
                        {tx.category?.name ?? "Kategori"}
                        {tx.note ? ` · ${tx.note}` : ""}
                      </p>
                    </div>
                    <p
                      className={`font-money shrink-0 self-end text-sm font-extrabold sm:self-auto ${
                        tx.type === "income"
                          ? "text-[var(--income-text)]"
                          : "text-[var(--expense-text)]"
                      }`}
                    >
                      {formatSignedIDR(tx.amount, tx.type)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card elevation="flat" className="lg:col-span-5">
          <CardHeader className="bg-[var(--surface-subtle)]">
            <CardTitle>Riwayat Transfer ({transfers.length})</CardTitle>
          </CardHeader>
          <CardContent className={transfers.length > 0 ? "p-0" : undefined}>
            {transfers.length === 0 ? (
              <EmptyState
                icon={ArrowLeftRight}
                title="Belum ada transfer di dompet ini"
                description="Perpindahan dana masuk atau keluar yang lewat dompet ini bakal tercatat di sini."
              />
            ) : (
              <div className="divide-y-2 divide-black">
                {transfers.map((tr) => {
                  const isIncoming = tr.to_account_id === account.id;
                  return (
                    <div
                      key={tr.id}
                      className="flex flex-col gap-1.5 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold text-black">
                          {isIncoming
                            ? `Dari ${tr.from_account?.name ?? "Dompet"}`
                            : `Ke ${tr.to_account?.name ?? "Dompet"}`}
                        </p>
                        <p className="mt-0.5 break-words text-xs text-[var(--ink-muted)]">
                          {formatDateID(tr.transfer_date, dateFormat)}
                          {tr.note ? ` · ${tr.note}` : ""}
                        </p>
                      </div>
                      <p
                        className={`font-money shrink-0 self-end text-sm font-extrabold sm:self-auto ${
                          isIncoming ? "text-[var(--info-text)]" : "text-[var(--ink)]"
                        }`}
                      >
                        {isIncoming ? "+" : "-"}
                        {formatIDR(tr.amount)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
