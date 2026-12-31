"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Coins,
  Crown,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { ActionResult } from "@/features/accounts/actions";
import type { MonthlyQuestsData } from "@/features/quests/queries";
import { claimQuestAction, type QuestClaimReward } from "@/features/quests/actions";
import type { QuestId } from "@/types/database.types";
import { formatNumberID } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { FeedbackBanner } from "@/components/ui/feedback-banner";

interface MonthlyQuestsCardProps {
  data: MonthlyQuestsData;
}

export function MonthlyQuestsCard({ data }: MonthlyQuestsCardProps) {
  const router = useRouter();
  const [feedback, setFeedback] = React.useState<ActionResult | null>(null);
  const [claimingId, setClaimingId] = React.useState<QuestId | null>(null);
  const [rewardModal, setRewardModal] = React.useState<QuestClaimReward | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const handleClaim = (questId: QuestId) => {
    setFeedback(null);
    setClaimingId(questId);
    startTransition(async () => {
      const res = await claimQuestAction(data.month, questId);
      setClaimingId(null);
      if (res.error) {
        setFeedback(res);
        return;
      }
      if (res.reward) {
        setRewardModal(res.reward);
      } else if (res.success) {
        setFeedback(res);
      }
      router.refresh();
    });
  };

  const formattedTotalPoints = formatNumberID(data.levelInfo.totalPoints);

  return (
    <>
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
              <span className="truncate">Misi Bulan Ini</span>
            </CardTitle>
            <Link
              href="/profile"
              className="group font-display -my-2 -mr-2 inline-flex min-h-[44px] shrink-0 items-center gap-1 border-2 border-transparent px-2 py-1 text-xs font-bold uppercase tracking-[0.05em] text-[var(--ink)] transition-[background-color,border-color,box-shadow] duration-150 ease-out hover:border-[var(--border-ink)] hover:bg-[var(--reward-soft)] hover:shadow-[2px_2px_0_var(--shadow-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:-my-1 lg:min-h-[36px]"
            >
              Gelar Saya
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
          <CardDescription>
            Selesaikan kebiasaan finansial ringan di {data.monthLabel} untuk kumpulkan poin &amp;
            naik gelar.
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

          <div className="flex flex-col gap-3 border-2 border-[var(--border-ink)] bg-[var(--reward-soft)] p-3.5 shadow-[3px_3px_0_var(--shadow-ink)] sm:flex-row sm:items-center sm:justify-between sm:p-4">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--reward)] text-[var(--reward-ink)] shadow-[2px_2px_0_var(--shadow-ink)]"
              >
                <Coins className="h-6 w-6" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-money text-2xl font-extrabold leading-none text-[var(--ink)] sm:text-3xl">
                    {formattedTotalPoints}{" "}
                    <span className="font-display text-xs font-bold uppercase tracking-[0.06em] text-[var(--reward-text)] sm:text-sm">
                      Poin
                    </span>
                  </p>
                  <span className="font-display inline-flex items-center border-2 border-[var(--border-ink)] bg-[var(--reward)] px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.05em] text-[var(--reward-ink)]">
                    Lv {data.levelInfo.level} &middot; {data.levelInfo.title}
                  </span>
                  {data.claimableCount > 0 ? (
                    <Badge variant="income">{data.claimableCount} Siap Diklaim</Badge>
                  ) : null}
                </div>
                <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                  {data.levelInfo.nextLevelMin !== null
                    ? `${data.levelInfo.pointsToNext} poin lagi menuju Lv ${data.levelInfo.level + 1} (${data.levelInfo.nextLevelTitle}).`
                    : "Mantap! Kamu sudah mencapai gelar tertinggi DomTrack."}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t-2 border-[var(--border-ink)]/15 pt-2.5 sm:block sm:border-t-0 sm:pt-0 sm:text-right">
              <p className="font-mono text-[11px] font-bold text-[var(--ink)] sm:text-xs">
                {data.claimedCount}/{data.quests.length} misi diklaim
              </p>
              <p className="font-mono text-[11px] font-bold text-[var(--reward-text)] sm:text-xs">
                +{data.monthEarnedPoints} / {data.monthMaxPoints} poin bulan ini
              </p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {data.quests.map((quest) => {
              const pct =
                quest.target > 0
                  ? Math.min(100, Math.round((quest.progress / quest.target) * 100))
                  : 0;
              const isClaimingThis = isPending && claimingId === quest.id;

              return (
                <div
                  key={quest.id}
                  className={`flex flex-col justify-between gap-2.5 border-2 border-[var(--border-ink)] p-3 sm:p-3.5 ${
                    quest.isClaimed
                      ? "border-l-4 border-l-[var(--alert-positive-border)] bg-[var(--success-soft)]/55"
                      : quest.isCompleted
                        ? "border-l-4 border-l-[var(--reward-border)] bg-[var(--reward-soft)]/80 shadow-[2px_2px_0_var(--shadow-ink)]"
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
                      <span
                        className={`font-display inline-flex shrink-0 items-center gap-1 border-2 border-[var(--border-ink)] px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.04em] ${
                          quest.isClaimed
                            ? "bg-[var(--success)] text-[var(--success-ink)]"
                            : "bg-[var(--reward)] text-[var(--reward-ink)]"
                        }`}
                      >
                        <Coins className="h-3 w-3" aria-hidden="true" />+{quest.points} Poin
                      </span>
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
                              ? "var(--reward)"
                              : "var(--primary)",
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
                          className="w-full bg-[var(--reward)] text-[var(--reward-ink)] hover:bg-[var(--reward-hover)] sm:w-auto"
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

      <Dialog open={Boolean(rewardModal)} onOpenChange={(open) => !open && setRewardModal(null)}>
        <DialogContent className="max-w-md border-[3px] border-[var(--border-ink)] bg-[var(--surface)] p-5 sm:p-6">
          {rewardModal ? (
            <div className="space-y-4 text-center">
              <div className="relative mx-auto flex h-20 w-20 items-center justify-center">
                <span
                  aria-hidden="true"
                  className="nb-spark-burst absolute -left-3 -top-2 flex h-6 w-6 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--success)] text-[var(--success-ink)]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <span
                  aria-hidden="true"
                  className="nb-spark-burst absolute -right-3 -bottom-1 flex h-6 w-6 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--primary)] text-[var(--primary-ink)]"
                >
                  <Coins className="h-3.5 w-3.5" />
                </span>
                <div
                  aria-hidden="true"
                  className="nb-reward-pop flex h-16 w-16 items-center justify-center border-[3px] border-[var(--border-ink)] bg-[var(--reward)] text-[var(--reward-ink)] shadow-[4px_4px_0_var(--shadow-ink)]"
                >
                  {rewardModal.leveledUp ? (
                    <Crown className="h-8 w-8" />
                  ) : (
                    <Trophy className="h-8 w-8" />
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-center">
                  <span
                    className={`font-display inline-flex items-center gap-1 border-2 border-[var(--border-ink)] px-2.5 py-0.5 text-xs font-bold uppercase tracking-[0.06em] shadow-[2px_2px_0_var(--shadow-ink)] ${
                      rewardModal.leveledUp
                        ? "bg-[var(--success)] text-[var(--success-ink)]"
                        : "bg-[var(--reward)] text-[var(--reward-ink)]"
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {rewardModal.leveledUp ? "Naik Level!" : "Misi Selesai!"}
                  </span>
                </div>

                <DialogTitle className="text-xl font-extrabold sm:text-2xl">
                  {rewardModal.leveledUp
                    ? `Gelar Baru: ${rewardModal.newLevelTitle}!`
                    : `Mantap! +${rewardModal.pointsEarned} Poin Masuk!`}
                </DialogTitle>

                <DialogDescription className="text-xs sm:text-sm">
                  {rewardModal.leveledUp
                    ? `Klaim misi "${rewardModal.questTitle}" berhasil mengangkatmu ke Level ${rewardModal.newLevel}. Kebiasaan keuanganmu makin solid!`
                    : `Klaim misi "${rewardModal.questTitle}" berhasil. Terus jaga ritme keuangan sehatmu, ya!`}
                </DialogDescription>
              </div>

              <div className="space-y-2.5 border-2 border-[var(--border-ink)] bg-[var(--reward-soft)] p-3.5 text-left shadow-[3px_3px_0_var(--shadow-ink)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--reward)] text-[var(--reward-ink)]"
                    >
                      <Coins className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--reward-text)]">
                        Total Poin Sekarang
                      </p>
                      <p className="font-money text-lg font-extrabold leading-tight text-[var(--ink)]">
                        {formatNumberID(rewardModal.newTotalPoints)} Poin{" "}
                        <span className="text-xs font-bold text-[var(--income-text)]">
                          (+{rewardModal.pointsEarned})
                        </span>
                      </p>
                    </div>
                  </div>
                  <span className="font-display inline-flex items-center border-2 border-[var(--border-ink)] bg-[var(--reward)] px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.05em] text-[var(--reward-ink)]">
                    Lv {rewardModal.newLevel} &middot; {rewardModal.newLevelTitle}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between font-mono text-[11px] font-bold text-[var(--ink)]">
                    <span>
                      {rewardModal.nextLevelMin !== null
                        ? `${rewardModal.pointsToNext} poin lagi ke ${rewardModal.nextLevelTitle}`
                        : "Gelar tertinggi tercapai!"}
                    </span>
                    <span>{rewardModal.progressPercent}%</span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={rewardModal.progressPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Progres menuju gelar berikutnya"
                    className="h-3 w-full border-2 border-[var(--border-ink)] bg-[var(--surface)]"
                  >
                    <div
                      className="h-full border-r-2 border-[var(--border-ink)] bg-[var(--reward)] transition-[width] duration-300"
                      style={{
                        width: `${rewardModal.progressPercent}%`,
                        borderRightWidth:
                          rewardModal.progressPercent >= 100 || rewardModal.progressPercent === 0
                            ? 0
                            : 2,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-center">
                <Button asChild variant="secondary" className="w-full sm:w-auto">
                  <Link href="/profile" onClick={() => setRewardModal(null)}>
                    Lihat Gelar Saya
                  </Link>
                </Button>
                <Button
                  type="button"
                  onClick={() => setRewardModal(null)}
                  className="w-full bg-[var(--reward)] text-[var(--reward-ink)] hover:bg-[var(--reward-hover)] sm:w-auto"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Lanjut!
                </Button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
