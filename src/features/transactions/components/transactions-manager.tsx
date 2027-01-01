"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  Paperclip,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  SlidersHorizontal,
  Sparkles,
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
  parseQuickTransactionAction,
  updateTransactionAction,
} from "@/features/transactions/actions";
import type { AiTransactionDraft } from "@/features/transactions/ai-quick-add";
import { currentMonthISO, formatIDR, formatSignedIDR, todayISO } from "@/lib/format";
import { getContrastInk, getLucideIcon } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { useDateFormat } from "@/components/preferences/date-format-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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

interface TransactionsPagination {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  totalIncome: number;
  totalExpense: number;
}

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
  pagination?: TransactionsPagination;
  autoOpenNew?: boolean;
  prefillAccountId?: string;
  aiEnabled?: boolean;
  aiRemainingToday?: number;
}

export function TransactionsManager({
  transactions,
  accounts,
  categories,
  initialFilters,
  pagination,
  autoOpenNew = false,
  prefillAccountId,
  aiEnabled = false,
  aiRemainingToday = 20,
}: TransactionsManagerProps) {
  const router = useRouter();
  const { formatDate } = useDateFormat();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<TransactionWithRelations | null>(null);
  const [aiDraft, setAiDraft] = React.useState<AiTransactionDraft | null>(null);
  const [formKey, setFormKey] = React.useState(0);
  const [aiInput, setAiInput] = React.useState("");
  const [aiError, setAiError] = React.useState<string | null>(null);
  const [aiRemaining, setAiRemaining] = React.useState(aiRemainingToday);
  const [isAiPending, startAiTransition] = React.useTransition();
  const [deleteTarget, setDeleteTarget] = React.useState<TransactionWithRelations | null>(null);
  const [txType, setTxType] = React.useState<TransactionType>("expense");
  const [defaultAccountId, setDefaultAccountId] = React.useState<string | undefined>(
    prefillAccountId
  );
  const [removeReceipt, setRemoveReceipt] = React.useState(false);
  const [showOptionalFields, setShowOptionalFields] = React.useState(false);
  const [previewTx, setPreviewTx] = React.useState<TransactionWithRelations | null>(null);
  const [feedback, setFeedback] = React.useState<ActionResult | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const [search, setSearch] = React.useState(initialFilters.search);
  const [typeFilter, setTypeFilter] = React.useState(initialFilters.type);
  const [accountFilter, setAccountFilter] = React.useState(initialFilters.accountId);
  const [categoryFilter, setCategoryFilter] = React.useState(initialFilters.categoryId);
  const [monthFilter, setMonthFilter] = React.useState(initialFilters.month);
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);

  const activeAdvancedFilterCount =
    (typeFilter !== "all" ? 1 : 0) +
    (accountFilter !== "all" ? 1 : 0) +
    (categoryFilter !== "all" ? 1 : 0);

  const activeAccounts = accounts.filter((a) => !a.is_archived);
  const matchingCategories = categories.filter((c) => !c.is_archived && c.type === txType);
  const filterCategories =
    typeFilter === "all" ? categories : categories.filter((c) => c.type === typeFilter);

  const defaultMonth = currentMonthISO();
  const hasActiveFilter =
    Boolean(initialFilters.search.trim()) ||
    initialFilters.type !== "all" ||
    initialFilters.accountId !== "all" ||
    initialFilters.categoryId !== "all";
  const canResetFilter =
    hasActiveFilter ||
    Boolean(search.trim()) ||
    typeFilter !== "all" ||
    accountFilter !== "all" ||
    categoryFilter !== "all" ||
    monthFilter !== defaultMonth;

  const totalCount = pagination?.totalCount ?? transactions.length;
  const currentPage = pagination?.page ?? 1;
  const totalPages = pagination?.totalPages ?? 1;
  const totalIncome =
    pagination?.totalIncome ??
    transactions.filter((t) => t.type === "income").reduce((sum, t) => sum + t.amount, 0);
  const totalExpense =
    pagination?.totalExpense ??
    transactions.filter((t) => t.type === "expense").reduce((sum, t) => sum + t.amount, 0);

  const buildFilterUrl = React.useCallback(
    (next: {
      search: string;
      type: string;
      accountId: string;
      categoryId: string;
      month: string;
      page?: number;
    }) => {
      const params = new URLSearchParams();
      if (next.search.trim()) params.set("search", next.search.trim());
      if (next.type !== "all") params.set("type", next.type);
      if (next.accountId !== "all") params.set("accountId", next.accountId);
      if (next.categoryId !== "all") params.set("categoryId", next.categoryId);
      if (next.month) params.set("month", next.month);
      if (next.page && next.page > 1) params.set("page", String(next.page));
      const query = params.toString();
      return query ? `/transactions?${query}` : "/transactions";
    },
    []
  );

  React.useEffect(() => {
    setSearch(initialFilters.search);
    setTypeFilter(initialFilters.type);
    setAccountFilter(initialFilters.accountId);
    setCategoryFilter(initialFilters.categoryId);
    setMonthFilter(initialFilters.month);
  }, [
    initialFilters.search,
    initialFilters.type,
    initialFilters.accountId,
    initialFilters.categoryId,
    initialFilters.month,
  ]);

  const handledAutoOpenRef = React.useRef(false);
  React.useEffect(() => {
    if (!autoOpenNew || handledAutoOpenRef.current) return;
    handledAutoOpenRef.current = true;
    setEditing(null);
    setTxType("expense");
    setDefaultAccountId(
      prefillAccountId && activeAccounts.some((a) => a.id === prefillAccountId)
        ? prefillAccountId
        : undefined
    );
    setRemoveReceipt(false);
    setShowOptionalFields(false);
    setFeedback(null);
    setDialogOpen(true);
    router.replace(buildFilterUrl(initialFilters), { scroll: false });
  }, [autoOpenNew, prefillAccountId, activeAccounts, router, buildFilterUrl, initialFilters]);

  React.useEffect(() => {
    if (search.trim() === initialFilters.search.trim()) return;
    const timer = window.setTimeout(() => {
      router.replace(
        buildFilterUrl({
          search,
          type: typeFilter,
          accountId: accountFilter,
          categoryId: categoryFilter,
          month: monthFilter,
        }),
        { scroll: false }
      );
    }, 350);
    return () => window.clearTimeout(timer);
  }, [
    search,
    initialFilters.search,
    typeFilter,
    accountFilter,
    categoryFilter,
    monthFilter,
    router,
    buildFilterUrl,
  ]);

  const navigateFilters = (
    overrides: Partial<{
      search: string;
      type: string;
      accountId: string;
      categoryId: string;
      month: string;
    }>
  ) => {
    const next = {
      search,
      type: typeFilter,
      accountId: accountFilter,
      categoryId: categoryFilter,
      month: monthFilter,
      ...overrides,
    };
    router.push(buildFilterUrl(next), { scroll: false });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateFilters({ search });
  };

  const handleMonthChange = (nextMonth: string) => {
    const value = nextMonth || "all";
    setMonthFilter(value);
    navigateFilters({ month: value });
  };

  const handleTypeFilterChange = (nextType: string) => {
    setTypeFilter(nextType);
    let nextCategory = categoryFilter;
    if (nextType !== "all" && categoryFilter !== "all") {
      const selectedCat = categories.find((c) => c.id === categoryFilter);
      if (!selectedCat || selectedCat.type !== nextType) {
        nextCategory = "all";
        setCategoryFilter("all");
      }
    }
    navigateFilters({ type: nextType, categoryId: nextCategory });
  };

  const handleAccountFilterChange = (nextAccount: string) => {
    setAccountFilter(nextAccount);
    navigateFilters({ accountId: nextAccount });
  };

  const handleCategoryFilterChange = (nextCategory: string) => {
    setCategoryFilter(nextCategory);
    navigateFilters({ categoryId: nextCategory });
  };

  const resetFilters = () => {
    const defMonth = currentMonthISO();
    setSearch("");
    setTypeFilter("all");
    setAccountFilter("all");
    setCategoryFilter("all");
    setMonthFilter(defMonth);
    router.push(`/transactions?month=${defMonth}`, { scroll: false });
  };

  const openCreate = (defaultType: TransactionType = "expense") => {
    setEditing(null);
    setAiDraft(null);
    setTxType(defaultType);
    setDefaultAccountId(undefined);
    setRemoveReceipt(false);
    setShowOptionalFields(false);
    setFeedback(null);
    setFormKey((k) => k + 1);
    setDialogOpen(true);
  };

  const openEdit = (tx: TransactionWithRelations) => {
    setEditing(tx);
    setAiDraft(null);
    setTxType(tx.type);
    setRemoveReceipt(false);
    setShowOptionalFields(Boolean(tx.note || tx.receipt_path));
    setFeedback(null);
    setFormKey((k) => k + 1);
    setDialogOpen(true);
  };

  const handleAiQuickAdd = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = aiInput.trim();
    if (!text) {
      setAiError("Ketik kalimat transaksi singkat dulu, ya. Contoh: beli kopi 28rb gopay.");
      return;
    }

    setAiError(null);
    startAiTransition(async () => {
      const res = await parseQuickTransactionAction(text);
      if (typeof res.remainingToday === "number") {
        setAiRemaining(res.remainingToday);
      }
      if (res.error || !res.draft) {
        setAiError(res.error ?? "Kalimat belum bisa dibaca AI. Coba tulis lebih jelas, ya.");
        return;
      }

      setEditing(null);
      setAiDraft(res.draft);
      setTxType(res.draft.type);
      setDefaultAccountId(res.draft.account_id);
      setRemoveReceipt(false);
      setShowOptionalFields(Boolean(res.draft.note));
      setFeedback(null);
      setFormKey((k) => k + 1);
      setAiInput("");
      setDialogOpen(true);
    });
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
        setAiDraft(null);
        setDialogOpen(false);
      }
    });
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const tx = deleteTarget;
    startTransition(async () => {
      const res = await deleteTransactionAction(tx.id);
      setFeedback(res);
      setDeleteTarget(null);
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Kelola Transaksi
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Daftar Transaksi</h1>
        </div>
        <Button type="button" onClick={() => openCreate("expense")}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Transaksi
        </Button>
      </div>

      <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      {aiEnabled && activeAccounts.length > 0 && categories.length > 0 ? (
        <Card className="bg-[var(--primary-soft)]">
          <CardContent className="p-3.5 sm:p-4">
            <form onSubmit={handleAiQuickAdd} className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="flex h-6 w-6 shrink-0 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--primary)] text-[var(--primary-ink)]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                  <Label htmlFor="ai-quick-add" className="mb-0">
                    Catat Cepat dengan AI
                  </Label>
                </div>
                <span className="font-mono border-2 border-[var(--border-ink)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-bold uppercase text-[var(--ink)]">
                  Sisa {aiRemaining}x hari ini
                </span>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="ai-quick-add"
                  type="text"
                  maxLength={240}
                  value={aiInput}
                  onChange={(e) => {
                    setAiInput(e.target.value);
                    if (aiError) setAiError(null);
                  }}
                  disabled={isAiPending || aiRemaining <= 0}
                  placeholder="Contoh: beli es kopi susu 28rb pake gopay"
                  className="min-w-0 flex-1 bg-[var(--surface)]"
                  hasError={Boolean(aiError)}
                />
                <Button
                  type="submit"
                  disabled={isAiPending || aiRemaining <= 0 || !aiInput.trim()}
                  className="shrink-0"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  {isAiPending ? "Menganalisis..." : "Isi Otomatis"}
                </Button>
              </div>

              {aiError ? (
                <p role="alert" className="text-xs font-semibold text-[var(--expense-text)]">
                  {aiError}
                </p>
              ) : (
                <p className="text-xs text-[var(--ink-muted)]">
                  Tulis kalimat santai lengkap dengan nominal; form transaksi akan terisi otomatis
                  untuk kamu tinjau sebelum disimpan.
                </p>
              )}
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card elevation="flat">
        <CardContent className="p-3.5 sm:p-4">
          <form onSubmit={handleSearchSubmit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <Label htmlFor="filter-search">Pencarian</Label>
                <div className="flex items-stretch gap-2">
                  <div className="relative min-w-0 flex-1">
                    <Search
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
                    />
                    <Input
                      id="filter-search"
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Cari makan siang, gaji, parkir..."
                      className="pl-9"
                    />
                  </div>
                  <Button
                    type="button"
                    variant={
                      mobileFiltersOpen || activeAdvancedFilterCount > 0 ? "primary" : "secondary"
                    }
                    size="sm"
                    onClick={() => setMobileFiltersOpen((prev) => !prev)}
                    aria-expanded={mobileFiltersOpen}
                    aria-controls="transactions-advanced-filters"
                    className="shrink-0 sm:hidden"
                  >
                    <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                    <span>Filter</span>
                    {activeAdvancedFilterCount > 0 ? (
                      <span className="font-mono inline-flex h-5 min-w-5 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--surface)] px-1 text-[11px] font-bold leading-none text-[var(--ink)]">
                        {activeAdvancedFilterCount}
                      </span>
                    ) : null}
                  </Button>
                </div>
              </div>

              <div className="sm:col-span-4">
                <Label htmlFor="filter-month">Periode Bulan</Label>
                <Input
                  id="filter-month"
                  type="month"
                  value={monthFilter === "all" ? "" : monthFilter}
                  onChange={(e) => handleMonthChange(e.target.value)}
                />
              </div>
            </div>

            <div
              id="transactions-advanced-filters"
              className={cn(
                "gap-3 sm:grid sm:grid-cols-3",
                mobileFiltersOpen ? "grid grid-cols-2" : "hidden"
              )}
            >
              <div className="min-w-0">
                <Label htmlFor="filter-type">Jenis</Label>
                <Select value={typeFilter} onValueChange={handleTypeFilterChange}>
                  <SelectTrigger id="filter-type">
                    <SelectValue placeholder="Semua Jenis">
                      {typeFilter === "all"
                        ? "Semua Jenis"
                        : typeFilter === "expense"
                          ? "Pengeluaran"
                          : "Pemasukan"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua Jenis</SelectItem>
                    <SelectItem value="expense">Pengeluaran</SelectItem>
                    <SelectItem value="income">Pemasukan</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="min-w-0">
                <Label htmlFor="filter-account">Dompet</Label>
                <Select value={accountFilter} onValueChange={handleAccountFilterChange}>
                  <SelectTrigger id="filter-account">
                    <SelectValue placeholder="Semua Dompet">
                      {accountFilter === "all"
                        ? "Semua Dompet"
                        : (accounts.find((a) => a.id === accountFilter)?.name ?? "Semua Dompet")}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua Dompet</SelectItem>
                    {accounts.map((acc) => (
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
              </div>

              <div className="col-span-2 min-w-0 sm:col-span-1">
                <Label htmlFor="filter-category">Kategori</Label>
                <Select value={categoryFilter} onValueChange={handleCategoryFilterChange}>
                  <SelectTrigger id="filter-category">
                    <SelectValue placeholder="Semua Kategori">
                      {categoryFilter === "all"
                        ? "Semua Kategori"
                        : (categories.find((c) => c.id === categoryFilter)?.name ??
                          "Semua Kategori")}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua Kategori</SelectItem>
                    {filterCategories.map((cat) => (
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
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[var(--border-ink)] pt-3">
              <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
                <span>
                  Hasil: <span className="font-mono">{totalCount}</span> transaksi
                  {totalPages > 1 ? (
                    <span className="ml-1 font-mono text-[var(--ink-muted)]">
                      (Hal. {currentPage}/{totalPages})
                    </span>
                  ) : null}
                </span>
                <span className="font-money text-[var(--income-text)]">
                  Masuk: +{formatIDR(totalIncome)}
                </span>
                <span className="font-money text-[var(--expense-text)]">
                  Keluar: -{formatIDR(totalExpense)}
                </span>
              </div>
              {canResetFilter ? (
                <Button type="button" variant="secondary" size="sm" onClick={resetFilters}>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset Filter
                </Button>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>

      {transactions.length === 0 ? (
        hasActiveFilter ? (
          <EmptyState
            icon={Search}
            title="Belum ketemu transaksi yang kamu cari"
            description="Coba gunakan kata kunci lain atau ubah filter bulan, dompet, dan kategorinya, ya."
            action={
              <Button type="button" variant="secondary" onClick={resetFilters}>
                <X className="h-4 w-4" aria-hidden="true" />
                Reset Filter
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={ReceiptText}
            title="Belum ada catatan nih!"
            description="Yuk, mulai catat pemasukan dan pengeluaranmu supaya saldo dompet dan laporan langsung terupdate."
            action={
              <Button type="button" onClick={() => openCreate("expense")}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Tambah Transaksi
              </Button>
            }
          />
        )
      ) : (
        <>
          <div className="hidden overflow-x-auto border-2 border-black bg-white shadow-[2px_2px_0_#000] md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-black bg-[var(--surface-subtle)] text-xs uppercase tracking-[0.06em]">
                  <th className="px-4 py-3 font-bold">Tanggal</th>
                  <th className="px-4 py-3 font-bold">Transaksi</th>
                  <th className="px-4 py-3 font-bold">Kategori</th>
                  <th className="px-4 py-3 font-bold">Dompet</th>
                  <th className="px-4 py-3 text-right font-bold">Nominal</th>
                  <th className="px-4 py-3 text-right font-bold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-black">
                {transactions.map((tx) => {
                  const CatIcon = getLucideIcon(tx.category?.icon);
                  return (
                    <tr
                      key={tx.id}
                      className="transition-[background-color,box-shadow] duration-150 ease-out hover:bg-[var(--primary-soft)]/55 hover:shadow-[inset_4px_0_0_var(--primary)]"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[var(--ink-muted)]">
                        {formatDate(tx.transaction_date)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-black">{tx.title}</span>
                          {tx.receipt_path ? (
                            <button
                              type="button"
                              onClick={() => setPreviewTx(tx)}
                              aria-label={`Lihat bukti transaksi ${tx.title}`}
                              className="inline-flex min-h-[28px] items-center gap-1 border border-black bg-[var(--info-soft)] px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase hover:bg-[var(--primary)]"
                            >
                              <Paperclip className="h-3 w-3" aria-hidden="true" />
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
                        <span className="inline-flex items-center gap-1.5 border-2 border-[var(--border-ink)] bg-white px-2 py-0.5 text-xs font-bold">
                          <span
                            aria-hidden="true"
                            className="inline-flex h-4 w-4 items-center justify-center"
                            style={{
                              backgroundColor: tx.category?.color ?? "#D4CFC4",
                              color: getContrastInk(tx.category?.color ?? "#D4CFC4"),
                            }}
                          >
                            <CatIcon className="h-3 w-3" />
                          </span>
                          {tx.category?.name ?? "Kategori"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold">
                        {tx.account?.name ?? "Dompet"}
                      </td>
                      <td
                        className={`font-money whitespace-nowrap px-4 py-3 text-right font-extrabold ${
                          tx.type === "income"
                            ? "text-[var(--income-text)]"
                            : "text-[var(--expense-text)]"
                        }`}
                      >
                        {formatSignedIDR(tx.amount, tx.type)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Button
                            type="button"
                            variant="secondary"
                            size="icon"
                            aria-label={`Edit ${tx.title}`}
                            onClick={() => openEdit(tx)}
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="icon"
                            disabled={isPending}
                            aria-label={`Hapus ${tx.title}`}
                            onClick={() => setDeleteTarget(tx)}
                          >
                            <Trash2
                              className="h-4 w-4 text-[var(--expense-text)]"
                              aria-hidden="true"
                            />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {transactions.map((tx) => (
              <Card key={tx.id}>
                <CardContent className="space-y-2 p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-black">{tx.title}</p>
                      <p className="font-mono text-xs text-[var(--ink-muted)]">
                        {formatDate(tx.transaction_date)} &middot; {tx.account?.name ?? "Dompet"}
                      </p>
                    </div>
                    <p
                      className={`font-money shrink-0 text-sm font-extrabold ${
                        tx.type === "income"
                          ? "text-[var(--income-text)]"
                          : "text-[var(--expense-text)]"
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
                          className="inline-flex min-h-[44px] items-center gap-1 border-2 border-black bg-[var(--info-soft)] px-2.5 py-1 font-mono text-xs font-bold uppercase"
                        >
                          <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                          Struk
                        </button>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => openEdit(tx)}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon"
                        disabled={isPending}
                        aria-label={`Hapus ${tx.title}`}
                        onClick={() => setDeleteTarget(tx)}
                      >
                        <Trash2 className="h-4 w-4 text-[var(--expense-text)]" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          {totalPages > 1 ? (
            <nav
              aria-label="Navigasi halaman transaksi"
              className="flex flex-wrap items-center justify-between gap-3 border-2 border-[var(--border-ink)] bg-[var(--surface)] px-4 py-3 shadow-[2px_2px_0_var(--shadow-ink)]"
            >
              <p className="font-mono text-xs font-bold text-[var(--ink-muted)]">
                Menampilkan {transactions.length} dari {totalCount} transaksi &middot; Halaman{" "}
                {currentPage} / {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={currentPage <= 1}
                  onClick={() =>
                    router.push(
                      buildFilterUrl({
                        search,
                        type: typeFilter,
                        accountId: accountFilter,
                        categoryId: categoryFilter,
                        month: monthFilter,
                        page: currentPage - 1,
                      })
                    )
                  }
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Sebelumnya
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    router.push(
                      buildFilterUrl({
                        search,
                        type: typeFilter,
                        accountId: accountFilter,
                        categoryId: categoryFilter,
                        month: monthFilter,
                        page: currentPage + 1,
                      })
                    )
                  }
                >
                  Berikutnya
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </nav>
          ) : null}
        </>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Transaksi" : "Catat Transaksi Baru"}</DialogTitle>
            <DialogDescription>
              Saldo dompetmu langsung diperbarui otomatis begitu transaksi disimpan.
            </DialogDescription>
          </DialogHeader>

          <form key={formKey} onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
            {aiDraft && !editing ? (
              <div
                role="status"
                className="flex items-start gap-2 border-2 border-[var(--border-ink)] bg-[var(--success-soft)] px-3 py-2 text-xs font-semibold text-[var(--ink)]"
              >
                <Sparkles
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--income-text)]"
                  aria-hidden="true"
                />
                <span>
                  Sip! Form sudah terisi otomatis dari kalimatmu. Cek sekilas lalu klik Simpan
                  Transaksi, ya.
                </span>
              </div>
            ) : null}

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
              <Label htmlFor="tx-title">Judul Transaksi</Label>
              <Input
                id="tx-title"
                name="title"
                required
                defaultValue={editing?.title ?? aiDraft?.title ?? ""}
                placeholder={
                  txType === "income" ? "Contoh: Gaji Bulan Desember" : "Contoh: Makan Siang"
                }
                hasError={Boolean(feedback?.fieldErrors?.title)}
              />
              <FieldError message={feedback?.fieldErrors?.title?.[0]} />
            </div>

            <div className="min-w-0">
              <Label htmlFor="tx-amount">Nominal (IDR)</Label>
              <Input
                id="tx-amount"
                name="amount"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                required
                defaultValue={editing?.amount ?? aiDraft?.amount ?? ""}
                placeholder="50000"
                className="font-money"
                hasError={Boolean(feedback?.fieldErrors?.amount)}
              />
              <FieldError message={feedback?.fieldErrors?.amount?.[0]} />
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
              <div className="min-w-0">
                <Label htmlFor="tx-account">Dompet</Label>
                <Select
                  key={`${formKey}-${editing?.id ?? aiDraft?.account_id ?? defaultAccountId ?? "default"}`}
                  name="account_id"
                  required
                  defaultValue={
                    editing?.account_id ??
                    aiDraft?.account_id ??
                    defaultAccountId ??
                    activeAccounts[0]?.id
                  }
                >
                  <SelectTrigger
                    id="tx-account"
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
                          <span>
                            {acc.name} ({formatIDR(acc.current_balance)})
                          </span>
                        </span>
                      </SelectItem>
                    ))}
                    {editing &&
                    editing.account &&
                    !activeAccounts.some((a) => a.id === editing.account_id) ? (
                      <SelectItem value={editing.account_id}>
                        {editing.account.name} (Arsip)
                      </SelectItem>
                    ) : null}
                  </SelectContent>
                </Select>
                <FieldError message={feedback?.fieldErrors?.account_id?.[0]} />
              </div>

              <div className="min-w-0">
                <Label htmlFor="tx-category">Kategori</Label>
                <Select
                  key={`${formKey}-${txType}`}
                  name="category_id"
                  required
                  defaultValue={
                    editing && editing.type === txType
                      ? editing.category_id
                      : aiDraft && aiDraft.type === txType
                        ? aiDraft.category_id
                        : matchingCategories[0]?.id
                  }
                >
                  <SelectTrigger
                    id="tx-category"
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
                    {editing &&
                    editing.type === txType &&
                    editing.category &&
                    !matchingCategories.some((c) => c.id === editing.category_id) ? (
                      <SelectItem value={editing.category_id}>
                        {editing.category.name} (Arsip)
                      </SelectItem>
                    ) : null}
                  </SelectContent>
                </Select>
                <FieldError message={feedback?.fieldErrors?.category_id?.[0]} />
              </div>
            </div>

            <div className="grid grid-cols-2 items-end gap-2.5 sm:gap-4">
              <div className="min-w-0">
                <Label htmlFor="tx-date">Tanggal</Label>
                <Input
                  id="tx-date"
                  name="transaction_date"
                  type="date"
                  required
                  defaultValue={editing?.transaction_date ?? aiDraft?.transaction_date ?? todayISO()}
                  hasError={Boolean(feedback?.fieldErrors?.transaction_date)}
                />
                <FieldError message={feedback?.fieldErrors?.transaction_date?.[0]} />
              </div>

              <div className="min-w-0">
                <button
                  type="button"
                  aria-expanded={showOptionalFields}
                  aria-controls="tx-optional-fields"
                  onClick={() => setShowOptionalFields((prev) => !prev)}
                  className="flex min-h-[44px] w-full items-center justify-between gap-1.5 border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)] px-2.5 py-2 text-left text-xs font-bold text-[var(--ink)] transition-colors hover:bg-[var(--primary-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                >
                  <span className="truncate">
                    {showOptionalFields ? "Tutup Detail" : "+ Catatan & Struk"}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      "h-4 w-4 shrink-0 transition-transform duration-150",
                      showOptionalFields && "rotate-180"
                    )}
                  />
                </button>
              </div>
            </div>

            <div
              id="tx-optional-fields"
              className={showOptionalFields ? "space-y-3 border-t-2 border-dashed border-[var(--border-ink)]/30 pt-3" : "hidden"}
            >
              <div>
                <Label htmlFor="tx-note">Catatan (Opsional)</Label>
                <Textarea
                  id="tx-note"
                  name="note"
                  defaultValue={editing?.note ?? aiDraft?.note ?? ""}
                  placeholder="Tambahkan detail transaksi bila perlu..."
                />
              </div>

              <div>
                <Label htmlFor="tx-receipt">Lampiran Struk (Opsional)</Label>
                <Input
                  id="tx-receipt"
                  name="receipt"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  className="h-auto py-2"
                  hasError={Boolean(feedback?.fieldErrors?.receipt)}
                />
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  Format JPG, PNG, WebP, atau PDF (maks. 5 MB). Tersimpan aman khusus untuk akunmu.
                </p>
                <FieldError message={feedback?.fieldErrors?.receipt?.[0]} />

                {editing?.receipt_path && !removeReceipt ? (
                  <div className="mt-2 flex items-center justify-between border-2 border-[var(--border-ink)] bg-[var(--info-soft)] px-3 py-2 text-xs">
                    <span className="font-bold">Struk sudah terlampir</span>
                    <button
                      type="button"
                      onClick={() => setRemoveReceipt(true)}
                      className="font-bold text-[var(--expense-text)] underline underline-offset-2"
                    >
                      Hapus struk
                    </button>
                  </div>
                ) : null}
                {removeReceipt ? (
                  <p className="mt-1 text-xs font-semibold text-[var(--expense-text)]">
                    Struk lama akan dihapus saat perubahan disimpan.
                  </p>
                ) : null}
              </div>
            </div>

            <div className="sticky -bottom-4 -mx-4 flex justify-end gap-2 border-t-2 border-[var(--border-ink)] bg-[var(--surface)] px-4 py-3 sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-4">
              <Button type="button" variant="secondary" onClick={() => setDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Menyimpan..." : editing ? "Simpan" : "Simpan Transaksi"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(previewTx)} onOpenChange={(open) => !open && setPreviewTx(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Bukti Transaksi</DialogTitle>
            <DialogDescription>
              {previewTx?.title} &middot; {previewTx ? formatDate(previewTx.transaction_date) : ""}
            </DialogDescription>
          </DialogHeader>
          {previewTx?.receipt_signed_url ? (
            previewTx.receipt_path?.endsWith(".pdf") ? (
              <div className="space-y-4 border-2 border-black bg-[var(--canvas)] p-6 text-center">
                <FileText className="mx-auto h-10 w-10" aria-hidden="true" />
                <p className="text-sm font-bold">Dokumen PDF Struk</p>
                <Button asChild>
                  <a href={previewTx.receipt_signed_url} target="_blank" rel="noreferrer">
                    Buka PDF
                  </a>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="aspect-[4/3] w-full overflow-hidden border-2 border-black bg-[var(--canvas)] p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewTx.receipt_signed_url}
                    alt={`Bukti transaksi ${previewTx.title}`}
                    width={900}
                    height={675}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain"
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Transaksi?"
        description={
          deleteTarget
            ? `Transaksi "${deleteTarget.title}" (${formatIDR(deleteTarget.amount)}) akan dihapus dan saldo dompet akan dikembalikan otomatis.`
            : ""
        }
        confirmLabel="Hapus Transaksi"
        variant="danger"
        pending={isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
