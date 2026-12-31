"use client";

import * as React from "react";
import { Calendar, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, hasError, disabled, ...props }, ref) => {
    const innerRef = React.useRef<HTMLInputElement | null>(null);

    const setRefs = React.useCallback(
      (node: HTMLInputElement | null) => {
        innerRef.current = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref]
    );

    const isPickerInput = type === "date" || type === "month";

    const openNativePicker = () => {
      const el = innerRef.current;
      if (!el || disabled) return;
      el.focus();
      if (typeof el.showPicker === "function") {
        try {
          el.showPicker();
        } catch {
          // Fallback: focusing the input still lets the user edit or open the picker
        }
      }
    };

    if (isPickerInput) {
      return (
        <div className={cn("relative w-full", className)}>
          <input
            ref={setRefs}
            type={type}
            disabled={disabled}
            suppressHydrationWarning
            className={cn(
              "block min-h-[44px] w-full border-2 border-[var(--border-ink)] bg-[var(--surface)] py-2 pl-3 pr-12 text-base leading-[24px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-[box-shadow,background-color] duration-150 ease-out hover:not-disabled:shadow-[2px_2px_0_var(--shadow-ink)] focus:shadow-[3px_3px_0_var(--shadow-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:bg-[var(--surface-subtle)] disabled:opacity-60 lg:pr-10 lg:text-sm",
              hasError && "border-[var(--expense-text)] focus-visible:outline-[var(--expense-text)]"
            )}
            {...props}
          />
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            suppressHydrationWarning
            aria-label={type === "month" ? "Pilih periode bulan" : "Pilih tanggal"}
            onClick={openNativePicker}
            className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--primary-soft)] disabled:pointer-events-none disabled:opacity-50 lg:right-1 lg:h-9 lg:w-9"
          >
            <Calendar className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      );
    }

    return (
      <input
        type={type}
        disabled={disabled}
        suppressHydrationWarning
        className={cn(
          "flex min-h-[44px] w-full border-2 border-[var(--border-ink)] bg-[var(--surface)] px-3 py-2 text-base lg:text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-[box-shadow,background-color] duration-150 ease-out hover:not-disabled:shadow-[2px_2px_0_var(--shadow-ink)] focus:shadow-[3px_3px_0_var(--shadow-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:bg-[var(--surface-subtle)] disabled:opacity-60",
          hasError && "border-[var(--expense-text)] focus-visible:outline-[var(--expense-text)]",
          className
        )}
        ref={setRefs}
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
        suppressHydrationWarning
        className={cn(
          "flex min-h-[88px] w-full border-2 border-[var(--border-ink)] bg-[var(--surface)] px-3 py-2 text-base lg:text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-[box-shadow,background-color] duration-150 ease-out hover:not-disabled:shadow-[2px_2px_0_var(--shadow-ink)] focus:shadow-[3px_3px_0_var(--shadow-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:bg-[var(--surface-subtle)] disabled:opacity-60",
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

const Label = React.forwardRef<HTMLLabelElement, React.LabelHTMLAttributes<HTMLLabelElement>>(
  ({ className, ...props }, ref) => (
    <label
      ref={ref}
      className={cn(
        "block text-xs font-bold uppercase tracking-[0.06em] text-[var(--ink)] mb-1.5",
        className
      )}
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

const PasswordInput = React.forwardRef<HTMLInputElement, Omit<InputProps, "type">>(
  ({ className, hasError, disabled, ...props }, ref) => {
    const [visible, setVisible] = React.useState(false);

    return (
      <div className={cn("relative w-full", className)}>
        <input
          ref={ref}
          type={visible ? "text" : "password"}
          disabled={disabled}
          suppressHydrationWarning
          className={cn(
            "flex min-h-[44px] w-full border-2 border-[var(--border-ink)] bg-[var(--surface)] py-2 pl-3 pr-12 text-base text-[var(--ink)] placeholder:text-[var(--ink-muted)] transition-[box-shadow,background-color] duration-150 ease-out hover:not-disabled:shadow-[2px_2px_0_var(--shadow-ink)] focus:shadow-[3px_3px_0_var(--shadow-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:bg-[var(--surface-subtle)] disabled:opacity-60 lg:pr-11 lg:text-sm",
            hasError && "border-[var(--expense-text)] focus-visible:outline-[var(--expense-text)]"
          )}
          {...props}
        />
        <button
          type="button"
          disabled={disabled}
          suppressHydrationWarning
          aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
          aria-pressed={visible}
          title={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
          onClick={() => setVisible((prev) => !prev)}
          className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-[var(--ink-muted)] transition-colors duration-150 hover:bg-[var(--primary-soft)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus-ring)] disabled:pointer-events-none disabled:opacity-50 lg:right-1 lg:h-9 lg:w-9"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
    );
  }
);
PasswordInput.displayName = "PasswordInput";

export { Input, PasswordInput, Textarea, Label, FieldError };
