"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Archive, ArrowUpRight, Pencil, Plus, RotateCcw, Trash2, Wallet } from "lucide-react";
import type { AccountBalanceRow, AccountType } from "@/types/database.types";
import {
  createAccountAction,
  deleteOrArchiveAccountAction,
  restoreAccountAction,
  updateAccountAction,
  type ActionResult,
} from "@/features/accounts/actions";
import { formatIDR } from "@/lib/format";
import {
  ACCOUNT_TYPE_ICONS,
  ACCOUNT_TYPE_LABELS,
  CALM_COLOR_PALETTE,
  getContrastInk,
  getLucideIcon,
} from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError, Input, Label } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/ui/skeleton";
import { FeedbackBanner } from "@/components/ui/feedback-banner";

interface AccountsManagerProps {
  accounts: AccountBalanceRow[];
  autoOpenNew?: boolean;
}

export function AccountsManager({ accounts, autoOpenNew = false }: AccountsManagerProps) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<AccountBalanceRow | null>(null);
  const [confirmTarget, setConfirmTarget] = React.useState<AccountBalanceRow | null>(null);
  const [showArchived, setShowArchived] = React.useState(false);
  const [accountType, setAccountType] = React.useState<AccountType>("bank");
  const [selectedColor, setSelectedColor] = React.useState("#8EC5E8");
  const [feedback, setFeedback] = React.useState<ActionResult | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const activeAccounts = accounts.filter((a) => !a.is_archived);
  const archivedAccounts = accounts.filter((a) => a.is_archived);
  const totalActiveBalance = activeAccounts.reduce((sum, acc) => sum + acc.current_balance, 0);

  const openCreate = React.useCallback(() => {
    setEditing(null);
    setAccountType("bank");
    setSelectedColor("#8EC5E8");
    setFeedback(null);
    setDialogOpen(true);
  }, []);

  const handledAutoOpenRef = React.useRef(false);
  React.useEffect(() => {
    if (!autoOpenNew || handledAutoOpenRef.current) return;
    handledAutoOpenRef.current = true;
    openCreate();
    router.replace("/accounts", { scroll: false });
  }, [autoOpenNew, openCreate, router]);

  const openEdit = (account: AccountBalanceRow) => {
    setEditing(account);
    setAccountType(account.type);
    setSelectedColor(account.color);
    setFeedback(null);
    setDialogOpen(true);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("type", accountType);
    formData.set("icon", ACCOUNT_TYPE_ICONS[accountType]);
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

  const confirmDeleteOrArchive = () => {
    if (!confirmTarget) return;
    const target = confirmTarget;
    startTransition(async () => {
      const res = await deleteOrArchiveAccountAction(target.id);
      setFeedback(res);
      setConfirmTarget(null);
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
            Kelola Dompet
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Daftar Dompet</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Pantau saldo tunai, rekening bank, dan e-wallet kamu dari satu tempat.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {archivedAccounts.length > 0 ? (
            <Button type="button" variant="secondary" onClick={() => setShowArchived((v) => !v)}>
              <Archive className="h-4 w-4" aria-hidden="true" />
              {showArchived ? "Sembunyikan Arsip" : `Arsip (${archivedAccounts.length})`}
            </Button>
          ) : null}
          <Button type="button" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Dompet
          </Button>
        </div>
      </div>

      <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <Card elevation="hero" className="bg-[var(--surface)]">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 py-3.5 sm:gap-4 sm:py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
              Total Saldo Seluruh Dompet Aktif ({activeAccounts.length} Dompet)
            </p>
            <p className="font-money mt-1 text-3xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl">
              {formatIDR(totalActiveBalance)}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {(["cash", "bank", "e_wallet"] as const).map((type) => {
              const subtotal = activeAccounts
                .filter((a) => a.type === type)
                .reduce((sum, a) => sum + a.current_balance, 0);
              return (
                <div
                  key={type}
                  className="border-2 border-[var(--border-ink)] bg-[var(--canvas)] px-3 py-2"
                >
                  <p className="text-[11px] font-bold uppercase text-[var(--ink-muted)]">
                    {ACCOUNT_TYPE_LABELS[type]}
                  </p>
                  <p className="font-money text-sm font-bold text-[var(--ink)]">
                    {formatIDR(subtotal)}
                  </p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {activeAccounts.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="Kamu belum punya dompet nih"
          description="Yuk, tambahkan dompet tunai, rekening bank, atau e-wallet supaya catatan transaksi dan saldomu langsung terpantau."
          action={
            <Button type="button" onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Dompet
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {activeAccounts.map((account) => {
            const Icon = getLucideIcon(account.icon);
            return (
              <Card key={account.id} interactive className="flex flex-col justify-between">
                <CardHeader className="flex-row items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-11 w-11 shrink-0 items-center justify-center border-2 border-[var(--border-ink)]"
                      style={{
                        backgroundColor: account.color,
                        color: getContrastInk(account.color),
                      }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base">{account.name}</CardTitle>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <Badge>{ACCOUNT_TYPE_LABELS[account.type]}</Badge>
                        <span className="font-mono text-xs text-[var(--ink-muted)]">
                          {account.activity_count} aktivitas
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      aria-label={`Ubah dompet ${account.name}`}
                      onClick={() => openEdit(account)}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      disabled={isPending}
                      aria-label={
                        account.activity_count > 0
                          ? `Arsipkan dompet ${account.name}`
                          : `Hapus dompet ${account.name}`
                      }
                      onClick={() => setConfirmTarget(account)}
                    >
                      {account.activity_count > 0 ? (
                        <Archive className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Trash2 className="h-4 w-4 text-[var(--expense-text)]" aria-hidden="true" />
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

                  <div className="grid grid-cols-3 gap-2 border-t-2 border-black pt-3 text-xs">
                    <div className="min-w-0">
                      <p className="text-[var(--ink-muted)]">Saldo Awal</p>
                      <p className="font-money truncate font-bold">
                        {formatIDR(account.initial_balance)}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[var(--ink-muted)]">Masuk</p>
                      <p className="font-money truncate font-bold text-[var(--income-text)]">
                        +{formatIDR(account.total_income + account.total_transfer_in)}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[var(--ink-muted)]">Keluar</p>
                      <p className="font-money truncate font-bold text-[var(--expense-text)]">
                        -{formatIDR(account.total_expense + account.total_transfer_out)}
                      </p>
                    </div>
                  </div>

                  <Button asChild variant="secondary" size="sm" className="w-full justify-between">
                    <Link href={`/accounts/${account.id}`}>
                      Detail Dompet
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {showArchived && archivedAccounts.length > 0 ? (
        <section className="space-y-3 border-t-2 border-black pt-6">
          <h2 className="text-lg font-bold">Dompet Diarsipkan</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {archivedAccounts.map((account) => (
              <Card key={account.id} elevation="flat" className="bg-[var(--surface-subtle)]">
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
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Aktifkan
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Ubah Info Dompet" : "Tambah Dompet Baru"}</DialogTitle>
            <DialogDescription>
              Saldo terkini dihitung otomatis dari saldo awal, transaksi, dan transfer kamu.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
            <div className="min-w-0">
              <Label htmlFor="acc-name">Nama Dompet</Label>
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

            <div className="space-y-1.5">
              <div className="grid grid-cols-12 items-start gap-2.5 sm:gap-4">
                <div className="col-span-5 min-w-0 sm:col-span-6">
                  <Label htmlFor="acc-type">Jenis</Label>
                  <Select
                    name="type"
                    value={accountType}
                    onValueChange={(value) => setAccountType(value as AccountType)}
                  >
                    <SelectTrigger id="acc-type">
                      <SelectValue placeholder="Pilih jenis" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cash">Tunai</SelectItem>
                      <SelectItem value="bank">Rekening Bank</SelectItem>
                      <SelectItem value="e_wallet">E-Wallet</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="col-span-7 min-w-0 sm:col-span-6">
                  <Label htmlFor="acc-balance">Saldo Awal (IDR)</Label>
                  <Input
                    id="acc-balance"
                    name="initial_balance"
                    type="number"
                    inputMode="numeric"
                    step="1"
                    required
                    defaultValue={editing?.initial_balance ?? 0}
                    className="font-money"
                    hasError={Boolean(feedback?.fieldErrors?.initial_balance)}
                  />
                  <FieldError message={feedback?.fieldErrors?.initial_balance?.[0]} />
                </div>
              </div>
              <p className="text-xs text-[var(--ink-muted)]">
                Ikon dompet otomatis menyesuaikan jenisnya.
              </p>
            </div>

            <div>
              <Label>Warna Penanda</Label>
              <div className="flex flex-wrap gap-2">
                {CALM_COLOR_PALETTE.map((swatch) => (
                  <button
                    key={swatch.value}
                    type="button"
                    title={swatch.label}
                    aria-label={swatch.label}
                    aria-pressed={selectedColor === swatch.value}
                    onClick={() => setSelectedColor(swatch.value)}
                    className={`h-11 w-11 border-2 border-[var(--border-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] sm:h-9 sm:w-9 ${
                      selectedColor === swatch.value
                        ? "shadow-[3px_3px_0_var(--shadow-ink)] ring-2 ring-[var(--border-ink)] ring-offset-2"
                        : ""
                    }`}
                    style={{ backgroundColor: swatch.value }}
                  />
                ))}
              </div>
            </div>

            <div className="sticky -bottom-4 -mx-4 flex justify-end gap-2 border-t-2 border-[var(--border-ink)] bg-[var(--surface)] px-4 py-3 sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-4">
              <Button type="button" variant="secondary" onClick={() => setDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Menyimpan..." : editing ? "Simpan" : "Tambah Dompet"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
        title={
          confirmTarget && confirmTarget.activity_count > 0
            ? "Arsipkan Dompet?"
            : "Hapus Dompet Permanen?"
        }
        description={
          confirmTarget && confirmTarget.activity_count > 0
            ? `Dompet "${confirmTarget.name}" punya ${confirmTarget.activity_count} riwayat transaksi atau transfer, jadi akan diarsipkan supaya saldomu tetap akurat.`
            : `Dompet "${confirmTarget?.name ?? ""}" belum punya transaksi dan akan dihapus permanen.`
        }
        confirmLabel={
          confirmTarget && confirmTarget.activity_count > 0 ? "Arsipkan" : "Hapus Permanen"
        }
        variant={confirmTarget && confirmTarget.activity_count > 0 ? "primary" : "danger"}
        pending={isPending}
        onConfirm={confirmDeleteOrArchive}
      />
    </div>
  );
}
