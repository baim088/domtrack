"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { loginAction, type AuthActionState } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError, Input, Label } from "@/components/ui/input";

interface LoginFormProps {
  nextPath?: string;
  urlError?: string;
  urlMessage?: string;
}

const initialState: AuthActionState = {};

export function LoginForm({ nextPath = "/", urlError, urlMessage }: LoginFormProps) {
  const [state, formAction, pending] = React.useActionState(loginAction, initialState);

  return (
    <Card elevation="hero">
      <CardHeader>
        <CardTitle className="text-2xl">Masuk ke DomTrack</CardTitle>
        <CardDescription>Yuk, lanjut pantau dan atur keuanganmu hari ini.</CardDescription>
      </CardHeader>
      <CardContent>
        {urlMessage ? (
          <div className="mb-4 border-2 border-black bg-[var(--success-soft)] p-3 text-sm font-medium text-black">
            {urlMessage}
          </div>
        ) : null}
        {urlError || state.error ? (
          <div
            role="alert"
            className="mb-4 border-2 border-black bg-[var(--danger-soft)] p-3 text-sm font-semibold text-black"
          >
            {state.error ?? urlError}
          </div>
        ) : null}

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
            <div className="mb-1.5 flex items-center justify-between">
              <Label htmlFor="password" className="mb-0">
                Kata Sandi
              </Label>
              <Link
                href="/forgot-password"
                className="text-xs font-bold underline underline-offset-4 hover:text-[var(--info-text)]"
              >
                Lupa kata sandi?
              </Link>
            </div>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              placeholder="Masukkan kata sandi"
              hasError={Boolean(state.fieldErrors?.password)}
            />
            <FieldError message={state.fieldErrors?.password?.[0]} />
          </div>

          <Button type="submit" disabled={pending} className="w-full">
            {pending ? "Sebentar, lagi masuk..." : "Masuk"}
            {!pending ? <ArrowRight className="h-4 w-4" /> : null}
          </Button>
        </form>

        <p className="mt-5 border-t-2 border-black pt-4 text-center text-sm text-[var(--ink-muted)]">
          Belum punya akun?{" "}
          <Link href="/register" className="font-bold text-black underline underline-offset-4">
            Daftar sekarang
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
