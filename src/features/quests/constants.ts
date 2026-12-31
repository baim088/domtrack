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
  description: string;
  minPoints: number;
}

export const LEVEL_TIERS: readonly LevelTier[] = [
  {
    level: 1,
    title: "Perintis",
    description: "Baru memulai langkah mengatur keuangan dengan lebih terarah.",
    minPoints: 0,
  },
  {
    level: 2,
    title: "Pengatur",
    description: "Mulai rutin mencatat dan merencanakan batas pengeluaran.",
    minPoints: 100,
  },
  {
    level: 3,
    title: "Penjaga",
    description: "Konsisten mengawal arus kas dan menyisihkan tabungan.",
    minPoints: 250,
  },
  {
    level: 4,
    title: "Ahli Strategi",
    description: "Terampil mengelola anggaran dan target keuangan bulanan.",
    minPoints: 500,
  },
  {
    level: 5,
    title: "Maestro Finansial",
    description: "Pencapaian tertinggi — disiplin keuangan sudah jadi kebiasaan!",
    minPoints: 900,
  },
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

export interface LevelRoadmapItem extends LevelTier {
  unlocked: boolean;
  isCurrent: boolean;
}

export interface QuestClaimSummaryItem {
  quest_key: string;
  month_key: string;
  quest_id: QuestId;
  points: number;
  claimed_at: string;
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

export function computeLevelRoadmap(totalPoints: number): LevelRoadmapItem[] {
  const levelInfo = computeLevelInfo(totalPoints);
  return LEVEL_TIERS.map((tier) => ({
    ...tier,
    unlocked: levelInfo.totalPoints >= tier.minPoints,
    isCurrent: tier.level === levelInfo.level,
  }));
}
