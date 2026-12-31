"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeftRight, ArrowRight, Plus, Trash2 } from "lucide-react";
import type { AccountBalanceRow, TransferWithAccounts } from "@/types/database.types";
import { createTransferAction, deleteTransferAction } from "@/features/transfers/actions";
import type { ActionResult } from "@/features/accounts/actions";
import { formatIDR, todayISO } from "@/lib/format";
import { useDateFormat } from "@/components/preferences/date-format-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldError, Input, Label, Textarea } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/ui/skeleton";
import { FeedbackBanner } from "@/components/ui/feedback-banner";

interface TransfersManagerProps {
  accounts: AccountBalanceRow[];
  transfers: TransferWithAccounts[];
  initialFromAccountId?: string;
}

export function TransfersManager({
  accounts,
  transfers,
  initialFromAccountId,
}: TransfersManagerProps) {
  const { formatDate } = useDateFormat();
  const initialFrom =
    initialFromAccountId && accounts.some((a) => a.id === initialFromAccountId)
      ? initialFromAccountId
      : (accounts[0]?.id ?? "");
  const initialTo = accounts.find((a) => a.id !== initialFrom)?.id ?? "";

  const [fromId, setFromId] = React.useState(initialFrom);
  const [toId, setToId] = React.useState(initialTo);
  const [deleteTarget, setDeleteTarget] = React.useState<TransferWithAccounts | null>(null);
  const [feedback, setFeedback] = React.useState<ActionResult | null>(null);
  const [isPending, startTransition] = React.useTransition();
  const formRef = React.useRef<HTMLFormElement>(null);

  const destinationAccounts = accounts.filter((a) => a.id !== fromId);

  const handleFromChange = (nextFromId: string) => {
    setFromId(nextFromId);
    if (nextFromId === toId) {
      setToId(accounts.find((a) => a.id !== nextFromId)?.id ?? "");
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const res = await createTransferAction(formData);
      setFeedback(res);
      if (res.success) {
        formRef.current?.reset();
      }
    });
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    startTransition(async () => {
      const res = await deleteTransferAction(id);
      setFeedback(res);
      setDeleteTarget(null);
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          Pindah Saldo
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          Transfer Antardompet
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Pindahkan saldo antar dompet milikmu tanpa bikin catatan pemasukan atau pengeluaranmu ikut
          berubah.
        </p>
      </div>

      <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card elevation="hero" className="lg:col-span-5">
          <CardHeader className="bg-[var(--info-soft)]">
            <CardTitle>Catat Transfer Baru</CardTitle>
            <CardDescription className="text-[var(--ink)]/80">
              Pilih dua dompet berbeda untuk memindahkan saldo.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {accounts.length < 2 ? (
              <div className="space-y-3 border-2 border-dashed border-[var(--border-ink)] p-4 text-sm">
                <p className="font-bold">Minimal butuh 2 dompet aktif</p>
                <p className="text-[var(--ink-muted)]">
                  Saat ini kamu baru punya {accounts.length} dompet aktif. Tambahkan dompet lain
                  dulu ya (misalnya Rekening Bank atau E-Wallet).
                </p>
                <Button asChild size="sm">
                  <Link href="/accounts">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Kelola Dompet
                  </Link>
                </Button>
              </div>
            ) : (
              <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="from-acc">Dompet Asal</Label>
                  <Select name="from_account_id" value={fromId} onValueChange={handleFromChange}>
                    <SelectTrigger
                      id="from-acc"
                      hasError={Boolean(feedback?.fieldErrors?.from_account_id)}
                    >
                      <SelectValue placeholder="Pilih dompet asal" />
                    </SelectTrigger>
                    <SelectContent>
                      {accounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id}>
                          <span className="inline-flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className="inline-block h-3 w-3 shrink-0 border border-[var(--border-ink)]"
                              style={{ backgroundColor: acc.color }}
                            />
                            <span>
                              {acc.name} ({formatIDR(acc.current_balance)})
                            </span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError message={feedback?.fieldErrors?.from_account_id?.[0]} />
                </div>

                <div>
                  <Label htmlFor="to-acc">Dompet Tujuan</Label>
                  <Select name="to_account_id" value={toId} onValueChange={setToId}>
                    <SelectTrigger
                      id="to-acc"
                      hasError={Boolean(feedback?.fieldErrors?.to_account_id)}
                    >
                      <SelectValue placeholder="Pilih dompet tujuan" />
                    </SelectTrigger>
                    <SelectContent>
                      {destinationAccounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id}>
                          <span className="inline-flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className="inline-block h-3 w-3 shrink-0 border border-[var(--border-ink)]"
                              style={{ backgroundColor: acc.color }}
                            />
                            <span>
                              {acc.name} ({formatIDR(acc.current_balance)})
                            </span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError message={feedback?.fieldErrors?.to_account_id?.[0]} />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="tr-amount">Nominal (IDR)</Label>
                    <Input
                      id="tr-amount"
                      name="amount"
                      type="number"
                      inputMode="numeric"
                      min="1"
                      step="1"
                      required
                      placeholder="100000"
                      className="font-money"
                      hasError={Boolean(feedback?.fieldErrors?.amount)}
                    />
                    <FieldError message={feedback?.fieldErrors?.amount?.[0]} />
                  </div>

                  <div>
                    <Label htmlFor="tr-date">Tanggal Transfer</Label>
                    <Input
                      id="tr-date"
                      name="transfer_date"
                      type="date"
                      required
                      defaultValue={todayISO()}
                      hasError={Boolean(feedback?.fieldErrors?.transfer_date)}
                    />
                    <FieldError message={feedback?.fieldErrors?.transfer_date?.[0]} />
                  </div>
                </div>

                <div>
                  <Label htmlFor="tr-note">Catatan (Opsional)</Label>
                  <Textarea
                    id="tr-note"
                    name="note"
                    placeholder="Contoh: Top up e-wallet untuk makan minggu ini"
                  />
                </div>

                <Button type="submit" disabled={isPending} className="w-full">
                  <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                  {isPending ? "Memproses..." : "Simpan Transfer"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Riwayat Transfer ({transfers.length})</CardTitle>
          </CardHeader>
          <CardContent className={transfers.length > 0 ? "p-0" : undefined}>
            {transfers.length === 0 ? (
              <EmptyState
                icon={ArrowLeftRight}
                title="Belum ada riwayat transfer nih"
                description="Semua perpindahan saldo antar dompet atau rekeningmu bakal tercatat rapi di sini."
              />
            ) : (
              <div className="divide-y-2 divide-black">
                {transfers.map((tr) => (
                  <div
                    key={tr.id}
                    className="flex flex-col gap-3 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
                        <Badge className="max-w-full truncate">
                          {tr.from_account?.name ?? "Dompet Asal"}
                        </Badge>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <Badge variant="info" className="max-w-full truncate">
                          {tr.to_account?.name ?? "Dompet Tujuan"}
                        </Badge>
                      </div>
                      <p className="break-words text-xs text-[var(--ink-muted)]">
                        {formatDate(tr.transfer_date)}
                        {tr.note ? ` · ${tr.note}` : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center justify-between gap-3 border-t-2 border-[var(--border-ink)]/15 pt-2.5 sm:justify-end sm:border-t-0 sm:pt-0">
                      <p className="font-money text-base font-extrabold text-black">
                        {formatIDR(tr.amount)}
                      </p>
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon"
                        disabled={isPending}
                        aria-label="Hapus riwayat transfer"
                        onClick={() => setDeleteTarget(tr)}
                      >
                        <Trash2 className="h-4 w-4 text-[var(--expense-text)]" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Riwayat Transfer?"
        description={
          deleteTarget
            ? `Transfer ${formatIDR(deleteTarget.amount)} dari ${deleteTarget.from_account?.name ?? "Dompet Asal"} ke ${deleteTarget.to_account?.name ?? "Dompet Tujuan"} akan dihapus dan saldo kedua dompet disesuaikan kembali.`
            : ""
        }
        confirmLabel="Hapus Transfer"
        variant="danger"
        pending={isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
