import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  PiggyBank,
  Plus,
  TrendingUp,
} from "lucide-react";
import type { DashboardInsight, InsightTone } from "@/features/dashboard/queries";
import type { SavingsSummary } from "@/features/savings/queries";
import { formatIDR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/skeleton";

interface SecondaryInfoSectionProps {
  savingsSummary: SavingsSummary;
  insights: DashboardInsight[];
}

const INSIGHT_STYLES: Record<
  InsightTone,
  {
    bg: string;
    icon: typeof Lightbulb;
    badge: "income" | "warning" | "expense" | "info";
    label: string;
  }
> = {
  positive: {
    bg: "bg-[var(--success-soft)]",
    icon: CheckCircle2,
    badge: "income",
    label: "Positif",
  },
  warning: {
    bg: "bg-[var(--warning-soft)]",
    icon: TrendingUp,
    badge: "warning",
    label: "Perhatian",
  },
  danger: {
    bg: "bg-[var(--danger-soft)]",
    icon: AlertTriangle,
    badge: "expense",
    label: "Waspada",
  },
  neutral: {
    bg: "bg-[var(--info-soft)]",
    icon: Lightbulb,
    badge: "info",
    label: "Ringkasan",
  },
};

export function SecondaryInfoSection({ savingsSummary, insights }: SecondaryInfoSectionProps) {
  const visibleGoals = savingsSummary.goals.slice(0, 3);

  return (
    <section
      aria-label="Target tabungan dan insight finansial"
      className="grid gap-6 lg:grid-cols-2"
    >
      <Card elevation="flat" className="flex min-w-0 flex-col">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="min-w-0">Target Tabungan</CardTitle>
            <Link
              href="/savings"
              className="group font-display -my-2 -mr-2 inline-flex min-h-[44px] shrink-0 items-center gap-1 border-2 border-transparent px-2 py-1 text-xs font-bold uppercase tracking-[0.05em] text-[var(--ink)] transition-[background-color,border-color,box-shadow] duration-150 ease-out hover:border-[var(--border-ink)] hover:bg-[var(--primary-soft)] hover:shadow-[2px_2px_0_var(--shadow-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:-my-1 lg:min-h-[36px]"
            >
              Lihat Target
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
          <CardDescription>
            {savingsSummary.goals.length > 0
              ? `Terkumpul ${formatIDR(savingsSummary.totalSaved)} dari ${formatIDR(savingsSummary.totalTarget)}`
              : "Rencanakan dan pantau progres dana tabungan"}
          </CardDescription>
        </CardHeader>

        <CardContent className="flex-1">
          {savingsSummary.goals.length === 0 ? (
            <EmptyState
              icon={PiggyBank}
              title="Kamu belum punya target tabungan"
              description="Tentukan tujuan pertamamu dan mulai kumpulkan dananya sedikit demi sedikit, yuk!"
              className="py-8"
              action={
                <Button asChild size="sm">
                  <Link href="/savings?new=1">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Tambah Target
                  </Link>
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              {visibleGoals.map((goal) => {
                const barWidth = Math.min(
                  100,
                  Math.max(goal.current_amount > 0 ? 3 : 0, goal.percentage)
                );
                return (
                  <div key={goal.id} className="min-w-0 space-y-1.5">
                    <div className="flex min-w-0 items-center justify-between gap-2 text-sm">
                      <span className="truncate font-bold text-[var(--ink)]">{goal.name}</span>
                      <span className="font-mono shrink-0 text-xs font-bold text-[var(--ink)]">
                        {Math.round(goal.percentage)}%
                      </span>
                    </div>
                    <p className="font-money text-xs text-[var(--ink-muted)]">
                      {formatIDR(goal.current_amount)} / {formatIDR(goal.target_amount)}
                    </p>
                    <div
                      role="progressbar"
                      aria-valuenow={Math.round(goal.percentage)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Progres tabungan ${goal.name}`}
                      className="h-3 w-full border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)]"
                    >
                      <div
                        className="h-full border-r-2 border-[var(--border-ink)]"
                        style={{
                          width: `${barWidth}%`,
                          backgroundColor: goal.color,
                          borderRightWidth: barWidth >= 100 || barWidth === 0 ? 0 : 2,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card elevation="flat" className="flex min-w-0 flex-col">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="min-w-0">Insight Finansial</CardTitle>
            <Link
              href="/insights"
              className="group font-display -my-2 -mr-2 inline-flex min-h-[44px] shrink-0 items-center gap-1 border-2 border-transparent px-2 py-1 text-xs font-bold uppercase tracking-[0.05em] text-[var(--ink)] transition-[background-color,border-color,box-shadow] duration-150 ease-out hover:border-[var(--border-ink)] hover:bg-[var(--primary-soft)] hover:shadow-[2px_2px_0_var(--shadow-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:-my-1 lg:min-h-[36px]"
            >
              Lihat Insight
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
          <CardDescription>Sorotan otomatis dari aktivitas keuangan kamu</CardDescription>
        </CardHeader>

        <CardContent className="flex-1">
          {insights.length === 0 ? (
            <EmptyState
              icon={Lightbulb}
              title="Belum cukup data buat insight nih"
              description="Yuk, catat transaksi atau atur anggaran bulan ini supaya ringkasan analisisnya langsung muncul."
              className="py-8"
              action={
                <Button asChild size="sm" variant="secondary">
                  <Link href="/transactions?new=1">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Tambah Transaksi
                  </Link>
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {insights.map((item) => {
                const style = INSIGHT_STYLES[item.tone];
                const Icon = style.icon;
                return (
                  <div
                    key={item.id}
                    className={`border-2 border-[var(--border-ink)] p-3.5 ${style.bg}`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--surface)]"
                      >
                        <Icon className="h-3.5 w-3.5 text-[var(--ink)]" />
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={style.badge}>{style.label}</Badge>
                          <p className="text-sm font-bold text-[var(--ink)]">{item.title}</p>
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--ink)]/80">
                          {item.detail}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
