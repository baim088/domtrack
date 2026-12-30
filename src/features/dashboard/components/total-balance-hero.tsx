import Link from "next/link";
import { ArrowRight, Plus, Wallet } from "lucide-react";
import type { AccountBalanceRow } from "@/types/database.types";
import { formatIDR, formatMonthLabel } from "@/lib/format";
import { getContrastInk, getLucideIcon } from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/skeleton";

interface TotalBalanceHeroProps {
  totalBalance: number;
  accounts: AccountBalanceRow[];
  netCashflow: number;
  hasPeriodTransactions: boolean;
  month: string;
}

export function TotalBalanceHero({
  totalBalance,
  accounts,
  netCashflow,
  hasPeriodTransactions,
  month,
}: TotalBalanceHeroProps) {
  if (accounts.length === 0) {
    return (
      <Card elevation="hero" className="bg-[var(--surface)]">
        <CardContent className="p-5 sm:p-6">
          <EmptyState
            icon={Wallet}
            title="Belum ada akun sumber dana"
            description="Tambahkan dompet tunai, rekening bank, atau e-wallet agar total saldo seluruh akun aktif terhitung otomatis."
            className="py-8"
            action={
              <Button asChild size="sm">
                <Link href="/accounts?new=1">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Tambah Akun
                </Link>
              </Button>
            }
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card elevation="hero" className="bg-[var(--surface)]">
      <CardContent className="space-y-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Total Saldo Seluruh Akun
              </p>
              <Badge variant="default">{accounts.length} Akun Aktif</Badge>
            </div>
            <p className="font-money mt-2 text-3xl font-extrabold tracking-tight text-[var(--ink)] sm:text-4xl">
              {formatIDR(totalBalance)}
            </p>
            <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
              Akumulasi saldo dari seluruh dompet, rekening bank, dan e-wallet aktif.
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)]"
            >
              <Wallet className="h-5 w-5 text-[var(--ink)]" />
            </span>
            {hasPeriodTransactions ? (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-[var(--ink-muted)]">
                  Arus kas {formatMonthLabel(month)}:
                </span>
                <span
                  className={`font-money border-2 border-[var(--border-ink)] px-2 py-0.5 font-extrabold text-[var(--ink)] ${
                    netCashflow >= 0 ? "bg-[var(--success-soft)]" : "bg-[var(--danger-soft)]"
                  }`}
                >
                  {netCashflow >= 0 ? "+" : ""}
                  {formatIDR(netCashflow)}
                </span>
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[var(--border-ink)] pt-4">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {accounts.map((acc) => {
              const AccIcon = getLucideIcon(acc.icon);
              return (
                <Link
                  key={acc.id}
                  href={`/accounts/${acc.id}`}
                  className="inline-flex min-h-[38px] max-w-full items-center gap-2 border-2 border-[var(--border-ink)] bg-[var(--canvas)] px-2.5 py-1.5 text-xs shadow-[2px_2px_0_var(--shadow-ink)] transition-[transform,box-shadow,background-color] duration-150 ease-out hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[var(--warning-soft)] hover:shadow-[4px_4px_0_var(--shadow-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-5 w-5 shrink-0 items-center justify-center border border-[var(--border-ink)]"
                    style={{
                      backgroundColor: acc.color,
                      color: getContrastInk(acc.color),
                    }}
                  >
                    <AccIcon className="h-3 w-3" />
                  </span>
                  <span className="truncate font-bold text-[var(--ink)]">{acc.name}:</span>
                  <span className="font-money shrink-0 font-extrabold text-[var(--ink)]">
                    {formatIDR(acc.current_balance)}
                  </span>
                </Link>
              );
            })}
          </div>

          <Link
            href="/accounts"
            className="group font-display inline-flex min-h-[38px] shrink-0 items-center gap-1.5 border-2 border-transparent px-2 py-1 text-xs font-bold uppercase tracking-[0.05em] text-[var(--ink)] transition-[background-color,border-color,box-shadow] duration-150 ease-out hover:border-[var(--border-ink)] hover:bg-[var(--warning-soft)] hover:shadow-[2px_2px_0_var(--shadow-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
          >
            Lihat Akun
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
