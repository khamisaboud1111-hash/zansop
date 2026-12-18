'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronUp, type LucideIcon } from 'lucide-react'
import { t, type Language, type TranslationKey } from '@/i18n/translations'
import { cn } from '@/utils'

export type RoleNavItem = {
  href: string
  labelKey: TranslationKey
  icon: LucideIcon
}

type RoleMobileNavProps = {
  items: RoleNavItem[]
  lang: Language
  label: string
  tone?: 'light' | 'dark'
}

function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export default function RoleMobileNav({
  items,
  lang,
  label,
  tone = 'light',
}: RoleMobileNavProps) {
  const pathname = usePathname()
  const [isMoreOpen, setIsMoreOpen] = useState(false)
  const primaryItems = items.slice(0, 4)
  const moreItems = items.slice(4)
  const hasActiveMoreItem = moreItems.some((item) => isActivePath(pathname, item.href))
  const dark = tone === 'dark'

  useEffect(() => {
    setIsMoreOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!isMoreOpen) return

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsMoreOpen(false)
    }

    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [isMoreOpen])

  return (
    <nav
      aria-label={label}
      className={cn(
        'fixed inset-x-0 bottom-0 z-50 border-t backdrop-blur-xl safe-bottom sm:hidden',
        dark
          ? 'border-neutral-800 bg-neutral-950/95 shadow-[0_-8px_24px_rgba(0,0,0,0.24)]'
          : 'border-border/80 bg-card/95 shadow-[0_-8px_24px_rgba(15,23,42,0.08)]'
      )}
    >
      <div className="grid h-16 grid-cols-5 gap-1 px-2">
        {primaryItems.map(({ href, labelKey, icon: Icon }) => {
          const active = isActivePath(pathname, href)
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-medium leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                active
                  ? dark
                    ? 'bg-white/10 text-brand-300'
                    : 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-200'
                  : dark
                    ? 'text-neutral-400 hover:bg-white/5 hover:text-white'
                    : 'text-ink-500 hover:bg-muted hover:text-ink-900 dark:text-ink-400 dark:hover:text-white'
              )}
            >
              <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
              <span className="max-w-full truncate">{t(labelKey, lang)}</span>
            </Link>
          )
        })}

        {moreItems.length > 0 && (
          <button
            type="button"
            aria-label={t('navMore', lang)}
            aria-expanded={isMoreOpen}
            aria-current={hasActiveMoreItem ? 'page' : undefined}
            aria-controls="role-mobile-more-menu"
            onClick={() => setIsMoreOpen((open) => !open)}
            className={cn(
              'flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-medium leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
              isMoreOpen || hasActiveMoreItem
                ? dark
                  ? 'bg-white/10 text-brand-300'
                  : 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-200'
                : dark
                  ? 'text-neutral-400 hover:bg-white/5 hover:text-white'
                  : 'text-ink-500 hover:bg-muted hover:text-ink-900 dark:text-ink-400 dark:hover:text-white'
            )}
          >
            <ChevronUp aria-hidden="true" className="h-5 w-5 shrink-0" />
            <span className="max-w-full truncate">{t('navMore', lang)}</span>
          </button>
        )}
      </div>

      {isMoreOpen && moreItems.length > 0 && (
        <>
          <button
            type="button"
            aria-label={t('cancel', lang)}
            tabIndex={-1}
            onClick={() => setIsMoreOpen(false)}
            className="fixed inset-0 z-40 cursor-default bg-black/10"
          />
          <div
            id="role-mobile-more-menu"
            className={cn(
              'absolute bottom-full left-3 right-3 z-50 mb-2 max-h-[60vh] overflow-y-auto rounded-2xl border p-2 shadow-2xl',
              dark
                ? 'border-neutral-700 bg-neutral-900 text-white'
                : 'border-border bg-card text-ink-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white'
            )}
          >
            {moreItems.map(({ href, labelKey, icon: Icon }) => {
              const active = isActivePath(pathname, href)
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setIsMoreOpen(false)}
                  className={cn(
                    'flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                    active
                      ? dark
                        ? 'bg-white/10 text-brand-300'
                        : 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-200'
                      : dark
                        ? 'text-neutral-300 hover:bg-white/5 hover:text-white'
                        : 'text-ink-600 hover:bg-muted hover:text-ink-900 dark:text-ink-300 dark:hover:text-white'
                  )}
                >
                  <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span>{t(labelKey, lang)}</span>
                </Link>
              )
            })}
          </div>
        </>
      )}
    </nav>
  )
}
