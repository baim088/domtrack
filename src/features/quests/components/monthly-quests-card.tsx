"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { ActionResult } from "@/features/accounts/actions";
import type { MonthlyQuestsData } from "@/features/quests/queries";
import { claimQuestAction } from "@/features/quests/actions";
import type { QuestId } from "@/types/database.types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/ui/feedback-banner";

interface MonthlyQuestsCardProps {
  data: MonthlyQuestsData;
}

export function MonthlyQuestsCard({ data }: MonthlyQuestsCardProps) {
  const router = useRouter();
  const [feedback, setFeedback] = React.useState<ActionResult | null>(null);
  const [claimingId, setClaimingId] = React.useState<QuestId | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const handleClaim = (questId: QuestId) => {
    setFeedback(null);
    setClaimingId(questId);
    startTransition(async () => {
      const res = await claimQuestAction(data.month, questId);
      setFeedback(res);
      setClaimingId(null);
      if (res.success) {
        router.refresh();
      }
    });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex min-w-0 items-center gap-2">
            <Trophy className="h-4 w-4 shrink-0 text-[var(--ink)]" aria-hidden="true" />
            <span className="truncate">Misi Bulan Ini</span>
          </CardTitle>
          <Link
            href="/profile"
            className="group font-display -my-2 -mr-2 inline-flex min-h-[44px] shrink-0 items-center gap-1 border-2 border-transparent px-2 py-1 text-xs font-bold uppercase tracking-[0.05em] text-[var(--ink)] transition-[background-color,border-color,box-shadow] duration-150 ease-out hover:border-[var(--border-ink)] hover:bg-[var(--primary-soft)] hover:shadow-[2px_2px_0_var(--shadow-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:-my-1 lg:min-h-[36px]"
          >
            Level {data.levelInfo.level}
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>
        <CardDescription>
          Selesaikan kebiasaan finansial ringan di {data.monthLabel} untuk kumpulkan poin &amp; naik
          level.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3.5 sm:space-y-4">
        {data.migrationMissing ? (
          <div
            role="status"
            className="flex items-start gap-2.5 border-2 border-[var(--border-ink)] bg-[var(--warning-soft)] p-3 text-xs text-[var(--ink)]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              Tabel klaim misi belum aktif di database. Jalankan{" "}
              <code className="font-mono font-bold">
                supabase/migrations/0009_gamification_quests.sql
              </code>{" "}
              di Supabase SQL Editor supaya kamu bisa klaim poin misi.
            </p>
          </div>
        ) : null}

        <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

        <div className="flex flex-col gap-2.5 border-2 border-[var(--border-ink)] bg-[var(--canvas)] p-3 sm:flex-row sm:items-center sm:justify-between sm:p-3.5">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">
                Lv {data.levelInfo.level} &middot; {data.levelInfo.title}
              </Badge>
              <span className="font-mono text-xs font-bold text-[var(--ink)]">
                {data.levelInfo.totalPoints} Poin
              </span>
              {data.claimableCount > 0 ? (
                <Badge variant="income">{data.claimableCount} Siap Diklaim</Badge>
              ) : null}
            </div>
            <p className="text-xs text-[var(--ink-muted)]">
              {data.levelInfo.nextLevelMin !== null
                ? `${data.levelInfo.pointsToNext} poin lagi menuju Lv ${data.levelInfo.level + 1} (${data.levelInfo.nextLevelTitle}).`
                : "Mantap! Kamu sudah mencapai level tertinggi DomTrack."}
            </p>
          </div>

          <div className="shrink-0 sm:text-right">
            <p className="font-mono text-xs font-bold text-[var(--ink)]">
              {data.claimedCount}/{data.quests.length} misi diklaim
            </p>
            <p className="font-mono text-[11px] text-[var(--ink-muted)]">
              +{data.monthEarnedPoints} / {data.monthMaxPoints} poin bulan ini
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {data.quests.map((quest) => {
            const pct =
              quest.target > 0 ? Math.min(100, Math.round((quest.progress / quest.target) * 100)) : 0;
            const isClaimingThis = isPending && claimingId === quest.id;

            return (
              <div
                key={quest.id}
                className={`flex flex-col justify-between gap-2.5 border-2 border-[var(--border-ink)] p-3 sm:p-3.5 ${
                  quest.isClaimed
                    ? "bg-[var(--success-soft)]/50"
                    : quest.isCompleted
                      ? "bg-[var(--primary-soft)]/60"
                      : "bg-[var(--surface)]"
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      <h3 className="font-display text-sm font-bold text-[var(--ink)]">
                        {quest.title}
                      </h3>
                      {quest.isBonus ? (
                        <Badge variant="warning">
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          Bonus
                        </Badge>
                      ) : null}
                    </div>
                    <Badge
                      variant={quest.isClaimed ? "income" : quest.isCompleted ? "primary" : "default"}
                      className="shrink-0"
                    >
                      +{quest.points} Poin
                    </Badge>
                  </div>

                  <p className="text-xs leading-snug text-[var(--ink-muted)]">
                    {quest.description}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[var(--ink-muted)]">
                      {quest.progress}/{quest.target} {quest.unitLabel}
                    </span>
                    <span className="font-mono font-bold text-[var(--ink)]">{pct}%</span>
                  </div>

                  <div
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Progres misi ${quest.title}`}
                    className="h-2.5 w-full border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)]"
                  >
                    <div
                      className="h-full border-r-2 border-[var(--border-ink)] transition-[width] duration-200"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: quest.isClaimed
                          ? "var(--success)"
                          : quest.isCompleted
                            ? "var(--primary)"
                            : "var(--info)",
                        borderRightWidth: pct >= 100 || pct === 0 ? 0 : 2,
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    {quest.isClaimed ? (
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[var(--income-text)]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Sudah Diklaim
                      </span>
                    ) : quest.isCompleted ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={isPending || data.migrationMissing}
                        onClick={() => handleClaim(quest.id)}
                        className="w-full sm:w-auto"
                      >
                        <Award className="h-3.5 w-3.5" aria-hidden="true" />
                        {isClaimingThis ? "Mengklaim..." : `Klaim +${quest.points} Poin`}
                      </Button>
                    ) : (
                      <Link
                        href={quest.actionHref}
                        className="group font-display -my-2 inline-flex min-h-[44px] items-center gap-1 text-xs font-bold uppercase tracking-[0.05em] text-[var(--info-text)] underline-offset-4 hover:underline lg:-my-1 lg:min-h-[32px]"
                      >
                        {quest.actionLabel}
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
