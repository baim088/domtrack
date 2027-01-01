"use client";

import * as React from "react";
import { Archive, Pencil, Plus, RotateCcw, Tags, Trash2 } from "lucide-react";
import type { CategoryWithUsage } from "@/features/categories/queries";
import {
  createCategoryAction,
  deleteOrArchiveCategoryAction,
  restoreCategoryAction,
  updateCategoryAction,
} from "@/features/categories/actions";
import type { ActionResult } from "@/features/accounts/actions";
import {
  CALM_COLOR_PALETTE,
  EXPENSE_CATEGORY_ICON_OPTIONS,
  INCOME_CATEGORY_ICON_OPTIONS,
  getContrastInk,
  getIconLabel,
  getLucideIcon,
} from "@/lib/icons";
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

interface CategoriesManagerProps {
  categories: CategoryWithUsage[];
}

export function CategoriesManager({ categories }: CategoriesManagerProps) {
  const [activeTab, setActiveTab] = React.useState<"expense" | "income">("expense");
  const [showArchived, setShowArchived] = React.useState(false);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<CategoryWithUsage | null>(null);
  const [confirmTarget, setConfirmTarget] = React.useState<CategoryWithUsage | null>(null);
  const [formType, setFormType] = React.useState<"expense" | "income">("expense");
  const [selectedIcon, setSelectedIcon] = React.useState("utensils");
  const [selectedColor, setSelectedColor] = React.useState("#F29A82");
  const [feedback, setFeedback] = React.useState<ActionResult | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const filteredActive = categories.filter((c) => !c.is_archived && c.type === activeTab);
  const archivedAll = categories.filter((c) => c.is_archived);
  const activeIconOptions =
    formType === "income" ? INCOME_CATEGORY_ICON_OPTIONS : EXPENSE_CATEGORY_ICON_OPTIONS;

  const openCreate = () => {
    setEditing(null);
    setFormType(activeTab);
    setSelectedIcon(activeTab === "income" ? "briefcase" : "utensils");
    setSelectedColor(activeTab === "income" ? "#8CD1B3" : "#F29A82");
    setFeedback(null);
    setDialogOpen(true);
  };

  const openEdit = (category: CategoryWithUsage) => {
    setEditing(category);
    setFormType(category.type);
    setSelectedIcon(category.icon);
    setSelectedColor(category.color);
    setFeedback(null);
    setDialogOpen(true);
  };

  const handleFormTypeChange = (nextType: "expense" | "income") => {
    setFormType(nextType);
    const nextOptions =
      nextType === "income" ? INCOME_CATEGORY_ICON_OPTIONS : EXPENSE_CATEGORY_ICON_OPTIONS;
    if (!nextOptions.some((o) => o.value === selectedIcon)) {
      setSelectedIcon(nextOptions[0].value);
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("type", formType);
    formData.set("icon", selectedIcon);
    formData.set("color", selectedColor);

    startTransition(async () => {
      const res = editing
        ? await updateCategoryAction(editing.id, formData)
        : await createCategoryAction(formData);
      setFeedback(res);
      if (res.success) setDialogOpen(false);
    });
  };

  const confirmDeleteOrArchive = () => {
    if (!confirmTarget) return;
    const cat = confirmTarget;
    startTransition(async () => {
      const res = await deleteOrArchiveCategoryAction(cat.id);
      setFeedback(res);
      setConfirmTarget(null);
    });
  };

  const handleRestore = (cat: CategoryWithUsage) => {
    startTransition(async () => {
      const res = await restoreCategoryAction(cat.id);
      setFeedback(res);
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Kelola Kategori
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Kategori Transaksi</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Kelompokkan pemasukan dan pengeluaranmu biar laporan keuangan makin jelas.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {archivedAll.length > 0 ? (
            <Button type="button" variant="secondary" onClick={() => setShowArchived((v) => !v)}>
              <Archive className="h-4 w-4" aria-hidden="true" />
              {showArchived ? "Sembunyikan Arsip" : `Arsip (${archivedAll.length})`}
            </Button>
          ) : null}
          <Button type="button" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Kategori
          </Button>
        </div>
      </div>

      <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <div
        role="tablist"
        aria-label="Filter jenis kategori"
        className="flex w-fit border-2 border-black bg-white p-1 shadow-[2px_2px_0_#000]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "expense"}
          onClick={() => setActiveTab("expense")}
          className={`font-display min-h-[44px] px-4 py-2 text-xs font-bold uppercase tracking-[0.05em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] ${
            activeTab === "expense"
              ? "border-2 border-[var(--border-ink)] bg-[var(--danger)] text-[var(--ink)]"
              : "border-2 border-transparent text-[var(--ink)] hover:bg-[var(--primary-soft)]"
          }`}
        >
          Pengeluaran ({categories.filter((c) => !c.is_archived && c.type === "expense").length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "income"}
          onClick={() => setActiveTab("income")}
          className={`font-display min-h-[44px] px-4 py-2 text-xs font-bold uppercase tracking-[0.05em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] ${
            activeTab === "income"
              ? "border-2 border-[var(--border-ink)] bg-[var(--success)] text-[var(--ink)]"
              : "border-2 border-transparent text-[var(--ink)] hover:bg-[var(--primary-soft)]"
          }`}
        >
          Pemasukan ({categories.filter((c) => !c.is_archived && c.type === "income").length})
        </button>
      </div>

      {filteredActive.length === 0 ? (
        <EmptyState
          icon={Tags}
          title={`Belum ada kategori ${activeTab === "income" ? "pemasukan" : "pengeluaran"} nih`}
          description="Yuk, buat kategori dulu supaya setiap pemasukan dan pengeluaranmu tercatat lebih rapi."
          action={
            <Button type="button" onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Kategori
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredActive.map((cat) => {
            const Icon = getLucideIcon(cat.icon);
            return (
              <Card key={cat.id} interactive>
                <CardContent className="flex items-center justify-between gap-3 py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[var(--border-ink)]"
                      style={{
                        backgroundColor: cat.color,
                        color: getContrastInk(cat.color),
                      }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-bold text-black">{cat.name}</p>
                      <p className="font-mono text-xs text-[var(--ink-muted)]">
                        {cat.usage_count} transaksi
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      aria-label={`Ubah kategori ${cat.name}`}
                      onClick={() => openEdit(cat)}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      disabled={isPending}
                      aria-label={
                        cat.usage_count > 0
                          ? `Arsipkan kategori ${cat.name}`
                          : `Hapus kategori ${cat.name}`
                      }
                      onClick={() => setConfirmTarget(cat)}
                    >
                      {cat.usage_count > 0 ? (
                        <Archive className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Trash2 className="h-4 w-4 text-[var(--expense-text)]" aria-hidden="true" />
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {showArchived && archivedAll.length > 0 ? (
        <Card elevation="flat" className="bg-[var(--surface-subtle)]">
          <CardHeader>
            <CardTitle>Kategori Diarsipkan ({archivedAll.length})</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {archivedAll.map((cat) => (
              <div
                key={cat.id}
                className="flex flex-col gap-3 border-2 border-black bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{cat.name}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Badge variant={cat.type === "income" ? "income" : "expense"}>
                      {cat.type === "income" ? "Pemasukan" : "Pengeluaran"}
                    </Badge>
                    <span className="font-mono text-xs text-[var(--ink-muted)]">
                      {cat.usage_count} transaksi
                    </span>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  disabled={isPending}
                  onClick={() => handleRestore(cat)}
                  className="shrink-0 self-end sm:self-auto"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Aktifkan
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Ubah Kategori" : "Tambah Kategori Baru"}</DialogTitle>
            <DialogDescription>
              Kategori pemasukan dan pengeluaran dipisah supaya laporan keuanganmu makin rapi.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
            <div className="min-w-0">
              <Label htmlFor="cat-name">Nama Kategori</Label>
              <Input
                id="cat-name"
                name="name"
                required
                defaultValue={editing?.name ?? ""}
                placeholder="Contoh: Kopi, Gaji Bulanan, Internet"
                hasError={Boolean(feedback?.fieldErrors?.name)}
              />
              <FieldError message={feedback?.fieldErrors?.name?.[0]} />
            </div>

            <div className="min-w-0">
              <Label htmlFor="cat-type">Jenis Kategori</Label>
              <Select
                name="type"
                value={formType}
                onValueChange={(value) => handleFormTypeChange(value as "expense" | "income")}
                disabled={Boolean(editing && editing.usage_count > 0)}
              >
                <SelectTrigger id="cat-type">
                  <SelectValue placeholder="Pilih jenis kategori" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="expense">Pengeluaran</SelectItem>
                  <SelectItem value="income">Pemasukan</SelectItem>
                </SelectContent>
              </Select>
              {editing && editing.usage_count > 0 ? (
                <>
                  <input type="hidden" name="type" value={editing.type} />
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    Jenis terkunci karena kategori sudah dipakai di {editing.usage_count} transaksi.
                  </p>
                </>
              ) : null}
            </div>

            <div>
              <Label>Warna Kategori</Label>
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
                <Label className="mb-0">
                  Ikon {formType === "income" ? "Pemasukan" : "Pengeluaran"}
                </Label>
                <span className="font-mono text-xs font-bold text-[var(--ink-muted)]">
                  {getIconLabel(selectedIcon)}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {activeIconOptions.map((opt) => {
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
              <Button type="button" variant="secondary" onClick={() => setDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Menyimpan..." : editing ? "Simpan" : "Simpan Kategori"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
        title={
          confirmTarget && confirmTarget.usage_count > 0
            ? "Arsipkan Kategori?"
            : "Hapus Kategori Permanen?"
        }
        description={
          confirmTarget && confirmTarget.usage_count > 0
            ? `Kategori "${confirmTarget.name}" sudah digunakan pada ${confirmTarget.usage_count} transaksi dan akan diarsipkan agar histori tetap utuh.`
            : `Kategori "${confirmTarget?.name ?? ""}" belum dipakai transaksi dan akan dihapus permanen.`
        }
        confirmLabel={
          confirmTarget && confirmTarget.usage_count > 0 ? "Arsipkan" : "Hapus Permanen"
        }
        variant={confirmTarget && confirmTarget.usage_count > 0 ? "primary" : "danger"}
        pending={isPending}
        onConfirm={confirmDeleteOrArchive}
      />
    </div>
  );
}
