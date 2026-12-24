'use client'

import Link from 'next/link'
import { motion, MotionConfig } from 'framer-motion'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import { Search, ShoppingBag, Store, Truck, Package, Sparkles, Heart, Crown } from 'lucide-react'
import { cn } from '@/utils'

const YELLOW = '#FFBE00'
const ORANGE = '#FF6A00'

const CATEGORIES = [
  { id: 'electronics', label: 'Electronics', icon: Search, color: 'bg-blue-100 text-blue-600' },
  { id: 'fashion', label: 'Fashion', icon: ShoppingBag, color: 'bg-pink-100 text-pink-600' },
  { id: 'home', label: 'Home & Living', icon: Package, color: 'bg-indigo-100 text-indigo-600' },
  { id: 'beauty', label: 'Beauty', icon: Sparkles, color: 'bg-purple-100 text-purple-600' },
  { id: 'grocery', label: 'Groceries', icon: Heart, color: 'bg-green-100 text-green-600' },
  { id: 'vehicles', label: 'Vehicles & Parts', icon: Truck, color: 'bg-orange-100 text-orange-600' },
]

function Headline() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.25, 0.1, 0.25, 1], delay: 0.1 }}
      className="text-center space-y-3"
    >
      <span className="inline-flex items-center gap-2 rounded-full border border-yellow-100 bg-yellow-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-yellow-700">
        <span className="h-1.5 w-1.5 rounded-full bg-yellow-400 shadow-[0_0_8px_2px_rgba(255,190,0,0.5)]" />
        Wholesale Marketplace
      </span>

      <h1
        className={cn(
          'font-display font-black text-ink-900 tracking-tight',
          'mt-4 text-3xl leading-[1.08] xl:text-5xl',
        )}
      >
        Source Quality Products{' '}
        <span className={`text-[#FF6A00]`}>Direct from Zanzibar Makers</span>
      </h1>

      <p className="mt-3 text-ink-500 text-base sm:text-lg tracking-wide max-w-md mx-auto">
        Wholesale prices for retailers, resellers &amp; bulk buyers across Tanzania.
      </p>
    </motion.div>
  )
}

function SearchBar() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1], delay: 0.35 }}
      className="max-w-2xl mx-auto"
    >
      <div className="relative flex items-center rounded-2xl border-2 border-ink-200 dark:border-ink-700 bg-white dark:bg-ink-800 shadow-xl focus-within:border-[#FF6A00] focus-within:ring-2 focus-within:ring-[#FFBE00]/20 transition-all">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-400">
          <Search className="w-5 h-5" />
        </div>
        <input
          type="text"
          placeholder="Search products, suppliers, brands…"
          className="w-full px-12 py-3.5 text-sm text-ink-900 dark:text-white placeholder:text-ink-400 dark:placeholder:text-ink-500 focus:outline-none bg-transparent"
        />
        <button className="absolute right-3 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-xl bg-[#FF6A00] text-white text-xs font-bold hover:bg-[#e85a00] transition-colors flex items-center gap-1">
          <Search className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Search</span>
        </button>
      </div>
      <p className="mt-2 text-xs text-ink-400 text-center">
        Over 10,000 verified suppliers · Free shipping on bulk orders
      </p>
    </motion.div>
  )
}

function PromoBanner() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1], delay: 0.5 }}
      className="relative overflow-hidden rounded-2xl border border-yellow-100 bg-gradient-to-r from-yellow-50 to-white px-6 py-4 dark:border-yellow-200/50 dark:from-yellow-900/10 dark:to-white/5"
    >
      <div className="absolute -inset-px bg-gradient-to-r from-yellow-400 to-orange-500 rounded-2xl blur opacity-20" />
      <div className="relative flex flex-col md:flex-row md:items-center gap-4">
        <div className="flex items-center gap-3">
          <Crown className="w-6 h-6 text-yellow-400" />
          <span className="font-bold text-ink-900 dark:text-white text-sm">Supplier Direct</span>
        </div>
        <div className="h-px w-12 bg-yellow-200 dark:bg-yellow-800 mx-2 md:mx-0 md:my-2 md:w-full" />
        <div className="flex-1">
          <p className="text-xs font-bold text-yellow-700 dark:text-yellow-300 uppercase tracking-wider">
            Factory prices, no middlemen
          </p>
          <p className="text-sm text-ink-600 dark:text-ink-300">
            Buy in bulk straight from Zanzibar manufacturers &amp; wholesalers.
          </p>
        </div>
        <Link href="/onboarding?mode=signup&type=seller" className="whitespace-nowrap px-4 py-2 rounded-xl bg-yellow-400 text-ink-900 font-bold text-xs hover:bg-yellow-300 transition-colors">
          Become a Supplier
        </Link>
      </div>
    </motion.div>
  )
}

