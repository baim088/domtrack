"use client";

import * as React from "react";
import Link from "next/link";
import { KeyRound, Mail } from "lucide-react";
import {
  forgotPasswordAction,
  resetPasswordAction,
  type AuthActionState,
} from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/ui/feedback-banner";
import { FieldError, Input, Label, PasswordInput } from "@/components/ui/input";

const initialState: AuthActionState = {};

export function ForgotPasswordForm() {
  const [state, formAction, pending] = React.useActionState(forgotPasswordAction, initialState);

  const bannerFeedback = React.useMemo(() => {
    if (state.error) return { error: state.error };
    if (state.success) return { success: state.success };
    return null;
  }, [state.error, state.success]);

  return (
    <Card elevation="hero" className="shadow-[6px_6px_0_var(--shadow-ink)]">
      <CardHeader className="bg-[var(--primary)] px-5 py-4 sm:px-6 sm:py-5">
        <CardTitle className="text-2xl text-[var(--primary-ink)]">Lupa Kata Sandi</CardTitle>
        <CardDescription className="text-[var(--primary-ink)]/80">
          Masukkan email yang terdaftar di DomTrack, nanti kami kirimkan tautan atur ulang kata
          sandi.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-5 sm:p-6">
        <FeedbackBanner feedback={bannerFeedback} className="mb-4" />

        <form action={formAction} className="space-y-4">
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

          <Button type="submit" disabled={pending} className="w-full">
            <Mail className="h-4 w-4" aria-hidden="true" />
            {pending ? "Memeriksa & mengirim..." : "Kirim Tautan"}
          </Button>
        </form>

        <p className="mt-5 border-t-2 border-[var(--border-ink)] pt-3 text-center text-sm text-[var(--ink-muted)]">
          Sudah ingat kata sandimu?{" "}
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center px-1 font-bold text-[var(--ink)] no-underline transition-colors duration-150 hover:text-[var(--info-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:min-h-[32px]"
          >
            Kembali masuk
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export function ResetPasswordForm() {
  const [state, formAction, pending] = React.useActionState(resetPasswordAction, initialState);

  const bannerFeedback = React.useMemo(() => {
    if (state.error) return { error: state.error };
    return null;
  }, [state.error]);

  return (
    <Card elevation="hero" className="shadow-[6px_6px_0_var(--shadow-ink)]">
      <CardHeader className="bg-[var(--primary)] px-5 py-4 sm:px-6 sm:py-5">
        <CardTitle className="text-2xl text-[var(--primary-ink)]">Kata Sandi Baru</CardTitle>
        <CardDescription className="text-[var(--primary-ink)]/80">
          Buat kata sandi baru minimal 8 karakter yang mudah kamu ingat, ya.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-5 sm:p-6">
        <FeedbackBanner feedback={bannerFeedback} className="mb-4" />

        <form action={formAction} className="space-y-4">
          <div>
            <Label htmlFor="password">Kata Sandi Baru</Label>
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
            <Label htmlFor="confirmPassword">Konfirmasi Kata Sandi Baru</Label>
            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              autoComplete="new-password"
              required
              placeholder="Ulangi kata sandi baru"
              hasError={Boolean(state.fieldErrors?.confirmPassword)}
            />
            <FieldError message={state.fieldErrors?.confirmPassword?.[0]} />
          </div>

          <Button type="submit" disabled={pending} className="w-full">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            {pending ? "Menyimpan..." : "Simpan Kata Sandi Baru"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
