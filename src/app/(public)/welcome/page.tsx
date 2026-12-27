'use client'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, MapPin } from 'lucide-react'
import { useLangStore } from '@/store'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import { BrandLogo } from '@/components/ui/BrandLogo'
export default function WelcomePage(){
 const sw=useLangStore(s=>s.lang)==='sw'
 return <div className="min-h-screen bg-[#f6f8f6] dark:bg-ink-950"><header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5"><BrandLogo href="/" size="lg" animated /><LanguageSwitcher variant="icon"/></header><section className="relative mx-4 flex min-h-[75vh] max-w-6xl items-end overflow-hidden rounded-[2rem] bg-teal-900 p-7 text-white sm:mx-auto sm:p-12"><Image src="/dddd.webp" alt="" fill priority className="object-cover" sizes="100vw"/><div className="absolute inset-0 bg-gradient-to-t from-teal-950 via-teal-950/70 to-teal-950/10"/><div className="relative max-w-lg"><span className="flex items-center gap-2 text-sm font-semibold"><MapPin className="size-4"/>Zanzibar, Tanzania</span><h1 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-6xl">{sw?'Kila unachohitaji, karibu nawe.':'Everything you need, closer to home.'}</h1><p className="mt-4 text-white/90">{sw?'Nunua kutoka kwa maduka ya karibu. Vinjari, linganisha bei na agiza kwa urahisi.':'Shop local stores, compare products and order with confidence.'}</p><div className="mt-7 flex flex-wrap gap-3"><Link href="/search" className="flex items-center gap-2 rounded-xl bg-white px-6 py-4 font-semibold text-teal-900">{sw?'Vinjari bidhaa':'Browse products'}<ArrowRight className="size-4"/></Link><Link href="/onboarding?mode=signin" className="rounded-xl border border-white/50 px-6 py-4 font-semibold">{sw?'Ingia':'Sign in'}</Link><Link href="/onboarding?mode=signup" className="rounded-xl border border-white/50 px-6 py-4 font-semibold">{sw?'Jisajili':'Create account'}</Link></div></div></section></div>
}
