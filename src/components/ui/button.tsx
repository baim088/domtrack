import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "font-display inline-flex items-center justify-center gap-2 whitespace-nowrap border-2 border-[var(--border-ink)] font-bold uppercase tracking-[0.05em] transition-[transform,box-shadow,background-color,border-color] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:opacity-50 disabled:hover:translate-x-0 disabled:hover:translate-y-0 select-none",
  {
    variants: {
      variant: {
        primary:
          "bg-[var(--primary)] text-[var(--primary-ink)] shadow-[4px_4px_0_var(--shadow-ink)] hover:bg-[var(--primary-hover)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_var(--shadow-ink)] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none",
        secondary:
          "bg-[var(--surface)] text-[var(--ink)] shadow-[3px_3px_0_var(--shadow-ink)] hover:bg-[var(--warning-soft)] hover:translate-x-[1.5px] hover:translate-y-[1.5px] hover:shadow-[1px_1px_0_var(--shadow-ink)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
        danger:
          "bg-[var(--danger)] text-[var(--danger-ink)] shadow-[4px_4px_0_var(--shadow-ink)] hover:bg-[var(--danger-hover)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_var(--shadow-ink)] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none",
        info:
          "bg-[var(--info)] text-[var(--info-ink)] shadow-[4px_4px_0_var(--shadow-ink)] hover:bg-[var(--info-hover)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_var(--shadow-ink)] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none",
        ghost:
          "border-transparent bg-transparent text-[var(--ink)] shadow-none hover:border-[var(--border-ink)] hover:bg-[var(--warning-soft)] hover:shadow-[2px_2px_0_var(--shadow-ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none",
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
