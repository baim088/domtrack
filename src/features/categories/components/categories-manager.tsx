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
import { CALM_COLOR_PALETTE, ICON_OPTIONS, getLucideIcon } from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

interface CategoriesManagerProps {
  categories: CategoryWithUsage[];
}

export function CategoriesManager({ categories }: CategoriesManagerProps) {
  const [activeTab, setActiveTab] = React.useState<"expense" | "income">("expense");
  const [showArchived, setShowArchived] = React.useState(false);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<CategoryWithUsage | null>(null);
  const [selectedIcon, setSelectedIcon] = React.useState("tag");
  const [selectedColor, setSelectedColor] = React.useState("#E5534B");
  const [feedback, setFeedback] = React.useState<ActionResult | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const filteredActive = categories.filter((c) => !c.is_archived && c.type === activeTab);
  const archivedAll = categories.filter((c) => c.is_archived);

  const openCreate = () => {
    setEditing(null);
    setSelectedIcon(activeTab === "income" ? "briefcase" : "utensils");
    setSelectedColor(activeTab === "income" ? "#2E9E5B" : "#E5534B");
    setFeedback(null);
    setDialogOpen(true);
  };

  const openEdit = (category: CategoryWithUsage) => {
    setEditing(category);
    setSelectedIcon(category.icon);
    setSelectedColor(category.color);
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
        ? await updateCategoryAction(editing.id, formData)
        : await createCategoryAction(formData);
      setFeedback(res);
      if (res.success) setDialogOpen(false);
    });
  };

  const handleDeleteOrArchive = (cat: CategoryWithUsage) => {
    const confirmText =
      cat.usage_count > 0
        ? `Kategori "${cat.name}" sudah digunakan di ${cat.usage_count} transaksi dan akan diarsipkan. Lanjutkan?`
        : `Hapus permanen kategori "${cat.name}"?`;

    if (!window.confirm(confirmText)) return;

    startTransition(async () => {
      const res = await deleteOrArchiveCategoryAction(cat.id);
      setFeedback(res);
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
            Category Management
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Kategori Transaksi
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {archivedAll.length > 0 ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowArchived((v) => !v)}
            >
              <Archive className="h-4 w-4" />
              {showArchived ? "Sembunyikan Arsip" : `Arsip (${archivedAll.length})`}
            </Button>
          ) : null}
          <Button type="button" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Tambah Kategori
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

      {/* Type Switcher */}
      <div className="flex border-2 border-black bg-white p-1 shadow-[3px_3px_0_#000] w-fit">
        <button
          type="button"
          onClick={() => setActiveTab("expense")}
          className={`font-display px-4 py-2 text-xs font-bold uppercase tracking-[0.05em] cursor-pointer ${
            activeTab === "expense"
              ? "border-2 border-black bg-[var(--danger)] text-white"
              : "border-2 border-transparent text-black hover:bg-[var(--surface-subtle)]"
          }`}
        >
          Pengeluaran ({categories.filter((c) => !c.is_archived && c.type === "expense").length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("income")}
          className={`font-display px-4 py-2 text-xs font-bold uppercase tracking-[0.05em] cursor-pointer ${
            activeTab === "income"
              ? "border-2 border-black bg-[var(--success)] text-white"
              : "border-2 border-transparent text-black hover:bg-[var(--surface-subtle)]"
          }`}
        >
          Pemasukan ({categories.filter((c) => !c.is_archived && c.type === "income").length})
        </button>
      </div>

      {filteredActive.length === 0 ? (
        <EmptyState
          icon={Tags}
          title={`Belum ada kategori ${activeTab === "income" ? "pemasukan" : "pengeluaran"}`}
          description="Buat kategori agar setiap pemasukan dan pengeluaran tercatat terstruktur."
          action={
            <Button type="button" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Tambah Kategori
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredActive.map((cat) => {
            const Icon = getLucideIcon(cat.icon);
            return (
              <Card key={cat.id}>
                <CardContent className="flex items-center justify-between gap-3 py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-black text-white shadow-[2px_2px_0_#000]"
                      style={{ backgroundColor: cat.color }}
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
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      aria-label={`Ubah kategori ${cat.name}`}
                      onClick={() => openEdit(cat)}
                    >
                      <Pencil className="h-4 w-4" />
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
                      onClick={() => handleDeleteOrArchive(cat)}
                    >
                      {cat.usage_count > 0 ? (
                        <Archive className="h-4 w-4" />
                      ) : (
                        <Trash2 className="h-4 w-4 text-[var(--danger)]" />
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
        <Card className="bg-[var(--surface-subtle)]">
          <CardHeader>
            <CardTitle>Kategori Diarsipkan ({archivedAll.length})</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {archivedAll.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-3 border-2 border-black bg-white p-3"
              >
                <div>
                  <p className="font-bold">{cat.name}</p>
                  <div className="mt-1 flex gap-2">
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
                >
                  <RotateCcw className="h-3.5 w-3.5" />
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
              Kategori pemasukan dan pengeluaran dipisahkan agar laporan akurat.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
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

            <div>
              <Label htmlFor="cat-type">Jenis Kategori</Label>
              <NativeSelect
                id="cat-type"
                name="type"
                defaultValue={editing?.type ?? activeTab}
                disabled={Boolean(editing && editing.usage_count > 0)}
              >
                <option value="expense">Pengeluaran</option>
                <option value="income">Pemasukan</option>
              </NativeSelect>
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
                    aria-label={swatch.label}
                    onClick={() => setSelectedColor(swatch.value)}
                    className={`h-8 w-8 border-2 border-black cursor-pointer ${
                      selectedColor === swatch.value
                        ? "shadow-[3px_3px_0_#000] ring-2 ring-black ring-offset-2"
                        : ""
                    }`}
                    style={{ backgroundColor: swatch.value }}
                  />
                ))}
              </div>
            </div>

            <div>
              <Label>Ikon Kategori</Label>
              <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
                {ICON_OPTIONS.map((iconName) => {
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
                {isPending ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Simpan Kategori"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
