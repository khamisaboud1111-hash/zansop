'use client'

import { authT } from '@/i18n/auth-copy'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, MapPin } from 'lucide-react'
import { BrandLogo } from '@/components/ui/BrandLogo'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import { useLangStore } from '@/store'

export default function OnboardingShell({children}: {children: React.ReactNode}) {
  const lang = useLangStore(s=>s.lang)
  return <div className="flex min-h-[100dvh] flex-col bg-background text-foreground">
    <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 px-4 py-4 sm:px-8 sm:py-6">
      <BrandLogo href="/" variant="wordmark" size="md" className="min-h-11"/>
      <div className="flex items-center gap-2 sm:gap-5">
        <Link href="/search" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4 rtl:rotate-180" aria-hidden/><span>{authT(lang,'backToShop')}</span></Link>
        <LanguageSwitcher variant="icon"/>
      </div>
    </header>
    <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-4 pb-8 pt-2 sm:px-8 lg:grid-cols-[1fr_1fr] lg:px-12 lg:py-10">
      <section className="relative hidden min-h-[560px] isolate flex-col justify-end overflow-hidden rounded-3xl bg-teal-950 p-9 text-white lg:flex">
        <Image src="/dddd.webp" alt="" fill priority className="-z-20 object-cover" sizes="45vw"/>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-teal-950 via-teal-950/75 to-teal-950/10"/>
        <span className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-white/40 bg-teal-950/50 px-3 py-1 text-xs font-semibold"><MapPin className="size-4" aria-hidden/>{authT(lang,'location')}</span>
        <p className="max-w-sm font-display text-4xl font-bold leading-tight">{authT(lang,'shopCloser')}</p>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/90">{authT(lang,'shopIntro')}</p>
      </section>
      <section className="mx-auto flex w-full max-w-[460px] flex-col justify-center lg:px-3">{children}</section>
    </div>
    <footer className="px-4 pb-5 text-center text-xs text-muted-foreground">© {new Date().getFullYear()} Zanshop · {authT(lang,'location')}</footer>
  </div>
}
