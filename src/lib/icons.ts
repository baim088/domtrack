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
  PlusCircle,
  Receipt,
  ShoppingBag,
  Smartphone,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  type LucideIcon,
} from "lucide-react";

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
  tag: Tag,
};

export const ICON_OPTIONS = Object.keys(ICON_MAP);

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

export function getContrastInk(hex: string | null | undefined): "#111111" | "#FFFFFF" {
  if (!hex || !/^#[0-9A-Fa-f]{6}$/.test(hex)) return "#111111";
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const toLin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const L = 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
  return L > 0.34 ? "#111111" : "#FFFFFF";
}
