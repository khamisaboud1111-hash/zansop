'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { Moon, Sun } from 'lucide-react'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import { useThemeStore } from '@/store'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { theme, hasHydrated, setTheme } = useThemeStore()

  // Force dark mode when arriving at auth pages
  const prevRef = useRef(theme)
  useEffect(() => {
    if (!hasHydrated) return
    prevRef.current = theme
    setTheme('dark')
    return () => { setTheme(prevRef.current) }
  }, [hasHydrated, setTheme])

  return (
    <div className="min-h-screen bg-gradient-to-br from-ink-950 via-ink-900 to-ink-950 flex flex-col">
      {/* ── Header ── */}
      <header className="relative z-10 p-4 sm:p-6 border-b border-white/5 dark:border-white/5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            {/* Transparent DJ lettermark — matches onboarding shell */}
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 font-display text-sm font-bold text-white group-hover:bg-orange-600 transition-colors drop-shadow-[0_0_12px_rgba(255,106,0,0.4)]">
              DJ
            </span>
            <span className="font-display font-black tracking-tight text-ink-900 dark:text-white text-xl">
              Duka <span className="text-yellow-400">Janja</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="w-10 h-10 rounded-xl flex items-center justify-center text-ink-400 dark:text-ink-400 hover:bg-white/10 dark:hover:bg-ink-800 hover:text-white transition-colors"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <LanguageSwitcher variant="icon" />
          </div>
        </div>
      </header>

      {/* ── Centered content ── */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        {children}
      </main>

      {/* ── Footer ── */}
      <footer className="relative z-10 p-4 sm:p-6 border-t border-white/5 dark:border-white/5 bg-white/5 dark:bg-white/5">
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-xs text-ink-400 dark:text-ink-500 font-sans">
            © {new Date().getFullYear()} Duka Janja · Wholesale Marketplace · Zanzibar, Tanzania
          </p>
        </div>
      </footer>
    </div>
  )
}
