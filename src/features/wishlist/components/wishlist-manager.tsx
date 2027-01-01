"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Heart,
  Pencil,
  PiggyBank,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import type { WishlistPriority } from "@/types/database.types";
import { isSafeHttpUrl } from "@/lib/utils";
import type { ActionResult } from "@/features/accounts/actions";
import type { WishlistItemWithGoal, WishlistSummary } from "@/features/wishlist/queries";
import {
  createWishlistAction,
  deleteWishlistAction,
  toggleWishlistPurchasedAction,
  updateWishlistAction,
} from "@/features/wishlist/actions";
import { formatIDR } from "@/lib/format";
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

type WishlistFilter = "pending" | "purchased" | "all";

const PRIORITY_META: Record<
  WishlistPriority,
  { label: string; variant: "expense" | "warning" | "info" }
> = {
  high: { label: "Prioritas Tinggi", variant: "expense" },
  medium: { label: "Prioritas Sedang", variant: "warning" },
  low: { label: "Prioritas Rendah", variant: "info" },
};

interface WishlistManagerProps {
  summary: WishlistSummary;
  autoOpenNew?: boolean;
}

export function WishlistManager({ summary, autoOpenNew = false }: WishlistManagerProps) {
  const router = useRouter();
  const { formatDate } = useDateFormat();
  const [filter, setFilter] = React.useState<WishlistFilter>("pending");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<WishlistItemWithGoal | null>(null);
  const [priority, setPriority] = React.useState<WishlistPriority>("medium");
  const [goalId, setGoalId] = React.useState<string>("none");
  const [showOptionalFields, setShowOptionalFields] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<WishlistItemWithGoal | null>(null);
  const [feedback, setFeedback] = React.useState<ActionResult | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const openCreate = React.useCallback(() => {
    setEditing(null);
    setPriority("medium");
    setGoalId("none");
    setShowOptionalFields(false);
    setFeedback(null);
    setDialogOpen(true);
  }, []);

  const handledAutoOpenRef = React.useRef(false);
  React.useEffect(() => {
    if (!autoOpenNew || handledAutoOpenRef.current) return;
    handledAutoOpenRef.current = true;
    openCreate();
    router.replace("/wishlist", { scroll: false });
  }, [autoOpenNew, openCreate, router]);

  const openEdit = (item: WishlistItemWithGoal) => {
    setEditing(item);
    setPriority(item.priority);
    setGoalId(item.savings_goal_id ?? "none");
    setShowOptionalFields(Boolean(item.product_url || item.note));
    setFeedback(null);
    setDialogOpen(true);
  };

  const filteredItems = summary.items.filter((item) => {
    if (filter === "pending") return !item.is_purchased;
    if (filter === "purchased") return item.is_purchased;
    return true;
  });

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("priority", priority);
    formData.set("savings_goal_id", goalId);

    startTransition(async () => {
      const res = editing
        ? await updateWishlistAction(editing.id, formData)
        : await createWishlistAction(formData);
      setFeedback(res);
      if (res.success) setDialogOpen(false);
    });
  };

  const handleTogglePurchased = (item: WishlistItemWithGoal) => {
    startTransition(async () => {
      const res = await toggleWishlistPurchasedAction(item.id, !item.is_purchased);
      setFeedback(res);
    });
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    startTransition(async () => {
      const res = await deleteWishlistAction(id);
      setFeedback(res);
      setDeleteTarget(null);
    });
  };

  return (
    <div className="space-y-6 nb-enter">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Rencana Belanja
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Wishlist Belanja</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Catat barang yang pengen kamu beli, atur prioritasnya, dan hubungkan ke Target Tabungan.
          </p>
        </div>

        <Button type="button" onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Wishlist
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
              <Badge variant="primary">Estimasi Kebutuhan Dana</Badge>
            </div>
            <div>
              <p className="font-money text-2xl font-extrabold text-[var(--ink)]">
                {formatIDR(summary.totalPendingEstimate)}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                Total perkiraan harga untuk {summary.pendingCount} item belum dibeli
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
            <div>
              <Badge variant="expense">Prioritas Tinggi</Badge>
            </div>
            <div>
              <p className="font-money text-2xl font-extrabold text-[var(--ink)]">
                {summary.highPriorityCount}{" "}
                <span className="text-sm font-bold text-[var(--ink-muted)]">item</span>
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                Kebutuhan utama yang perlu diprioritaskan
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardContent className="flex h-full flex-col justify-between gap-2 p-3.5 sm:gap-3 sm:p-5">
            <div>
              <Badge variant="income">Sudah Terbeli</Badge>
            </div>
            <div>
              <p className="font-money text-2xl font-extrabold text-[var(--income-text)]">
                {summary.purchasedCount}{" "}
                <span className="text-sm font-bold text-[var(--ink-muted)]">item</span>
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)] sm:mt-2">
                Senilai {formatIDR(summary.totalPurchasedEstimate)} telah terwujud
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div role="tablist" aria-label="Filter status wishlist" className="flex flex-wrap gap-2">
        {(
          [
            { value: "pending", label: `Belum Dibeli (${summary.pendingCount})` },
            { value: "purchased", label: `Sudah Dibeli (${summary.purchasedCount})` },
            { value: "all", label: `Semua (${summary.items.length})` },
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
          icon={Heart}
          title={
            summary.items.length === 0
              ? "Wishlist kamu masih kosong nih"
              : filter === "purchased"
                ? "Belum ada item yang ditandai terbeli"
                : "Asyik! Semua item wishlist kamu sudah terbeli"
          }
          description={
            summary.items.length === 0
              ? "Tulis dulu barang atau kebutuhan yang ingin kamu beli supaya belanjamu tetap terencana dan nggak impulsif."
              : "Coba cek tab lain atau tambahkan rencana belanja baru, ya."
          }
          action={
            <Button type="button" onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Wishlist
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredItems.map((item) => {
            const pMeta = PRIORITY_META[item.priority];
            return (
              <Card key={item.id} interactive className="flex flex-col justify-between">
                <CardHeader className="flex-row items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={pMeta.variant}>{pMeta.label}</Badge>
                      {item.is_purchased ? (
                        <Badge variant="income">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Sudah Dibeli
                        </Badge>
                      ) : null}
                    </div>
                    <CardTitle
                      className={`mt-2 truncate ${item.is_purchased ? "line-through opacity-75" : ""}`}
                    >
                      {item.name}
                    </CardTitle>
                    {item.target_date ? (
                      <p className="mt-1 inline-flex items-center gap-1 font-mono text-xs text-[var(--ink-muted)]">
                        <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                        Target beli: {formatDate(item.target_date)}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      aria-label={`Ubah ${item.name}`}
                      onClick={() => openEdit(item)}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      disabled={isPending}
                      aria-label={`Hapus ${item.name}`}
                      onClick={() => setDeleteTarget(item)}
                    >
                      <Trash2 className="h-4 w-4 text-[var(--expense-text)]" aria-hidden="true" />
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase text-[var(--ink-muted)]">
                        Estimasi Harga
                      </p>
                      <p className="font-money text-2xl font-extrabold text-[var(--ink)]">
                        {formatIDR(item.estimated_price)}
                      </p>
                    </div>

                    {item.product_url && isSafeHttpUrl(item.product_url) ? (
                      <Button asChild variant="secondary" size="sm">
                        <a href={item.product_url} target="_blank" rel="noopener noreferrer">
                          Tautan Produk
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </Button>
                    ) : null}
                  </div>

                  {item.linked_goal ? (
                    <div className="space-y-1.5 border-2 border-[var(--border-ink)] bg-[var(--canvas)] p-3">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <Link
                          href="/savings"
                          className="-my-2 inline-flex min-h-[44px] min-w-0 items-center gap-1.5 font-bold text-[var(--ink)] underline-offset-2 hover:underline lg:-my-1 lg:min-h-[32px]"
                        >
                          <PiggyBank className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">Tabungan: {item.linked_goal.name}</span>
                        </Link>
                        <span className="font-mono shrink-0 font-bold text-[var(--ink)]">
                          {Math.round(item.linked_goal.percentage)}%
                        </span>
                      </div>
                      <div className="h-2.5 w-full border-2 border-[var(--border-ink)] bg-[var(--surface)]">
                        <div
                          className="h-full border-r-2 border-[var(--border-ink)]"
                          style={{
                            width: `${Math.min(100, Math.max(item.linked_goal.current_amount > 0 ? 3 : 0, item.linked_goal.percentage))}%`,
                            backgroundColor: item.linked_goal.color,
                            borderRightWidth:
                              item.linked_goal.percentage >= 100 ||
                              item.linked_goal.current_amount === 0
                                ? 0
                                : 2,
                          }}
                        />
                      </div>
                      <p className="font-money text-[11px] text-[var(--ink-muted)]">
                        Terkumpul {formatIDR(item.linked_goal.current_amount)} /{" "}
                        {formatIDR(item.estimated_price)}
                      </p>
                    </div>
                  ) : null}

                  {item.note ? (
                    <p className="text-xs text-[var(--ink-muted)]">{item.note}</p>
                  ) : null}

                  <div className="border-t-2 border-[var(--border-ink)] pt-3">
                    <Button
                      type="button"
                      variant={item.is_purchased ? "secondary" : "primary"}
                      size="sm"
                      disabled={isPending}
                      onClick={() => handleTogglePurchased(item)}
                      className="w-full"
                    >
                      {item.is_purchased ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          Kembalikan ke Belum Dibeli
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Tandai Sudah Dibeli
                        </>
                      )}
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
            <DialogTitle>{editing ? "Ubah Item Wishlist" : "Tambah Wishlist Baru"}</DialogTitle>
            <DialogDescription>
              Hubungkan dengan Target Tabungan (opsional) supaya kamu bisa langsung pantau kesiapan
              dananya.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
            <div className="min-w-0">
              <Label htmlFor="wish-name">Nama Barang atau Kebutuhan</Label>
              <Input
                id="wish-name"
                name="name"
                required
                defaultValue={editing?.name ?? ""}
                placeholder="Contoh: Monitor Kerja 27 Inch, Sepatu Lari"
                hasError={Boolean(feedback?.fieldErrors?.name)}
              />
              <FieldError message={feedback?.fieldErrors?.name?.[0]} />
            </div>

            <div className="grid grid-cols-12 items-end gap-2.5 sm:gap-4">
              <div className="col-span-7 min-w-0 sm:col-span-7">
                <Label htmlFor="wish-price">Estimasi Harga (IDR)</Label>
                <Input
                  id="wish-price"
                  name="estimated_price"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  required
                  defaultValue={editing?.estimated_price ?? ""}
                  placeholder="2500000"
                  className="font-money"
                  hasError={Boolean(feedback?.fieldErrors?.estimated_price)}
                />
                <FieldError message={feedback?.fieldErrors?.estimated_price?.[0]} />
              </div>

              <div className="col-span-5 min-w-0 sm:col-span-5">
                <Label htmlFor="wish-priority">Prioritas</Label>
                <Select
                  name="priority"
                  value={priority}
                  onValueChange={(value) => setPriority(value as WishlistPriority)}
                >
                  <SelectTrigger id="wish-priority">
                    <SelectValue placeholder="Pilih prioritas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="high">Tinggi</SelectItem>
                    <SelectItem value="medium">Sedang</SelectItem>
                    <SelectItem value="low">Rendah</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 items-end gap-2.5 sm:gap-4">
              <div className="min-w-0">
                <Label htmlFor="wish-date">Target Beli</Label>
                <Input
                  id="wish-date"
                  name="target_date"
                  type="date"
                  defaultValue={editing?.target_date ?? ""}
                  hasError={Boolean(feedback?.fieldErrors?.target_date)}
                />
                <FieldError message={feedback?.fieldErrors?.target_date?.[0]} />
              </div>

              <div className="min-w-0">
                <Label htmlFor="wish-goal">Tabungan</Label>
                <Select name="savings_goal_id" value={goalId} onValueChange={setGoalId}>
                  <SelectTrigger id="wish-goal">
                    <SelectValue placeholder="Tidak dihubungkan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Tidak dihubungkan</SelectItem>
                    {summary.savingsGoals.map((goal) => (
                      <SelectItem key={goal.id} value={goal.id}>
                        <span className="inline-flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className="inline-block h-3 w-3 shrink-0 border border-[var(--border-ink)]"
                            style={{ backgroundColor: goal.color }}
                          />
                          <span>{goal.name}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <button
                type="button"
                aria-expanded={showOptionalFields}
                aria-controls="wish-optional-fields"
                onClick={() => setShowOptionalFields((prev) => !prev)}
                className="flex min-h-[44px] w-full items-center justify-between gap-2 border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)] px-3 py-2 text-left text-xs font-bold text-[var(--ink)] transition-colors hover:bg-[var(--primary-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <span>
                  {showOptionalFields
                    ? "Sembunyikan Tautan & Catatan"
                    : "+ Tautan Produk & Catatan (Opsional)"}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                    showOptionalFields ? "rotate-180" : ""
                  }`}
                />
              </button>

              <div
                id="wish-optional-fields"
                className={
                  showOptionalFields
                    ? "mt-2.5 space-y-3 border-t-2 border-dashed border-[var(--border-ink)]/30 pt-2.5"
                    : "hidden"
                }
              >
                <div className="min-w-0">
                  <Label htmlFor="wish-url">Tautan Produk (Opsional)</Label>
                  <Input
                    id="wish-url"
                    name="product_url"
                    type="url"
                    defaultValue={editing?.product_url ?? ""}
                    placeholder="https://tokopedia.com/..."
                    hasError={Boolean(feedback?.fieldErrors?.product_url)}
                  />
                  <FieldError message={feedback?.fieldErrors?.product_url?.[0]} />
                </div>

                <div>
                  <Label htmlFor="wish-note">Catatan (Opsional)</Label>
                  <Textarea
                    id="wish-note"
                    name="note"
                    defaultValue={editing?.note ?? ""}
                    placeholder="Spesifikasi, varian, atau alasan pembelian..."
                  />
                </div>
              </div>
            </div>

            <div className="sticky -bottom-4 -mx-4 flex justify-end gap-2 border-t-2 border-[var(--border-ink)] bg-[var(--surface)] px-4 py-3 sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-4">
              <Button type="button" variant="secondary" onClick={() => setDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Menyimpan..." : editing ? "Simpan" : "Simpan Wishlist"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Item Wishlist?"
        description={`Item "${deleteTarget?.name ?? ""}" akan dihapus dari daftar wishlist kamu.`}
        confirmLabel="Hapus Wishlist"
        variant="danger"
        pending={isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
