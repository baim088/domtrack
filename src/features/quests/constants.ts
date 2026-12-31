import type { QuestId } from "@/types/database.types";

export interface QuestDefinition {
  id: QuestId;
  title: string;
  description: string;
  target: number;
  unitLabel: string;
  points: number;
  isBonus?: boolean;
  actionLabel: string;
  actionHref: string;
}

export const QUEST_DEFINITIONS: readonly QuestDefinition[] = [
  {
    id: "log_5_tx",
    title: "Rajin Catat",
    description: "Catat minimal 5 transaksi pemasukan atau pengeluaran bulan ini.",
    target: 5,
    unitLabel: "transaksi",
    points: 25,
    actionLabel: "Catat Transaksi",
    actionHref: "/transactions?new=1",
  },
  {
    id: "active_budget",
    title: "Punya Rencana",
    description: "Siapkan minimal 1 anggaran aktif untuk memantau pengeluaranmu.",
    target: 1,
    unitLabel: "anggaran",
    points: 25,
    actionLabel: "Atur Anggaran",
    actionHref: "/budgets?new=1",
  },
  {
    id: "savings_deposit",
    title: "Nabung Dikit-Dikit",
    description: "Setor minimal 1 kali ke target tabungan (berapa pun nominalnya).",
    target: 1,
    unitLabel: "setoran",
    points: 30,
    actionLabel: "Buka Tabungan",
    actionHref: "/savings",
  },
  {
    id: "no_spend_3_days",
    title: "Hari Tanpa Jajan",
    description: "Capai minimal 3 hari tanpa pengeluaran selama bulan berjalan.",
    target: 3,
    unitLabel: "hari",
    points: 30,
    actionLabel: "Lihat Kalender",
    actionHref: "/calendar",
  },
  {
    id: "budget_safe",
    title: "Anggaran Terkendali",
    description: "Jaga minimal 1 anggaran aktif tetap di bawah 100% dengan pemakaian tercatat.",
    target: 1,
    unitLabel: "anggaran aman",
    points: 40,
    isBonus: true,
    actionLabel: "Cek Anggaran",
    actionHref: "/budgets",
  },
] as const;

export const QUEST_DEFINITION_MAP: Record<QuestId, QuestDefinition> = QUEST_DEFINITIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<QuestId, QuestDefinition>
);

export function isValidQuestId(value: string): value is QuestId {
  return value in QUEST_DEFINITION_MAP;
}

export interface LevelTier {
  level: number;
  title: string;
  minPoints: number;
}

export const LEVEL_TIERS: readonly LevelTier[] = [
  { level: 1, title: "Baru Mulai", minPoints: 0 },
  { level: 2, title: "Mulai Rapi", minPoints: 100 },
  { level: 3, title: "Pencatat Andal", minPoints: 250 },
  { level: 4, title: "Jago Atur Uang", minPoints: 500 },
  { level: 5, title: "Master Cashflow", minPoints: 900 },
] as const;

export interface LevelInfo {
  level: number;
  title: string;
  totalPoints: number;
  currentLevelMin: number;
  nextLevelMin: number | null;
  nextLevelTitle: string | null;
  pointsToNext: number;
  progressPercent: number;
}

export function computeLevelInfo(totalPoints: number): LevelInfo {
  const safePoints = Math.max(0, Math.floor(totalPoints));
  let currentIndex = 0;

  for (let i = LEVEL_TIERS.length - 1; i >= 0; i--) {
    if (safePoints >= LEVEL_TIERS[i].minPoints) {
      currentIndex = i;
      break;
    }
  }

  const current = LEVEL_TIERS[currentIndex];
  const next = LEVEL_TIERS[currentIndex + 1] ?? null;

  if (!next) {
    return {
      level: current.level,
      title: current.title,
      totalPoints: safePoints,
      currentLevelMin: current.minPoints,
      nextLevelMin: null,
      nextLevelTitle: null,
      pointsToNext: 0,
      progressPercent: 100,
    };
  }

  const span = next.minPoints - current.minPoints;
  const gained = safePoints - current.minPoints;
  const progressPercent = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));

  return {
    level: current.level,
    title: current.title,
    totalPoints: safePoints,
    currentLevelMin: current.minPoints,
    nextLevelMin: next.minPoints,
    nextLevelTitle: next.title,
    pointsToNext: Math.max(0, next.minPoints - safePoints),
    progressPercent,
  };
}

export type BadgeKey =
  | "first_claim"
  | "first_saver"
  | "budget_keeper"
  | "monthly_sweep"
  | "level_3";

export interface AchievementBadge {
  key: BadgeKey;
  title: string;
  description: string;
  unlocked: boolean;
}

export interface QuestClaimSummaryItem {
  quest_key: string;
  month_key: string;
  quest_id: QuestId;
  points: number;
  claimed_at: string;
}

export function computeAchievementBadges(
  claims: readonly QuestClaimSummaryItem[],
  totalPoints: number
): AchievementBadge[] {
  const monthCounts = new Map<string, number>();
  let hasSavingsClaim = false;
  let hasBudgetSafeClaim = false;

  for (const c of claims) {
    monthCounts.set(c.month_key, (monthCounts.get(c.month_key) ?? 0) + 1);
    if (c.quest_id === "savings_deposit") hasSavingsClaim = true;
    if (c.quest_id === "budget_safe") hasBudgetSafeClaim = true;
  }

  let hasFullMonthSweep = false;
  for (const count of monthCounts.values()) {
    if (count >= QUEST_DEFINITIONS.length) {
      hasFullMonthSweep = true;
      break;
    }
  }

  return [
    {
      key: "first_claim",
      title: "Langkah Pertama",
      description: "Berhasil klaim misi bulanan pertamamu.",
      unlocked: claims.length > 0,
    },
    {
      key: "first_saver",
      title: "Penabung Pemula",
      description: "Pernah menyelesaikan misi Nabung Dikit-Dikit.",
      unlocked: hasSavingsClaim,
    },
    {
      key: "budget_keeper",
      title: "Penjaga Anggaran",
      description: "Pernah menjaga anggaran tetap aman di bawah batas.",
      unlocked: hasBudgetSafeClaim,
    },
    {
      key: "monthly_sweep",
      title: "Sapu Bersih",
      description: "Selesaikan dan klaim semua 5 misi dalam satu bulan.",
      unlocked: hasFullMonthSweep,
    },
    {
      key: "level_3",
      title: "Pencatat Andal",
      description: "Kumpulkan minimal 250 poin dan capai Level 3.",
      unlocked: totalPoints >= 250,
    },
  ];
}
