import { cache } from "react";
import { getCachedPreferences, getCachedUser, getServerSupabase } from "@/lib/supabase/auth-cache";
import { currentMonthISO, formatMonthLabel, getMonthRange, todayISO } from "@/lib/format";
import { toNumber } from "@/lib/utils";
import type { QuestId } from "@/types/database.types";
import {
  computeLevelInfo,
  computeLevelRoadmap,
  QUEST_DEFINITIONS,
  type LevelInfo,
  type LevelRoadmapItem,
  type QuestClaimSummaryItem,
} from "./constants";

export interface TopbarGamificationBadge {
  totalPoints: number;
  level: number;
  levelTitle: string;
}

/**
 * Per-request deduplicated quest claims lookup.
 * Shared across DashboardLayout (topbar pill), Insights, and Profile without duplicate DB roundtrips.
 */
export const getCachedQuestClaims = cache(
  async (): Promise<{
    claims: QuestClaimSummaryItem[];
    totalPoints: number;
    migrationMissing: boolean;
  }> => {
    const user = await getCachedUser();
    if (!user) {
      return { claims: [], totalPoints: 0, migrationMissing: false };
    }

    const supabase = await getServerSupabase();
    const { data, error } = await supabase
      .from("user_quest_claims")
      .select("quest_key, month_key, quest_id, points, claimed_at")
      .eq("user_id", user.id);

    if (isMissingQuestTableError(error)) {
      return { claims: [], totalPoints: 0, migrationMissing: true };
    }

    const claims = (data ?? []) as QuestClaimSummaryItem[];
    let totalPoints = 0;
    for (const c of claims) {
      totalPoints += Number(c.points ?? 0);
    }

    return { claims, totalPoints, migrationMissing: false };
  }
);

export async function getCachedTopbarGamification(): Promise<TopbarGamificationBadge> {
  const { totalPoints } = await getCachedQuestClaims();
  const levelInfo = computeLevelInfo(totalPoints);
  return {
    totalPoints: levelInfo.totalPoints,
    level: levelInfo.level,
    levelTitle: levelInfo.title,
  };
}

export interface MonthlyQuestItem {
  id: QuestId;
  questKey: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  unitLabel: string;
  points: number;
  isBonus: boolean;
  isCompleted: boolean;
  isClaimed: boolean;
  claimedAt: string | null;
  actionLabel: string;
  actionHref: string;
}

export interface MonthlyQuestsData {
  month: string;
  monthLabel: string;
  quests: MonthlyQuestItem[];
  claimedCount: number;
  claimableCount: number;
  monthEarnedPoints: number;
  monthMaxPoints: number;
  levelInfo: LevelInfo;
  migrationMissing: boolean;
}

export interface ProfileGamificationData {
  levelInfo: LevelInfo;
  totalClaimedQuests: number;
  activeMonthsCount: number;
  tiers: LevelRoadmapItem[];
  unlockedTiersCount: number;
  migrationMissing: boolean;
}

export interface PrecomputedMonthStats {
  txCount: number;
  noSpendDays: number;
  expenseByCategory: Map<string, number>;
}

function isMissingQuestTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("schema cache")
  );
}

function getElapsedDaysInMonth(yearMonth: string): number {
  const [y, m] = yearMonth.split("-").map(Number);
  const totalDays = new Date(y, m, 0).getDate();
  const today = todayISO();
  const currentMonth = today.slice(0, 7);

  if (yearMonth === currentMonth) {
    return Math.max(1, Math.min(totalDays, Number(today.slice(8, 10))));
  }
  if (yearMonth > currentMonth) {
    return 0;
  }
  return totalDays;
}

