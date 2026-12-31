"use client";

import * as React from "react";
import Link from "next/link";
import { Calendar, Coins, Mail, Save, Settings, ShieldCheck } from "lucide-react";
import type { ActionResult } from "@/features/accounts/actions";
import { updateProfileAction } from "@/features/profile/actions";
import { formatNumberID } from "@/lib/format";
import { useDateFormat } from "@/components/preferences/date-format-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError, Input, Label } from "@/components/ui/input";
import { FeedbackBanner } from "@/components/ui/feedback-banner";

interface ProfileManagerProps {
  fullName: string;
  email: string;
  currency: string;
  createdAt: string;
  gamificationBadge?: {
    totalPoints: number;
    level: number;
    levelTitle: string;
  } | null;
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function ProfileManager({
  fullName,
  email,
  currency,
  createdAt,
  gamificationBadge = null,
}: ProfileManagerProps) {
  const { formatDate } = useDateFormat();
  const [nameInput, setNameInput] = React.useState(fullName);
  const [feedback, setFeedback] = React.useState<ActionResult | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const initials = getInitials(nameInput || fullName);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const res = await updateProfileAction(formData);
      setFeedback(res);
    });
  };

  return (
    <div className="space-y-6 nb-enter">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Profil Akun
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Profil Pengguna</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Atur nama dan informasi dasar akun DomTrack kamu di sini.
          </p>
        </div>

        <Button asChild variant="secondary">
          <Link href="/settings">
            <Settings className="h-4 w-4" aria-hidden="true" />
            Buka Pengaturan
          </Link>
        </Button>
      </div>

      <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card elevation="hero" className="bg-[var(--surface)] lg:col-span-5">
          <CardContent className="space-y-4 p-4 sm:space-y-5 sm:p-6">
            <div className="flex items-center gap-4">
              <div
                aria-hidden="true"
                className="nb-avatar-circle font-display flex h-16 w-16 shrink-0 items-center justify-center border-2 border-[var(--border-ink)] bg-[var(--primary)] text-xl font-bold uppercase tracking-wider text-[var(--primary-ink)] shadow-[3px_3px_0_var(--shadow-ink)]"
              >
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-lg font-bold text-[var(--ink)]">{fullName}</p>
                <p className="truncate font-mono text-xs text-[var(--ink-muted)]">{email}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge variant="income">Akun Aktif</Badge>
                  <Badge variant="default">{currency}</Badge>
                  {gamificationBadge ? (
                    <span className="font-display inline-flex items-center gap-1 border-2 border-[var(--border-ink)] bg-[var(--reward)] px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.05em] text-[var(--reward-ink)] shadow-[2px_2px_0_var(--shadow-ink)]">
                      <Coins className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {formatNumberID(gamificationBadge.totalPoints)} Poin &middot; Lv{" "}
                      {gamificationBadge.level}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 border-t-2 border-[var(--border-ink)] pt-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-muted)]">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Email Terdaftar
                </span>
                <span className="truncate font-mono font-bold text-[var(--ink)]">{email}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-muted)]">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  Bergabung Sejak
                </span>
                <span className="font-mono font-bold text-[var(--ink)]">
                  {formatDate(createdAt.slice(0, 10))}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-muted)]">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Privasi Data
                </span>
                <span className="font-mono font-bold text-[var(--income-text)]">Terlindungi</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Informasi Akun</CardTitle>
            <CardDescription>
              Perubahan nama lengkap akan langsung memperbarui inisial avatar profil kamu.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="profile-name">Nama Lengkap</Label>
                <Input
                  id="profile-name"
                  name="full_name"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Masukkan nama lengkap kamu"
                  hasError={Boolean(feedback?.fieldErrors?.full_name)}
                />
                <FieldError message={feedback?.fieldErrors?.full_name?.[0]} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="profile-email">Alamat Email</Label>
                  <Input id="profile-email" type="email" value={email} disabled readOnly />
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    Email ini dipakai untuk masuk ke akun DomTrack kamu.
                  </p>
                </div>

                <div>
                  <Label htmlFor="profile-currency">Mata Uang Utama</Label>
                  <Input
                    id="profile-currency"
                    type="text"
                    value={`${currency} (Rupiah Indonesia)`}
                    disabled
                    readOnly
                  />
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    Semua jumlah uang ditampilkan dalam format Rupiah.
                  </p>
                </div>
              </div>

              <div className="flex justify-end border-t-2 border-[var(--border-ink)] pt-4">
                <Button type="submit" disabled={isPending}>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  {isPending ? "Menyimpan..." : "Simpan Perubahan"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
