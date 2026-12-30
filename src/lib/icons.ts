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
  { label: "Kuning Hangat", value: "#F5DC4C" },
  { label: "Merah Bata", value: "#C4332C" },
  { label: "Biru Cerah", value: "#2265B8" },
  { label: "Hijau Daun", value: "#1D7A42" },
  { label: "Oranye Amber", value: "#9C5B18" },
  { label: "Ungu Indigo", value: "#5846B8" },
  { label: "Magenta Lembut", value: "#9A3F7F" },
  { label: "Teal Gelap", value: "#197274" },
  { label: "Abu Arang", value: "#4B4B48" },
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