export async function computeQuestMetricsForMonth(
  month: string,
  precomputed?: PrecomputedMonthStats
): Promise<{
  txCount: number;
  activeBudgetCount: number;
  savingsDepositCount: number;
  noSpendDaysEligible: number;
  safeBudgetCount: number;
}> {
  const { start, end } = getMonthRange(month);
  const supabase = await getServerSupabase();

  const [budgetsRes, depositsRes, txRes] = await Promise.all([
    supabase
      .from("budgets")
      .select("category_id, amount")
      .eq("period_month", month),
    supabase
      .from("savings_contributions")
      .select("id", { count: "exact", head: true })
      .eq("type", "deposit")
      .gte("contribution_date", start)
      .lte("contribution_date", end),
    precomputed
      ? Promise.resolve(null)
      : supabase
          .from("transactions")
          .select("type, amount, transaction_date, category_id")
          .gte("transaction_date", start)
          .lte("transaction_date", end),
  ]);

  let txCount = 0;
  let noSpendDays = 0;
  let expenseByCategory = new Map<string, number>();

  if (precomputed) {
    txCount = precomputed.txCount;
    noSpendDays = precomputed.noSpendDays;
    expenseByCategory = precomputed.expenseByCategory;
  } else {
    const rows = txRes?.data ?? [];
    txCount = rows.length;
    const spendDates = new Set<string>();
    const elapsedDays = getElapsedDaysInMonth(month);

    for (const row of rows) {
      if (row.type === "expense") {
        spendDates.add(row.transaction_date);
        const prev = expenseByCategory.get(row.category_id) ?? 0;
        // Integer cent math avoids floating-point drift when comparing against budget limits
        expenseByCategory.set(
          row.category_id,
          Math.round((prev + toNumber(row.amount)) * 100) / 100
        );
      }
    }

    noSpendDays = Math.max(0, elapsedDays - spendDates.size);
  }

  const budgets = budgetsRes.data ?? [];
  const activeBudgetCount = budgets.length;
  let safeBudgetCount = 0;

  for (const b of budgets) {
    const limitCents = Math.round(toNumber(b.amount) * 100);
    const spentCents = Math.round((expenseByCategory.get(b.category_id) ?? 0) * 100);
    if (limitCents > 0 && spentCents > 0 && spentCents <= limitCents) {
      safeBudgetCount += 1;
    }
  }

  const savingsDepositCount = depositsRes.error ? 0 : (depositsRes.count ?? 0);
  // Require at least 1 recorded transaction in the month so empty months don't auto-complete
  const noSpendDaysEligible = txCount > 0 ? noSpendDays : 0;

  return {
    txCount,
    activeBudgetCount,
    savingsDepositCount,
    noSpendDaysEligible,
    safeBudgetCount,
  };
}

export interface QuestMonthExtras {
  budgets: Array<{ category_id: string; amount: number }>;
  savingsDepositCount: number;
  claims: QuestClaimSummaryItem[];
  migrationMissing: boolean;
}

export async function fetchQuestMonthExtras(monthInput?: string): Promise<QuestMonthExtras | null> {
  const user = await getCachedUser();
  if (!user) return null;

  const month = monthInput && /^\d{4}-\d{2}$/.test(monthInput) ? monthInput : currentMonthISO();
  const { start, end } = getMonthRange(month);
  const supabase = await getServerSupabase();

  const [budgetsRes, depositsRes, claimsState] = await Promise.all([
    supabase
      .from("budgets")
      .select("category_id, amount")
      .eq("period_month", month),
    supabase
      .from("savings_contributions")
      .select("id", { count: "exact", head: true })
      .eq("type", "deposit")
      .gte("contribution_date", start)
      .lte("contribution_date", end),
    getCachedQuestClaims(),
  ]);

  return {
    budgets: (budgetsRes.data ?? []).map((b) => ({
      category_id: b.category_id,
      amount: toNumber(b.amount),
    })),
    savingsDepositCount: depositsRes.error ? 0 : (depositsRes.count ?? 0),
    claims: claimsState.claims,
    migrationMissing: claimsState.migrationMissing,
  };
}

