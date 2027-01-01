import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  return (
    Boolean(url) &&
    Boolean(key) &&
    !url.includes("your-project-ref") &&
    !key.includes("your-supabase-anon-key")
  );
}

export function toNumber(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

const TECHNICAL_ERROR_PATTERNS =
  /(violates|constraint|relation|column|syntax|jwt|pgrst|postgres|schema|supabase|fetch failed|network|socket|timeout|permission denied|rls|row-level|duplicate key|invalid input|null value|unexpected)/i;

export function friendlyError(
  rawMessage: string | null | undefined,
  fallback = "Yah, ada kendala saat memproses datamu. Coba lagi sebentar, ya."
): string {
  if (!rawMessage) return fallback;
  const trimmed = rawMessage.trim();
  if (!trimmed || TECHNICAL_ERROR_PATTERNS.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}

export const SESSION_EXPIRED_MESSAGE = "Sesi kamu telah berakhir. Silakan masuk kembali.";

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string | null | undefined): boolean {
  return Boolean(value && UUID_REGEX.test(value.trim()));
}

export function isSafeHttpUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}
