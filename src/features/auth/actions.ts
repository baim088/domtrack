"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/utils";
import { forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema } from "./schemas";

async function getSiteOrigin(): Promise<string> {
  const hdrs = await headers();
  const origin = hdrs.get("origin");
  if (origin && /^https?:\/\//i.test(origin)) {
    return origin.replace(/\/$/, "");
  }
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") ?? (host?.includes("localhost") ? "http" : "https");
  if (host) {
    return `${proto}://${host}`;
  }
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export interface AuthActionState {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string[]>;
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "Kredensial Supabase belum diisi di .env.local. Lengkapi konfigurasi Supabase terlebih dahulu.",
    };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { error: "Email atau kata sandi belum sesuai. Coba periksa lagi, ya." };
  }

  const next = String(formData.get("next") ?? "/");
  redirect(next.startsWith("/") ? next : "/");
}

export async function registerAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "Kredensial Supabase belum diisi di .env.local. Lengkapi konfigurasi Supabase terlebih dahulu.",
    };
  }

  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const siteUrl = await getSiteOrigin();
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${siteUrl}/auth/callback`,
      data: {
        full_name: parsed.data.fullName,
      },
    },
  });

  if (error) {
    return {
      error: "Yah, pendaftaran belum berhasil. Pastikan email belum terdaftar lalu coba lagi, ya.",
    };
  }

  if (data.session) {
    redirect("/");
  }

  return {
    success:
      "Sip! Akunmu berhasil dibuat. Cek kotak masuk emailmu untuk verifikasi sebelum masuk, ya.",
  };
}

export async function forgotPasswordAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error: "Kredensial Supabase belum diisi di .env.local.",
    };
  }

  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const siteUrl = await getSiteOrigin();
  const supabase = await createClient();

  const { data: isRegistered, error: checkError } = await supabase.rpc("check_registered_email", {
    target_email: parsed.data.email,
  });

  if (checkError) {
    const msg = checkError.message.toLowerCase();
    if (
      checkError.code === "42883" ||
      checkError.code === "PGRST202" ||
      msg.includes("does not exist") ||
      msg.includes("schema cache")
    ) {
      return {
        error:
          "Fungsi verifikasi email belum aktif di database. Jalankan file migrasi 0007_check_registered_email.sql di Supabase SQL Editor dulu, ya.",
      };
    }
    return {
      error: "Ada masalah saat memeriksa email kamu. Coba lagi sebentar, ya.",
    };
  }

  if (!isRegistered) {
    return {
      fieldErrors: {
        email: ["Email ini belum terdaftar di DomTrack. Cek lagi atau daftar akun baru, ya."],
      },
    };
  }

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl}/auth/callback?next=/reset-password`,
  });

  if (error) {
    return { error: "Yah, tautan pemulihan belum berhasil dikirim. Coba lagi sebentar, ya." };
  }

  return {
    success:
      "Sip! Tautan atur ulang kata sandi sudah dikirim ke email kamu. Cek kotak masuk atau folder spam, ya.",
  };
}

export async function resetPasswordAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error: "Kredensial Supabase belum diisi di .env.local.",
    };
  }

  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { error: "Yah, kata sandi belum berhasil diperbarui. Coba lagi, ya." };
  }

  redirect("/login?message=Sip!+Kata+sandi+berhasil+diperbarui.+Silakan+masuk+kembali.");
}

export async function logoutAction() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
