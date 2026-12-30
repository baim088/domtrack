import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, hasError, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex min-h-[44px] w-full border-2 border-[var(--border-ink)] bg-[var(--surface)] px-3 py-2 text-base sm:text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:bg-[var(--surface-subtle)] disabled:opacity-60",
          hasError && "border-[var(--expense-text)] focus-visible:outline-[var(--expense-text)]",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, hasError, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[88px] w-full border-2 border-[var(--border-ink)] bg-[var(--surface)] px-3 py-2 text-base sm:text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:bg-[var(--surface-subtle)] disabled:opacity-60",
          hasError && "border-[var(--expense-text)] focus-visible:outline-[var(--expense-text)]",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";

export interface NativeSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

const NativeSelect = React.forwardRef<HTMLSelectElement, NativeSelectProps>(
  ({ className, hasError, children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={cn(
          "flex min-h-[44px] w-full border-2 border-[var(--border-ink)] bg-[var(--surface)] px-3 py-2 text-base sm:text-sm font-medium text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:bg-[var(--surface-subtle)] disabled:opacity-60",
          hasError && "border-[var(--expense-text)] focus-visible:outline-[var(--expense-text)]",
          className
        )}
        {...props}
      >
        {children}
      </select>
    );
  }
);
NativeSelect.displayName = "NativeSelect";

const Label = React.forwardRef<HTMLLabelElement, React.LabelHTMLAttributes<HTMLLabelElement>>(
  ({ className, ...props }, ref) => (
    <label
      ref={ref}
      className={cn("block text-xs font-bold uppercase tracking-[0.06em] text-[var(--ink)] mb-1.5", className)}
      {...props}
    />
  )
);
Label.displayName = "Label";

function FieldError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-xs font-semibold text-[var(--expense-text)]">
      {message}
    </p>
  );
}

export { Input, Textarea, NativeSelect, Label, FieldError };