export function buildMonthlyQuestsData(
  month: string,
  extras: QuestMonthExtras,
  stats: PrecomputedMonthStats
): MonthlyQuestsData {
  const monthLabel = formatMonthLabel(month);
  const monthMaxPoints = QUEST_DEFINITIONS.reduce((sum, q) => sum + q.points, 0);

  let safeBudgetCount = 0;
  for (const b of extras.budgets) {
    const limitCents = Math.round(b.amount * 100);
    const spentCents = Math.round((stats.expenseByCategory.get(b.category_id) ?? 0) * 100);
    if (limitCents > 0 && spentCents > 0 && spentCents <= limitCents) {
      safeBudgetCount += 1;
    }
  }

  const claimByKey = new Map<string, QuestClaimSummaryItem>();
  let totalPoints = 0;
  for (const c of extras.claims) {
    claimByKey.set(c.quest_key, c);
    totalPoints += Number(c.points ?? 0);
  }

  const progressMap: Record<QuestId, number> = {
    log_5_tx: stats.txCount,
    active_budget: extras.budgets.length,
    savings_deposit: extras.savingsDepositCount,
    no_spend_3_days: stats.txCount > 0 ? stats.noSpendDays : 0,
    budget_safe: safeBudgetCount,
  };

  let claimedCount = 0;
  let claimableCount = 0;
  let monthEarnedPoints = 0;

  const quests: MonthlyQuestItem[] = QUEST_DEFINITIONS.map((def) => {
    const questKey = `${month}:${def.id}`;
    const existingClaim = claimByKey.get(questKey);
    const rawProgress = progressMap[def.id] ?? 0;
    const isClaimed = Boolean(existingClaim);
    const isCompleted = isClaimed || rawProgress >= def.target;

    if (isClaimed) {
      claimedCount += 1;
      monthEarnedPoints += Number(existingClaim?.points ?? def.points);
    } else if (isCompleted) {
      claimableCount += 1;
    }

    return {
      id: def.id,
      questKey,
      title: def.title,
      description: def.description,
      progress: Math.min(def.target, isClaimed ? def.target : rawProgress),
      target: def.target,
      unitLabel: def.unitLabel,
      points: def.points,
      isBonus: Boolean(def.isBonus),
      isCompleted,
      isClaimed,
      claimedAt: existingClaim?.claimed_at ?? null,
      actionLabel: def.actionLabel,
      actionHref:
        def.actionHref === "/budgets" || def.actionHref === "/budgets?new=1"
          ? def.actionHref.includes("?")
            ? `${def.actionHref}&month=${month}`
            : `${def.actionHref}?month=${month}`
          : def.actionHref,
    };
  });

  return {
    month,
    monthLabel,
    quests,
    claimedCount,
    claimableCount,
    monthEarnedPoints,
    monthMaxPoints,
    levelInfo: computeLevelInfo(totalPoints),
    migrationMissing: extras.migrationMissing,
  };
}

export interface DashboardGamificationPill {
  level: number;
  levelTitle: string;
  claimedCount: number;
  claimableCount: number;
  totalQuests: number;
}

export async function getDashboardGamificationPill(
  monthInput?: string
): Promise<DashboardGamificationPill | null> {
  const { preferences } = await getCachedPreferences();
  if (!preferences.gamification_enabled) return null;

  const month = monthInput && /^\d{4}-\d{2}$/.test(monthInput) ? monthInput : currentMonthISO();
  const [metrics, claimsState] = await Promise.all([
    computeQuestMetricsForMonth(month),
    getCachedQuestClaims(),
  ]);

  const claimedKeys = new Set(claimsState.claims.map((c) => c.quest_key));
  const progressMap: Record<QuestId, number> = {
    log_5_tx: metrics.txCount,
    active_budget: metrics.activeBudgetCount,
    savings_deposit: metrics.savingsDepositCount,
    no_spend_3_days: metrics.noSpendDaysEligible,
    budget_safe: metrics.safeBudgetCount,
  };

  let claimedCount = 0;
  let claimableCount = 0;
  for (const def of QUEST_DEFINITIONS) {
    const key = `${month}:${def.id}`;
    if (claimedKeys.has(key)) {
      claimedCount += 1;
    } else if ((progressMap[def.id] ?? 0) >= def.target) {
      claimableCount += 1;
    }
  }

  const levelInfo = computeLevelInfo(claimsState.totalPoints);
  return {
    level: levelInfo.level,
    levelTitle: levelInfo.title,
    claimedCount,
    claimableCount,
    totalQuests: QUEST_DEFINITIONS.length,
  };
}

export async function getProfileGamificationData(): Promise<ProfileGamificationData> {
  const { claims, totalPoints, migrationMissing } = await getCachedQuestClaims();

  const distinctMonths = new Set<string>();
  for (const c of claims) {
    distinctMonths.add(c.month_key);
  }

  const tiers = computeLevelRoadmap(totalPoints);
  const unlockedTiersCount = tiers.filter((t) => t.unlocked).length;

  return {
    levelInfo: computeLevelInfo(totalPoints),
    totalClaimedQuests: claims.length,
    activeMonthsCount: distinctMonths.size,
    tiers,
    unlockedTiersCount,
    migrationMissing,
  };
}
