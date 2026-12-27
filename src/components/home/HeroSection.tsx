'use client'

import { marketplaceCopy } from '@/i18n/marketplace-copy'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, ShoppingBag, MapPin, Store, Package } from 'lucide-react'
import { useLangStore } from '@/store'
import { t } from '@/i18n/translations'
export interface HomeStats {active_sellers:number; verified_stores:number; products_available:number; orders_delivered:number; active_riders:number}
export default function HeroSection({stats}:{stats:HomeStats}) {
 const lang=useLangStore(s=>s.lang);const sw=lang==='sw'
 return <section className="page-container pt-4 sm:pt-6"><div className="relative isolate overflow-hidden rounded-[1.75rem] bg-teal-950 text-white"><Image src="/dddd.webp" alt="" fill priority sizes="100vw" className="-z-20 object-cover object-center"/><div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#062f2e] via-[#063b39]/90 to-[#063b39]/35"/><div className="max-w-2xl px-6 py-12 sm:px-12 sm:py-16 lg:py-20"><span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-semibold"><MapPin className="size-4"/>Zanzibar, Tanzania</span><h1 className="mt-5 font-display text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">{marketplaceCopy(lang,"Shop local. Live well.","Nunua karibu. Ishi vizuri.")}</h1><p className="mt-4 max-w-md text-base leading-relaxed text-white/90 sm:text-lg">{marketplaceCopy(lang,"Discover everyday essentials and unique finds from Zanzibar shops. Browse, compare and track orders with ease.","Gundua bidhaa za kila siku kutoka kwa maduka ya Zanzibar. Tafuta, linganisha, agiza na ufuatilie kwa urahisi.")}</p><div className="mt-7 flex flex-wrap gap-3"><Link href="/search" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-white px-5 font-bold text-teal-900 hover:bg-teal-50">{t('startShopping',lang)}<ArrowRight className="size-4"/></Link><Link href="/register?type=seller" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/50 px-5 font-semibold text-white hover:bg-white/10"><Store className="size-4"/>{t('openStore',lang)}</Link></div>{stats.products_available>0&&<div className="mt-8 flex gap-6 text-sm text-white/90"><span className="flex items-center gap-2"><ShoppingBag className="size-4"/>{stats.products_available} {t('products',lang)}</span>{stats.active_sellers>0&&<span className="flex items-center gap-2"><Store className="size-4"/>{stats.active_sellers} {t('sellers',lang)}</span>}</div>}</div></div></section>
}
