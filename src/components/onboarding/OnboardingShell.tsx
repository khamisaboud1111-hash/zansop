'use client'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, ArrowRight, ShoppingBag, MapPin, ShieldCheck } from 'lucide-react'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import { useLangStore } from '@/store'

export default function OnboardingShell({children}: {children: React.ReactNode}) {
  const lang = useLangStore(s=>s.lang)
  const sw = lang === 'sw'
  return <div className="min-h-screen bg-[#f4f7f5] dark:bg-ink-950 text-ink-900 dark:text-white">
    <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-10">
      <Link href="/" className="flex items-center gap-2.5 font-display text-xl font-bold"><span className="grid size-10 place-items-center rounded-xl bg-teal-700 text-white"><ShoppingBag className="size-5"/></span>Zanshop<span className="text-brand-600">.</span></Link>
      <div className="flex items-center gap-4"><Link href="/search" className="text-sm font-semibold text-teal-800 dark:text-teal-200 hover:underline">{sw ? 'Vinjari bidhaa' : 'Browse products'}</Link><LanguageSwitcher variant="icon"/></div>
    </header>
    <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 pb-10 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12 lg:py-8">
      <section className="relative isolate flex min-h-[280px] flex-col justify-end overflow-hidden rounded-[2rem] bg-teal-900 p-8 text-white sm:p-12 lg:min-h-[620px]">
        <Image src="/dddd.webp" alt="" fill priority className="-z-20 object-cover" sizes="(min-width: 1024px) 55vw, 100vw"/>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#062e2d] via-[#063b39]/80 to-[#063b39]/5"/>
        <span className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-semibold"><MapPin className="size-4"/>Zanzibar, Tanzania</span>
        <h1 className="max-w-md font-display text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">{sw ? 'Soko lako. Karibu nawe.' : 'Your local marketplace, closer than ever.'}</h1>
        <p className="mt-4 max-w-md text-white/90">{sw ? 'Gundua bidhaa, nunua kutoka kwa maduka na fuatilia maagizo yako mahali pamoja.' : 'Discover products, shop local stores and track your orders in one place.'}</p>
        <Link href="/search" className="mt-6 inline-flex w-fit items-center gap-2 rounded-xl bg-white px-5 py-3 font-semibold text-teal-900 hover:bg-teal-50">{sw ? 'Endelea bila akaunti' : 'Continue as a guest'}<ArrowRight className="size-4"/></Link>
      </section>
      <section className="flex items-center justify-center rounded-[2rem] bg-[#073d3a] p-5 text-white sm:p-8 lg:p-10">{children}</section>
    </div>
    <footer className="px-5 pb-6 text-center text-sm text-ink-500 dark:text-ink-300">© {new Date().getFullYear()} Zanshop · Zanzibar, Tanzania</footer>
  </div>
}
