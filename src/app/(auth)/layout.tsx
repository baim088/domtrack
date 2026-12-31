import type { Metadata } from "next";
import Link from "next/link";
import { DomTrackLogo } from "@/components/brand/domtrack-logo";
import { ThemeToggleButton } from "@/components/theme/theme-provider";

export const metadata: Metadata = {
  title: "Autentikasi",
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--canvas)]">
      <header className="sticky top-0 z-[90] flex min-h-14 shrink-0 items-center justify-between border-b-2 border-[var(--border-ink)] bg-[var(--surface)] pb-1.5 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(0.375rem,env(safe-area-inset-top))] sm:px-6 lg:px-8">
        <Link
          href="/login"
          aria-label="DomTrack"
          className="flex min-h-[44px] items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
        >
          <DomTrackLogo size="sm" interactive />
        </Link>

        <ThemeToggleButton />
      </header>

      <main className="nb-auth-grid relative flex flex-1 items-center justify-center overflow-hidden pb-[calc(2.5rem+env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-8 sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-8 top-10 hidden sm:block lg:right-14 lg:top-14"
        >
          <div className="flex items-start gap-2.5">
            <span className="h-4 w-4 border-2 border-[var(--border-ink)] bg-[var(--primary)] shadow-[2px_2px_0_var(--shadow-ink)]" />
            <span className="h-6 w-6 border-2 border-[var(--border-ink)] bg-[var(--success)] shadow-[2px_2px_0_var(--shadow-ink)]" />
          </div>
          <div className="mt-2.5 flex justify-end">
            <span className="h-4 w-4 border-2 border-[var(--border-ink)] bg-[var(--danger)] shadow-[2px_2px_0_var(--shadow-ink)]" />
          </div>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 left-8 hidden sm:block lg:bottom-14 lg:left-14"
        >
          <div className="mb-2.5">
            <span className="inline-block h-4 w-4 border-2 border-[var(--border-ink)] bg-[var(--primary)] shadow-[2px_2px_0_var(--shadow-ink)]" />
          </div>
          <div className="flex items-end gap-2.5">
            <span className="h-6 w-6 border-2 border-[var(--border-ink)] bg-[var(--success)] shadow-[2px_2px_0_var(--shadow-ink)]" />
            <span className="h-4 w-4 border-2 border-[var(--border-ink)] bg-[var(--danger)] shadow-[2px_2px_0_var(--shadow-ink)]" />
          </div>
        </div>

        <div className="relative z-10 w-full max-w-[440px] nb-enter">{children}</div>
      </main>
    </div>
  );
}
