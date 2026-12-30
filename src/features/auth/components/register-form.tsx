"use client";

import * as React from "react";
import Link from "next/link";
import { UserPlus } from "lucide-react";
import { registerAction, type AuthActionState } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError, Input, Label } from "@/components/ui/input";

const initialState: AuthActionState = {};

export function RegisterForm() {
  const [state, formAction, pending] = React.useActionState(registerAction, initialState);

  return (
    <Card elevation="hero">
      <CardHeader>
        <CardTitle className="text-2xl">Buat Akun DomTrack</CardTitle>
        <CardDescription>
          Dompet Tunai dan kategori dasar langsung kami siapkan begitu akunmu jadi.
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
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              placeholder="Minimal 8 karakter"
              hasError={Boolean(state.fieldErrors?.password)}
            />
            <FieldError message={state.fieldErrors?.password?.[0]} />
          </div>

          <div>
            <Label htmlFor="confirmPassword">Konfirmasi Kata Sandi</Label>
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              placeholder="Ulangi kata sandi"
              hasError={Boolean(state.fieldErrors?.confirmPassword)}
            />
            <FieldError message={state.fieldErrors?.confirmPassword?.[0]} />
          </div>

          <Button type="submit" disabled={pending} className="w-full">
            <UserPlus className="h-4 w-4" />
            {pending ? "Lagi bikin akun..." : "Daftar"}
          </Button>
        </form>

        <p className="mt-5 border-t-2 border-black pt-4 text-center text-sm text-[var(--ink-muted)]">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-bold text-black underline underline-offset-4">
            Masuk di sini
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
