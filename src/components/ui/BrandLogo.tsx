"use client"

import Link from "next/link"
import { cn } from "@/utils"

interface BrandLogoProps {
  /** "mark" = DJ lettermark only, "wordmark" = DJ + Duka Janja, "full" = both stacked */
  variant?: "mark" | "wordmark" | "full"
  /** Link target; when omitted renders a plain span */
  href?: string
  size?: "sm" | "md" | "lg"
  className?: string
}

const SIZE_MAP: Record<string, { mark: string; text: string; tagline: string }> = {
  sm: { mark: "h-7 w-7 text-xs", text: "text-base", tagline: "text-[9px]" },
  md: { mark: "h-9 w-9 text-sm", text: "text-lg", tagline: "text-[10px]" },
  lg: { mark: "h-11 w-11 text-base", text: "text-xl", tagline: "text-[11px]" },
}

export function BrandLogo({
  variant = "wordmark",
  href,
  size = "md",
  className,
}: BrandLogoProps) {
  const s = SIZE_MAP[size]
  const brandName = "Duka Janja"
  const tagline = "Soko Kuu la Zanzibar"

  return (
    <span
      className={cn(
        "flex items-center gap-2.5 group",
        variant === "full" ? "flex-col items-start gap-1" : "flex items-center gap-2.5",
        className
      )}
      aria-label={brandName}
    >
      {href ? (
        <Link href={href} className="inherit">
          {/* Transparent DJ lettermark — no box, soft glow */}
          <span
            className={cn(
              "flex items-center justify-center font-display font-black tracking-tight",
              s.mark,
              "text-brand-300 group-hover:text-brand-200 transition-colors drop-shadow-[0_0_12px_rgba(20,184,166,0.35)]"
            )}
          >
            DJ
          </span>

          {variant !== "mark" && (
            <>
              <span className={cn("font-display font-black tracking-tight text-white", s.text)}>
                {brandName}
              </span>
              {variant === "full" && (
                <span className={cn("font-display text-ink-400 dark:text-ink-500 tracking-wider", s.tagline)}>
                  {tagline}
                </span>
              )}
            </>
          )}
        </Link>
      ) : (
        <>
          {/* Transparent DJ lettermark — no box, soft glow */}
          <span
            className={cn(
              "flex items-center justify-center font-display font-black tracking-tight",
              s.mark,
              "text-brand-300 group-hover:text-brand-200 transition-colors drop-shadow-[0_0_12px_rgba(20,184,166,0.35)]"
            )}
          >
            DJ
          </span>

          {variant !== "mark" && (
            <>
              <span className={cn("font-display font-black tracking-tight text-white", s.text)}>
                {brandName}
              </span>
              {variant === "full" && (
                <span className={cn("font-display text-ink-400 dark:text-ink-500 tracking-wider", s.tagline)}>
                  {tagline}
                </span>
              )}
            </>
          )}
        </>
      )}
    </span>
  )
}
