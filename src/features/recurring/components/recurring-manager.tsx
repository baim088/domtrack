"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  ChevronDown,
  History,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  Trash2,
  Zap,
} from "lucide-react";
import type {
  AccountBalanceRow,
  CategoryRow,
  RecurringFrequency,
  RecurringTransactionWithRelations,
  TransactionType,
} from "@/types/database.types";
import type { ActionResult } from "@/features/accounts/actions";
import type { RecurringSummary } from "@/features/recurring/queries";
import {
  createRecurringAction,
  deleteRecurringAction,
  processDueRecurringAction,
  toggleRecurringActiveAction,
  updateRecurringAction,
} from "@/features/recurring/actions";
import { FREQUENCY_LABELS } from "@/features/recurring/schedule";
import { formatIDR, formatSignedIDR, todayISO } from "@/lib/format";
import { getContrastInk, getLucideIcon } from "@/lib/icons";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/ui/skeleton";
import { FeedbackBanner } from "@/components/ui/feedback-banner";

interface RecurringManagerProps {
  summary: RecurringSummary;
  accounts: AccountBalanceRow[];
  categories: CategoryRow[];
  autoOpenNew?: boolean;
}

export function RecurringManager({
  summary,
  accounts,
  categories,
  autoOpenNew = false,
}: RecurringManagerProps) {
  const router = useRouter();
  const { formatDate } = useDateFormat();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<RecurringTransactionWithRelations | null>(null);
  const [txType, setTxType] = React.useState<TransactionType>("expense");
  const [frequency, setFrequency] = React.useState<RecurringFrequency>("monthly");
  const [showOptionalFields, setShowOptionalFields] = React.useState(false);
  const [historyRule, setHistoryRule] = React.useState<RecurringTransactionWithRelations | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = React.useState<RecurringTransactionWithRelations | null>(
    null
  );
  const [feedback, setFeedback] = React.useState<ActionResult | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const activeAccounts = accounts.filter((a) => !a.is_archived);
  const matchingCategories = categories.filter((c) => !c.is_archived && c.type === txType);

  const openCreate = React.useCallback(() => {
    setEditing(null);
    setTxType("expense");
    setFrequency("monthly");
    setShowOptionalFields(false);
    setFeedback(null);
    setDialogOpen(true);
  }, []);

  const handledAutoOpenRef = React.useRef(false);
  React.useEffect(() => {
    if (!autoOpenNew || handledAutoOpenRef.current) return;
    handledAutoOpenRef.current = true;
    openCreate();
    router.replace("/recurring", { scroll: false });
  }, [autoOpenNew, openCreate, router]);

  const openEdit = (rule: RecurringTransactionWithRelations) => {
    setEditing(rule);
    setTxType(rule.type);
    setFrequency(rule.frequency);
    setShowOptionalFields(Boolean(rule.end_date || rule.note));
    setFeedback(null);
    setDialogOpen(true);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("type", txType);
    formData.set("frequency", frequency);

    startTransition(async () => {
      const res = editing
        ? await updateRecurringAction(editing.id, formData)
        : await createRecurringAction(formData);
      setFeedback(res);
      if (res.success) setDialogOpen(false);
    });
  };

  const handleToggleActive = (rule: RecurringTransactionWithRelations) => {
    startTransition(async () => {
      const res = await toggleRecurringActiveAction(rule.id, !rule.is_active);
      setFeedback(res);
    });
  };

  const handleProcessDue = (ruleId?: string) => {
    startTransition(async () => {
      const res = await processDueRecurringAction(ruleId);
      setFeedback(res);
    });
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    startTransition(async () => {
      const res = await deleteRecurringAction(id);
      setFeedback(res);
      setDeleteTarget(null);
    });
  };

  return (
    <div className="space-y-6 nb-enter">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Transaksi Rutin
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Transaksi Rutin</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Atur tagihan, langganan, atau gaji berkala supaya nggak ada yang kelewat dicatat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {summary.dueOccurrenceCount > 0 ? (
            <Button
              type="button"
              variant="secondary"
              disabled={isPending}
              onClick={() => handleProcessDue()}
            >
              <Zap className="h-4 w-4" aria-hidden="true" />
              Catat Jatuh Tempo ({summary.dueOccurrenceCount})
            </Button>
          ) : null}
          <Button type="button" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Jadwal
          </Button>
        </div>
      </div>

      {summary.migrationMissing ? (
        <div
          role="alert"
          className="border-2 border-[var(--border-ink)] bg-[var(--warning-soft)] p-4 text-sm"
        >
          <p className="font-bold">Tabel Phase 2B belum tersedia di Supabase.</p>
          <p className="mt-1 text-[var(--ink-muted)]">
            Jalankan file{" "}
            <code className="font-mono font-bold">
              supabase/migrations/0003_phase2b_recurring_calendar.sql
            </code>{" "}
            di Supabase SQL Editor, lalu muat ulang halaman ini.
          </p>
        </div>
      ) : null}

      <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      {summary.dueOccurrenceCount > 0 ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 border-2 border-[var(--border-ink)] bg-[var(--warning-soft)] p-4 text-sm"
        >
          <div className="flex items-center gap-2.5 font-semibold">
            <CalendarClock className="h-5 w-5 shrink-0 text-[var(--ink)]" aria-hidden="true" />
            <p>
              Ada <strong>{summary.dueOccurrenceCount}</strong> jadwal jatuh tempo dari{" "}
              <strong>{summary.dueRuleCount}</strong> aturan aktif yang siap dicatat ke Transaksi.
            </p>
          </div>
          <Button type="button" size="sm" disabled={isPending} onClick={() => handleProcessDue()}>
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            Catat Semua Sekarang
          </Button>
        </div>
      ) : null}

      <div className="grid gap-3.5 sm:gap-4 md:grid-cols-3">
        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
            <div>
              <Badge variant="default">Jadwal Aktif</Badge>
            </div>
            <div>
              <p className="font-money text-2xl font-extrabold text-[var(--ink)]">
                {summary.activeCount}{" "}
                <span className="text-sm font-bold text-[var(--ink-muted)]">
                  / {summary.rules.length}
                </span>
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                {summary.dueOccurrenceCount > 0
                  ? `${summary.dueOccurrenceCount} jadwal menunggu pencatatan`
                  : "Semua jadwal aktif sudah terbarui"}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
            <div>
              <Badge variant="income">Estimasi Masuk Bulanan</Badge>
            </div>
            <div>
              <p className="font-money text-2xl font-extrabold text-[var(--income-text)]">
                +{formatIDR(summary.monthlyEstimatedIncome)}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                Proyeksi pemasukan rutin dari jadwal aktif
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
            <div>
              <Badge variant="expense">Estimasi Keluar Bulanan</Badge>
            </div>
            <div>
              <p className="font-money text-2xl font-extrabold text-[var(--expense-text)]">
                -{formatIDR(summary.monthlyEstimatedExpense)}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                Proyeksi tagihan dan pengeluaran rutin aktif
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {summary.rules.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="Belum ada jadwal transaksi rutin nih"
          description="Yuk, tambahkan jadwal rutin seperti gaji bulanan, kos, internet, atau langganan biar pencatatanmu makin simpel."
          action={
            <Button type="button" onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Jadwal
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {summary.rules.map((rule) => {
            const CatIcon = getLucideIcon(rule.category?.icon);
            const isDue = rule.due_dates.length > 0;
            return (
              <Card key={rule.id} interactive className="flex flex-col justify-between">
                <CardHeader className="flex-row items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-11 w-11 shrink-0 items-center justify-center border-2 border-[var(--border-ink)]"
                      style={{
                        backgroundColor: rule.category?.color ?? "#D4CFC4",
                        color: getContrastInk(rule.category?.color ?? "#D4CFC4"),
                      }}
                    >
                      <CatIcon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base">{rule.title}</CardTitle>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge variant="info">{FREQUENCY_LABELS[rule.frequency]}</Badge>
                        {!rule.is_active ? (
                          <Badge variant="default">Dijeda</Badge>
                        ) : isDue ? (
                          <Badge variant="warning">Jatuh Tempo ({rule.due_dates.length})</Badge>
                        ) : (
                          <Badge variant="income">Aktif</Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      aria-label={`Ubah jadwal ${rule.title}`}
                      onClick={() => openEdit(rule)}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      disabled={isPending}
                      aria-label={`Hapus jadwal ${rule.title}`}
                      onClick={() => setDeleteTarget(rule)}
                    >
                      <Trash2 className="h-4 w-4 text-[var(--expense-text)]" aria-hidden="true" />
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p
                      className={`font-money text-2xl font-extrabold ${
                        rule.type === "income"
                          ? "text-[var(--income-text)]"
                          : "text-[var(--expense-text)]"
                      }`}
                    >
                      {formatSignedIDR(rule.amount, rule.type)}
                    </p>
                    <p className="text-xs font-semibold text-[var(--ink-muted)]">
                      {rule.category?.name ?? "Kategori"} &middot; {rule.account?.name ?? "Dompet"}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t-2 border-[var(--border-ink)] pt-3 text-xs">
                    <div>
                      <p className="text-[var(--ink-muted)]">Jadwal Berikutnya</p>
                      <p className="font-mono mt-0.5 font-bold text-[var(--ink)]">
                        {formatDate(rule.next_run_date)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[var(--ink-muted)]">Periode Berlaku</p>
                      <p className="font-mono mt-0.5 font-bold text-[var(--ink)]">
                        {rule.end_date ? `s.d. ${formatDate(rule.end_date)}` : "Tanpa batas"}
                      </p>
                    </div>
                  </div>

                  {rule.note ? (
                    <p className="text-xs text-[var(--ink-muted)]">{rule.note}</p>
                  ) : null}

                  <div className="flex flex-wrap gap-2 border-t-2 border-[var(--border-ink)] pt-3">
                    {isDue ? (
                      <Button
                        type="button"
                        size="sm"
                        className="flex-1"
                        disabled={isPending}
                        onClick={() => handleProcessDue(rule.id)}
                      >
                        <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                        Catat Sekarang
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className={isDue ? undefined : "flex-1"}
                      disabled={isPending}
                      onClick={() => handleToggleActive(rule)}
                    >
                      {rule.is_active ? (
                        <>
                          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                          Jeda
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                          Aktifkan
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      aria-label={`Riwayat transaksi ${rule.title}`}
                      onClick={() => setHistoryRule(rule)}
                    >
                      <History className="h-3.5 w-3.5" aria-hidden="true" />
                      Riwayat ({rule.generated_count})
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
              {editing ? "Ubah Jadwal Rutin" : "Tambah Jadwal Transaksi Rutin"}
            </DialogTitle>
            <DialogDescription>
              Catat pemasukan atau tagihan berkala sekali saja, tanpa khawatir terjadi pencatatan
              dobel di tanggal yang sama.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
            <div>
              <Label>Jenis Transaksi</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={txType === "expense"}
                  onClick={() => setTxType("expense")}
                  className={`font-display min-h-[44px] border-2 border-[var(--border-ink)] py-2 text-xs font-bold uppercase tracking-[0.05em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] ${
                    txType === "expense"
                      ? "bg-[var(--danger)] text-[var(--danger-ink)] shadow-[3px_3px_0_var(--shadow-ink)]"
                      : "bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  Pengeluaran
                </button>
                <button
                  type="button"
                  aria-pressed={txType === "income"}
                  onClick={() => setTxType("income")}
                  className={`font-display min-h-[44px] border-2 border-[var(--border-ink)] py-2 text-xs font-bold uppercase tracking-[0.05em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] ${
                    txType === "income"
                      ? "bg-[var(--success)] text-[var(--success-ink)] shadow-[3px_3px_0_var(--shadow-ink)]"
                      : "bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  Pemasukan
                </button>
              </div>
            </div>

            <div className="min-w-0">
              <Label htmlFor="rec-title">Judul Jadwal</Label>
              <Input
                id="rec-title"
                name="title"
                required
                defaultValue={editing?.title ?? ""}
                placeholder={
                  txType === "income" ? "Contoh: Gaji Bulanan" : "Contoh: Tagihan Internet WiFi"
                }
                hasError={Boolean(feedback?.fieldErrors?.title)}
              />
              <FieldError message={feedback?.fieldErrors?.title?.[0]} />
            </div>

            <div className="min-w-0">
              <Label htmlFor="rec-amount">Nominal (IDR)</Label>
              <Input
                id="rec-amount"
                name="amount"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                required
                defaultValue={editing?.amount ?? ""}
                placeholder="350000"
                className="font-money"
                hasError={Boolean(feedback?.fieldErrors?.amount)}
              />
              <FieldError message={feedback?.fieldErrors?.amount?.[0]} />
            </div>

            <div className="grid grid-cols-2 items-end gap-2.5 sm:gap-4">
              <div className="min-w-0">
                <Label htmlFor="rec-frequency">Frekuensi</Label>
                <Select
                  name="frequency"
                  value={frequency}
                  onValueChange={(value) => setFrequency(value as RecurringFrequency)}
                >
                  <SelectTrigger id="rec-frequency">
                    <SelectValue placeholder="Pilih frekuensi" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Harian</SelectItem>
                    <SelectItem value="weekly">Mingguan</SelectItem>
                    <SelectItem value="monthly">Bulanan</SelectItem>
                    <SelectItem value="yearly">Tahunan</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="min-w-0">
                <Label htmlFor="rec-start">Tanggal Mulai</Label>
                <Input
                  id="rec-start"
                  name="start_date"
                  type="date"
                  required
                  defaultValue={editing?.start_date ?? todayISO()}
                  hasError={Boolean(feedback?.fieldErrors?.start_date)}
                />
                <FieldError message={feedback?.fieldErrors?.start_date?.[0]} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
              <div className="min-w-0">
                <Label htmlFor="rec-account">Dompet</Label>
                <Select
                  name="account_id"
                  required
                  defaultValue={editing?.account_id ?? activeAccounts[0]?.id}
                >
                  <SelectTrigger
                    id="rec-account"
                    hasError={Boolean(feedback?.fieldErrors?.account_id)}
                  >
                    <SelectValue placeholder="Pilih dompet" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeAccounts.map((acc) => (
                      <SelectItem key={acc.id} value={acc.id}>
                        <span className="inline-flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className="inline-block h-3 w-3 shrink-0 border border-[var(--border-ink)]"
                            style={{ backgroundColor: acc.color }}
                          />
                          <span>{acc.name}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError message={feedback?.fieldErrors?.account_id?.[0]} />
              </div>

              <div className="min-w-0">
                <Label htmlFor="rec-category">Kategori</Label>
                <Select
                  key={txType}
                  name="category_id"
                  required
                  defaultValue={
                    editing && editing.type === txType
                      ? editing.category_id
                      : matchingCategories[0]?.id
                  }
                >
                  <SelectTrigger
                    id="rec-category"
                    hasError={Boolean(feedback?.fieldErrors?.category_id)}
                  >
                    <SelectValue placeholder="Pilih kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    {matchingCategories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        <span className="inline-flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className="inline-block h-3 w-3 shrink-0 border border-[var(--border-ink)]"
                            style={{ backgroundColor: cat.color }}
                          />
                          <span>{cat.name}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError message={feedback?.fieldErrors?.category_id?.[0]} />
              </div>
            </div>

            <div>
              <button
                type="button"
                aria-expanded={showOptionalFields}
                aria-controls="rec-optional-fields"
                onClick={() => setShowOptionalFields((prev) => !prev)}
                className="flex min-h-[44px] w-full items-center justify-between gap-2 border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)] px-3 py-2 text-left text-xs font-bold text-[var(--ink)] transition-colors hover:bg-[var(--primary-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <span>
                  {showOptionalFields
                    ? "Sembunyikan Detail Opsional"
                    : "+ Tanggal Berakhir & Catatan (Opsional)"}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                    showOptionalFields ? "rotate-180" : ""
                  }`}
                />
              </button>

              <div
                id="rec-optional-fields"
                className={
                  showOptionalFields
                    ? "mt-2.5 space-y-3 border-t-2 border-dashed border-[var(--border-ink)]/30 pt-2.5"
                    : "hidden"
                }
              >
                <div className="min-w-0">
                  <Label htmlFor="rec-end">Berakhir (Opsional)</Label>
                  <Input
                    id="rec-end"
                    name="end_date"
                    type="date"
                    defaultValue={editing?.end_date ?? ""}
                    hasError={Boolean(feedback?.fieldErrors?.end_date)}
                  />
                  <FieldError message={feedback?.fieldErrors?.end_date?.[0]} />
                </div>

                <div>
                  <Label htmlFor="rec-note">Catatan (Opsional)</Label>
                  <Textarea
                    id="rec-note"
                    name="note"
                    defaultValue={editing?.note ?? ""}
                    placeholder="Contoh: Auto-debit setiap tanggal 25"
                  />
                </div>
              </div>
            </div>

            <div className="sticky -bottom-4 -mx-4 flex justify-end gap-2 border-t-2 border-[var(--border-ink)] bg-[var(--surface)] px-4 py-3 sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-4">
              <Button type="button" variant="secondary" onClick={() => setDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Menyimpan..." : editing ? "Simpan" : "Simpan Jadwal"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(historyRule)} onOpenChange={(open) => !open && setHistoryRule(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Riwayat Transaksi Dihasilkan</DialogTitle>
            <DialogDescription>
              {historyRule?.title} &middot; Total {historyRule?.generated_count ?? 0} kali tercatat
            </DialogDescription>
          </DialogHeader>

          {historyRule && historyRule.generated_transactions.length > 0 ? (
            <div className="divide-y-2 divide-[var(--border-ink)] border-2 border-[var(--border-ink)]">
              {historyRule.generated_transactions.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 bg-white px-3.5 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-[var(--ink)]">{item.title}</p>
                    <p className="font-mono text-xs text-[var(--ink-muted)]">
                      {formatDate(item.transaction_date)}
                    </p>
                  </div>
                  <span
                    className={`font-money shrink-0 font-extrabold ${
                      historyRule.type === "income"
                        ? "text-[var(--income-text)]"
                        : "text-[var(--expense-text)]"
                    }`}
                  >
                    {formatSignedIDR(item.amount, historyRule.type)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--ink-muted)]">
              Belum ada transaksi yang dihasilkan dari jadwal ini.
            </p>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Jadwal Rutin?"
        description={`Jadwal "${deleteTarget?.title ?? ""}" akan dihapus permanen. Transaksi yang sebelumnya sudah tercatat tetap aman di daftar transaksi.`}
        confirmLabel="Hapus Jadwal"
        variant="danger"
        pending={isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
