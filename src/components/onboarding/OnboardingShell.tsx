'use client'

import { authT } from '@/i18n/auth-copy'
import { ArrowLeft, ShoppingBag, Store, Bike } from 'lucide-react'
import { BrandLogo } from '@/components/ui/BrandLogo'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import { useLangStore } from '@/store'

export default function OnboardingShell({children}: {children: React.ReactNode}) {
  const lang = useLangStore(s=>s.lang)
  return (
    <div className="auth-shell min-h-[100dvh] bg-white text-slate-950 dark:bg-[#081323] dark:text-slate-50 lg:grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1fr)]">
      {/* A CSS-only blue glass stage. No hero photograph or animation download. */}
      <aside className="auth-brand-stage relative isolate hidden min-h-[100dvh] overflow-hidden px-12 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-16">
        <div className="auth-orbit auth-orbit-one" aria-hidden="true"/>
        <div className="auth-orbit auth-orbit-two" aria-hidden="true"/>
        <a href="/?browse=1" className="relative z-10 flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/[.07] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/15">
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true"/>{authT(lang,'backToShop')}
        </a>
        <div className="relative z-10 mx-auto flex w-full max-w-[430px] flex-col items-center py-10 text-center">
          <div className="auth-glass-icon mb-8">
            <img src="/zanshop-bag-photo.webp" alt="" width="192" height="192" loading="lazy" className="h-auto w-[192px] xl:w-[220px]" />
          </div>
          <img src="/zanshop-wordmark-blue.svg" alt="Zanshop" width="225" height="61" className="h-auto w-[218px] xl:w-[244px]"/>
          <p className="mt-8 max-w-[16ch] text-balance font-display text-[clamp(1.5rem,2.5vw,2.25rem)] font-semibold leading-tight tracking-[-.025em] text-white">{authT(lang,'shopCloser')}</p>
          <p className="mt-3 max-w-[33ch] text-[15px] leading-relaxed text-[#CAE4FA]">{authT(lang,'shopIntro')}</p>
        </div>
        <div className="relative z-10 mx-auto grid w-full max-w-[430px] grid-cols-3 gap-2">
          {([{id:'buyer',icon:ShoppingBag},{id:'seller',icon:Store},{id:'rider',icon:Bike}] as const).map(({id,icon:Icon})=>(
            <div key={id} className="flex min-w-0 flex-col items-center gap-2 rounded-2xl border border-white/[.15] bg-white/[.07] px-2 py-3 text-center text-xs font-semibold text-[#D6EBFF]">
              <Icon className="size-5 text-[#93D9FF]" aria-hidden="true"/><span className="break-words">{authT(lang,id)}</span>
            </div>
          ))}
        </div>
      </aside>
      <div className="flex min-w-0 flex-col lg:min-h-[100dvh]">
        <header className="mx-auto flex w-full max-w-2xl items-center justify-between gap-3 px-5 py-4 sm:px-10 sm:py-6">
          <BrandLogo href="/welcome" variant="wordmark" size="md" className="min-h-11 lg:hidden"/>
          <span className="hidden text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 lg:block">Zanshop</span>
          <div className="flex shrink-0 items-center gap-1 sm:gap-3">
            <a href="/?browse=1" aria-label={authT(lang,'backToShop')} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 lg:hidden"><ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true"/><span className="hidden sm:inline">{authT(lang,'backToShop')}</span></a>
            <LanguageSwitcher variant="icon" className="sm:hidden"/>
            <LanguageSwitcher variant="pill" className="auth-language hidden sm:block"/>
          </div>
        </header>
        <div className="flex min-h-0 flex-1 flex-col justify-start px-5 pb-8 pt-3 sm:px-10 lg:justify-center lg:px-12">
          <section className="mx-auto w-full max-w-[420px]">{children}</section>
        </div>
        <footer className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-xs text-slate-500 dark:text-slate-400">© {new Date().getFullYear()} Zanshop</footer>
      </div>
    </div>
  )
}
