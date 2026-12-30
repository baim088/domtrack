import {
  Banknote,
  Briefcase,
  Building2,
  Car,
  Coffee,
  CreditCard,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  MoreHorizontal,
  PiggyBank,
  Plane,
  PlusCircle,
  Receipt,
  Shield,
  ShoppingBag,
  Smartphone,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { AccountType } from "@/types/database.types";

export const ICON_MAP: Record<string, LucideIcon> = {
  wallet: Wallet,
  banknote: Banknote,
  "building-2": Building2,
  smartphone: Smartphone,
  "credit-card": CreditCard,
  briefcase: Briefcase,
  laptop: Laptop,
  gift: Gift,
  "trending-up": TrendingUp,
  "plus-circle": PlusCircle,
  utensils: Utensils,
  coffee: Coffee,
  car: Car,
  receipt: Receipt,
  "shopping-bag": ShoppingBag,
  "heart-pulse": HeartPulse,
  film: Film,
  home: Home,
  "graduation-cap": GraduationCap,
  "piggy-bank": PiggyBank,
  shield: Shield,
  plane: Plane,
  "more-horizontal": MoreHorizontal,
  tag: Tag,
};

export const ICON_LABELS: Record<string, string> = {
  wallet: "Dompet",
  banknote: "Uang Tunai",
  "building-2": "Rekening Bank",
  smartphone: "Pulsa & Internet",
  "credit-card": "Kartu",
  briefcase: "Gaji & Pekerjaan",
  laptop: "Gadget & Kerja",
  gift: "Bonus & Hadiah",
  "trending-up": "Investasi",
  "plus-circle": "Pemasukan Lain",
  utensils: "Makan & Minum",
  coffee: "Kopi & Nongkrong",
  car: "Transportasi",
  receipt: "Tagihan & Utilitas",
  "shopping-bag": "Belanja",
  "heart-pulse": "Kesehatan",
  film: "Hiburan",
  home: "Rumah & Properti",
  "graduation-cap": "Pendidikan",
  "piggy-bank": "Tabungan Umum",
  shield: "Dana Darurat",
  plane: "Liburan & Perjalanan",
  "more-horizontal": "Lainnya",
  tag: "Lainnya",
};

export const ICON_OPTIONS = Object.keys(ICON_MAP);

export const ACCOUNT_TYPE_ICONS: Record<AccountType, string> = {
  cash: "banknote",
  bank: "building-2",
  e_wallet: "smartphone",
};

export const SAVING_GOAL_ICON_OPTIONS = [
  { value: "piggy-bank", label: "Tabungan Umum" },
  { value: "shield", label: "Dana Darurat" },
  { value: "laptop", label: "Gadget & Kerja" },
  { value: "home", label: "Rumah & Properti" },
  { value: "car", label: "Kendaraan" },
  { value: "plane", label: "Liburan & Perjalanan" },
  { value: "graduation-cap", label: "Pendidikan" },
  { value: "heart-pulse", label: "Kesehatan" },
  { value: "more-horizontal", label: "Lainnya" },
] as const;

export const INCOME_CATEGORY_ICON_OPTIONS = [
  { value: "briefcase", label: "Gaji & Pekerjaan" },
  { value: "laptop", label: "Freelance & Digital" },
  { value: "gift", label: "Bonus & Hadiah" },
  { value: "trending-up", label: "Investasi" },
  { value: "banknote", label: "Uang Tunai" },
  { value: "plus-circle", label: "Pemasukan Tambahan" },
  { value: "more-horizontal", label: "Lainnya" },
] as const;

export const EXPENSE_CATEGORY_ICON_OPTIONS = [
  { value: "utensils", label: "Makan & Minum" },
  { value: "coffee", label: "Kopi & Nongkrong" },
  { value: "car", label: "Transportasi" },
  { value: "receipt", label: "Tagihan & Utilitas" },
  { value: "shopping-bag", label: "Belanja" },
  { value: "heart-pulse", label: "Kesehatan" },
  { value: "film", label: "Hiburan" },
  { value: "home", label: "Rumah & Sewa" },
  { value: "graduation-cap", label: "Pendidikan" },
  { value: "smartphone", label: "Pulsa & Internet" },
  { value: "more-horizontal", label: "Lainnya" },
] as const;

export const CALM_COLOR_PALETTE = [
  { label: "Mint Sage", value: "#8CD1B3" },
  { label: "Coral Lembut", value: "#F29A82" },
  { label: "Biru Langit", value: "#8EC5E8" },
  { label: "Kuning Madu", value: "#F3D27A" },
  { label: "Lavender", value: "#C4B5E6" },
  { label: "Rose Muda", value: "#EBB1C5" },
  { label: "Teal Muda", value: "#96D2CE" },
  { label: "Peach Hangat", value: "#F3BC91" },
  { label: "Batu Hangat", value: "#D4CFC4" },
] as const;

export const ACCOUNT_TYPE_LABELS = {
  cash: "Tunai",
  bank: "Rekening Bank",
  e_wallet: "E-Wallet",
} as const;

export function getLucideIcon(name: string | null | undefined): LucideIcon {
  if (!name) return Tag;
  return ICON_MAP[name] ?? Tag;
}

export function getIconLabel(name: string | null | undefined): string {
  if (!name) return "Lainnya";
  return ICON_LABELS[name] ?? "Lainnya";
}

export function getContrastInk(hex: string | null | undefined): "#111111" | "#FFFFFF" {
  if (!hex || !/^#[0-9A-Fa-f]{6}$/.test(hex)) return "#111111";
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const toLin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const L = 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
  return L > 0.34 ? "#111111" : "#FFFFFF";
}
