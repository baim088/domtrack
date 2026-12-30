"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeftRight, ArrowRight, Plus, Trash2 } from "lucide-react";
import type { AccountBalanceRow, TransferWithAccounts } from "@/types/database.types";
import { createTransferAction, deleteTransferAction } from "@/features/transfers/actions";
import type { ActionResult } from "@/features/accounts/actions";
import { formatDateID, formatIDR, todayISO } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError, Input, Label, NativeSelect, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/skeleton";

interface TransfersManagerProps {
  accounts: AccountBalanceRow[];
  transfers: TransferWithAccounts[];
}

export function TransfersManager({ accounts, transfers }: TransfersManagerProps) {
  const [fromId, setFromId] = React.useState(accounts[0]?.id ?? "");
  const [toId, setToId] = React.useState(accounts[1]?.id ?? "");
  const [feedback, setFeedback] = React.useState<ActionResult | null>(null);
  const [isPending, startTransition] = React.useTransition();
  const formRef = React.useRef<HTMLFormElement>(null);

  const selectedFrom = accounts.find((a) => a.id === fromId);
  const selectedTo = accounts.find((a) => a.id === toId);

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

  const handleDelete = (id: string) => {
    if (!window.confirm("Hapus riwayat transfer ini? Saldo kedua akun akan dikembalikan.")) return;
    startTransition(async () => {
      const res = await deleteTransferAction(id);
      setFeedback(res);
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          Fund Transfer
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Transfer Antar-Akun
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Transfer memindahkan saldo antar-akun milikmu dan tidak dihitung sebagai pemasukan atau
          pengeluaran.
        </p>
      </div>

      {feedback?.success ? (
        <div className="border-2 border-black bg-[var(--success-soft)] p-3 text-sm font-semibold">
          {feedback.success}
        </div>
      ) : null}
      {feedback?.error ? (
        <div role="alert" className="border-2 border-black bg-[var(--danger-soft)] p-3 text-sm font-semibold">
          {feedback.error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Transfer Form */}
        <Card className="border-[3px] lg:col-span-5">
          <CardHeader className="bg-[var(--info-soft)]">
            <CardTitle>Catat Transfer Baru</CardTitle>
            <CardDescription className="text-black/80">
              Pilih dua akun berbeda untuk memindahkan dana.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {accounts.length < 2 ? (
              <div className="space-y-3 border-2 border-dashed border-black p-4 text-sm">
                <p className="font-bold">Minimal butuh 2 akun aktif</p>
                <p className="text-[var(--ink-muted)]">
                  Saat ini kamu baru memiliki {accounts.length} akun aktif. Tambahkan akun lain
                  terlebih dahulu (misalnya Rekening Bank atau E-Wallet).
                </p>
                <Button asChild size="sm">
                  <Link href="/accounts">
                    <Plus className="h-4 w-4" />
                    Kelola Akun
                  </Link>
                </Button>
              </div>
            ) : (
              <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="from-acc">Akun Asal</Label>
                  <NativeSelect
                    id="from-acc"
                    name="from_account_id"
                    value={fromId}
                    onChange={(e) => setFromId(e.target.value)}
                    hasError={Boolean(feedback?.fieldErrors?.from_account_id)}
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} — {formatIDR(acc.current_balance)}
                      </option>
                    ))}
                  </NativeSelect>
                  {selectedFrom ? (
                    <p className="font-money mt-1 text-xs text-[var(--ink-muted)]">
                      Saldo saat ini: {formatIDR(selectedFrom.current_balance)}
                    </p>
                  ) : null}
                  <FieldError message={feedback?.fieldErrors?.from_account_id?.[0]} />
                </div>

                <div>
                  <Label htmlFor="to-acc">Akun Tujuan</Label>
                  <NativeSelect
                    id="to-acc"
                    name="to_account_id"
                    value={toId}
                    onChange={(e) => setToId(e.target.value)}
                    hasError={Boolean(feedback?.fieldErrors?.to_account_id)}
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} — {formatIDR(acc.current_balance)}
                      </option>
                    ))}
                  </NativeSelect>
                  {selectedTo ? (
                    <p className="font-money mt-1 text-xs text-[var(--ink-muted)]">
                      Saldo saat ini: {formatIDR(selectedTo.current_balance)}
                    </p>
                  ) : null}
                  <FieldError message={feedback?.fieldErrors?.to_account_id?.[0]} />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="tr-amount">Nominal (IDR)</Label>
                    <Input
                      id="tr-amount"
                      name="amount"
                      type="number"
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
                  <ArrowLeftRight className="h-4 w-4" />
                  {isPending ? "Memproses transfer..." : "Simpan Transfer"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        {/* Transfer History */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Riwayat Transfer ({transfers.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {transfers.length === 0 ? (
              <EmptyState
                icon={ArrowLeftRight}
                title="Belum ada riwayat transfer"
                description="Semua perpindahan dana antar dompet atau rekening akan tampil di sini."
              />
            ) : (
              <div className="divide-y-2 divide-black border-2 border-black">
                {transfers.map((tr) => (
                  <div
                    key={tr.id}
                    className="flex flex-wrap items-center justify-between gap-3 bg-white p-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
                        <Badge>{tr.from_account?.name ?? "Akun Asal"}</Badge>
                        <ArrowRight className="h-4 w-4 shrink-0" />
                        <Badge variant="info">{tr.to_account?.name ?? "Akun Tujuan"}</Badge>
                      </div>
                      <p className="text-xs text-[var(--ink-muted)]">
                        {formatDateID(tr.transfer_date)}
                        {tr.note ? ` · ${tr.note}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <p className="font-money text-base font-extrabold text-black">
                        {formatIDR(tr.amount)}
                      </p>
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon"
                        disabled={isPending}
                        aria-label="Hapus riwayat transfer"
                        onClick={() => handleDelete(tr.id)}
                      >
                        <Trash2 className="h-4 w-4 text-[var(--danger)]" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
