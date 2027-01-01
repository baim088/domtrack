"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Copy, Pencil, PieChart, Plus, Trash2 } from "lucide-react";
import type { BudgetWithProgress, CategoryRow } from "@/types/database.types";
import type { ActionResult } from "@/features/accounts/actions";
import type { MonthlyBudgetSummary } from "@/features/budgets/queries";
import {
  copyPreviousMonthBudgetsAction,
  createBudgetAction,
  deleteBudgetAction,
  updateBudgetAction,
} from "@/features/budgets/actions";
import { formatIDR, formatMonthLabel } from "@/lib/format";
import { getContrastInk, getLucideIcon } from "@/lib/icons";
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

interface BudgetsManagerProps {
  summary: MonthlyBudgetSummary;
  expenseCategories: CategoryRow[];
  autoOpenNew?: boolean;
}

export function BudgetsManager({
  summary,
  expenseCategories,
  autoOpenNew = false,
}: BudgetsManagerProps) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<BudgetWithProgress | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<BudgetWithProgress | null>(null);
  const [feedback, setFeedback] = React.useState<ActionResult | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const budgetedIds = new Set(summary.budgets.map((b) => b.category_id));
  const availableCategories = expenseCategories.filter(
    (c) => !c.is_archived && (!budgetedIds.has(c.id) || editing?.category_id === c.id)
  );
  const remainingUnbudgetedCount = expenseCategories.filter(
    (c) => !c.is_archived && !budgetedIds.has(c.id)
  ).length;

  const overallPercent =
    summary.totalBudget > 0 ? Math.round((summary.totalSpent / summary.totalBudget) * 100) : 0;

  const handledAutoOpenRef = React.useRef(false);
  React.useEffect(() => {
    if (!autoOpenNew || handledAutoOpenRef.current) return;
    handledAutoOpenRef.current = true;
    if (remainingUnbudgetedCount > 0) {
      setEditing(null);
      setFeedback(null);
      setDialogOpen(true);
    }
    router.replace(`/budgets?month=${summary.month}`, { scroll: false });
  }, [autoOpenNew, remainingUnbudgetedCount, router, summary.month]);

  const openCreate = () => {
    setEditing(null);
    setFeedback(null);
    setDialogOpen(true);
  };

  const openEdit = (budget: BudgetWithProgress) => {
    setEditing(budget);
    setFeedback(null);
    setDialogOpen(true);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("period_month", summary.month);

    startTransition(async () => {
      const res = editing
        ? await updateBudgetAction(editing.id, formData)
        : await createBudgetAction(formData);
      setFeedback(res);
      if (res.success) setDialogOpen(false);
    });
  };

  const handleCopyPrevious = () => {
    startTransition(async () => {
      const res = await copyPreviousMonthBudgetsAction(summary.month);
      setFeedback(res);
    });
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    startTransition(async () => {
      const res = await deleteBudgetAction(id);
      setFeedback(res);
      setDeleteTarget(null);
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Kelola Anggaran &middot; {formatMonthLabel(summary.month)}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Anggaran Bulanan</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Tentukan batas pengeluaran per kategori supaya keuanganmu tetap terkontrol.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-0 max-w-full">
            <Label htmlFor="budget-month" className="mb-1">
              Periode
            </Label>
            <Input
              id="budget-month"
              type="month"
              value={summary.month}
              onChange={(e) => e.target.value && router.push(`/budgets?month=${e.target.value}`)}
              className="w-44 sm:w-48"
            />
          </div>
          {summary.budgets.length > 0 && remainingUnbudgetedCount > 0 ? (
            <Button
              type="button"
              variant="secondary"
              disabled={isPending}
              onClick={handleCopyPrevious}
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
              Salin Bulan Lalu
            </Button>
          ) : null}
          {summary.budgets.length > 0 ? (
            <Button type="button" onClick={openCreate} disabled={remainingUnbudgetedCount === 0}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Anggaran
            </Button>
          ) : null}
        </div>
      </div>

      {summary.migrationMissing ? (
        <div
          role="alert"
          className="border-2 border-[var(--border-ink)] bg-[var(--warning-soft)] p-4 text-sm"
        >
          <p className="font-bold">Tabel Phase 2A belum tersedia di Supabase.</p>
          <p className="mt-1 text-[var(--ink-muted)]">
            Jalankan file{" "}
            <code className="font-mono font-bold">
              supabase/migrations/0002_phase2a_budgets_savings.sql
            </code>{" "}
            di Supabase SQL Editor, lalu muat ulang halaman ini.
          </p>
        </div>
      ) : null}

      <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      {summary.exceededCount > 0 || summary.warningCount > 0 ? (
        <div
          role="status"
          className={`flex flex-wrap items-center gap-3 border-2 border-[var(--border-ink)] p-3.5 text-sm font-semibold ${
            summary.exceededCount > 0 ? "bg-[var(--danger-soft)]" : "bg-[var(--warning-soft)]"
          }`}
        >
          <AlertTriangle
            className="h-5 w-5 shrink-0 text-[var(--expense-text)]"
            aria-hidden="true"
          />
          <p>
            {summary.exceededCount > 0
              ? `${summary.exceededCount} anggaran telah melewati batas`
              : null}
            {summary.exceededCount > 0 && summary.warningCount > 0 ? " dan " : null}
            {summary.warningCount > 0
              ? `${summary.warningCount} anggaran hampir mencapai batas`
              : null}{" "}
            pada {formatMonthLabel(summary.month)}.
          </p>
        </div>
      ) : null}

      <div className="grid gap-3.5 sm:gap-4 md:grid-cols-3">
        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <Badge variant={summary.totalRemaining < 0 ? "expense" : "primary"}>
                Sisa Anggaran
              </Badge>
              <span className="font-mono text-xs font-bold text-[var(--ink-muted)]">
                {overallPercent}% terpakai
              </span>
            </div>
            <div>
              <p
                className={`font-money text-2xl font-extrabold ${
                  summary.totalRemaining < 0 ? "text-[var(--expense-text)]" : "text-[var(--ink)]"
                }`}
              >
                {formatIDR(summary.totalRemaining)}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                Periode {formatMonthLabel(summary.month)}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
            <div>
              <Badge variant="default">Total Batas</Badge>
            </div>
            <div>
              <p className="font-money text-2xl font-extrabold text-[var(--ink)]">
                {formatIDR(summary.totalBudget)}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                {summary.budgets.length} kategori pengeluaran dipantau
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
            <div>
              <Badge
                variant={
                  overallPercent >= 100 ? "expense" : overallPercent >= 80 ? "warning" : "income"
                }
              >
                Terpakai
              </Badge>
            </div>
            <div>
              <p className="font-money text-2xl font-extrabold text-[var(--expense-text)]">
                {formatIDR(summary.totalSpent)}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                Dihitung otomatis dari transaksi pengeluaran
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {summary.budgets.length === 0 ? (
        <EmptyState
          icon={PieChart}
          title={`Kamu belum punya anggaran untuk ${formatMonthLabel(summary.month)}`}
          description="Yuk, mulai atur batas pengeluaran per kategori supaya keuanganmu tetap terkontrol!"
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={isPending}
                onClick={handleCopyPrevious}
              >
                <Copy className="h-4 w-4" aria-hidden="true" />
                Salin Bulan Lalu
              </Button>
              <Button type="button" onClick={openCreate} disabled={remainingUnbudgetedCount === 0}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Tambah Anggaran
              </Button>
            </div>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {summary.budgets.map((budget) => {
            const Icon = getLucideIcon(budget.category?.icon);
            const barWidth = Math.min(
              100,
              Math.max(budget.spent_amount > 0 ? 3 : 0, budget.percentage)
            );
            const barColor =
              budget.status === "exceeded"
                ? "var(--danger)"
                : budget.status === "warning"
                  ? "var(--warning)"
                  : "var(--success)";

            return (
              <Card key={budget.id} interactive>
                <CardHeader className="flex-row items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[var(--border-ink)]"
                      style={{
                        backgroundColor: budget.category?.color ?? "#D4CFC4",
                        color: getContrastInk(budget.category?.color ?? "#D4CFC4"),
                      }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base">
                        {budget.category?.name ?? "Kategori"}
                      </CardTitle>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        {budget.status === "exceeded" ? (
                          <Badge variant="expense">
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            Melewati Batas
                          </Badge>
                        ) : budget.status === "warning" ? (
                          <Badge variant="warning">
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            Hampir Habis
                          </Badge>
                        ) : (
                          <Badge variant="income">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Aman
                          </Badge>
                        )}
                        <span className="font-mono text-xs text-[var(--ink-muted)]">
                          {Math.round(budget.percentage)}% terpakai
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      aria-label={`Ubah anggaran ${budget.category?.name ?? ""}`}
                      onClick={() => openEdit(budget)}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      disabled={isPending}
                      aria-label={`Hapus anggaran ${budget.category?.name ?? ""}`}
                      onClick={() => setDeleteTarget(budget)}
                    >
                      <Trash2 className="h-4 w-4 text-[var(--expense-text)]" aria-hidden="true" />
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3">
                  <div
                    role="progressbar"
                    aria-valuenow={Math.min(100, Math.round(budget.percentage))}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Progres anggaran ${budget.category?.name ?? ""}`}
                    className="h-4 w-full border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)]"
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

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="text-[var(--ink-muted)]">Pemakaian</p>
                      <p className="font-money mt-0.5 font-bold text-[var(--ink)]">
                        {formatIDR(budget.spent_amount)} / {formatIDR(budget.amount)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[var(--ink-muted)]">
                        {budget.remaining_amount < 0 ? "Kelebihan" : "Sisa Anggaran"}
                      </p>
                      <p
                        className={`font-money mt-0.5 font-extrabold ${
                          budget.remaining_amount < 0
                            ? "text-[var(--expense-text)]"
                            : "text-[var(--income-text)]"
                        }`}
                      >
                        {budget.remaining_amount < 0
                          ? `-${formatIDR(Math.abs(budget.remaining_amount))}`
                          : formatIDR(budget.remaining_amount)}
                      </p>
                    </div>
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
            <DialogTitle>{editing ? "Ubah Anggaran" : "Tambah Anggaran Bulanan"}</DialogTitle>
            <DialogDescription>
              Periode {formatMonthLabel(summary.month)}. Pemakaiannya langsung dihitung otomatis
              dari transaksi pengeluaranmu di kategori ini.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
            <div className="min-w-0">
              <Label htmlFor="budget-category">Kategori Pengeluaran</Label>
              <Select
                name="category_id"
                defaultValue={editing?.category_id ?? availableCategories[0]?.id}
                required
              >
                <SelectTrigger
                  id="budget-category"
                  hasError={Boolean(feedback?.fieldErrors?.category_id)}
                >
                  <SelectValue placeholder="Pilih kategori pengeluaran" />
                </SelectTrigger>
                <SelectContent>
                  {availableCategories.map((cat) => (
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

            <div className="grid grid-cols-12 items-end gap-2.5 sm:gap-4">
              <div className="col-span-8 min-w-0 sm:col-span-7">
                <Label htmlFor="budget-amount">Batas Anggaran (IDR)</Label>
                <Input
                  id="budget-amount"
                  name="amount"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  required
                  defaultValue={editing?.amount ?? ""}
                  placeholder="1500000"
                  className="font-money"
                  hasError={Boolean(feedback?.fieldErrors?.amount)}
                />
                <FieldError message={feedback?.fieldErrors?.amount?.[0]} />
              </div>

              <div className="col-span-4 min-w-0 sm:col-span-5">
                <Label htmlFor="budget-threshold">Peringatan (%)</Label>
                <Input
                  id="budget-threshold"
                  name="warning_threshold"
                  type="number"
                  inputMode="numeric"
                  min="50"
                  max="100"
                  step="5"
                  required
                  defaultValue={editing?.warning_threshold ?? 80}
                  className="font-money"
                  hasError={Boolean(feedback?.fieldErrors?.warning_threshold)}
                />
                <FieldError message={feedback?.fieldErrors?.warning_threshold?.[0]} />
              </div>
            </div>

            <div className="sticky -bottom-4 -mx-4 flex justify-end gap-2 border-t-2 border-[var(--border-ink)] bg-[var(--surface)] px-4 py-3 sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-4">
              <Button type="button" variant="secondary" onClick={() => setDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Menyimpan..." : editing ? "Simpan" : "Simpan Anggaran"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Anggaran?"
        description={`Anggaran kategori "${deleteTarget?.category?.name ?? ""}" untuk ${formatMonthLabel(summary.month)} akan dihapus. Transaksi pengeluaran tidak ikut terhapus.`}
        confirmLabel="Hapus Anggaran"
        variant="danger"
        pending={isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
