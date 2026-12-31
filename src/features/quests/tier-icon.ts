import { Compass, Crown, ShieldCheck, SlidersHorizontal, Sparkles } from "lucide-react";

export function getTierIcon(level: number) {
  switch (level) {
    case 1:
      return Compass;
    case 2:
      return SlidersHorizontal;
    case 3:
      return ShieldCheck;
    case 4:
      return Sparkles;
    default:
      return Crown;
  }
}
