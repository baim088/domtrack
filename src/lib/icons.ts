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
  { label: "Merah Bata", value: "#E5534B" },
  { label: "Biru Cerah", value: "#3B82D6" },
  { label: "Hijau Daun", value: "#2E9E5B" },
  { label: "Oranye Amber", value: "#C97B2B" },
  { label: "Ungu Indigo", value: "#6D5BD0" },
  { label: "Magenta Lembut", value: "#B85C9E" },
  { label: "Teal Gelap", value: "#238B8D" },
  { label: "Abu Arang", value: "#52525B" },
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
