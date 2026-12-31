"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { BarChart3, PieChart as PieChartIcon } from "lucide-react";
import type { CashflowPoint, CategoryBreakdownItem } from "./finance-charts";

export type { CashflowPoint, CategoryBreakdownItem };

function ChartSkeleton({ height = 270 }: { height?: number }) {
  return (
    <div
      style={{ height }}
      aria-busy="true"
      aria-label="Memuat grafik"
      className="nb-skeleton w-full"
    />
  );
}

const DynamicIncomeExpenseBarChart = dynamic(
  () => import("./finance-charts").then((mod) => mod.IncomeExpenseBarChart),
  {
    ssr: false,
    loading: () => <ChartSkeleton height={270} />,
  }
);

const DynamicExpenseCategoryChart = dynamic(
  () => import("./finance-charts").then((mod) => mod.ExpenseCategoryChart),
  {
    ssr: false,
    loading: () => <ChartSkeleton height={220} />,
  }
);

function useInViewOnce(rootMargin = "160px") {
  const ref = React.useRef<HTMLDivElement>(null);
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible, rootMargin]);

  return { ref, visible };
}

export function LazyIncomeExpenseBarChart({
  data,
  height = 270,
}: {
  data: CashflowPoint[];
  height?: number;
}) {
  const { ref, visible } = useInViewOnce();
  const hasValues = data.some((d) => d.income > 0 || d.expense > 0);

  if (!hasValues) {
    return (
      <div
        style={{ minHeight: height }}
        className="flex flex-col items-center justify-center border-2 border-dashed border-[var(--border-ink)] bg-[var(--canvas)] px-4 py-8 text-center"
      >
        <span
          aria-hidden="true"
          className="mb-3 flex h-10 w-10 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--surface)] shadow-[2px_2px_0_var(--shadow-ink)]"
        >
          <BarChart3 className="h-5 w-5 text-[var(--ink)]" />
        </span>
        <p className="font-display text-sm font-bold text-[var(--ink)]">
          Belum ada data grafik arus kas
        </p>
        <p className="mt-1 max-w-xs text-xs text-[var(--ink-muted)]">
          Tambahkan transaksi pemasukan atau pengeluaran untuk melihat perbandingan antarperiode.
        </p>
      </div>
    );
  }

  return (
    <div ref={ref} style={{ minHeight: height }}>
      {visible ? (
        <DynamicIncomeExpenseBarChart data={data} height={height} />
      ) : (
        <ChartSkeleton height={height} />
      )}
    </div>
  );
}

export function LazyExpenseCategoryChart({
  items,
  maxItems,
  compact = false,
}: {
  items: CategoryBreakdownItem[];
  maxItems?: number;
  compact?: boolean;
}) {
  const { ref, visible } = useInViewOnce();

  if (items.length === 0) {
    return (
      <div className="flex min-h-[220px] flex-col items-center justify-center border-2 border-dashed border-[var(--border-ink)] bg-[var(--canvas)] px-4 py-8 text-center">
        <span
          aria-hidden="true"
          className="mb-3 flex h-10 w-10 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--surface)] shadow-[2px_2px_0_var(--shadow-ink)]"
        >
          <PieChartIcon className="h-5 w-5 text-[var(--ink)]" />
        </span>
        <p className="font-display text-sm font-bold text-[var(--ink)]">
          Belum ada pengeluaran kategori
        </p>
        <p className="mt-1 max-w-xs text-xs text-[var(--ink-muted)]">
          Grafik distribusi pengeluaran akan muncul otomatis setelah ada transaksi keluar pada
          periode ini.
        </p>
      </div>
    );
  }

  return (
    <div ref={ref} className="min-h-[220px]">
      {visible ? (
        <DynamicExpenseCategoryChart items={items} maxItems={maxItems} compact={compact} />
      ) : (
        <ChartSkeleton height={220} />
      )}
    </div>
  );
}
