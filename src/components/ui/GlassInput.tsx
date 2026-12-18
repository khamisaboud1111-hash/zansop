"use client"

import { forwardRef } from "react"
import { cn } from "@/utils"

interface GlassInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
}

export const GlassInput = forwardRef<HTMLInputElement, GlassInputProps>(
  ({ label, error, hint, leftIcon, rightIcon, className, ...props }, ref) => {
    const baseInput =
      "w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 pl-10 pr-10 text-sm text-white placeholder:text-white/40 transition-colors duration-200 focus:border-brand-400/70 focus:bg-white/15 focus:outline-none focus:ring-2 focus:ring-brand-400/30 disabled:cursor-not-allowed disabled:opacity-60"

    return (
      <div className="w-full">
        {label && (
          <label className="text-xs font-semibold text-white/80 mb-1.5 block">
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand-300/70">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            className={cn(
              baseInput,
              leftIcon && "pl-10",
              rightIcon && "pr-10",
              error && "border-rose-300/70",
              className
            )}
            {...props}
          />
          {rightIcon && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2">
              {rightIcon}
            </span>
          )}
        </div>
        {error && <p className="mt-1 text-xs text-rose-200" role="alert">{error}</p>}
        {hint && !error && (
          <p className="mt-1 text-xs text-white/50">{hint}</p>
        )}
      </div>
    )
  }
)
GlassInput.displayName = "GlassInput"

interface GlassTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
  hint?: string
}

export const GlassTextarea = forwardRef<HTMLTextAreaElement, GlassTextareaProps>(
  ({ label, error, hint, className, ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label className="text-xs font-semibold text-white/80 mb-1.5 block">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          className={cn(
            "w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-white/40 transition-colors duration-200 focus:border-brand-400/70 focus:bg-white/15 focus:outline-none focus:ring-2 focus:ring-brand-400/30 resize-none",
            error && "border-rose-300/70",
            className
          )}
          {...props}
        />
        {error && <p className="mt-1 text-xs text-rose-200" role="alert">{error}</p>}
        {hint && !error && <p className="mt-1 text-xs text-white/50">{hint}</p>}
      </div>
    )
  }
)
GlassTextarea.displayName = "GlassTextarea"

interface GlassSelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
}

export const GlassSelect = forwardRef<HTMLSelectElement, GlassSelectProps>(
  ({ label, error, className, children, ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label className="text-xs font-semibold text-white/80 mb-1.5 block">
            {label}
          </label>
        )}
        <select
          ref={ref}
          className={cn(
            "w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white transition-colors duration-200 focus:border-brand-400/70 focus:bg-white/15 focus:outline-none focus:ring-2 focus:ring-brand-400/30",
            error && "border-rose-300/70",
            className
          )}
          {...props}
        >
          {children}
        </select>
        {error && <p className="mt-1 text-xs text-rose-200" role="alert">{error}</p>}
      </div>
    )
  }
)
GlassSelect.displayName = "GlassSelect"
