"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  HandCoins,
  History,
  Pencil,
  Plus,
  Trash2,
  User,
} from "lucide-react";
import type { DebtPaymentRow, DebtType } from "@/types/database.types";
import type { ActionResult } from "@/features/accounts/actions";
import type { DebtsSummary, DebtWithPayments } from "@/features/debts/queries";
import {
  addDebtPaymentAction,
  createDebtAction,
  deleteDebtAction,
  deleteDebtPaymentAction,
  updateDebtAction,
} from "@/features/debts/actions";
import { formatIDR, todayISO } from "@/lib/format";
import { useDateFormat } from "@/components/preferences/date-format-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError, Input, Label, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/skeleton";
import { FeedbackBanner } from "@/components/ui/feedback-banner";

type DebtFilter = "all" | "debt" | "receivable" | "paid";

interface DebtsManagerProps {
  summary: DebtsSummary;
  autoOpenNew?: boolean;
}

export function DebtsManager({ summary, autoOpenNew = false }: DebtsManagerProps) {
  const router = useRouter();
  const { formatDate } = useDateFormat();
  const [filter, setFilter] = React.useState<DebtFilter>("all");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<DebtWithPayments | null>(null);
  const [debtType, setDebtType] = React.useState<DebtType>("debt");
  const [showOptionalFields, setShowOptionalFields] = React.useState(false);

  const [payTarget, setPayTarget] = React.useState<DebtWithPayments | null>(null);
  const [payAmountInput, setPayAmountInput] = React.useState("");
  const [historyTarget, setHistoryTarget] = React.useState<DebtWithPayments | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<DebtWithPayments | null>(null);
  const [deletePaymentTarget, setDeletePaymentTarget] = React.useState<DebtPaymentRow | null>(null);

  const [feedback, setFeedback] = React.useState<ActionResult | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const openCreate = React.useCallback(() => {
    setEditing(null);
    setDebtType("debt");
    setShowOptionalFields(false);
    setFeedback(null);
    setDialogOpen(true);
  }, []);

  const handledAutoOpenRef = React.useRef(false);
  React.useEffect(() => {
    if (!autoOpenNew || handledAutoOpenRef.current) return;
    handledAutoOpenRef.current = true;
    openCreate();
    router.replace("/debts", { scroll: false });
  }, [autoOpenNew, openCreate, router]);

  const openEdit = (item: DebtWithPayments) => {
    setEditing(item);
    setDebtType(item.type);
    setShowOptionalFields(Boolean(item.note));
    setFeedback(null);
    setDialogOpen(true);
  };

  const openPayment = (item: DebtWithPayments) => {
    setPayTarget(item);
    setPayAmountInput("");
    setFeedback(null);
  };

  const filteredItems = summary.items.filter((item) => {
    if (filter === "debt") return item.type === "debt" && item.status !== "paid";
    if (filter === "receivable") return item.type === "receivable" && item.status !== "paid";
    if (filter === "paid") return item.status === "paid";
    return true;
  });

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("type", debtType);

    startTransition(async () => {
      const res = editing
        ? await updateDebtAction(editing.id, formData)
        : await createDebtAction(formData);
      setFeedback(res);
      if (res.success) setDialogOpen(false);
    });
  };

  const handlePaymentSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!payTarget) return;
    const formData = new FormData(event.currentTarget);
    formData.set("debt_id", payTarget.id);

    startTransition(async () => {
      const res = await addDebtPaymentAction(formData);
      setFeedback(res);
      if (res.success) setPayTarget(null);
    });
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    startTransition(async () => {
      const res = await deleteDebtAction(id);
      setFeedback(res);
      setDeleteTarget(null);
    });
  };

  const confirmDeletePayment = () => {
    if (!deletePaymentTarget) return;
    const id = deletePaymentTarget.id;
    startTransition(async () => {
      const res = await deleteDebtPaymentAction(id);
      setFeedback(res);
      setDeletePaymentTarget(null);
      setHistoryTarget(null);
    });
  };

  return (
    <div className="space-y-6 nb-enter">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Catatan Pinjaman
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Utang dan Piutang</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Catat pinjaman pribadi, pantau cicilan, dan cek jatuh temponya biar nggak kelewat.
          </p>
        </div>

        <Button type="button" onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Catatan
        </Button>
      </div>

      {summary.migrationMissing ? (
        <div
          role="alert"
          className="border-2 border-[var(--border-ink)] bg-[var(--warning-soft)] p-4 text-sm"
        >
          <p className="font-bold">Tabel Phase 2C belum tersedia di Supabase.</p>
          <p className="mt-1 text-[var(--ink-muted)]">
            Jalankan file{" "}
            <code className="font-mono font-bold">
              supabase/migrations/0004_phase2c_debts_wishlist.sql
            </code>{" "}
            di Supabase SQL Editor, lalu muat ulang halaman ini.
          </p>
        </div>
      ) : null}

      <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <div className="grid gap-3.5 sm:gap-4 md:grid-cols-3">
        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
            <div>
              <Badge variant="expense">Sisa Utang</Badge>
            </div>
            <div>
              <p className="font-money text-2xl font-extrabold text-[var(--expense-text)]">
                {formatIDR(summary.totalDebtRemaining)}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                Total pinjaman yang masih perlu kamu bayar
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
            <div>
              <Badge variant="income">Sisa Piutang</Badge>
            </div>
            <div>
              <p className="font-money text-2xl font-extrabold text-[var(--income-text)]">
                {formatIDR(summary.totalReceivableRemaining)}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                Total dana yang dipinjamkan ke pihak lain
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
            <div>
              <Badge variant={summary.overdueCount > 0 ? "expense" : "default"}>
                Status Tagihan
              </Badge>
            </div>
            <div>
              <p className="font-money text-2xl font-extrabold text-[var(--ink)]">
                {summary.activeCount}{" "}
                <span className="text-sm font-bold text-[var(--ink-muted)]">aktif</span>
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                {summary.overdueCount > 0
                  ? `${summary.overdueCount} melewati jatuh tempo · ${summary.paidCount} lunas`
                  : `${summary.paidCount} catatan sudah lunas`}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div
        role="tablist"
        aria-label="Filter catatan utang dan piutang"
        className="flex flex-wrap gap-2"
      >
        {(
          [
            { value: "all", label: `Semua (${summary.items.length})` },
            {
              value: "debt",
              label: `Utang Aktif (${summary.items.filter((i) => i.type === "debt" && i.status !== "paid").length})`,
            },
            {
              value: "receivable",
              label: `Piutang Aktif (${summary.items.filter((i) => i.type === "receivable" && i.status !== "paid").length})`,
            },
            { value: "paid", label: `Lunas (${summary.paidCount})` },
          ] as const
        ).map((tab) => {
          const active = filter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.value)}
              className={`font-display min-h-[44px] border-2 border-[var(--border-ink)] px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.05em] transition-[transform,box-shadow,background-color] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:min-h-[40px] ${
                active
                  ? "bg-[var(--primary)] text-[var(--ink)] shadow-[3px_3px_0_var(--shadow-ink)]"
                  : "bg-[var(--surface)] text-[var(--ink)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[var(--primary-soft)] hover:shadow-[2px_2px_0_var(--shadow-ink)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {filteredItems.length === 0 ? (
        <EmptyState
          icon={HandCoins}
          title={
            summary.items.length === 0
              ? "Belum ada catatan utang atau piutang nih"
              : "Belum ada catatan di tab ini"
          }
          description={
            summary.items.length === 0
              ? "Catat uang yang kamu pinjam atau pinjamkan supaya status pelunasan dan tanggal jatuh temponya selalu terpantau."
              : "Coba cek tab lain untuk melihat catatanmu yang tersimpan, ya."
          }
          action={
            summary.items.length === 0 ? (
              <Button type="button" onClick={openCreate}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Tambah Catatan
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredItems.map((item) => {
            const barWidth = Math.min(100, Math.max(item.paid_amount > 0 ? 3 : 0, item.percentage));
            const barColor =
              item.status === "paid"
                ? "var(--success)"
                : item.type === "debt"
                  ? "var(--danger)"
                  : "var(--info)";

            return (
              <Card key={item.id} interactive className="flex flex-col justify-between">
                <CardHeader className="flex-row items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={item.type === "debt" ? "expense" : "income"}>
                        {item.type === "debt" ? "Utang" : "Piutang"}
                      </Badge>
                      {item.status === "paid" ? (
                        <Badge variant="income">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Lunas
                        </Badge>
                      ) : item.status === "partial" ? (
                        <Badge variant="warning">Sebagian</Badge>
                      ) : (
                        <Badge variant="default">Belum Lunas</Badge>
                      )}
                      {item.is_overdue ? (
                        <Badge variant="expense">
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          Lewat Jatuh Tempo
                        </Badge>
                      ) : null}
                    </div>
                    <CardTitle className="mt-2 truncate">{item.title}</CardTitle>
                    <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)]">
                      <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{item.person_name}</span>
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      aria-label={`Ubah ${item.title}`}
                      onClick={() => openEdit(item)}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      disabled={isPending}
                      aria-label={`Hapus ${item.title}`}
                      onClick={() => setDeleteTarget(item)}
                    >
                      <Trash2 className="h-4 w-4 text-[var(--expense-text)]" aria-hidden="true" />
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-bold uppercase text-[var(--ink-muted)]">
                          Sisa Belum Dibayar
                        </p>
                        <p
                          className={`font-money text-2xl font-extrabold ${
                            item.status === "paid"
                              ? "text-[var(--income-text)]"
                              : item.type === "debt"
                                ? "text-[var(--expense-text)]"
                                : "text-[var(--ink)]"
                          }`}
                        >
                          {formatIDR(item.remaining_amount)}
                        </p>
                      </div>
                      <p className="font-mono text-xs font-bold text-[var(--ink-muted)]">
                        {Math.round(item.percentage)}% &middot; Total {formatIDR(item.total_amount)}
                      </p>
                    </div>

                    <div
                      role="progressbar"
                      aria-valuenow={Math.round(item.percentage)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Progres pelunasan ${item.title}`}
                      className="h-3.5 w-full border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)]"
                    >
                      <div
                        className="h-full border-r-2 border-[var(--border-ink)] transition-[width] duration-200"
                        style={{
                          width: `${barWidth}%`,
                          backgroundColor: barColor,
                          borderRightWidth: barWidth >= 100 || barWidth === 0 ? 0 : 2,
                        }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t-2 border-[var(--border-ink)] pt-3 text-xs">
                    <div>
                      <p className="text-[var(--ink-muted)]">Tanggal Catat</p>
                      <p className="font-mono mt-0.5 font-bold text-[var(--ink)]">
                        {formatDate(item.transaction_date)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[var(--ink-muted)]">Jatuh Tempo</p>
                      <p
                        className={`font-mono mt-0.5 inline-flex items-center gap-1 font-bold ${
                          item.is_overdue ? "text-[var(--expense-text)]" : "text-[var(--ink)]"
                        }`}
                      >
                        <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {item.due_date ? formatDate(item.due_date) : "Tidak ditentukan"}
                      </p>
                    </div>
                  </div>

                  {item.note ? (
                    <p className="text-xs text-[var(--ink-muted)]">{item.note}</p>
                  ) : null}

                  <div className="flex flex-wrap gap-2 border-t-2 border-[var(--border-ink)] pt-3">
                    {item.status !== "paid" ? (
                      <Button
                        type="button"
                        size="sm"
                        className="flex-1"
                        onClick={() => openPayment(item)}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Catat Bayar
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className={item.status === "paid" ? "flex-1" : undefined}
                      onClick={() => setHistoryTarget(item)}
                    >
                      <History className="h-3.5 w-3.5" aria-hidden="true" />
                      Riwayat ({item.payment_count})
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Ubah Catatan Utang atau Piutang" : "Tambah Catatan Baru"}
            </DialogTitle>
            <DialogDescription>
              Pilih jenis catatan dan jatuh temponya biar otomatis muncul di Kalender Keuangan kamu.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
            <div>
              <Label>Jenis Catatan</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={debtType === "debt"}
                  onClick={() => setDebtType("debt")}
                  className={`font-display min-h-[44px] border-2 border-[var(--border-ink)] px-2 py-2 text-xs font-bold uppercase tracking-[0.04em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] ${
                    debtType === "debt"
                      ? "bg-[var(--danger)] text-[var(--danger-ink)] shadow-[3px_3px_0_var(--shadow-ink)]"
                      : "bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--primary-soft)]"
                  }`}
                >
                  Utang (Pinjam)
                </button>
                <button
                  type="button"
                  aria-pressed={debtType === "receivable"}
                  onClick={() => setDebtType("receivable")}
                  className={`font-display min-h-[44px] border-2 border-[var(--border-ink)] px-2 py-2 text-xs font-bold uppercase tracking-[0.04em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] ${
                    debtType === "receivable"
                      ? "bg-[var(--success)] text-[var(--success-ink)] shadow-[3px_3px_0_var(--shadow-ink)]"
                      : "bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--primary-soft)]"
                  }`}
                >
                  Piutang (Pinjamkan)
                </button>
              </div>
            </div>

            <div className="grid items-end gap-3 sm:grid-cols-2 sm:gap-4">
              <div className="min-w-0">
                <Label htmlFor="debt-person">Nama Pihak Terkait</Label>
                <Input
                  id="debt-person"
                  name="person_name"
                  required
                  defaultValue={editing?.person_name ?? ""}
                  placeholder="Contoh: Raka, Koperasi Kantor"
                  hasError={Boolean(feedback?.fieldErrors?.person_name)}
                />
                <FieldError message={feedback?.fieldErrors?.person_name?.[0]} />
              </div>

              <div className="min-w-0">
                <Label htmlFor="debt-amount">Nominal Total (IDR)</Label>
                <Input
                  id="debt-amount"
                  name="total_amount"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  required
                  defaultValue={editing?.total_amount ?? ""}
                  placeholder="1000000"
                  className="font-money"
                  hasError={Boolean(feedback?.fieldErrors?.total_amount)}
                />
                <FieldError message={feedback?.fieldErrors?.total_amount?.[0]} />
              </div>
            </div>

            <div className="min-w-0">
              <Label htmlFor="debt-title">Keterangan</Label>
              <Input
                id="debt-title"
                name="title"
                required
                defaultValue={editing?.title ?? ""}
                placeholder={
                  debtType === "debt"
                    ? "Contoh: Pinjaman servis motor"
                    : "Contoh: Talangan tiket perjalanan"
                }
                hasError={Boolean(feedback?.fieldErrors?.title)}
              />
              <FieldError message={feedback?.fieldErrors?.title?.[0]} />
            </div>

            <div className="grid grid-cols-2 items-end gap-2.5 sm:gap-4">
              <div className="min-w-0">
                <Label htmlFor="debt-date">Tanggal</Label>
                <Input
                  id="debt-date"
                  name="transaction_date"
                  type="date"
                  required
                  defaultValue={editing?.transaction_date ?? todayISO()}
                  hasError={Boolean(feedback?.fieldErrors?.transaction_date)}
                />
                <FieldError message={feedback?.fieldErrors?.transaction_date?.[0]} />
              </div>

              <div className="min-w-0">
                <Label htmlFor="debt-due">Jatuh Tempo</Label>
                <Input
                  id="debt-due"
                  name="due_date"
                  type="date"
                  defaultValue={editing?.due_date ?? ""}
                  hasError={Boolean(feedback?.fieldErrors?.due_date)}
                />
                <FieldError message={feedback?.fieldErrors?.due_date?.[0]} />
              </div>
            </div>

            <div>
              <button
                type="button"
                aria-expanded={showOptionalFields}
                aria-controls="debt-optional-fields"
                onClick={() => setShowOptionalFields((prev) => !prev)}
                className="flex min-h-[44px] w-full items-center justify-between gap-2 border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)] px-3 py-2 text-left text-xs font-bold text-[var(--ink)] transition-colors hover:bg-[var(--primary-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <span>{showOptionalFields ? "Sembunyikan Catatan" : "+ Catatan (Opsional)"}</span>
                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                    showOptionalFields ? "rotate-180" : ""
                  }`}
                />
              </button>
              <div
                id="debt-optional-fields"
                className={showOptionalFields ? "mt-2.5" : "hidden"}
              >
                <Label htmlFor="debt-note">Catatan (Opsional)</Label>
                <Textarea
                  id="debt-note"
                  name="note"
                  defaultValue={editing?.note ?? ""}
                  placeholder="Tambahkan kesepakatan cicilan bila perlu..."
                />
              </div>
            </div>

            <div className="sticky -bottom-4 -mx-4 flex justify-end gap-2 border-t-2 border-[var(--border-ink)] bg-[var(--surface)] px-4 py-3 sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-4">
              <Button type="button" variant="secondary" onClick={() => setDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Menyimpan..." : editing ? "Simpan" : "Simpan Catatan"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(payTarget)} onOpenChange={(open) => !open && setPayTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Catat Pembayaran</DialogTitle>
            <DialogDescription>
              {payTarget?.title} ({payTarget?.person_name}) &middot; Sisa{" "}
              {payTarget ? formatIDR(payTarget.remaining_amount) : ""}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handlePaymentSubmit} className="space-y-3 sm:space-y-4">
            <div className="grid items-end gap-3 sm:grid-cols-2 sm:gap-4">
              <div className="min-w-0">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <Label htmlFor="pay-amount" className="mb-0">
                    Nominal (IDR)
                  </Label>
                  {payTarget ? (
                    <button
                      type="button"
                      onClick={() => setPayAmountInput(String(payTarget.remaining_amount))}
                      className="font-mono text-[11px] font-bold uppercase text-[var(--info-text)] underline underline-offset-2"
                    >
                      Lunasi Sisa
                    </button>
                  ) : null}
                </div>
                <Input
                  id="pay-amount"
                  name="amount"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max={payTarget?.remaining_amount}
                  step="1"
                  required
                  value={payAmountInput}
                  onChange={(e) => setPayAmountInput(e.target.value)}
                  placeholder="250000"
                  className="font-money"
                  hasError={Boolean(feedback?.fieldErrors?.amount)}
                />
                <FieldError message={feedback?.fieldErrors?.amount?.[0]} />
              </div>

              <div className="min-w-0">
                <Label htmlFor="pay-date">Tanggal Bayar</Label>
                <Input
                  id="pay-date"
                  name="payment_date"
                  type="date"
                  required
                  defaultValue={todayISO()}
                  hasError={Boolean(feedback?.fieldErrors?.payment_date)}
                />
                <FieldError message={feedback?.fieldErrors?.payment_date?.[0]} />
              </div>
            </div>

            <div className="min-w-0">
              <Label htmlFor="pay-note">Catatan (Opsional)</Label>
              <Input id="pay-note" name="note" placeholder="Contoh: Cicilan pertama via transfer" />
            </div>

            <div className="sticky -bottom-4 -mx-4 flex justify-end gap-2 border-t-2 border-[var(--border-ink)] bg-[var(--surface)] px-4 py-3 sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-4">
              <Button type="button" variant="secondary" onClick={() => setPayTarget(null)}>
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Menyimpan..." : "Simpan Pembayaran"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(historyTarget)}
        onOpenChange={(open) => !open && setHistoryTarget(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Riwayat Pembayaran</DialogTitle>
            <DialogDescription>
              {historyTarget?.title} &middot; Terbayar{" "}
              {historyTarget ? formatIDR(historyTarget.paid_amount) : ""} dari{" "}
              {historyTarget ? formatIDR(historyTarget.total_amount) : ""}
            </DialogDescription>
          </DialogHeader>

          {historyTarget && historyTarget.payments.length > 0 ? (
            <div className="divide-y-2 divide-[var(--border-ink)] border-2 border-[var(--border-ink)]">
              {historyTarget.payments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex items-center justify-between gap-3 bg-white px-3.5 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-bold text-[var(--ink-muted)]">
                      {formatDate(payment.payment_date)}
                    </p>
                    {payment.note ? (
                      <p className="mt-0.5 truncate text-xs text-[var(--ink)]">{payment.note}</p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-money font-extrabold text-[var(--income-text)]">
                      {formatIDR(payment.amount)}
                    </span>
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      aria-label="Hapus riwayat pembayaran"
                      onClick={() => setDeletePaymentTarget(payment)}
                    >
                      <Trash2 className="h-4 w-4 text-[var(--expense-text)]" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--ink-muted)]">
              Belum ada pembayaran yang tercatat untuk tagihan ini.
            </p>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Catatan?"
        description={`Catatan "${deleteTarget?.title ?? ""}" beserta seluruh riwayat pembayarannya akan dihapus permanen.`}
        confirmLabel="Hapus Catatan"
        variant="danger"
        pending={isPending}
        onConfirm={confirmDelete}
      />

      <ConfirmDialog
        open={Boolean(deletePaymentTarget)}
        onOpenChange={(open) => !open && setDeletePaymentTarget(null)}
        title="Hapus Riwayat Pembayaran?"
        description="Pembayaran ini akan dihapus dan sisa tagihan akan dihitung ulang otomatis."
        confirmLabel="Hapus Pembayaran"
        variant="danger"
        pending={isPending}
        onConfirm={confirmDeletePayment}
      />
    </div>
  );
}
