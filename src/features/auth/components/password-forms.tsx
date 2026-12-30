"use client";

import * as React from "react";
import Link from "next/link";
import { Mail, KeyRound } from "lucide-react";
import {
  forgotPasswordAction,
  resetPasswordAction,
  type AuthActionState,
} from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError, Input, Label } from "@/components/ui/input";

const initialState: AuthActionState = {};

export function ForgotPasswordForm() {
  const [state, formAction, pending] = React.useActionState(forgotPasswordAction, initialState);

  return (
    <Card elevation="hero">
      <CardHeader>
        <CardTitle className="text-2xl">Atur Ulang Kata Sandi</CardTitle>
        <CardDescription>
          Masukkan email terdaftar, nanti kami kirimkan tautan buat atur ulang kata sandimu.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {state.success ? (
          <div className="mb-4 border-2 border-black bg-[var(--success-soft)] p-3 text-sm font-medium text-black">
            {state.success}
          </div>
        ) : null}
        {state.error ? (
          <div
            role="alert"
            className="mb-4 border-2 border-black bg-[var(--danger-soft)] p-3 text-sm font-semibold text-black"
          >
            {state.error}
          </div>
        ) : null}

        <form action={formAction} className="space-y-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              placeholder="nama@email.com"
              hasError={Boolean(state.fieldErrors?.email)}
            />
            <FieldError message={state.fieldErrors?.email?.[0]} />
          </div>

          <Button type="submit" disabled={pending} className="w-full">
            <Mail className="h-4 w-4" />
            {pending ? "Mengirim..." : "Kirim Tautan"}
          </Button>
        </form>

        <p className="mt-5 border-t-2 border-black pt-4 text-center text-sm text-[var(--ink-muted)]">
          Sudah ingat kata sandimu?{" "}
          <Link href="/login" className="font-bold text-black underline underline-offset-4">
            Kembali masuk
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export function ResetPasswordForm() {
  const [state, formAction, pending] = React.useActionState(resetPasswordAction, initialState);

  return (
    <Card elevation="hero">
      <CardHeader>
        <CardTitle className="text-2xl">Kata Sandi Baru</CardTitle>
        <CardDescription>Buat kata sandi baru minimal 8 karakter, ya.</CardDescription>
      </CardHeader>
      <CardContent>
        {state.error ? (
          <div
            role="alert"
            className="mb-4 border-2 border-black bg-[var(--danger-soft)] p-3 text-sm font-semibold text-black"
          >
            {state.error}
          </div>
        ) : null}

        <form action={formAction} className="space-y-4">
          <div>
            <Label htmlFor="password">Kata Sandi Baru</Label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              placeholder="Minimal 8 karakter"
              hasError={Boolean(state.fieldErrors?.password)}
            />
            <FieldError message={state.fieldErrors?.password?.[0]} />
          </div>

          <div>
            <Label htmlFor="confirmPassword">Konfirmasi Kata Sandi Baru</Label>
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              required
              placeholder="Ulangi kata sandi baru"
              hasError={Boolean(state.fieldErrors?.confirmPassword)}
            />
            <FieldError message={state.fieldErrors?.confirmPassword?.[0]} />
          </div>

          <Button type="submit" disabled={pending} className="w-full">
            <KeyRound className="h-4 w-4" />
            {pending ? "Menyimpan..." : "Simpan Kata Sandi Baru"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
