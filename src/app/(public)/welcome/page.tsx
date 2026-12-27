'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { useLangStore } from '@/store'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import { AnimatedBrandLogo } from '@/components/ui/AnimatedBrandLogo'
import { onboardingHref } from '@/lib/auth/navigation'

export default function WelcomePage() {
  const sw = useLangStore(s => s.lang) === 'sw'

  return (
    <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-[#fafaf7] text-foreground dark:bg-ink-950">
      <header className="absolute inset-x-0 top-0 z-10 flex justify-end px-5 py-4 sm:px-8 sm:py-6">
        <LanguageSwitcher variant="icon" />
      </header>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 pb-8 pt-24 text-center sm:px-8">
        <div className="welcome-brand flex min-h-[88px] w-full items-center justify-center">
          <AnimatedBrandLogo className="h-auto max-h-[76px] max-w-full w-[min(302px,100%)]" />
        </div>
        <div className="welcome-actions mt-8 w-full">
          <p className="text-xs font-semibold uppercase tracking-[.19em] text-[#075985] dark:text-sky-200">
            Zanzibar, Tanzania
          </p>
          <h1 className="mt-3 font-display text-[clamp(1.8rem,5vw,2.35rem)] font-extrabold leading-[1.15] tracking-tight">
            {sw ? 'Karibu Zanshop.' : 'Welcome to Zanshop.'}
          </h1>
          <p className="mx-auto mt-3 max-w-xs text-[15px] leading-relaxed text-muted-foreground">
            {sw ? 'Gundua bidhaa za maduka ya karibu, agiza na uletewe ulipo.' : 'Discover local shops, order what you love and get it delivered.'}
          </p>

          <div className="mt-9 grid gap-3">
            <Link href={onboardingHref('signin')} className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-[#09493F] px-5 py-3.5 font-semibold text-white transition-colors hover:bg-[#073a33] dark:bg-[#59E2BE] dark:text-[#073a33] dark:hover:bg-[#83ead0]">
              {sw ? 'Ingia' : 'Sign in'} <ArrowRight aria-hidden className="size-5 rtl:rotate-180" />
            </Link>
            <Link href={onboardingHref('signup')} className="flex min-h-14 items-center justify-center rounded-xl border border-border bg-card px-5 py-3.5 font-semibold text-foreground transition-colors hover:bg-muted">
              {sw ? 'Fungua akaunti' : 'Create account'}
            </Link>
          </div>
          {/* Use a document navigation: a prefetched link must not opt a visitor in. */}
          <a href="/?browse=1" className="mt-3 inline-flex min-h-12 items-center justify-center px-4 text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            {sw ? 'Vinjari bila akaunti' : 'Browse without an account'}
          </a>
        </div>
      </div>

      <footer className="welcome-actions mt-auto pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-xs text-muted-foreground">
        {sw ? 'Soko lako, karibu nawe.' : 'Your local marketplace.'}
      </footer>
    </section>
  )
}
