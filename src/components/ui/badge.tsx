import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "font-mono inline-flex items-center gap-1 border-2 border-[var(--border-ink)] px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.06em]",
  {
    variants: {
      variant: {
        default: "bg-[var(--surface-subtle)] text-[var(--ink)]",
        primary: "bg-[var(--primary)] text-[var(--primary-ink)]",
        income: "bg-[var(--success-soft)] text-[var(--ink)]",
        expense: "bg-[var(--danger-soft)] text-[var(--ink)]",
        info: "bg-[var(--info-soft)] text-[var(--ink)]",
        warning: "bg-[var(--warning-soft)] text-[var(--ink)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
