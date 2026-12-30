"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FeedbackState {
  success?: string;
  error?: string;
}

interface FeedbackBannerProps {
  feedback: FeedbackState | null;
  onDismiss?: () => void;
  autoDismissMs?: number;
  className?: string;
}

export function FeedbackBanner({
  feedback,
  onDismiss,
  autoDismissMs = 4500,
  className,
}: FeedbackBannerProps) {
  const [dismissedRef, setDismissedRef] = React.useState<FeedbackState | null>(null);
  const [paused, setPaused] = React.useState(false);

  const isVisible =
    Boolean(feedback && (feedback.success || feedback.error)) && dismissedRef !== feedback;
  const isSuccess = Boolean(feedback?.success && !feedback?.error);

  const handleDismiss = React.useCallback(() => {
    setDismissedRef(feedback);
    onDismiss?.();
  }, [feedback, onDismiss]);

  React.useEffect(() => {
    if (!isVisible || !isSuccess || paused || autoDismissMs <= 0) return;
    const timer = window.setTimeout(() => {
      handleDismiss();
    }, autoDismissMs);
    return () => window.clearTimeout(timer);
  }, [isVisible, isSuccess, paused, autoDismissMs, handleDismiss, feedback]);

  if (!isVisible || !feedback) return null;

  const message = feedback.error ?? feedback.success;
  if (!message) return null;

  const isError = Boolean(feedback.error);

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className={cn(
        "flex items-start justify-between gap-3 border-2 border-[var(--border-ink)] px-3.5 py-3 text-sm font-semibold text-[var(--ink)] shadow-[2px_2px_0_var(--shadow-ink)]",
        isError ? "bg-[var(--danger-soft)]" : "bg-[var(--success-soft)]",
        className
      )}
    >
      <div className="flex min-w-0 items-start gap-2.5 pt-0.5">
        {isError ? (
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--expense-text)]"
            aria-hidden="true"
          />
        ) : (
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--income-text)]"
            aria-hidden="true"
          />
        )}
        <p className="min-w-0 leading-snug">{message}</p>
      </div>

      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Tutup notifikasi"
        title="Tutup"
        className="flex h-7 w-7 shrink-0 items-center justify-center border-2 border-transparent text-[var(--ink)] transition-[background-color,border-color] duration-150 hover:border-[var(--border-ink)] hover:bg-[var(--surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
