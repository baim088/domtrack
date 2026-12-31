import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Coins,
  Compass,
  Crown,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { ProfileGamificationData } from "@/features/quests/queries";
import { formatNumberID } from "@/lib/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface ProfileGamificationCardProps {
  data: ProfileGamificationData;
}

function getTierIcon(level: number) {
  switch (level) {
    case 1:
      return Compass;
    case 2:
      return SlidersHorizontal;
    case 3:
      return ShieldCheck;
    case 4:
      return Sparkles;
    default:
      return Crown;
  }
}

export function ProfileGamificationCard({ data }: ProfileGamificationCardProps) {
  const { levelInfo } = data;
  const formattedPoints = formatNumberID(levelInfo.totalPoints);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden="true"
              className="flex h-6 w-6 shrink-0 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--reward)] text-[var(--reward-ink)]"
            >
              <Trophy className="h-3.5 w-3.5" />
            </span>
            <span className="truncate">Poin &amp; Gelar</span>
          </CardTitle>
          <Link
            href="/insights"
            className="group font-display -my-2 -mr-2 inline-flex min-h-[44px] shrink-0 items-center gap-1 border-2 border-transparent px-2 py-1 text-xs font-bold uppercase tracking-[0.05em] text-[var(--ink)] transition-[background-color,border-color,box-shadow] duration-150 ease-out hover:border-[var(--border-ink)] hover:bg-[var(--reward-soft)] hover:shadow-[2px_2px_0_var(--shadow-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:-my-1 lg:min-h-[36px]"
          >
            Lihat Misi
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>
        <CardDescription>
          Kumpulkan poin dari misi bulanan ringan di Insight Finansial untuk membuka jenjang gelar
          berikutnya.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {data.migrationMissing ? (
          <div
            role="status"
            className="flex items-start gap-2.5 border-2 border-[var(--border-ink)] bg-[var(--warning-soft)] p-3 text-xs text-[var(--ink)]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              Tabel poin misi belum aktif. Jalankan{" "}
              <code className="font-mono font-bold">
                supabase/migrations/0009_gamification_quests.sql
              </code>{" "}
              di Supabase SQL Editor untuk mulai mencatat poin dan gelarmu.
            </p>
          </div>
        ) : null}

        <div className="grid gap-3 md:grid-cols-12">
          <div className="space-y-3 border-2 border-[var(--border-ink)] bg-[var(--reward-soft)] p-3.5 shadow-[3px_3px_0_var(--shadow-ink)] sm:p-4 md:col-span-7">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--reward)] text-[var(--reward-ink)] shadow-[2px_2px_0_var(--shadow-ink)]"
                >
                  <Coins className="h-6 w-6" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--reward-text)]">
                    Total Poin Kamu
                  </p>
                  <p className="font-money text-2xl font-extrabold leading-tight text-[var(--ink)] sm:text-3xl">
                    {formattedPoints}{" "}
                    <span className="font-display text-xs font-bold uppercase tracking-[0.06em] text-[var(--reward-text)] sm:text-sm">
                      Poin
                    </span>
                  </p>
                </div>
              </div>

              <span className="font-display inline-flex shrink-0 items-center border-2 border-[var(--border-ink)] bg-[var(--reward)] px-2.5 py-1 text-xs font-bold uppercase tracking-[0.05em] text-[var(--reward-ink)] shadow-[2px_2px_0_var(--shadow-ink)]">
                Lv {levelInfo.level}
              </span>
            </div>

            <div>
              <p className="font-display text-base font-bold text-[var(--ink)]">
                {levelInfo.title}
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                {levelInfo.nextLevelMin !== null
                  ? `Butuh ${levelInfo.pointsToNext} poin lagi untuk naik ke Lv ${levelInfo.level + 1} (${levelInfo.nextLevelTitle}).`
                  : "Keren! Kamu sudah mencapai gelar tertinggi di DomTrack."}
              </p>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between font-mono text-[11px] font-bold text-[var(--ink)]">
                <span>Progres Gelar</span>
                <span>{levelInfo.progressPercent}%</span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={levelInfo.progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Progres gelar akun"
                className="h-3 w-full border-2 border-[var(--border-ink)] bg-[var(--surface)]"
              >
                <div
                  className="h-full border-r-2 border-[var(--border-ink)] bg-[var(--reward)]"
                  style={{
                    width: `${levelInfo.progressPercent}%`,
                    borderRightWidth:
                      levelInfo.progressPercent >= 100 || levelInfo.progressPercent === 0 ? 0 : 2,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 md:col-span-5">
            <div className="flex flex-col justify-between border-2 border-[var(--border-ink)] bg-[var(--canvas)] p-3.5">
              <p className="text-[11px] font-bold uppercase text-[var(--ink-muted)]">
                Misi Selesai
              </p>
              <div className="mt-2">
                <p className="font-money text-2xl font-extrabold text-[var(--ink)]">
                  {data.totalClaimedQuests}
                </p>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  di {data.activeMonthsCount} bulan aktif
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-between border-2 border-[var(--border-ink)] bg-[var(--canvas)] p-3.5">
              <p className="text-[11px] font-bold uppercase text-[var(--ink-muted)]">
                Gelar Terbuka
              </p>
              <div className="mt-2">
                <p className="font-money text-2xl font-extrabold text-[var(--reward-text)]">
                  {data.unlockedTiersCount}{" "}
                  <span className="text-sm font-bold text-[var(--ink-muted)]">
                    / {data.tiers.length}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">jenjang tercapai</p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Jalur Gelar
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {data.tiers.map((tier) => {
              const Icon = getTierIcon(tier.level);
              return (
                <div
                  key={tier.level}
                  className={`flex items-start gap-2.5 border-2 border-[var(--border-ink)] p-3 ${
                    tier.isCurrent
                      ? "bg-[var(--reward-soft)] shadow-[3px_3px_0_var(--shadow-ink)]"
                      : tier.unlocked
                        ? "bg-[var(--surface)] shadow-[2px_2px_0_var(--shadow-ink)]"
                        : "bg-[var(--surface-subtle)] opacity-75"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[var(--border-ink)] ${
                      tier.unlocked
                        ? "bg-[var(--reward)] text-[var(--reward-ink)]"
                        : "bg-[var(--canvas)] text-[var(--ink-muted)]"
                    }`}
                  >
                    {tier.unlocked ? (
                      <Icon className="h-4 w-4" />
                    ) : (
                      <Lock className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <p className="truncate text-xs font-bold text-[var(--ink)]">
                        Lv {tier.level} &middot; {tier.title}
                      </p>
                      {tier.isCurrent ? (
                        <span className="font-display border border-[var(--border-ink)] bg-[var(--reward)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.04em] text-[var(--reward-ink)]">
                          Aktif
                        </span>
                      ) : tier.unlocked ? (
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-[var(--income-text)]"
                          aria-hidden="true"
                        />
                      ) : (
                        <span className="font-mono text-[10px] font-bold text-[var(--ink-muted)]">
                          {tier.minPoints} poin
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-[var(--ink-muted)]">
                      {tier.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
