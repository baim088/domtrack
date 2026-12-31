"use client";

import * as React from "react";
import Link from "next/link";
import { UserPlus } from "lucide-react";
import { registerAction, type AuthActionState } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/ui/feedback-banner";
import { FieldError, Input, Label, PasswordInput } from "@/components/ui/input";

const initialState: AuthActionState = {};

export function RegisterForm() {
  const [state, formAction, pending] = React.useActionState(registerAction, initialState);

  const bannerFeedback = React.useMemo(() => {
    if (state.error) return { error: state.error };
    if (state.success) return { success: state.success };
    return null;
  }, [state.error, state.success]);

  return (
    <Card elevation="hero" className="shadow-[6px_6px_0_var(--shadow-ink)]">
      <CardHeader className="bg-[var(--success)] px-5 py-4 sm:px-6 sm:py-5">
        <CardTitle className="text-2xl text-[var(--success-ink)]">Buat Akun DomTrack</CardTitle>
        <CardDescription className="text-[var(--success-ink)]/80">
          Dompet Tunai dan kategori dasar langsung kami siapkan begitu akunmu jadi.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-5 sm:p-6">
        <FeedbackBanner feedback={bannerFeedback} className="mb-4" />

        <form action={formAction} className="space-y-4">
          <div>
            <Label htmlFor="fullName">Nama Lengkap</Label>
            <Input
              id="fullName"
              name="fullName"
              type="text"
              autoComplete="name"
              required
              placeholder="Masukkan nama lengkap kamu"
              hasError={Boolean(state.fieldErrors?.fullName)}
            />
            <FieldError message={state.fieldErrors?.fullName?.[0]} />
          </div>

          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="nama@email.com"
              hasError={Boolean(state.fieldErrors?.email)}
            />
            <FieldError message={state.fieldErrors?.email?.[0]} />
          </div>

          <div>
            <Label htmlFor="password">Kata Sandi</Label>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="new-password"
              required
              placeholder="Minimal 8 karakter"
              hasError={Boolean(state.fieldErrors?.password)}
            />
            <FieldError message={state.fieldErrors?.password?.[0]} />
          </div>

          <div>
            <Label htmlFor="confirmPassword">Konfirmasi Kata Sandi</Label>
            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              autoComplete="new-password"
              required
              placeholder="Ulangi kata sandi"
              hasError={Boolean(state.fieldErrors?.confirmPassword)}
            />
            <FieldError message={state.fieldErrors?.confirmPassword?.[0]} />
          </div>

          <Button type="submit" disabled={pending} className="w-full">
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            {pending ? "Lagi bikin akun..." : "Daftar"}
          </Button>
        </form>

        <p className="mt-5 border-t-2 border-[var(--border-ink)] pt-3 text-center text-sm text-[var(--ink-muted)]">
          Sudah punya akun?{" "}
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center px-1 font-bold text-[var(--ink)] no-underline transition-colors duration-150 hover:text-[var(--info-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:min-h-[32px]"
          >
            Masuk di sini
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
