"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  DatabaseBackup,
  Download,
  FileJson,
  KeyRound,
  LogOut,
  Monitor,
  Moon,
  Save,
  ShieldCheck,
  Sun,
  Upload,
  User,
} from "lucide-react";
import type { DateFormatPreference, ThemePreference } from "@/types/database.types";
import type { ActionResult } from "@/features/accounts/actions";
import type { SettingsPageData } from "@/features/settings/queries";
import {
  changePasswordAction,
  restoreBackupAction,
  updatePreferencesAction,
} from "@/features/settings/actions";
import type { BackupPayload } from "@/features/settings/schemas";

function parseBackupPreview(raw: unknown): BackupPayload | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (obj.version !== 1 || typeof obj.exported_at !== "string") return null;
  if (!obj.data || typeof obj.data !== "object") return null;
  const data = obj.data as Record<string, unknown>;
  const requiredArrays = [
    "accounts",
    "categories",
    "transactions",
    "transfers",
    "budgets",
    "savings_goals",
    "savings_contributions",
    "recurring_transactions",
    "debts",
    "debt_payments",
    "wishlists",
  ] as const;
  for (const key of requiredArrays) {
    if (!Array.isArray(data[key])) return null;
  }
  return obj as unknown as BackupPayload;
}
import { logoutAction } from "@/features/auth/actions";
import { useDateFormat } from "@/components/preferences/date-format-provider";
import { useTheme } from "@/components/theme/theme-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldError, Input, Label } from "@/components/ui/input";
import { FeedbackBanner } from "@/components/ui/feedback-banner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type SettingsTab = "preferences" | "backup" | "security";

const THEME_OPTIONS: Array<{
  value: ThemePreference;
  label: string;
  icon: typeof Sun;
}> = [
  {
    value: "light",
    label: "Terang",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Gelap",
    icon: Moon,
  },
  {
    value: "system",
    label: "Sistem",
    icon: Monitor,
  },
];

const DATE_FORMAT_OPTIONS: Array<{ value: DateFormatPreference; label: string }> = [
  { value: "dd MMM yyyy", label: "31 Des 2026 (Indonesia)" },
  { value: "dd/MM/yyyy", label: "31/12/2026 (Ringkas)" },
  { value: "yyyy-MM-dd", label: "2026-12-31 (ISO)" },
];

