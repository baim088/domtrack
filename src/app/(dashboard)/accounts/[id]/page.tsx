import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowLeftRight, ReceiptText } from "lucide-react";
import { getAccountDetail } from "@/features/accounts/queries";
import { formatDateID, formatIDR, formatSignedIDR } from "@/lib/format";
import { ACCOUNT_TYPE_LABELS, getLucideIcon } from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/skeleton";

interface AccountDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AccountDetailPage({ params }: AccountDetailPageProps) {
  const { id } = await params;
  const { account, transactions, transfers } = await getAccountDetail(id);

  if (!account) {
    notFound();
  }

  const Icon = getLucideIcon(account.icon);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button asChild variant="secondary" size="icon" aria-label="Kembali ke daftar akun">
            <Link href="/accounts">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <span
            className="flex h-12 w-12 items-center justify-center border-2 border-black text-white shadow-[3px_3px_0_#000]"
            style={{ backgroundColor: account.color }}
          >
            <Icon className="h-6 w-6" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight">{account.name}</h1>
              <Badge>{ACCOUNT_TYPE_LABELS[account.type]}</Badge>
              {account.is_archived ? <Badge variant="warning">Arsip</Badge> : null}
            </div>
            <p className="text-sm text-[var(--ink-muted)]">
              Rincian saldo dan riwayat aktivitas akun
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <Button asChild variant="secondary" size="sm">
            <Link href="/transfers">Catat Transfer</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/transactions">Catat Transaksi</Link>
          </Button>
        </div>
      </div>

      {/* Balance Formula Breakdown */}
      <div className="grid gap-4 md:grid-cols-12">
        <Card className="border-[3px] bg-[var(--primary)] md:col-span-5">
          <CardContent className="py-5">
            <p className="text-xs font-bold uppercase tracking-wider text-black/80">Saldo Terkini</p>
            <p className="font-money mt-1 text-3xl font-extrabold text-black">
              {formatIDR(account.current_balance)}
            </p>
            <p className="mt-2 font-mono text-xs text-black/80">
              Saldo Awal: {formatIDR(account.initial_balance)}
            </p>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-4 md:col-span-7">
          <Card>
            <CardContent className="py-4">
              <p className="text-xs font-bold uppercase text-[var(--ink-muted)]">Total Pemasukan</p>
              <p className="font-money mt-1 text-lg font-bold text-[var(--success)]">
                +{formatIDR(account.total_income)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="py-4">
              <p className="text-xs font-bold uppercase text-[var(--ink-muted)]">Total Pengeluaran</p>
              <p className="font-money mt-1 text-lg font-bold text-[var(--danger)]">
                -{formatIDR(account.total_expense)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="py-4">
              <p className="text-xs font-bold uppercase text-[var(--ink-muted)]">Transfer Masuk</p>
              <p className="font-money mt-1 text-lg font-bold text-[var(--info)]">
                +{formatIDR(account.total_transfer_in)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="py-4">
              <p className="text-xs font-bold uppercase text-[var(--ink-muted)]">Transfer Keluar</p>
              <p className="font-money mt-1 text-lg font-bold text-[var(--ink)]">
                -{formatIDR(account.total_transfer_out)}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Transactions History */}
      <Card>
        <CardHeader>
          <CardTitle>Riwayat Transaksi ({transactions.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <EmptyState
              icon={ReceiptText}
              title="Belum ada transaksi di akun ini"
              description="Transaksi pemasukan dan pengeluaran yang menggunakan akun ini akan muncul di sini."
            />
          ) : (
            <div className="divide-y-2 divide-black border-2 border-black">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5"
                >
                  <div>
                    <p className="font-bold text-black">{tx.title}</p>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      {formatDateID(tx.transaction_date)} &middot; {tx.category?.name ?? "Kategori"}
                      {tx.note ? ` · ${tx.note}` : ""}
                    </p>
                  </div>
                  <p
                    className={`font-money text-sm font-extrabold ${
                      tx.type === "income" ? "text-[var(--success)]" : "text-[var(--danger)]"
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

      {/* Transfers History */}
      <Card>
        <CardHeader>
          <CardTitle>Riwayat Transfer Antar-Akun ({transfers.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {transfers.length === 0 ? (
            <EmptyState
              icon={ArrowLeftRight}
              title="Belum ada transfer di akun ini"
              description="Perpindahan dana masuk atau keluar yang melibatkan akun ini akan tercatat di sini."
            />
          ) : (
            <div className="divide-y-2 divide-black border-2 border-black">
              {transfers.map((tr) => {
                const isIncoming = tr.to_account_id === account.id;
                return (
                  <div
                    key={tr.id}
                    className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5"
                  >
                    <div>
                      <p className="font-bold text-black">
                        {isIncoming
                          ? `Dari ${tr.from_account?.name ?? "Akun"}`
                          : `Ke ${tr.to_account?.name ?? "Akun"}`}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                        {formatDateID(tr.transfer_date)}
                        {tr.note ? ` · ${tr.note}` : ""}
                      </p>
                    </div>
                    <p
                      className={`font-money text-sm font-extrabold ${
                        isIncoming ? "text-[var(--info)]" : "text-black"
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
  );
}
