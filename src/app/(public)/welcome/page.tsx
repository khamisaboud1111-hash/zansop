'use client'

import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import { AnimatedBrandLogo } from '@/components/ui/AnimatedBrandLogo'
import OnboardingCard from '@/components/onboarding/OnboardingCard'

/**
 * The intro runs only on the public welcome route. The actual form is already
 * mounted and hydrated while the logo holds; direct /login and checkout
 * redirects still open immediately.
 */
export default function WelcomePage() {
  return (
    <section className="welcome-shell relative isolate flex min-h-[100svh] flex-col overflow-hidden lg:grid lg:grid-cols-2">
      <div className="welcome-stage relative z-20 flex shrink-0 items-center justify-center px-6 lg:min-h-[100svh]">
        <div aria-hidden="true" className="welcome-orbit"/>
        <div aria-hidden="true" className="welcome-orbit welcome-orbit-inner"/>
        <div className="welcome-brand relative flex w-full flex-col items-center text-center">
          <AnimatedBrandLogo layout="stacked" className="h-auto w-[158px] max-w-full sm:w-[196px] lg:w-[clamp(236px,23vw,290px)]" />
        </div>
      </div>
      <div className="welcome-actions relative z-10 flex min-w-0 flex-1 flex-col rounded-t-[30px] bg-white text-slate-950 dark:bg-[#081323] dark:text-slate-50 lg:min-h-[100svh] lg:rounded-none">
        <header className="mx-auto flex w-full max-w-2xl justify-end px-5 pt-3 sm:px-10 sm:pt-5">
          <LanguageSwitcher variant="pill" className="auth-language"/>
        </header>
        <div className="flex flex-1 flex-col justify-center px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-1 sm:px-10 lg:px-12">
          <div className="mx-auto w-full max-w-[420px]">
            <OnboardingCard initialMode="signin"/>
          </div>
        </div>
        <footer className="px-5 pb-5 text-center text-xs text-slate-500 dark:text-slate-400">© {new Date().getFullYear()} Zanshop</footer>
      </div>
    </section>
  )
}
