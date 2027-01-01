"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  History,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
} from "lucide-react";
import type { ContributionType, SavingsContributionRow } from "@/types/database.types";
import type { ActionResult } from "@/features/accounts/actions";
import type { SavingGoalWithContributions, SavingsSummary } from "@/features/savings/queries";
import {
  addSavingContributionAction,
  createSavingGoalAction,
  deleteSavingContributionAction,
  deleteSavingGoalAction,
  updateSavingGoalAction,
} from "@/features/savings/actions";
import { formatIDR, todayISO } from "@/lib/format";
import {
  CALM_COLOR_PALETTE,
  SAVING_GOAL_ICON_OPTIONS,
  getContrastInk,
  getIconLabel,
  getLucideIcon,
} from "@/lib/icons";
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

interface SavingsManagerProps {
  summary: SavingsSummary;
  autoOpenNew?: boolean;
}

export function SavingsManager({ summary, autoOpenNew = false }: SavingsManagerProps) {
  const router = useRouter();
  const { formatDate } = useDateFormat();
  const [goalDialogOpen, setGoalDialogOpen] = React.useState(false);
  const [editingGoal, setEditingGoal] = React.useState<SavingGoalWithContributions | null>(null);
  const [selectedIcon, setSelectedIcon] = React.useState("piggy-bank");
  const [selectedColor, setSelectedColor] = React.useState("#8CD1B3");
  const [showGoalOptional, setShowGoalOptional] = React.useState(false);

  const [contribGoal, setContribGoal] = React.useState<SavingGoalWithContributions | null>(null);
  const [contribType, setContribType] = React.useState<ContributionType>("deposit");

  const [historyGoal, setHistoryGoal] = React.useState<SavingGoalWithContributions | null>(null);
  const [deleteGoalTarget, setDeleteGoalTarget] =
    React.useState<SavingGoalWithContributions | null>(null);
  const [deleteContribTarget, setDeleteContribTarget] =
    React.useState<SavingsContributionRow | null>(null);

  const [feedback, setFeedback] = React.useState<ActionResult | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const overallPercent =
    summary.totalTarget > 0
      ? Math.min(100, Math.round((summary.totalSaved / summary.totalTarget) * 100))
      : 0;

  const openCreateGoal = React.useCallback(() => {
    setEditingGoal(null);
    setSelectedIcon("piggy-bank");
    setSelectedColor("#8CD1B3");
    setShowGoalOptional(false);
    setFeedback(null);
    setGoalDialogOpen(true);
  }, []);

  const handledAutoOpenRef = React.useRef(false);
  React.useEffect(() => {
    if (!autoOpenNew || handledAutoOpenRef.current) return;
    handledAutoOpenRef.current = true;
    openCreateGoal();
    router.replace("/savings", { scroll: false });
  }, [autoOpenNew, openCreateGoal, router]);

  const openEditGoal = (goal: SavingGoalWithContributions) => {
    setEditingGoal(goal);
    setSelectedIcon(goal.icon);
    setSelectedColor(goal.color);
    setShowGoalOptional(Boolean(goal.note));
    setFeedback(null);
    setGoalDialogOpen(true);
  };

  const openContribution = (goal: SavingGoalWithContributions, type: ContributionType) => {
    setContribGoal(goal);
    setContribType(type);
    setFeedback(null);
  };

  const handleGoalSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("icon", selectedIcon);
    formData.set("color", selectedColor);

    startTransition(async () => {
      const res = editingGoal
        ? await updateSavingGoalAction(editingGoal.id, formData)
        : await createSavingGoalAction(formData);
      setFeedback(res);
      if (res.success) setGoalDialogOpen(false);
    });
  };

  const handleContributionSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!contribGoal) return;
    const formData = new FormData(event.currentTarget);
    formData.set("goal_id", contribGoal.id);
    formData.set("type", contribType);

    startTransition(async () => {
      const res = await addSavingContributionAction(formData);
      setFeedback(res);
      if (res.success) setContribGoal(null);
    });
  };

  const confirmDeleteGoal = () => {
    if (!deleteGoalTarget) return;
    const id = deleteGoalTarget.id;
    startTransition(async () => {
      const res = await deleteSavingGoalAction(id);
      setFeedback(res);
      setDeleteGoalTarget(null);
    });
  };

  const confirmDeleteContrib = () => {
    if (!deleteContribTarget) return;
    const id = deleteContribTarget.id;
    startTransition(async () => {
      const res = await deleteSavingContributionAction(id);
      setFeedback(res);
      setDeleteContribTarget(null);
      setHistoryGoal(null);
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Target Tabungan
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Target Tabungan</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Sedikit demi sedikit, wujudkan target yang ingin kamu capai.
          </p>
        </div>
        <Button type="button" onClick={openCreateGoal}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Target
        </Button>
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

      <div className="grid gap-3.5 sm:gap-4 md:grid-cols-3">
        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="income">Dana Terkumpul</Badge>
              <span className="font-mono text-xs font-bold text-[var(--ink-muted)]">
                {overallPercent}% tercapai
              </span>
            </div>
            <div>
              <p className="font-money text-2xl font-extrabold text-[var(--ink)]">
                {formatIDR(summary.totalSaved)}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                Dari total target {formatIDR(summary.totalTarget)}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
            <div>
              <Badge variant="warning">Sisa Kebutuhan</Badge>
            </div>
            <div>
              <p className="font-money text-2xl font-extrabold text-[var(--ink)]">
                {formatIDR(summary.totalRemaining)}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                Akumulasi kekurangan dari target aktif
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
            <div>
              <Badge variant="info">Status Target</Badge>
            </div>
            <div>
              <p className="font-money text-2xl font-extrabold text-[var(--ink)]">
                {summary.completedCount} / {summary.goals.length}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                Target tabungan sudah tercapai penuh
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {summary.goals.length === 0 ? (
        <EmptyState
          icon={PiggyBank}
          title="Kamu belum punya target tabungan nih"
          description="Tentukan tujuan pertamamu seperti Dana Darurat, Laptop Kerja, atau Liburan, lalu mulai kumpulkan dananya, yuk!"
          action={
            <Button type="button" onClick={openCreateGoal}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Target
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {summary.goals.map((goal) => {
            const Icon = getLucideIcon(goal.icon);
            const barWidth = Math.min(
              100,
              Math.max(goal.current_amount > 0 ? 3 : 0, goal.percentage)
            );
            return (
              <Card key={goal.id} interactive className="flex flex-col justify-between">
                <CardHeader className="flex-row items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-11 w-11 shrink-0 items-center justify-center border-2 border-[var(--border-ink)]"
                      style={{
                        backgroundColor: goal.color,
                        color: getContrastInk(goal.color),
                      }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base">{goal.name}</CardTitle>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        {goal.is_completed ? (
                          <Badge variant="income">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Tercapai
                          </Badge>
                        ) : (
                          <Badge variant="warning">Berjalan</Badge>
                        )}
                        {goal.target_date ? (
                          <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--ink-muted)]">
                            <Calendar className="h-3 w-3" aria-hidden="true" />
                            {formatDate(goal.target_date)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      aria-label={`Ubah target ${goal.name}`}
                      onClick={() => openEditGoal(goal)}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      disabled={isPending}
                      aria-label={`Hapus target ${goal.name}`}
                      onClick={() => setDeleteGoalTarget(goal)}
                    >
                      <Trash2 className="h-4 w-4 text-[var(--expense-text)]" aria-hidden="true" />
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="font-money text-xl font-extrabold text-[var(--ink)]">
                        {formatIDR(goal.current_amount)}
                      </p>
                      <p className="font-mono text-xs font-bold text-[var(--ink-muted)]">
                        {Math.round(goal.percentage)}% &middot; Target{" "}
                        {formatIDR(goal.target_amount)}
                      </p>
                    </div>
                    <div
                      role="progressbar"
                      aria-valuenow={Math.round(goal.percentage)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Progres tabungan ${goal.name}`}
                      className="h-4 w-full border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)]"
                    >
                      <div
                        className="h-full border-r-2 border-[var(--border-ink)] transition-[width] duration-200"
                        style={{
                          width: `${barWidth}%`,
                          backgroundColor: goal.color,
                          borderRightWidth: barWidth >= 100 || barWidth === 0 ? 0 : 2,
                        }}
                      />
                    </div>
                    <p className="font-mono text-xs text-[var(--ink-muted)]">
                      {goal.is_completed
                        ? "Mantap! Target ini sudah tercapai penuh."
                        : `Sisa target: ${formatIDR(goal.remaining_amount)}`}
                    </p>
                  </div>

                  {goal.note ? (
                    <p className="text-xs text-[var(--ink-muted)]">{goal.note}</p>
                  ) : null}

                  <div className="flex flex-wrap gap-2 border-t-2 border-[var(--border-ink)] pt-3">
                    <Button
                      type="button"
                      size="sm"
                      className="flex-1"
                      onClick={() => openContribution(goal, "deposit")}
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                      Mutasi Dana
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      aria-label={`Riwayat mutasi ${goal.name}`}
                      onClick={() => setHistoryGoal(goal)}
                    >
                      <History className="h-3.5 w-3.5" aria-hidden="true" />
                      Riwayat ({goal.contribution_count})
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={goalDialogOpen} onOpenChange={setGoalDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingGoal ? "Ubah Target Tabungan" : "Buat Target Tabungan"}
            </DialogTitle>
            <DialogDescription>
              Tentukan target nominal dan tenggatnya, lalu mulai kumpulkan dananya pelan-pelan.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleGoalSubmit} className="space-y-3 sm:space-y-4">
            <div className="min-w-0">
              <Label htmlFor="goal-name">Nama Target</Label>
              <Input
                id="goal-name"
                name="name"
                required
                defaultValue={editingGoal?.name ?? ""}
                placeholder="Contoh: Dana Darurat, Laptop Kerja"
                hasError={Boolean(feedback?.fieldErrors?.name)}
              />
              <FieldError message={feedback?.fieldErrors?.name?.[0]} />
            </div>

            <div className="min-w-0">
              <Label htmlFor="goal-target">Nominal Target (IDR)</Label>
              <Input
                id="goal-target"
                name="target_amount"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                required
                defaultValue={editingGoal?.target_amount ?? ""}
                placeholder="10000000"
                className="font-money"
                hasError={Boolean(feedback?.fieldErrors?.target_amount)}
              />
              <FieldError message={feedback?.fieldErrors?.target_amount?.[0]} />
            </div>

            <div className="grid grid-cols-2 items-end gap-2.5 sm:gap-4">
              <div className="min-w-0">
                <Label htmlFor="goal-date">Tenggat (Opsional)</Label>
                <Input
                  id="goal-date"
                  name="target_date"
                  type="date"
                  defaultValue={editingGoal?.target_date ?? ""}
                  hasError={Boolean(feedback?.fieldErrors?.target_date)}
                />
                <FieldError message={feedback?.fieldErrors?.target_date?.[0]} />
              </div>

              <div className="min-w-0">
                <button
                  type="button"
                  aria-expanded={showGoalOptional}
                  aria-controls="goal-optional-fields"
                  onClick={() => setShowGoalOptional((prev) => !prev)}
                  className="flex min-h-[44px] w-full items-center justify-between gap-1.5 border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)] px-2.5 py-2 text-left text-xs font-bold text-[var(--ink)] transition-colors hover:bg-[var(--primary-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                >
                  <span className="truncate">
                    {showGoalOptional ? "Tutup Catatan" : "+ Catatan"}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                      showGoalOptional ? "rotate-180" : ""
                    }`}
                  />
                </button>
              </div>
            </div>

            <div id="goal-optional-fields" className={showGoalOptional ? "" : "hidden"}>
              <Label htmlFor="goal-note">Catatan (Opsional)</Label>
              <Textarea
                id="goal-note"
                name="note"
                defaultValue={editingGoal?.note ?? ""}
                placeholder="Tambahkan rencana setoran bulanan bila perlu..."
              />
            </div>

            <div>
              <Label>Warna Target</Label>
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

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <Label className="mb-0">Ikon Target</Label>
                <span className="font-mono text-xs font-bold text-[var(--ink-muted)]">
                  {getIconLabel(selectedIcon)}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {SAVING_GOAL_ICON_OPTIONS.map((opt) => {
                  const IconComp = getLucideIcon(opt.value);
                  const active = selectedIcon === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      title={opt.label}
                      aria-label={opt.label}
                      aria-pressed={active}
                      onClick={() => setSelectedIcon(opt.value)}
                      className={`group relative flex h-11 items-center justify-center border-2 border-[var(--border-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] ${
                        active
                          ? "bg-[var(--primary)] text-[var(--primary-ink)] shadow-[2px_2px_0_var(--shadow-ink)]"
                          : "bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                      }`}
                    >
                      <IconComp className="h-4 w-4" aria-hidden="true" />
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute -top-9 left-1/2 z-20 hidden -translate-x-1/2 whitespace-nowrap border-2 border-[var(--border-ink)] bg-[var(--ink)] px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--surface)] group-hover:block group-focus-visible:block"
                      >
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sticky -bottom-4 -mx-4 flex justify-end gap-2 border-t-2 border-[var(--border-ink)] bg-[var(--surface)] px-4 py-3 sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-4">
              <Button type="button" variant="secondary" onClick={() => setGoalDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Menyimpan..." : editingGoal ? "Simpan" : "Simpan Target"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(contribGoal)} onOpenChange={(open) => !open && setContribGoal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mutasi Dana Tabungan</DialogTitle>
            <DialogDescription>
              {contribGoal?.name} &middot; Terkumpul saat ini{" "}
              {contribGoal ? formatIDR(contribGoal.current_amount) : ""}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleContributionSubmit} className="space-y-3 sm:space-y-4">
            <div>
              <Label>Jenis Mutasi</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={contribType === "deposit"}
                  onClick={() => setContribType("deposit")}
                  className={`font-display min-h-[44px] border-2 border-[var(--border-ink)] py-2 text-xs font-bold uppercase tracking-[0.05em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] ${
                    contribType === "deposit"
                      ? "bg-[var(--success)] text-[var(--success-ink)] shadow-[3px_3px_0_var(--shadow-ink)]"
                      : "bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  Setoran
                </button>
                <button
                  type="button"
                  aria-pressed={contribType === "withdraw"}
                  disabled={(contribGoal?.current_amount ?? 0) <= 0}
                  onClick={() => setContribType("withdraw")}
                  className={`font-display min-h-[44px] border-2 border-[var(--border-ink)] py-2 text-xs font-bold uppercase tracking-[0.05em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:cursor-not-allowed disabled:opacity-50 ${
                    contribType === "withdraw"
                      ? "bg-[var(--danger)] text-[var(--danger-ink)] shadow-[3px_3px_0_var(--shadow-ink)]"
                      : "bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  Penarikan
                </button>
              </div>
              {(contribGoal?.current_amount ?? 0) <= 0 ? (
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  Penarikan tersedia setelah ada dana yang terkumpul pada target ini.
                </p>
              ) : null}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
              <div className="min-w-0">
                <Label htmlFor="contrib-amount">Nominal (IDR)</Label>
                <Input
                  id="contrib-amount"
                  name="amount"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max={contribType === "withdraw" ? contribGoal?.current_amount : undefined}
                  step="1"
                  required
                  placeholder="250000"
                  className="font-money"
                  hasError={Boolean(feedback?.fieldErrors?.amount)}
                />
                <FieldError message={feedback?.fieldErrors?.amount?.[0]} />
              </div>

              <div className="min-w-0">
                <Label htmlFor="contrib-date">Tanggal</Label>
                <Input
                  id="contrib-date"
                  name="contribution_date"
                  type="date"
                  required
                  defaultValue={todayISO()}
                  hasError={Boolean(feedback?.fieldErrors?.contribution_date)}
                />
                <FieldError message={feedback?.fieldErrors?.contribution_date?.[0]} />
              </div>
            </div>

            <div className="min-w-0">
              <Label htmlFor="contrib-note">Catatan (Opsional)</Label>
              <Input
                id="contrib-note"
                name="note"
                placeholder={
                  contribType === "deposit"
                    ? "Contoh: Sisihan gaji bulan ini"
                    : "Contoh: Keperluan mendadak"
                }
              />
            </div>

            <div className="sticky -bottom-4 -mx-4 flex justify-end gap-2 border-t-2 border-[var(--border-ink)] bg-[var(--surface)] px-4 py-3 sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-4">
              <Button type="button" variant="secondary" onClick={() => setContribGoal(null)}>
                Batal
              </Button>
              <Button
                type="submit"
                variant={contribType === "withdraw" ? "danger" : "primary"}
                disabled={isPending}
              >
                {isPending
                  ? "Menyimpan..."
                  : contribType === "deposit"
                    ? "Simpan Setoran"
                    : "Simpan Penarikan"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(historyGoal)} onOpenChange={(open) => !open && setHistoryGoal(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Riwayat Mutasi</DialogTitle>
            <DialogDescription>
              {historyGoal?.name} &middot; Total terkumpul{" "}
              {historyGoal ? formatIDR(historyGoal.current_amount) : ""}
            </DialogDescription>
          </DialogHeader>

          {historyGoal && historyGoal.contributions.length > 0 ? (
            <div className="divide-y-2 divide-[var(--border-ink)] border-2 border-[var(--border-ink)]">
              {historyGoal.contributions.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 bg-white px-3.5 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant={item.type === "deposit" ? "income" : "expense"}>
                        {item.type === "deposit" ? "Setoran" : "Penarikan"}
                      </Badge>
                      <span className="font-mono text-xs text-[var(--ink-muted)]">
                        {formatDate(item.contribution_date)}
                      </span>
                    </div>
                    {item.note ? (
                      <p className="mt-1 truncate text-xs text-[var(--ink-muted)]">{item.note}</p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`font-money font-extrabold ${
                        item.type === "deposit"
                          ? "text-[var(--income-text)]"
                          : "text-[var(--expense-text)]"
                      }`}
                    >
                      {item.type === "deposit" ? "+" : "-"}
                      {formatIDR(item.amount)}
                    </span>
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      aria-label="Hapus riwayat mutasi"
                      onClick={() => setDeleteContribTarget(item)}
                    >
                      <Trash2 className="h-4 w-4 text-[var(--expense-text)]" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--ink-muted)]">
              Belum ada riwayat setoran atau penarikan dana di target ini.
            </p>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteGoalTarget)}
        onOpenChange={(open) => !open && setDeleteGoalTarget(null)}
        title="Hapus Target Tabungan?"
        description={`Target "${deleteGoalTarget?.name ?? ""}" beserta seluruh riwayat mutasinya akan dihapus permanen.`}
        confirmLabel="Hapus Target"
        variant="danger"
        pending={isPending}
        onConfirm={confirmDeleteGoal}
      />

      <ConfirmDialog
        open={Boolean(deleteContribTarget)}
        onOpenChange={(open) => !open && setDeleteContribTarget(null)}
        title="Hapus Riwayat Mutasi?"
        description="Mutasi dana ini akan dihapus dan progres target tabunganmu akan dihitung ulang otomatis."
        confirmLabel="Hapus Mutasi"
        variant="danger"
        pending={isPending}
        onConfirm={confirmDeleteContrib}
      />
    </div>
  );
}
