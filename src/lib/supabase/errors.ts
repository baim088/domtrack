interface SupabaseErrorLike {
  code?: string;
  message?: string;
}

interface MissingTableErrorOptions {
  keywords?: string[];
  includeMissingColumn?: boolean;
}

export function isMissingTableError(
  error: SupabaseErrorLike | null,
  options?: MissingTableErrorOptions
): boolean {
  if (!error) return false;
  const code = error.code ?? "";
  const msg = (error.message ?? "").toLowerCase();

  if (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("schema cache") ||
    msg.includes("could not find the table")
  ) {
    return true;
  }

  if (options?.includeMissingColumn && code === "42703") {
    return true;
  }

  if (options?.keywords?.some((keyword) => msg.includes(keyword.toLowerCase()))) {
    return true;
  }

  return false;
}
