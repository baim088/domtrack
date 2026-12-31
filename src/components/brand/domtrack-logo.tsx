import * as React from "react";
import { cn } from "@/lib/utils";

interface DomTrackMarkProps {
  className?: string;
}

export function DomTrackMark({ className }: DomTrackMarkProps) {
  const dPath = "M 8 18 H 54 L 68 32 V 62 L 54 76 H 8 Z";
  const dHole = "M 27 38 H 45 L 50 43 V 51 L 45 56 H 27 Z";
  const tPath = "M 62 18 H 107 L 113 24 V 39 H 97 V 76 H 73 V 39 H 62 Z";

  return (
    <svg
      viewBox="0 0 144 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("shrink-0 overflow-visible", className)}
    >
      <g transform="translate(14 0) skewX(-11)">
        <g transform="translate(5 9)">
          <path d={dPath} fill="#111111" stroke="#111111" strokeWidth="11" strokeLinejoin="round" />
          <path d={tPath} fill="#111111" stroke="#111111" strokeWidth="11" strokeLinejoin="round" />
        </g>
        <g transform="translate(2.5 4.5)">
          <path d={dPath} fill="#111111" stroke="#111111" strokeWidth="11" strokeLinejoin="round" />
          <path d={tPath} fill="#111111" stroke="#111111" strokeWidth="11" strokeLinejoin="round" />
        </g>

        <g className="transition-transform duration-150 ease-out group-hover:-translate-x-[2px] group-hover:-translate-y-[2px] group-active:translate-x-[1.5px] group-active:translate-y-[1.5px]">
          <path d={dPath} fill="#C1E8FF" stroke="#111111" strokeWidth="7" strokeLinejoin="round" />
          <path d={dHole} fill="#111111" />
          <path d={tPath} fill="#FFFFFF" stroke="#111111" strokeWidth="7" strokeLinejoin="round" />
        </g>
      </g>

      <g className="origin-[121px_22px] transition-transform duration-200 ease-out group-hover:translate-x-[3px] group-hover:-translate-y-[3px] group-hover:scale-110 group-active:scale-95">
        <path d="M 121 16 L 127 5" stroke="#EC976D" strokeWidth="6" strokeLinecap="round" />
        <path d="M 128 22 L 139 15" stroke="#EC976D" strokeWidth="6" strokeLinecap="round" />
      </g>
    </svg>
  );
}

interface DomTrackLogoProps {
  size?: "sm" | "md" | "lg";
  subtitle?: string;
  interactive?: boolean;
  hideWordmarkOnMobile?: boolean;
  className?: string;
}

const SIZE_STYLES = {
  sm: {
    mark: "h-7 w-[42px]",
    wordmark: "text-lg",
    subtitle: "text-[9px]",
    gap: "gap-2",
  },
  md: {
    mark: "h-8 w-[48px]",
    wordmark: "text-xl",
    subtitle: "text-[10px]",
    gap: "gap-2.5",
  },
  lg: {
    mark: "h-11 w-[66px]",
    wordmark: "text-2xl sm:text-3xl",
    subtitle: "text-[11px]",
    gap: "gap-3",
  },
} as const;

export function DomTrackLogo({
  size = "md",
  subtitle,
  interactive = false,
  hideWordmarkOnMobile = false,
  className,
}: DomTrackLogoProps) {
  const s = SIZE_STYLES[size];
  return (
    <span
      className={cn(
        "group inline-flex items-center",
        s.gap,
        interactive &&
          "border-2 border-transparent py-1 transition-[transform,box-shadow,background-color,border-color] duration-150 ease-out hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-[var(--border-ink)] hover:bg-[var(--primary-soft)] hover:shadow-[3px_3px_0_var(--shadow-ink)] active:translate-x-0 active:translate-y-0 active:shadow-none",
        interactive && (hideWordmarkOnMobile ? "px-1.5 sm:px-2" : "px-2"),
        className
      )}
    >
      <DomTrackMark className={s.mark} />
      <span
        className={cn("flex-col leading-none", hideWordmarkOnMobile ? "hidden sm:flex" : "flex")}
      >
        <span
          className={cn(
            "font-display relative font-bold tracking-[-0.03em] text-[var(--ink)]",
            interactive &&
              "after:absolute after:-bottom-0.5 after:left-0 after:h-[3px] after:w-full after:origin-left after:scale-x-0 after:bg-[var(--primary)] after:transition-transform after:duration-200 after:ease-out group-hover:after:scale-x-100",
            s.wordmark
          )}
        >
          DomTrack
        </span>
        {subtitle ? (
          <span
            className={cn(
              "mt-1 font-mono font-bold uppercase tracking-[0.08em] text-[var(--ink-muted)]",
              s.subtitle
            )}
          >
            {subtitle}
          </span>
        ) : null}
      </span>
    </span>
  );
}
