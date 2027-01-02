"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, PieChart as PieChartIcon } from "lucide-react";
import { formatCompactIDR, formatIDR } from "@/lib/format";
import { EmptyState } from "@/components/ui/skeleton";

export interface CashflowPoint {
  label: string;
  income: number;
  expense: number;
}

export interface CategoryBreakdownItem {
  id: string;
  name: string;
  icon?: string;
  color: string;
  total: number;
  percentage: number;
  count: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    color?: string;
  }>;
  label?: string;
}

function BrutalistBarTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="border-2 border-[var(--border-ink)] bg-[var(--surface)] p-3 text-xs text-[var(--ink)] shadow-[3px_3px_0_var(--shadow-ink)]">
      <p className="mb-1.5 border-b border-[var(--border-ink)] pb-1 font-bold uppercase">{label}</p>
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 font-semibold">
              <span
                className="inline-block h-2.5 w-2.5 border border-[var(--border-ink)]"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-money font-bold">{formatIDR(Number(entry.value ?? 0))}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function BrutalistPieTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div className="border-2 border-[var(--border-ink)] bg-[var(--surface)] p-2.5 text-xs text-[var(--ink)] shadow-[3px_3px_0_var(--shadow-ink)]">
      <p className="font-bold">{item.name}</p>
      <p className="font-money mt-0.5 font-extrabold">{formatIDR(Number(item.value ?? 0))}</p>
    </div>
  );
}

export function IncomeExpenseBarChart({
  data,
  height = 290,
}: {
  data: CashflowPoint[];
  height?: number;
}) {
  const hasAnyValue = data.some((d) => d.income > 0 || d.expense > 0);

  if (!hasAnyValue) {
    return (
      <EmptyState
        icon={BarChart3}
        title="Belum ada data arus kas nih"
        description="Yuk, catat pemasukan atau pengeluaranmu di periode ini biar grafiknya langsung kelihatan."
        className="py-10"
      />
    );
  }

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "var(--ink)", fontWeight: 600 }}
            axisLine={{ stroke: "var(--border-ink)", strokeWidth: 2 }}
            tickLine={{ stroke: "var(--border-ink)" }}
          />
          <YAxis
            tickFormatter={(v) => formatCompactIDR(Number(v))}
            tick={{
              fontSize: 11,
              fill: "var(--ink)",
              fontFamily: "var(--font-mono)",
            }}
            axisLine={{ stroke: "var(--border-ink)", strokeWidth: 2 }}
            tickLine={{ stroke: "var(--border-ink)" }}
            width={64}
          />
          <Tooltip content={<BrutalistBarTooltip />} cursor={{ fill: "var(--chart-cursor)" }} />
          <Bar
            dataKey="income"
            name="Pemasukan"
            fill="#B8E6C1"
            stroke="#171717"
            strokeWidth={2}
            radius={[0, 0, 0, 0]}
            isAnimationActive={false}
          />
          <Bar
            dataKey="expense"
            name="Pengeluaran"
            fill="#F5A6A6"
            stroke="#171717"
            strokeWidth={2}
            radius={[0, 0, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ExpenseCategoryChart({
  items,
  maxItems = 6,
  compact = false,
}: {
  items: CategoryBreakdownItem[];
  maxItems?: number;
  compact?: boolean;
}) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={PieChartIcon}
        title="Belum ada pengeluaran nih"
        description="Nanti pembagian pengeluaran per kategorimu otomatis muncul di sini begitu ada transaksi."
        className="py-10"
      />
    );
  }

  const visibleItems = items.slice(0, maxItems);
  const hiddenCount = Math.max(0, items.length - visibleItems.length);

  return (
    <div className={compact ? "space-y-3" : "space-y-4"}>
      <div className={compact ? "h-[168px] w-full" : "h-[210px] w-full"}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <PieChart>
            <Pie
              data={items}
              dataKey="total"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={compact ? 38 : 44}
              outerRadius={compact ? 70 : 82}
              stroke="var(--border-ink)"
              strokeWidth={2}
              isAnimationActive={false}
            >
              {items.map((item) => (
                <Cell key={item.id} fill={item.color} />
              ))}
            </Pie>
            <Tooltip content={<BrutalistPieTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="space-y-2">
        {visibleItems.map((item) => (
          <div key={item.id} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex min-w-0 items-center gap-2 font-bold">
                <span
                  className="inline-block h-3 w-3 shrink-0 border-2 border-[var(--border-ink)]"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate">{item.name}</span>
              </span>
              <span className="font-money shrink-0 font-bold">
                {formatIDR(item.total)}{" "}
                <span className="text-[var(--ink-muted)]">({item.percentage.toFixed(0)}%)</span>
              </span>
            </div>
            <div className="h-2 w-full border border-[var(--border-ink)] bg-[var(--surface-subtle)]">
              <div
                className="h-full border-r border-[var(--border-ink)]"
                style={{
                  width: `${Math.min(100, Math.max(2, item.percentage))}%`,
                  backgroundColor: item.color,
                }}
              />
            </div>
          </div>
        ))}
        {hiddenCount > 0 ? (
          <p className="pt-1 font-mono text-[11px] font-semibold text-[var(--ink-muted)]">
            +{hiddenCount} kategori pengeluaran lainnya tersedia di Laporan
          </p>
        ) : null}
      </div>
    </div>
  );
}
