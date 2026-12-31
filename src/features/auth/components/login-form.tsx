"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { loginAction, type AuthActionState } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FeedbackBanner } from "@/components/ui/feedback-banner";
import { FieldError, Input, Label, PasswordInput } from "@/components/ui/input";

interface LoginFormProps {
  nextPath?: string;
  urlError?: string;
  urlMessage?: string;
}

const initialState: AuthActionState = {};

export function LoginForm({ nextPath = "/", urlError, urlMessage }: LoginFormProps) {
  const [state, formAction, pending] = React.useActionState(loginAction, initialState);

  const bannerFeedback = React.useMemo(() => {
    if (state.error || urlError) return { error: state.error ?? urlError };
    if (urlMessage) return { success: urlMessage };
    return null;
  }, [state.error, urlError, urlMessage]);

  return (
    <Card elevation="hero" className="shadow-[6px_6px_0_var(--shadow-ink)]">
      <CardHeader className="bg-[var(--primary)] px-5 py-4 sm:px-6 sm:py-5">
        <CardTitle className="text-2xl text-[var(--primary-ink)]">Masuk ke DomTrack</CardTitle>
        <CardDescription className="text-[var(--primary-ink)]/80">
          Yuk, lanjut pantau dan atur keuanganmu hari ini.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-5 sm:p-6">
        <FeedbackBanner feedback={bannerFeedback} className="mb-4" />

        <form action={formAction} className="space-y-4">
          <input type="hidden" name="next" value={nextPath} />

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
            <div className="mb-1 flex items-center justify-between gap-2">
              <Label htmlFor="password" className="mb-0">
                Kata Sandi
              </Label>
              <Link
                href="/forgot-password"
                className="inline-flex min-h-[44px] items-center px-1 text-xs font-bold text-[var(--info-text)] no-underline transition-colors duration-150 hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:min-h-[32px]"
              >
                Lupa kata sandi?
              </Link>
            </div>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="current-password"
              required
              placeholder="Masukkan kata sandi"
              hasError={Boolean(state.fieldErrors?.password)}
            />
            <FieldError message={state.fieldErrors?.password?.[0]} />
          </div>

          <Button type="submit" disabled={pending} className="w-full">
            {pending ? "Sebentar, lagi masuk..." : "Masuk"}
            {!pending ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
          </Button>
        </form>

        <p className="mt-5 border-t-2 border-[var(--border-ink)] pt-3 text-center text-sm text-[var(--ink-muted)]">
          Belum punya akun?{" "}
          <Link
            href="/register"
            className="inline-flex min-h-[44px] items-center px-1 font-bold text-[var(--ink)] no-underline transition-colors duration-150 hover:text-[var(--info-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] lg:min-h-[32px]"
          >
            Daftar sekarang
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
