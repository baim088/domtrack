import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "font-display inline-flex items-center justify-center gap-2 whitespace-nowrap border-2 border-[var(--border-ink)] font-bold uppercase tracking-[0.05em] transition-[transform,box-shadow,background-color] duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:opacity-50 select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-[var(--primary)] text-[var(--primary-ink)] shadow-[4px_4px_0_var(--shadow-ink)] hover:bg-[var(--primary-hover)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_var(--shadow-ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--shadow-ink)]",
        secondary:
          "bg-[var(--surface)] text-[var(--ink)] shadow-[2px_2px_0_var(--shadow-ink)] hover:bg-[var(--surface-subtle)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_var(--shadow-ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0_var(--shadow-ink)]",
        danger:
          "bg-[var(--danger)] text-[var(--danger-ink)] shadow-[4px_4px_0_var(--shadow-ink)] hover:bg-[var(--danger-hover)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_var(--shadow-ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--shadow-ink)]",
        info:
          "bg-[var(--info)] text-[var(--info-ink)] shadow-[4px_4px_0_var(--shadow-ink)] hover:bg-[var(--info-hover)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_var(--shadow-ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--shadow-ink)]",
        ghost:
          "border-transparent bg-transparent text-[var(--ink)] shadow-none hover:border-[var(--border-ink)] hover:bg-[var(--surface-subtle)]",
      },
      size: {
        sm: "min-h-[44px] sm:min-h-[38px] px-3 text-xs",
        md: "min-h-[44px] px-4 text-xs sm:text-sm",
        lg: "min-h-[48px] px-6 text-sm",
        icon: "h-11 w-11 sm:h-10 sm:w-10 p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        suppressHydrationWarning
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
