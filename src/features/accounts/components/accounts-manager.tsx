"use client";

import * as React from "react";
import Link from "next/link";
import {
  Archive,
  ArrowUpRight,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Wallet,
} from "lucide-react";
import type { AccountBalanceRow } from "@/types/database.types";
import {
  createAccountAction,
  deleteOrArchiveAccountAction,
  restoreAccountAction,
  updateAccountAction,
  type ActionResult,
} from "@/features/accounts/actions";
import { formatIDR } from "@/lib/format";
import {
  ACCOUNT_TYPE_LABELS,
  CALM_COLOR_PALETTE,
  ICON_OPTIONS,
  getLucideIcon,
} from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError, Input, Label, NativeSelect } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/skeleton";

interface AccountsManagerProps {
  accounts: AccountBalanceRow[];
}

export function AccountsManager({ accounts }: AccountsManagerProps) {
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<AccountBalanceRow | null>(null);
  const [showArchived, setShowArchived] = React.useState(false);
  const [selectedIcon, setSelectedIcon] = React.useState("wallet");
  const [selectedColor, setSelectedColor] = React.useState("#3B82D6");
  const [feedback, setFeedback] = React.useState<ActionResult | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const activeAccounts = accounts.filter((a) => !a.is_archived);
  const archivedAccounts = accounts.filter((a) => a.is_archived);
  const totalActiveBalance = activeAccounts.reduce((sum, acc) => sum + acc.current_balance, 0);

  const openCreate = () => {
    setEditing(null);
    setSelectedIcon("wallet");
    setSelectedColor("#3B82D6");
    setFeedback(null);
    setDialogOpen(true);
  };

  const openEdit = (account: AccountBalanceRow) => {
    setEditing(account);
    setSelectedIcon(account.icon);
    setSelectedColor(account.color);
    setFeedback(null);
    setDialogOpen(true);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("icon", selectedIcon);
    formData.set("color", selectedColor);

    startTransition(async () => {
      const res = editing
        ? await updateAccountAction(editing.id, formData)
        : await createAccountAction(formData);
      setFeedback(res);
      if (res.success) {
        setDialogOpen(false);
      }
    });
  };

  const handleDeleteOrArchive = (account: AccountBalanceRow) => {
    const confirmText =
      account.activity_count > 0
        ? `Akun "${account.name}" memiliki ${account.activity_count} riwayat transaksi/transfer dan akan diarsipkan. Lanjutkan?`
        : `Hapus permanen akun "${account.name}"? Tindakan ini tidak bisa dibatalkan.`;

    if (!window.confirm(confirmText)) return;

    startTransition(async () => {
      const res = await deleteOrArchiveAccountAction(account.id);
      setFeedback(res);
    });
  };

  const handleRestore = (account: AccountBalanceRow) => {
    startTransition(async () => {
      const res = await restoreAccountAction(account.id);
      setFeedback(res);
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Wallet &amp; Account Management
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Akun &amp; Sumber Dana
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {archivedAccounts.length > 0 ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowArchived((v) => !v)}
            >
              <Archive className="h-4 w-4" />
              {showArchived ? "Sembunyikan Arsip" : `Arsip (${archivedAccounts.length})`}
            </Button>
          ) : null}
          <Button type="button" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Tambah Akun
          </Button>
        </div>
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

      {/* Summary Bar */}
      <Card className="border-[3px] bg-[var(--primary)]">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-black/80">
              Total Saldo Seluruh Akun Aktif ({activeAccounts.length} Akun)
            </p>
            <p className="font-money mt-1 text-3xl font-extrabold tracking-tight text-black sm:text-4xl">
              {formatIDR(totalActiveBalance)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(["cash", "bank", "e_wallet"] as const).map((type) => {
              const subtotal = activeAccounts
                .filter((a) => a.type === type)
                .reduce((sum, a) => sum + a.current_balance, 0);
              return (
                <div
                  key={type}
                  className="border-2 border-black bg-white px-3 py-2 shadow-[2px_2px_0_#000]"
                >
                  <p className="text-[11px] font-bold uppercase text-[var(--ink-muted)]">
                    {ACCOUNT_TYPE_LABELS[type]}
                  </p>
                  <p className="font-money text-sm font-bold text-black">{formatIDR(subtotal)}</p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Active Accounts Grid */}
      {activeAccounts.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="Belum ada akun sumber dana"
          description="Tambahkan dompet tunai, rekening bank, atau e-wallet agar pencatatan transaksi dan saldo otomatis aktif."
          action={
            <Button type="button" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Tambah Akun Pertama
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {activeAccounts.map((account) => {
            const Icon = getLucideIcon(account.icon);
            return (
              <Card key={account.id} className="flex flex-col justify-between">
                <CardHeader className="flex-row items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center border-2 border-black text-white shadow-[2px_2px_0_#000]"
                      style={{ backgroundColor: account.color }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <CardTitle className="text-base">{account.name}</CardTitle>
                      <div className="mt-1 flex items-center gap-2">
                        <Badge>{ACCOUNT_TYPE_LABELS[account.type]}</Badge>
                        <span className="font-mono text-xs text-[var(--ink-muted)]">
                          {account.activity_count} aktivitas
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      aria-label={`Ubah akun ${account.name}`}
                      onClick={() => openEdit(account)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      disabled={isPending}
                      aria-label={
                        account.activity_count > 0
                          ? `Arsipkan akun ${account.name}`
                          : `Hapus akun ${account.name}`
                      }
                      onClick={() => handleDeleteOrArchive(account)}
                    >
                      {account.activity_count > 0 ? (
                        <Archive className="h-4 w-4" />
                      ) : (
                        <Trash2 className="h-4 w-4 text-[var(--danger)]" />
                      )}
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                      Saldo Terkini
                    </p>
                    <p className="font-money mt-1 text-2xl font-extrabold text-black">
                      {formatIDR(account.current_balance)}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 border-t-2 border-black pt-3 text-xs">
                    <div>
                      <p className="text-[var(--ink-muted)]">Saldo Awal</p>
                      <p className="font-money font-bold">{formatIDR(account.initial_balance)}</p>
                    </div>
                    <div>
                      <p className="text-[var(--ink-muted)]">Masuk / Keluar</p>
                      <p className="font-money font-bold">
                        +{formatIDR(account.total_income + account.total_transfer_in)} / -
                        {formatIDR(account.total_expense + account.total_transfer_out)}
                      </p>
                    </div>
                  </div>

                  <Button asChild variant="secondary" size="sm" className="w-full justify-between">
                    <Link href={`/accounts/${account.id}`}>
                      Lihat Detail &amp; Riwayat Akun
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Archived Accounts Section */}
      {showArchived && archivedAccounts.length > 0 ? (
        <section className="space-y-3 border-t-2 border-black pt-6">
          <h2 className="text-lg font-bold">Akun Diarsipkan</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {archivedAccounts.map((account) => (
              <Card key={account.id} className="bg-[var(--surface-subtle)]">
                <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-bold">{account.name}</p>
                      <Badge variant="warning">Arsip</Badge>
                    </div>
                    <p className="font-money mt-1 text-sm font-semibold">
                      Saldo akhir: {formatIDR(account.current_balance)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button asChild variant="secondary" size="sm">
                      <Link href={`/accounts/${account.id}`}>Riwayat</Link>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={isPending}
                      onClick={() => handleRestore(account)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Aktifkan
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {/* Create / Edit Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Ubah Informasi Akun" : "Tambah Akun Sumber Dana"}</DialogTitle>
            <DialogDescription>
              Saldo akhir dihitung otomatis dari saldo awal, transaksi, dan transfer.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="acc-name">Nama Akun</Label>
              <Input
                id="acc-name"
                name="name"
                required
                defaultValue={editing?.name ?? ""}
                placeholder="Contoh: BCA Utama, GoPay, Dompet Tunai"
                hasError={Boolean(feedback?.fieldErrors?.name)}
              />
              <FieldError message={feedback?.fieldErrors?.name?.[0]} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="acc-type">Jenis Akun</Label>
                <NativeSelect
                  id="acc-type"
                  name="type"
                  defaultValue={editing?.type ?? "bank"}
                >
                  <option value="cash">Tunai (Cash)</option>
                  <option value="bank">Rekening Bank</option>
                  <option value="e_wallet">E-Wallet</option>
                </NativeSelect>
              </div>

              <div>
                <Label htmlFor="acc-balance">Saldo Awal (IDR)</Label>
                <Input
                  id="acc-balance"
                  name="initial_balance"
                  type="number"
                  step="1"
                  required
                  defaultValue={editing?.initial_balance ?? 0}
                  className="font-money"
                  hasError={Boolean(feedback?.fieldErrors?.initial_balance)}
                />
                <FieldError message={feedback?.fieldErrors?.initial_balance?.[0]} />
              </div>
            </div>

            <div>
              <Label>Warna Penanda</Label>
              <div className="flex flex-wrap gap-2">
                {CALM_COLOR_PALETTE.map((swatch) => (
                  <button
                    key={swatch.value}
                    type="button"
                    aria-label={swatch.label}
                    onClick={() => setSelectedColor(swatch.value)}
                    className={`h-8 w-8 border-2 border-black cursor-pointer ${
                      selectedColor === swatch.value
                        ? "shadow-[3px_3px_0_#000] -translate-x-0.5 -translate-y-0.5 ring-2 ring-black ring-offset-2"
                        : ""
                    }`}
                    style={{ backgroundColor: swatch.value }}
                  />
                ))}
              </div>
            </div>

            <div>
              <Label>Ikon Akun</Label>
              <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
                {ICON_OPTIONS.slice(0, 10).map((iconName) => {
                  const IconComp = getLucideIcon(iconName);
                  const active = selectedIcon === iconName;
                  return (
                    <button
                      key={iconName}
                      type="button"
                      aria-label={`Ikon ${iconName}`}
                      onClick={() => setSelectedIcon(iconName)}
                      className={`flex h-9 items-center justify-center border-2 border-black cursor-pointer ${
                        active ? "bg-[var(--primary)] shadow-[2px_2px_0_#000]" : "bg-white hover:bg-[var(--surface-subtle)]"
                      }`}
                    >
                      <IconComp className="h-4 w-4" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t-2 border-black pt-4">
              <Button type="button" variant="secondary" onClick={() => setDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Tambah Akun"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