function CategoryGrid() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1], delay: 0.6 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-ink-900 dark:text-white text-lg tracking-tight">
          Shop by Category
        </h2>
        <Link href="/search" className="text-xs font-bold text-[#FF6A00] hover:underline">
          View all categories →
        </Link>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon
          return (
            <Link
              key={cat.id}
              href={`/category/${cat.id}`}
              className="flex flex-col items-center gap-2 p-3 rounded-xl border border-ink-100 dark:border-ink-800 bg-white dark:bg-ink-800 hover:border-[#FF6A00] hover:shadow-lg hover:-translate-y-1 transition-all"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${cat.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-ink-700 dark:text-ink-200 text-center leading-tight">
                {cat.label}
              </span>
            </Link>
          )
        })}
      </div>
    </motion.div>
  )
}

export default function OnboardingShell({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-screen flex-col overflow-hidden bg-white dark:bg-ink-950 text-ink-900 dark:text-white">
        {/* ── Header ───────────────────────────────────────────────────── */}
        <header className="relative z-10 flex items-center justify-between px-5 py-4 sm:px-8 bg-white dark:bg-ink-950 border-b border-ink-100 dark:border-ink-800">
          <Link
            href="/"
            className="flex items-center gap-2.5 sm:gap-3 group"
            aria-label="Duka Janja home"
          >
            <motion.span
              initial={{ opacity: 0, scale: 0.8, y: 4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.25, 0.1, 0.25, 1] }}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF6A00] font-display text-sm font-bold text-white group-hover:bg-[#e85a00] transition-colors shadow-lg shadow-yellow-500/30"
            >
              DJ
            </motion.span>
            <span className="hidden sm:inline font-display text-lg font-black tracking-tight text-ink-900 dark:text-white">
              Duka <span className="text-[#FFBE00]">Janja</span>
            </span>
          </Link>
          <div className="flex items-center gap-2 rounded-xl border border-ink-200 dark:border-ink-700 bg-white dark:bg-ink-800 px-1">
            <LanguageSwitcher variant="icon" />
          </div>
        </header>

        {/* ── Hero: Search + Headline + Promo ─────────────────────────── */}
        <main className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 items-start gap-6 px-5 py-8 sm:py-12 lg:grid-cols-[1fr_360px] lg:gap-8 lg:px-8">
          {/* Left: Hero content */}
          <div className="flex flex-col gap-5 lg:py-4">
            <Headline />
            <SearchBar />
            <PromoBanner />
            <CategoryGrid />
          </div>

          {/* Right: Glass card column */}
          <div className="flex justify-center lg:py-4">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1], delay: 0.35 }}
              className="relative z-10 w-full max-w-md"
            >
              <div className="absolute inset-0 -z-10 rounded-[3rem] bg-yellow-400/10 blur-[60px] pointer-events-none" />
              {children}
            </motion.div>
          </div>
        </main>

        {/* ── Footer ───────────────────────────────────────────────────── */}
        <footer className="relative z-10 pb-6 pt-8 text-center text-xs text-ink-400 dark:text-ink-500 border-t border-ink-100 dark:border-ink-800 bg-white dark:bg-ink-950">
          © {new Date().getFullYear()} Duka Janja · Wholesale Marketplace · Zanzibar, Tanzania
        </footer>
      </div>
    </MotionConfig>
  )
}
