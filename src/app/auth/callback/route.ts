import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const rawType = searchParams.get("type");
  const errorDescription = searchParams.get("error_description");
  const next = searchParams.get("next") ?? "/";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";

  const supabase = await createClient();

  // 1. Recommended SSR flow: token_hash + type (works across browsers & devices without PKCE cookie)
  if (tokenHash && rawType && ALLOWED_OTP_TYPES.has(rawType as EmailOtpType)) {
    const { error } = await supabase.auth.verifyOtp({
      type: rawType as EmailOtpType,
      token_hash: tokenHash,
    });

    if (!error) {
      if (rawType === "recovery") {
        return NextResponse.redirect(`${origin}/reset-password`);
      }
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  }

  // 2. PKCE code flow (same browser session)
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${safeNext}`);
    }

    const msg = error.message.toLowerCase();
    if (msg.includes("code verifier") || msg.includes("pkce")) {
      return NextResponse.redirect(
        `${origin}/login?message=${encodeURIComponent(
          "Verifikasi dibuka dari browser atau perangkat berbeda. Jika emailmu sudah terverifikasi, langsung masuk pakai email dan kata sandimu, ya."
        )}`
      );
    }
  }

  // 3. Already authenticated fallback (e.g. double-clicked verification link)
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    return NextResponse.redirect(`${origin}${safeNext}`);
  }

  const friendlyReason = errorDescription
    ? "Tautan verifikasi sudah dipakai atau kedaluwarsa. Coba masuk dengan akunmu atau kirim ulang tautan verifikasi, ya."
    : "Tautan autentikasi tidak valid atau sudah kedaluwarsa. Coba masuk atau minta tautan baru, ya.";

  return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(friendlyReason)}`);
}
