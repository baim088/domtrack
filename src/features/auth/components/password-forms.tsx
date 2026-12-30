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
    <Card className="border-[3px]">
      <CardHeader>
        <CardTitle className="text-2xl">Atur Ulang Password</CardTitle>
        <CardDescription>
          Masukkan email terdaftar untuk menerima tautan pemulihan password.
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
            {pending ? "Mengirim tautan..." : "Kirim Tautan Pemulihan"}
          </Button>
        </form>

        <p className="mt-5 border-t-2 border-black pt-4 text-center text-sm text-[var(--ink-muted)]">
          Ingat password kamu?{" "}
          <Link href="/login" className="font-bold text-black underline underline-offset-4">
            Kembali ke halaman masuk
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export function ResetPasswordForm() {
  const [state, formAction, pending] = React.useActionState(resetPasswordAction, initialState);

  return (
    <Card className="border-[3px]">
      <CardHeader>
        <CardTitle className="text-2xl">Password Baru</CardTitle>
        <CardDescription>Masukkan password baru minimal 8 karakter.</CardDescription>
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
            <Label htmlFor="password">Password Baru</Label>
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
            <Label htmlFor="confirmPassword">Konfirmasi Password Baru</Label>
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              required
              placeholder="Ulangi password baru"
              hasError={Boolean(state.fieldErrors?.confirmPassword)}
            />
            <FieldError message={state.fieldErrors?.confirmPassword?.[0]} />
          </div>

          <Button type="submit" disabled={pending} className="w-full">
            <KeyRound className="h-4 w-4" />
            {pending ? "Menyimpan password..." : "Simpan Password Baru"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