export function SettingsManager({ data }: { data: SettingsPageData }) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const { setDateFormat: setGlobalDateFormat, formatDate } = useDateFormat();
  const [activeTab, setActiveTab] = React.useState<SettingsTab>("preferences");

  const [themePref, setThemePref] = React.useState<ThemePreference>(data.preferences.theme);
  const [dateFormat, setDateFormat] = React.useState<DateFormatPreference>(
    data.preferences.date_format
  );
  const [notifyBudget, setNotifyBudget] = React.useState(data.preferences.notify_budget);
  const [notifyRecurring, setNotifyRecurring] = React.useState(data.preferences.notify_recurring);
  const [notifyDebt, setNotifyDebt] = React.useState(data.preferences.notify_debt);
  const [notifySavings, setNotifySavings] = React.useState(data.preferences.notify_savings);
  const [gamificationEnabled, setGamificationEnabled] = React.useState(
    data.preferences.gamification_enabled
  );

  const [prefFeedback, setPrefFeedback] = React.useState<ActionResult | null>(null);
  const [passFeedback, setPassFeedback] = React.useState<ActionResult | null>(null);
  const [backupFeedback, setBackupFeedback] = React.useState<ActionResult | null>(null);

  const [parsedBackup, setParsedBackup] = React.useState<{
    fileName: string;
    rawJson: string;
    payload: BackupPayload;
    totalRows: number;
  } | null>(null);
  const [backupFileError, setBackupFileError] = React.useState<string | null>(null);
  const [confirmRestoreOpen, setConfirmRestoreOpen] = React.useState(false);

  const [isPending, startTransition] = React.useTransition();
  const passFormRef = React.useRef<HTMLFormElement>(null);

  const handleSelectTheme = (next: ThemePreference) => {
    setThemePref(next);
    setTheme(next);
  };

  const handleSelectDateFormat = (next: DateFormatPreference) => {
    setDateFormat(next);
    setGlobalDateFormat(next);
  };

  const handleSavePreferences = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData();
    formData.set("theme", themePref);
    formData.set("date_format", dateFormat);
    formData.set("notify_budget", String(notifyBudget));
    formData.set("notify_recurring", String(notifyRecurring));
    formData.set("notify_debt", String(notifyDebt));
    formData.set("notify_savings", String(notifySavings));
    formData.set("gamification_enabled", String(gamificationEnabled));

    startTransition(async () => {
      const res = await updatePreferencesAction(formData);
      setPrefFeedback(res);
      if (res.success) {
        setGlobalDateFormat(dateFormat);
        router.refresh();
      }
    });
  };

  const handlePasswordSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const res = await changePasswordAction(formData);
      setPassFeedback(res);
      if (res.success) {
        passFormRef.current?.reset();
      }
    });
  };

  const handleBackupFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    setBackupFileError(null);
    setBackupFeedback(null);
    setParsedBackup(null);

    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".json")) {
      setBackupFileError("Pilih file backup berformat .json hasil ekspor DomTrack, ya.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setBackupFileError("Ukuran file terlalu besar (maksimal 10 MB).");
      return;
    }

    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const parsed = parseBackupPreview(json);

      if (!parsed) {
        setBackupFileError(
          "Format file tidak cocok dengan struktur backup DomTrack v1. Pastikan file tidak diubah manual."
        );
        return;
      }

      const d = parsed.data;
      const totalRows =
        d.accounts.length +
        d.categories.length +
        d.transactions.length +
        d.transfers.length +
        d.budgets.length +
        d.savings_goals.length +
        d.savings_contributions.length +
        d.recurring_transactions.length +
        d.debts.length +
        d.debt_payments.length +
        d.wishlists.length;

      setParsedBackup({
        fileName: file.name,
        rawJson: text,
        payload: parsed,
        totalRows,
      });
    } catch {
      setBackupFileError("File tidak bisa dibaca sebagai JSON yang valid.");
    }
  };

  const handleConfirmRestore = () => {
    if (!parsedBackup) return;
    const raw = parsedBackup.rawJson;
    startTransition(async () => {
      const res = await restoreBackupAction(raw);
      setBackupFeedback(res);
      setConfirmRestoreOpen(false);
      if (res.success) {
        setParsedBackup(null);
      }
    });
  };

  const handleLogout = () => {
    startTransition(async () => {
      await logoutAction();
    });
  };

  const totalCurrentRecords =
    data.counts.accounts +
    data.counts.categories +
    data.counts.transactions +
    data.counts.transfers +
    data.counts.budgets +
    data.counts.savings_goals +
    data.counts.recurring_transactions +
    data.counts.debts +
    data.counts.wishlists;

  return (
    <div className="space-y-6 nb-enter">
      <div>
        <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          Preferensi Aplikasi
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Pengaturan</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Atur tema tampilan, pengingat notifikasi, cadangan data, dan keamanan akun DomTrack kamu.
        </p>
      </div>

      {data.migrationMissing ? (
        <div
          role="alert"
          className="border-2 border-[var(--border-ink)] bg-[var(--warning-soft)] p-4 text-sm"
        >
          <p className="font-bold">Tabel preferensi Phase 3 belum tersedia di database.</p>
          <p className="mt-1 text-[var(--ink-muted)]">
            Jalankan file{" "}
            <code className="font-mono font-bold">
              supabase/migrations/0005_phase3_notifications_preferences.sql
            </code>{" "}
            di Supabase SQL Editor agar preferensi bisa tersimpan permanen di akunmu. Perubahan tema
            tetap aktif sementara di browser ini.
          </p>
        </div>
      ) : null}

      <div role="tablist" aria-label="Kategori pengaturan" className="flex flex-wrap gap-2">
        {(
          [
            { value: "preferences", label: "Tampilan & Preferensi" },
            { value: "backup", label: "Backup & Restore" },
            { value: "security", label: "Keamanan & Akun" },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.value)}
              className={`font-display min-h-[44px] border-2 border-[var(--border-ink)] px-4 py-2 text-xs font-bold uppercase tracking-[0.05em] transition-[transform,box-shadow,background-color] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:min-h-[42px] ${
                active
                  ? "bg-[var(--primary)] text-[var(--primary-ink)] shadow-[3px_3px_0_var(--shadow-ink)]"
                  : "bg-[var(--surface)] text-[var(--ink)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[var(--primary-soft)] hover:shadow-[2px_2px_0_var(--shadow-ink)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "preferences" ? (
        <form onSubmit={handleSavePreferences} className="space-y-6">
          <FeedbackBanner feedback={prefFeedback} onDismiss={() => setPrefFeedback(null)} />

          <Card>
            <CardHeader>
              <CardTitle>Tema Tampilan</CardTitle>
              <CardDescription>
                Pilih mode terang, gelap, atau ikuti pengaturan perangkatmu. Perubahan langsung
                terlihat saat dipilih.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-2 sm:gap-3">
              {THEME_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const selected = themePref === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleSelectTheme(opt.value)}
                    className={`flex min-h-[44px] flex-col items-center justify-center gap-1.5 border-2 border-[var(--border-ink)] px-2 py-2.5 text-center transition-[transform,box-shadow,background-color] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] sm:flex-row sm:justify-between sm:gap-2.5 sm:px-4 sm:py-3 sm:text-left ${
                      selected
                        ? "bg-[var(--primary)] text-[var(--primary-ink)] shadow-[3px_3px_0_var(--shadow-ink)] sm:shadow-[4px_4px_0_var(--shadow-ink)]"
                        : "bg-[var(--canvas)] text-[var(--ink)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[var(--primary-soft)] hover:shadow-[3px_3px_0_var(--shadow-ink)]"
                    }`}
                  >
                    <span className="flex flex-col items-center gap-1 sm:flex-row sm:gap-2.5">
                      <Icon className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" aria-hidden="true" />
                      <span className="font-display text-xs font-bold leading-tight sm:text-sm">
                        {opt.label}
                      </span>
                    </span>
                    {selected ? (
                      <span className="hidden shrink-0 font-mono text-[10px] font-bold uppercase sm:inline">
                        Aktif
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Format & Mata Uang</CardTitle>
                <CardDescription>Sesuaikan format penulisan tanggal pilihanmu.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="pref-date-format">Format Tanggal</Label>
                  <Select
                    value={dateFormat}
                    onValueChange={(v) => handleSelectDateFormat(v as DateFormatPreference)}
                  >
                    <SelectTrigger id="pref-date-format">
                      <SelectValue placeholder="Pilih format tanggal" />
                    </SelectTrigger>
                    <SelectContent>
                      {DATE_FORMAT_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    Contoh tampilan:{" "}
                    <span className="font-mono font-bold text-[var(--ink)]">
                      {formatDate("2026-12-31")}
                    </span>
                  </p>
                </div>

                <div>
                  <Label htmlFor="pref-currency">Mata Uang Utama</Label>
                  <Input
                    id="pref-currency"
                    type="text"
                    value="IDR (Rupiah Indonesia)"
                    disabled
                    readOnly
                  />
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    Seluruh nominal di DomTrack menggunakan format Rupiah (id-ID).
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  Pengingat Notifikasi
                </CardTitle>
                <CardDescription>
                  Tentukan pengingat apa saja yang ingin ditampilkan di halaman Notifikasi.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  {
                    id: "notify-budget",
                    label: "Anggaran & Pengeluaran Berlebih",
                    desc: "Ingatkan saat batas anggaran hampir habis/terlewati atau pengeluaran melonjak dan melebihi pemasukan.",
                    checked: notifyBudget,
                    onChange: setNotifyBudget,
                  },
                  {
                    id: "notify-recurring",
                    label: "Jadwal Transaksi Rutin",
                    desc: "Ingatkan saat ada jadwal rutin yang sudah jatuh tempo.",
                    checked: notifyRecurring,
                    onChange: setNotifyRecurring,
                  },
                  {
                    id: "notify-debt",
                    label: "Jatuh Tempo Utang & Piutang",
                    desc: "Ingatkan 7 hari sebelum jatuh tempo dan saat tagihan terlewat.",
                    checked: notifyDebt,
                    onChange: setNotifyDebt,
                  },
                  {
                    id: "notify-savings",
                    label: "Target Tabungan",
                    desc: "Ingatkan saat tenggat tabungan makin dekat atau target sudah tercapai.",
                    checked: notifySavings,
                    onChange: setNotifySavings,
                  },
                ].map((item) => (
                  <label
                    key={item.id}
                    htmlFor={item.id}
                    className="flex items-start justify-between gap-4 border-2 border-[var(--border-ink)] bg-[var(--canvas)] p-3.5 transition-colors hover:bg-[var(--primary-soft)]"
                  >
                    <div>
                      <p className="text-sm font-bold text-[var(--ink)]">{item.label}</p>
                      <p className="mt-0.5 text-xs text-[var(--ink-muted)]">{item.desc}</p>
                    </div>
                    <input
                      id={item.id}
                      type="checkbox"
                      checked={item.checked}
                      onChange={(e) => item.onChange(e.target.checked)}
                      className="mt-1 h-5 w-5 shrink-0 accent-[var(--ink)]"
                    />
                  </label>
                ))}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Misi &amp; Poin
              </CardTitle>
              <CardDescription>
                Tampilkan misi bulanan ringan di Insight Finansial serta poin dan gelar level di
                halaman Profil.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <label
                htmlFor="pref-gamification"
                className="flex cursor-pointer items-start justify-between gap-4 border-2 border-[var(--border-ink)] bg-[var(--canvas)] p-3.5 transition-colors hover:bg-[var(--primary-soft)]"
              >
                <div>
                  <p className="text-sm font-bold text-[var(--ink)]">Tampilkan Misi &amp; Poin</p>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    Aktifkan untuk melihat progres misi bulanan, klaim poin, dan jenjang gelar. Kamu
                    bisa matikan kapan saja untuk tampilan yang lebih polos.
                  </p>
                </div>
                <input
                  id="pref-gamification"
                  type="checkbox"
                  checked={gamificationEnabled}
                  onChange={(e) => setGamificationEnabled(e.target.checked)}
                  className="mt-1 h-5 w-5 shrink-0 accent-[var(--ink)]"
                />
              </label>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" disabled={isPending}>
              <Save className="h-4 w-4" aria-hidden="true" />
              {isPending ? "Menyimpan..." : "Simpan Preferensi"}
            </Button>
          </div>
        </form>
      ) : null}

      {activeTab === "backup" ? (
        <div className="space-y-6">
          <FeedbackBanner feedback={backupFeedback} onDismiss={() => setBackupFeedback(null)} />

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2">
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Cadangkan Data (Backup)
                  </CardTitle>
                  <Badge variant="primary">{totalCurrentRecords} data</Badge>
                </div>
                <CardDescription>
                  Unduh seluruh data keuanganmu ke file JSON terstruktur sebagai salinan cadangan
                  pribadi.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {[
                    { label: "Dompet", count: data.counts.accounts },
                    { label: "Kategori", count: data.counts.categories },
                    { label: "Transaksi", count: data.counts.transactions },
                    { label: "Transfer", count: data.counts.transfers },
                    { label: "Anggaran", count: data.counts.budgets },
                    { label: "Tabungan", count: data.counts.savings_goals },
                    { label: "Rutin", count: data.counts.recurring_transactions },
                    { label: "Utang", count: data.counts.debts },
                    { label: "Wishlist", count: data.counts.wishlists },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="border-2 border-[var(--border-ink)] bg-[var(--canvas)] p-2.5"
                    >
                      <p className="text-[10px] font-bold uppercase text-[var(--ink-muted)]">
                        {row.label}
                      </p>
                      <p className="font-money mt-0.5 text-base font-extrabold text-[var(--ink)]">
                        {row.count}
                      </p>
                    </div>
                  ))}
                </div>

                <Button asChild className="w-full">
                  <a href="/api/backup" download>
                    <DatabaseBackup className="h-4 w-4" aria-hidden="true" />
                    Unduh Backup JSON
                  </a>
                </Button>
              </CardContent>
            </Card>

            <Card className="flex flex-col justify-between">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  Pulihkan Data (Restore)
                </CardTitle>
                <CardDescription>
                  Unggah file backup JSON DomTrack. Sistem akan memvalidasi format file dulu dan
                  melewati data yang sudah ada agar tidak duplikat.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="backup-file">Pilih File Backup (.json)</Label>
                  <Input
                    id="backup-file"
                    type="file"
                    accept="application/json,.json"
                    onChange={handleBackupFileSelect}
                    className="h-auto py-2"
                    hasError={Boolean(backupFileError)}
                  />
                  <FieldError message={backupFileError} />
                </div>

                {parsedBackup ? (
                  <div className="space-y-3 border-2 border-[var(--border-ink)] bg-[var(--success-soft)] p-3.5 text-xs">
                    <div className="flex items-center gap-2 font-bold text-[var(--ink)]">
                      <CheckCircle2
                        className="h-4 w-4 text-[var(--income-text)]"
                        aria-hidden="true"
                      />
                      <span>File valid dan siap dipulihkan</span>
                    </div>
                    <div className="space-y-1 font-mono text-[var(--ink-muted)]">
                      <p className="inline-flex items-center gap-1.5">
                        <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
                        {parsedBackup.fileName}
                      </p>
                      <p>
                        Diekspor: {formatDate(parsedBackup.payload.exported_at.slice(0, 10))}{" "}
                        &middot; {parsedBackup.totalRows} baris data
                      </p>
                      <p>
                        {parsedBackup.payload.data.accounts.length} dompet &middot;{" "}
                        {parsedBackup.payload.data.categories.length} kategori &middot;{" "}
                        {parsedBackup.payload.data.transactions.length} transaksi &middot;{" "}
                        {parsedBackup.payload.data.budgets.length} anggaran
                      </p>
                    </div>
                    <Button
                      type="button"
                      disabled={isPending}
                      onClick={() => setConfirmRestoreOpen(true)}
                      className="w-full"
                    >
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      Pulihkan Data Sekarang
                    </Button>
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-[var(--border-ink)] bg-[var(--canvas)] p-4 text-xs text-[var(--ink-muted)]">
                    Belum ada file dipilih. Setelah kamu pilih file JSON, DomTrack akan mengecek
                    isinya terlebih dulu sebelum memulihkan data.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}

      {activeTab === "security" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-4 w-4" aria-hidden="true" />
                Ringkasan Akun
              </CardTitle>
              <CardDescription>Informasi akun yang sedang aktif di perangkat ini.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 border-2 border-[var(--border-ink)] bg-[var(--canvas)] p-4 text-sm">
                <p className="font-display text-base font-bold text-[var(--ink)]">
                  {data.fullName}
                </p>
                <p className="font-mono text-xs text-[var(--ink-muted)]">{data.email}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Badge variant="income">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    Terlindungi
                  </Badge>
                  <Badge variant="default">Sejak {formatDate(data.createdAt.slice(0, 10))}</Badge>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Button asChild variant="secondary" className="w-full">
                  <Link href="/profile">
                    <User className="h-4 w-4" aria-hidden="true" />
                    Kelola Profil Lengkap
                  </Link>
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  disabled={isPending}
                  onClick={handleLogout}
                  className="w-full"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  {isPending ? "Keluar..." : "Keluar dari Akun"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                Ubah Kata Sandi
              </CardTitle>
              <CardDescription>
                Gunakan kombinasi minimal 8 karakter yang kuat dan mudah kamu ingat.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FeedbackBanner
                feedback={passFeedback}
                onDismiss={() => setPassFeedback(null)}
                className="mb-4"
              />

              <form ref={passFormRef} onSubmit={handlePasswordSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="new-password">Kata Sandi Baru</Label>
                  <Input
                    id="new-password"
                    name="new_password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    placeholder="Minimal 8 karakter"
                    hasError={Boolean(passFeedback?.fieldErrors?.new_password)}
                  />
                  <FieldError message={passFeedback?.fieldErrors?.new_password?.[0]} />
                </div>

                <div>
                  <Label htmlFor="confirm-password">Konfirmasi Kata Sandi Baru</Label>
                  <Input
                    id="confirm-password"
                    name="confirm_password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    placeholder="Ulangi kata sandi baru"
                    hasError={Boolean(passFeedback?.fieldErrors?.confirm_password)}
                  />
                  <FieldError message={passFeedback?.fieldErrors?.confirm_password?.[0]} />
                </div>

                <div className="flex justify-end border-t-2 border-[var(--border-ink)] pt-4">
                  <Button type="submit" disabled={isPending}>
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                    {isPending ? "Menyimpan..." : "Perbarui Kata Sandi"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmRestoreOpen}
        onOpenChange={setConfirmRestoreOpen}
        title="Pulihkan Data dari Backup?"
        description={
          parsedBackup
            ? `Sebanyak ${parsedBackup.totalRows} baris data dari "${parsedBackup.fileName}" akan digabungkan ke akunmu. Data dengan ID yang sudah ada akan dilewati agar tidak terjadi duplikasi.`
            : ""
        }
        confirmLabel="Ya, Pulihkan Data"
        variant="primary"
        pending={isPending}
        onConfirm={handleConfirmRestore}
      />
    </div>
  );
}
