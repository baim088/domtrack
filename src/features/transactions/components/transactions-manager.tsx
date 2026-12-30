"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Filter,
  Paperclip,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type {
  AccountBalanceRow,
  CategoryRow,
  TransactionType,
  TransactionWithRelations,
} from "@/types/database.types";
import type { ActionResult } from "@/features/accounts/actions";
import {
  createTransactionAction,
  deleteTransactionAction,
  updateTransactionAction,
} from "@/features/transactions/actions";
import {
  currentMonthISO,
  formatDateID,
  formatIDR,
  formatSignedIDR,
  todayISO,
} from "@/lib/format";
import { getLucideIcon } from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError, Input, Label, NativeSelect, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/skeleton";

interface TransactionsManagerProps {
  transactions: TransactionWithRelations[];
  accounts: AccountBalanceRow[];
  categories: CategoryRow[];
  initialFilters: {
    search: string;
    type: string;
    accountId: string;
    categoryId: string;
    month: string;
  };
}

export function TransactionsManager({
  transactions,
  accounts,
  categories,
  initialFilters,
}: TransactionsManagerProps) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<TransactionWithRelations | null>(null);
  const [txType, setTxType] = React.useState<TransactionType>("expense");
  const [removeReceipt, setRemoveReceipt] = React.useState(false);
  const [previewTx, setPreviewTx] = React.useState<TransactionWithRelations | null>(null);
  const [feedback, setFeedback] = React.useState<ActionResult | null>(null);
  const [isPending, startTransition] = React.useTransition();

  // Filter form state
  const [search, setSearch] = React.useState(initialFilters.search);
  const [typeFilter, setTypeFilter] = React.useState(initialFilters.type);
  const [accountFilter, setAccountFilter] = React.useState(initialFilters.accountId);
  const [categoryFilter, setCategoryFilter] = React.useState(initialFilters.categoryId);
  const [monthFilter, setMonthFilter] = React.useState(initialFilters.month);

  const activeAccounts = accounts.filter((a) => !a.is_archived);
  const matchingCategories = categories.filter((c) => !c.is_archived && c.type === txType);

  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const applyFilters = (e?: React.FormEvent) => {
    e?.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (typeFilter !== "all") params.set("type", typeFilter);
    if (accountFilter !== "all") params.set("accountId", accountFilter);
    if (categoryFilter !== "all") params.set("categoryId", categoryFilter);
    if (monthFilter) params.set("month", monthFilter);
    router.push(`/transactions?${params.toString()}`);
  };

  const resetFilters = () => {
    const defMonth = currentMonthISO();
    setSearch("");
    setTypeFilter("all");
    setAccountFilter("all");
    setCategoryFilter("all");
    setMonthFilter(defMonth);
    router.push(`/transactions?month=${defMonth}`);
  };

  const openCreate = (defaultType: TransactionType = "expense") => {
    setEditing(null);
    setTxType(defaultType);
    setRemoveReceipt(false);
    setFeedback(null);
    setDialogOpen(true);
  };

  const openEdit = (tx: TransactionWithRelations) => {
    setEditing(tx);
    setTxType(tx.type);
    setRemoveReceipt(false);
    setFeedback(null);
    setDialogOpen(true);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("type", txType);
    if (removeReceipt) {
      formData.set("remove_receipt", "true");
    }

    startTransition(async () => {
      const res = editing
        ? await updateTransactionAction(editing.id, formData)
        : await createTransactionAction(formData);
      setFeedback(res);
      if (res.success) {
        setDialogOpen(false);
      }
    });
  };

  const handleDelete = (tx: TransactionWithRelations) => {
    if (!window.confirm(`Hapus transaksi "${tx.title}"? Saldo akun akan dikembalikan otomatis.`)) {
      return;
    }
    startTransition(async () => {
      const res = await deleteTransactionAction(tx.id);
      setFeedback(res);
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Transaction Management
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Daftar Transaksi
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={() => openCreate("income")}>
            <Plus className="h-4 w-4" />
            Pemasukan
          </Button>
          <Button type="button" onClick={() => openCreate("expense")}>
            <Plus className="h-4 w-4" />
            Pengeluaran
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

      {/* Filter Bar */}
      <Card>
        <CardContent className="p-4">
          <form onSubmit={applyFilters} className="space-y-4">
            <div className="grid gap-3 md:grid-cols-12">
              <div className="md:col-span-4">
                <Label htmlFor="filter-search">Cari Nama / Catatan</Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                  <Input
                    id="filter-search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari makan siang, gaji, parkir..."
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="filter-month">Periode Bulan</Label>
                <div className="flex gap-1">
                  <Input
                    id="filter-month"
                    type="month"
                    value={monthFilter === "all" ? "" : monthFilter}
                    onChange={(e) => setMonthFilter(e.target.value || "all")}
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="filter-type">Jenis</Label>
                <NativeSelect
                  id="filter-type"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                >
                  <option value="all">Semua Jenis</option>
                  <option value="expense">Pengeluaran</option>
                  <option value="income">Pemasukan</option>
                </NativeSelect>
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="filter-account">Akun</Label>
                <NativeSelect
                  id="filter-account"
                  value={accountFilter}
                  onChange={(e) => setAccountFilter(e.target.value)}
                >
                  <option value="all">Semua Akun</option>
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="filter-category">Kategori</Label>
                <NativeSelect
                  id="filter-category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="all">Semua Kategori</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-black pt-3">
              <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
                <span>
                  Hasil: <span className="font-mono">{transactions.length}</span> transaksi
                </span>
                <span className="font-money text-[var(--success)]">
                  Masuk: +{formatIDR(totalIncome)}
                </span>
                <span className="font-money text-[var(--danger)]">
                  Keluar: -{formatIDR(totalExpense)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={resetFilters}>
                  <X className="h-3.5 w-3.5" />
                  Reset
                </Button>
                <Button type="submit" size="sm">
                  <Filter className="h-3.5 w-3.5" />
                  Terapkan
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Transactions List */}
      {transactions.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="Belum ada transaksi ditemukan"
          description="Catat pemasukan atau pengeluaran baru, atau ubah filter periode untuk melihat data lainnya."
          action={
            <Button type="button" onClick={() => openCreate("expense")}>
              <Plus className="h-4 w-4" />
              Catat Transaksi Pertama
            </Button>
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto border-2 border-black bg-white shadow-[4px_4px_0_#000] md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-black bg-[var(--surface-subtle)] text-xs uppercase tracking-wider">
                  <th className="px-4 py-3 font-bold">Tanggal</th>
                  <th className="px-4 py-3 font-bold">Transaksi</th>
                  <th className="px-4 py-3 font-bold">Kategori</th>
                  <th className="px-4 py-3 font-bold">Akun</th>
                  <th className="px-4 py-3 font-bold text-right">Nominal</th>
                  <th className="px-4 py-3 font-bold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-black">
                {transactions.map((tx) => {
                  const CatIcon = getLucideIcon(tx.category?.icon);
                  return (
                    <tr key={tx.id} className="hover:bg-[var(--canvas)]">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[var(--ink-muted)]">
                        {formatDateID(tx.transaction_date)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-black">{tx.title}</span>
                          {tx.receipt_path ? (
                            <button
                              type="button"
                              onClick={() => setPreviewTx(tx)}
                              aria-label="Lihat bukti transaksi"
                              className="inline-flex items-center gap-1 border border-black bg-[var(--info-soft)] px-1.5 py-0.5 text-[11px] font-bold hover:bg-[var(--primary)] cursor-pointer"
                            >
                              <Paperclip className="h-3 w-3" />
                              Struk
                            </button>
                          ) : null}
                        </div>
                        {tx.note ? (
                          <p className="mt-0.5 max-w-xs truncate text-xs text-[var(--ink-muted)]">
                            {tx.note}
                          </p>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 border-2 border-black bg-white px-2 py-0.5 text-xs font-bold">
                          <span
                            className="inline-flex h-4 w-4 items-center justify-center text-white"
                            style={{ backgroundColor: tx.category?.color ?? "#52525B" }}
                          >
                            <CatIcon className="h-3 w-3" />
                          </span>
                          {tx.category?.name ?? "Kategori"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold">
                        {tx.account?.name ?? "Akun"}
                      </td>
                      <td
                        className={`font-money whitespace-nowrap px-4 py-3 text-right font-extrabold ${
                          tx.type === "income" ? "text-[var(--success)]" : "text-[var(--danger)]"
                        }`}
                      >
                        {formatSignedIDR(tx.amount, tx.type)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="secondary"
                            size="icon"
                            aria-label={`Edit ${tx.title}`}
                            onClick={() => openEdit(tx)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="icon"
                            disabled={isPending}
                            aria-label={`Hapus ${tx.title}`}
                            onClick={() => handleDelete(tx)}
                          >
                            <Trash2 className="h-4 w-4 text-[var(--danger)]" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="space-y-3 md:hidden">
            {transactions.map((tx) => (
              <Card key={tx.id}>
                <CardContent className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-black">{tx.title}</p>
                      <p className="font-mono text-xs text-[var(--ink-muted)]">
                        {formatDateID(tx.transaction_date)} &middot; {tx.account?.name ?? "Akun"}
                      </p>
                    </div>
                    <p
                      className={`font-money shrink-0 text-sm font-extrabold ${
                        tx.type === "income" ? "text-[var(--success)]" : "text-[var(--danger)]"
                      }`}
                    >
                      {formatSignedIDR(tx.amount, tx.type)}
                    </p>
                  </div>

                  {tx.note ? <p className="text-xs text-[var(--ink-muted)]">{tx.note}</p> : null}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-black pt-2.5">
                    <div className="flex items-center gap-2">
                      <Badge variant={tx.type === "income" ? "income" : "expense"}>
                        {tx.category?.name ?? "Kategori"}
                      </Badge>
                      {tx.receipt_path ? (
                        <button
                          type="button"
                          onClick={() => setPreviewTx(tx)}
                          className="inline-flex items-center gap-1 border-2 border-black bg-[var(--info-soft)] px-2 py-0.5 text-xs font-bold"
                        >
                          <Paperclip className="h-3 w-3" />
                          Struk
                        </button>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => openEdit(tx)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={isPending}
                        onClick={() => handleDelete(tx)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[var(--danger)]" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* Create / Edit Transaction Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Transaksi" : "Catat Transaksi Baru"}</DialogTitle>
            <DialogDescription>
              Saldo akun sumber dana diperbarui otomatis saat transaksi disimpan.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Transaction Type Switcher */}
            <div>
              <Label>Jenis Transaksi</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTxType("expense")}
                  className={`font-display border-2 border-black py-2.5 text-xs font-bold uppercase tracking-[0.05em] cursor-pointer ${
                    txType === "expense"
                      ? "bg-[var(--danger)] text-white shadow-[3px_3px_0_#000]"
                      : "bg-white text-black hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  Pengeluaran
                </button>
                <button
                  type="button"
                  onClick={() => setTxType("income")}
                  className={`font-display border-2 border-black py-2.5 text-xs font-bold uppercase tracking-[0.05em] cursor-pointer ${
                    txType === "income"
                      ? "bg-[var(--success)] text-white shadow-[3px_3px_0_#000]"
                      : "bg-white text-black hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  Pemasukan
                </button>
              </div>
            </div>

            <div>
              <Label htmlFor="tx-title">Judul Transaksi</Label>
              <Input
                id="tx-title"
                name="title"
                required
                defaultValue={editing?.title ?? ""}
                placeholder={txType === "income" ? "Contoh: Gaji Bulan Desember" : "Contoh: Makan Siang Warteg"}
                hasError={Boolean(feedback?.fieldErrors?.title)}
              />
              <FieldError message={feedback?.fieldErrors?.title?.[0]} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="tx-amount">Nominal (IDR)</Label>
                <Input
                  id="tx-amount"
                  name="amount"
                  type="number"
                  min="1"
                  step="1"
                  required
                  defaultValue={editing?.amount ?? ""}
                  placeholder="50000"
                  className="font-money"
                  hasError={Boolean(feedback?.fieldErrors?.amount)}
                />
                <FieldError message={feedback?.fieldErrors?.amount?.[0]} />
              </div>

              <div>
                <Label htmlFor="tx-date">Tanggal Transaksi</Label>
                <Input
                  id="tx-date"
                  name="transaction_date"
                  type="date"
                  required
                  defaultValue={editing?.transaction_date ?? todayISO()}
                  hasError={Boolean(feedback?.fieldErrors?.transaction_date)}
                />
                <FieldError message={feedback?.fieldErrors?.transaction_date?.[0]} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="tx-account">Akun Sumber Dana</Label>
                <NativeSelect
                  id="tx-account"
                  name="account_id"
                  required
                  defaultValue={editing?.account_id ?? activeAccounts[0]?.id ?? ""}
                  hasError={Boolean(feedback?.fieldErrors?.account_id)}
                >
                  {activeAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({formatIDR(acc.current_balance)})
                    </option>
                  ))}
                  {editing &&
                  editing.account &&
                  !activeAccounts.some((a) => a.id === editing.account_id) ? (
                    <option value={editing.account_id}>{editing.account.name} (Arsip)</option>
                  ) : null}
                </NativeSelect>
                <FieldError message={feedback?.fieldErrors?.account_id?.[0]} />
              </div>

              <div>
                <Label htmlFor="tx-category">
                  Kategori {txType === "income" ? "Pemasukan" : "Pengeluaran"}
                </Label>
                <NativeSelect
                  id="tx-category"
                  name="category_id"
                  required
                  key={txType}
                  defaultValue={
                    editing && editing.type === txType
                      ? editing.category_id
                      : matchingCategories[0]?.id ?? ""
                  }
                  hasError={Boolean(feedback?.fieldErrors?.category_id)}
                >
                  {matchingCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                  {editing &&
                  editing.type === txType &&
                  editing.category &&
                  !matchingCategories.some((c) => c.id === editing.category_id) ? (
                    <option value={editing.category_id}>{editing.category.name} (Arsip)</option>
                  ) : null}
                </NativeSelect>
                <FieldError message={feedback?.fieldErrors?.category_id?.[0]} />
              </div>
            </div>

            <div>
              <Label htmlFor="tx-note">Catatan (Opsional)</Label>
              <Textarea
                id="tx-note"
                name="note"
                defaultValue={editing?.note ?? ""}
                placeholder="Tambahkan detail transaksi bila perlu..."
              />
            </div>

            <div>
              <Label htmlFor="tx-receipt">Bukti Transaksi / Struk (Opsional, maks. 5 MB)</Label>
              <Input
                id="tx-receipt"
                name="receipt"
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                className="h-auto py-2"
                hasError={Boolean(feedback?.fieldErrors?.receipt)}
              />
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                Format: JPG, PNG, WebP, atau PDF. Disimpan privat di Supabase Storage.
              </p>
              <FieldError message={feedback?.fieldErrors?.receipt?.[0]} />

              {editing?.receipt_path && !removeReceipt ? (
                <div className="mt-2 flex items-center justify-between border-2 border-black bg-[var(--info-soft)] px-3 py-2 text-xs">
                  <span className="font-bold">Struk sudah terlampir</span>
                  <button
                    type="button"
                    onClick={() => setRemoveReceipt(true)}
                    className="font-bold text-[var(--danger)] underline underline-offset-2 cursor-pointer"
                  >
                    Hapus struk
                  </button>
                </div>
              ) : null}
              {removeReceipt ? (
                <p className="mt-1 text-xs font-semibold text-[var(--danger)]">
                  Struk lama akan dihapus saat perubahan disimpan.
                </p>
              ) : null}
            </div>

            <div className="flex justify-end gap-2 border-t-2 border-black pt-4">
              <Button type="button" variant="secondary" onClick={() => setDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Simpan Transaksi"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Receipt Preview Modal */}
      <Dialog open={Boolean(previewTx)} onOpenChange={(open) => !open && setPreviewTx(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Bukti Transaksi</DialogTitle>
            <DialogDescription>
              {previewTx?.title} &middot; {previewTx ? formatDateID(previewTx.transaction_date) : ""}
            </DialogDescription>
          </DialogHeader>
          {previewTx?.receipt_signed_url ? (
            previewTx.receipt_path?.endsWith(".pdf") ? (
              <div className="space-y-4 border-2 border-black bg-[var(--canvas)] p-6 text-center">
                <FileText className="mx-auto h-10 w-10" />
                <p className="text-sm font-bold">Dokumen PDF Struk</p>
                <Button asChild>
                  <a href={previewTx.receipt_signed_url} target="_blank" rel="noreferrer">
                    Buka PDF di Tab Baru
                  </a>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="border-2 border-black bg-[var(--canvas)] p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewTx.receipt_signed_url}
                    alt={`Bukti transaksi ${previewTx.title}`}
                    className="max-h-[60dvh] w-full object-contain"
                  />
                </div>
                <div className="flex justify-end">
                  <Button asChild variant="secondary" size="sm">
                    <a href={previewTx.receipt_signed_url} target="_blank" rel="noreferrer">
                      Buka Ukuran Penuh
                    </a>
                  </Button>
                </div>
              </div>
            )
          ) : (
            <p className="text-sm text-[var(--ink-muted)]">
              Tautan bukti transaksi tidak tersedia saat ini. Muat ulang halaman untuk mencoba lagi.
            </p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
