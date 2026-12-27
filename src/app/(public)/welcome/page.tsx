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
    <section className="welcome-shell relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-[#10384A] lg:grid lg:grid-cols-2">
      <header className="welcome-language absolute inset-x-0 top-0 z-20 flex justify-end px-5 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8 sm:pt-6">
        <LanguageSwitcher variant="icon" />
      </header>

      <div className="welcome-stage relative flex min-h-[250px] flex-1 items-center justify-center px-8 pb-8 pt-16 lg:min-h-[100svh] lg:py-20">
        <svg aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 w-full text-[#98D5E8] opacity-[.09]" viewBox="0 0 600 170" fill="none" preserveAspectRatio="none">
          <path d="M-80 116C55 13 152 158 300 94S520 28 680 128M-80 140C63 37 151 182 300 118S520 52 680 152M-80 164C63 61 151 206 300 142S520 76 680 176" stroke="currentColor" strokeWidth="1.3" />
        </svg>
        <div className="welcome-brand relative z-10 flex w-full flex-col items-center gap-5 text-center">
          <AnimatedBrandLogo layout="stacked" className="h-auto max-w-full w-[clamp(178px,55vw,236px)] lg:w-[clamp(236px,23vw,290px)]" />
          <p className="welcome-brand-caption text-[10px] font-semibold uppercase tracking-[.26em] text-[#A9CEE0] sm:text-xs">
            Zanzibar · Tanzania
          </p>
        </div>
      </div>

      <div className="welcome-actions relative z-10 w-full rounded-t-[32px] bg-[#FAFAF7] px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-8 text-[#132A34] dark:bg-[#111F29] dark:text-[#F3FAFC] sm:px-10 sm:pt-10 lg:my-auto lg:mx-auto lg:w-[calc(100%_-_4rem)] lg:max-w-[452px] lg:rounded-[32px] lg:px-12 lg:py-12">
        <div className="mx-auto max-w-[380px]">
          <h1 className="font-display text-[clamp(1.9rem,5vw,2.55rem)] font-[750] leading-[1.08] tracking-[-.045em]">
            {sw ? <>Soko lako.<br />Karibu nawe.</> : <>Your local market.<br />Closer to you.</>}
          </h1>
          <p className="mt-4 max-w-[31ch] text-base font-normal leading-[1.55] text-[#536774] dark:text-[#ABC2CF]">
            {sw ? 'Nunua bidhaa za maduka ya karibu, agiza na uletewe ulipo.' : 'Discover local shops, order what you love and get it delivered.'}
          </p>

          <div className="mt-8 grid gap-3">
            <Link href={onboardingHref('signin')} className="group flex min-h-14 items-center justify-between rounded-2xl bg-[#09493F] px-5 py-3.5 font-semibold text-white transition-colors hover:bg-[#073a33] dark:bg-[#83E1C5] dark:text-[#092F29] dark:hover:bg-[#A3EBD7]">
              <span>{sw ? 'Ingia' : 'Sign in'}</span>
              <ArrowRight aria-hidden className="size-5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" />
            </Link>
            <Link href={onboardingHref('signup')} className="flex min-h-14 items-center justify-center rounded-2xl border border-[#AEBCC0] px-5 py-3.5 font-semibold text-[#173B45] transition-colors hover:bg-[#EBF1EF] dark:border-[#45606D] dark:text-[#E2F3F9] dark:hover:bg-[#203544]">
              {sw ? 'Fungua akaunti' : 'Create account'}
            </Link>
          </div>
          {/* Document navigation prevents prefetch from opting a visitor in. */}
          <a href="/?browse=1" className="mt-3 flex min-h-12 items-center justify-center text-sm font-medium text-[#536774] underline-offset-4 hover:underline dark:text-[#ABC2CF]">
            {sw ? 'Vinjari bila akaunti' : 'Browse without an account'}
          </a>
        </div>
      </div>
    </section>
  )
}
