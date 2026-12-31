"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError, SESSION_EXPIRED_MESSAGE } from "@/lib/utils";
import type { ActionResult } from "@/features/accounts/actions";
import type { QuestId } from "@/types/database.types";
import { computeLevelInfo, isValidQuestId, QUEST_DEFINITION_MAP } from "./constants";
import { computeQuestMetricsForMonth } from "./queries";

export interface QuestClaimReward {
  questTitle: string;
  pointsEarned: number;
  previousTotalPoints: number;
  newTotalPoints: number;
  previousLevel: number;
  newLevel: number;
  newLevelTitle: string;
  leveledUp: boolean;
  nextLevelMin: number | null;
  nextLevelTitle: string | null;
  pointsToNext: number;
  progressPercent: number;
}

export interface ClaimQuestResult extends ActionResult {
  reward?: QuestClaimReward;
}

export async function claimQuestAction(
  month: string,
  questId: string
): Promise<ClaimQuestResult> {
  if (!/^\d{4}-\d{2}$/.test(month)) {
    return { error: "Periode bulan belum valid." };
  }

  if (!isValidQuestId(questId)) {
    return { error: "Misi yang dipilih tidak dikenali." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: SESSION_EXPIRED_MESSAGE };

  // Server-side verification: recompute eligibility and current total points from real DB records
  const [metrics, existingClaimsRes] = await Promise.all([
    computeQuestMetricsForMonth(month),
    supabase.from("user_quest_claims").select("points").eq("user_id", user.id),
  ]);

  const def = QUEST_DEFINITION_MAP[questId];

  const progressMap: Record<QuestId, number> = {
    log_5_tx: metrics.txCount,
    active_budget: metrics.activeBudgetCount,
    savings_deposit: metrics.savingsDepositCount,
    no_spend_3_days: metrics.noSpendDaysEligible,
    budget_safe: metrics.safeBudgetCount,
  };

  if ((progressMap[questId] ?? 0) < def.target) {
    return {
      error: "Misi ini belum selesai di periode tersebut. Lengkapi targetnya dulu, ya!",
    };
  }

  const previousTotalPoints = (existingClaimsRes.data ?? []).reduce(
    (sum, row) => sum + Number(row.points ?? 0),
    0
  );
  const previousLevelInfo = computeLevelInfo(previousTotalPoints);

  const questKey = `${month}:${questId}`;
  const { error } = await supabase.from("user_quest_claims").insert({
    user_id: user.id,
    quest_key: questKey,
    month_key: month,
    quest_id: questId,
    points: def.points,
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (error.code === "23505" || msg.includes("duplicate key")) {
      return { error: "Misi ini sudah pernah kamu klaim di bulan ini." };
    }
    if (error.code === "42P01" || error.code === "PGRST205" || msg.includes("schema cache")) {
      return {
        error:
          "Tabel misi belum tersedia. Jalankan migrasi 0009_gamification_quests.sql di Supabase SQL Editor dulu, ya.",
      };
    }
    return {
      error: friendlyError(error.message, "Yah, poin misi belum berhasil diklaim. Coba lagi, ya."),
    };
  }

  const newTotalPoints = previousTotalPoints + def.points;
  const newLevelInfo = computeLevelInfo(newTotalPoints);

  revalidatePath("/", "layout");
  revalidatePath("/insights");
  revalidatePath("/profile");

  return {
    success: `Mantap! +${def.points} poin dari misi "${def.title}" berhasil masuk ke profilmu.`,
    reward: {
      questTitle: def.title,
      pointsEarned: def.points,
      previousTotalPoints,
      newTotalPoints,
      previousLevel: previousLevelInfo.level,
      newLevel: newLevelInfo.level,
      newLevelTitle: newLevelInfo.title,
      leveledUp: newLevelInfo.level > previousLevelInfo.level,
      nextLevelMin: newLevelInfo.nextLevelMin,
      nextLevelTitle: newLevelInfo.nextLevelTitle,
      pointsToNext: newLevelInfo.pointsToNext,
      progressPercent: newLevelInfo.progressPercent,
    },
  };
}
