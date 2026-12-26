'use client'

import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, ArrowUpRight, ShoppingBag, PackageCheck, MapPin, Store, Truck, ChevronRight, Grid2X2, Sprout, Shirt, Utensils, Paintbrush, Zap, Armchair, Sparkles, Wheat } from 'lucide-react'
import { useLangStore } from '@/store'
import type { Product } from '@/types'
import type { HomeStats } from '@/components/home/HeroSection'
import type { Language } from '@/i18n/translations'
import ProductCard from '@/components/product/ProductCard'
import Footer from '@/components/layout/Footer'

interface Props {
  stats: HomeStats
  featuredSellers: any[]
  recentProducts: Product[]
  categories: any[]
  testimonials: any[]
  lang: Language
}
const categoryIcons: Record<string, typeof Grid2X2> = {
  spices: Sprout, fashion: Shirt, food: Utensils, crafts: Paintbrush,
  electronics: Zap, home: Armchair, beauty: Sparkles, agriculture: Wheat,
}

export function HomePageClient({ stats, featuredSellers, recentProducts, categories }: Props) {
  const lang = useLangStore(s => s.lang)
  const sw = lang === 'sw'
  const products = recentProducts.filter(p => p.stock_quantity > 0)
  const visible = products.length ? products : recentProducts
  return <>
    <div className="page-container pb-5 pt-5 sm:pt-7">
      <section className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-5 sm:pb-6">
        <div>
          <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><MapPin className="size-3.5" aria-hidden/> Zanzibar, Tanzania</div>
          <h1 className="text-3xl font-semibold leading-tight tracking-[-.045em] text-foreground sm:text-4xl">{sw?'Soko lako, karibu nawe.':'Your local marketplace.'}</h1>
          <p className="mt-1 max-w-lg text-sm text-muted-foreground">{sw?'Chagua bidhaa kutoka maduka ya Zanzibar.':'Shop products from stores across Zanzibar.'}</p>
        </div>
        <Link href="/sellers" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground hover:border-primary"><Store className="size-4"/>{sw?'Maduka':'Find stores'}<ChevronRight className="size-4"/></Link>
      </section>
      <section className="mt-5" aria-label={sw?'Kategoria':'Categories'}>
        <div className="flex items-center justify-between"><h2 className="text-base font-semibold">{sw?'Kategoria':'Categories'}</h2><Link href="/search" className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary">{sw?'Ona zote':'View all'} <ChevronRight className="size-4"/></Link></div>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-4 md:grid-cols-8">
          {categories.slice(0,8).map(c => { const Icon = categoryIcons[c.slug] ?? Grid2X2; return <Link key={c.id} href={`/search?category=${encodeURIComponent(c.slug)}`} className="group flex min-w-0 flex-col items-center gap-2 rounded-xl border border-border bg-card p-2.5 text-center transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-primary sm:py-4">
            <span className="grid size-10 place-items-center rounded-full bg-primary/10 text-primary transition-transform motion-safe:group-active:scale-95 sm:size-12"><Icon className="size-5 sm:size-6" strokeWidth={1.75}/></span>
            <span className="line-clamp-2 text-xs font-semibold leading-tight sm:text-sm">{sw?(c.name_sw ?? c.name_en):(c.name_en ?? c.name_sw)}</span>
          </Link> })}
        </div>
      </section>
      <section className="mt-7 sm:mt-9">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div><h2 className="text-2xl font-semibold tracking-tight sm:text-[28px]">{sw?'Bidhaa sokoni':'Shop the marketplace'}</h2><p className="mt-1 text-sm text-muted-foreground">{stats.products_available>0?`${stats.products_available} ${sw?'bidhaa':'products'}`:(sw?'Bidhaa mpya':'New arrivals')}</p></div>
          <Link href="/search?sort=newest" className="flex shrink-0 items-center gap-1 text-sm font-semibold text-primary">{sw?'Ona zote':'View all'}<ArrowRight className="size-4"/></Link>
        </div>
        {visible.length?<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:gap-4">{visible.map(p=><ProductCard key={p.id} product={p}/>)}</div>:<div className="rounded-xl border border-border bg-card p-10 text-center"><ShoppingBag className="mx-auto mb-3 size-8 text-muted-foreground"/><p className="font-semibold">{sw?'Hakuna bidhaa kwa sasa.':'No products available right now.'}</p><Link href="/search" className="mt-3 inline-block text-sm font-semibold text-primary">{sw?'Jaribu kutafuta':'Try searching'}</Link></div>}
        {visible.length>0&&<Link href="/search" className="mx-auto mt-6 flex min-h-12 max-w-sm items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-semibold hover:border-primary">{sw?'Vinjari bidhaa zote':'Browse all products'}<ArrowRight className="size-4"/></Link>}
      </section>
      {featuredSellers.length>0&&<section className="mt-9"><div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-2xl font-semibold tracking-tight">{sw?'Maduka ya karibu':'Local stores'}</h2><Link href="/sellers" className="text-sm font-semibold text-primary">{sw?'Ona yote':'View all'} →</Link></div><div className="grid gap-3 sm:grid-cols-3">{featuredSellers.map(s=><Link key={s.id} href={`/sellers/${s.store_slug}`} className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 hover:border-primary"><div className="relative grid size-12 place-items-center overflow-hidden rounded-lg bg-muted">{s.logo_url?<Image src={s.logo_url} alt="" fill className="object-cover" sizes="48px"/>:<Store className="size-5"/>}</div><div className="min-w-0 flex-1"><p className="truncate font-semibold">{s.store_name}</p><p className="text-xs text-muted-foreground">{sw?'Tembelea duka':'Visit store'}</p></div><ArrowUpRight className="size-4 shrink-0"/></Link>)}</div></section>}
      <section className="mt-9 grid divide-y divide-border rounded-xl border border-border bg-card px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {([{href:'/help/shipping',Icon:Truck,title:sw?'Usafirishaji':'Delivery',description:sw?'Maeneo na gharama.':'Zones and costs.'},{href:'/orders',Icon:PackageCheck,title:sw?'Fuatilia maagizo':'Track orders',description:sw?'Ona hali ya agizo lako.':'See your order status.'},{href:'/contact',Icon:MapPin,title:sw?'Msaada':'Local help',description:sw?'Wasiliana nasi.':'Contact our team.'}]).map(({href,Icon,title,description})=><Link key={href} href={href} className="flex items-center gap-3 py-5 sm:px-4"><Icon className="size-5 shrink-0 text-primary"/><div className="flex-1"><p className="font-semibold">{title}</p><p className="text-sm text-muted-foreground">{description}</p></div><ChevronRight className="size-4 text-muted-foreground"/></Link>)}
      </section>
    </div><Footer/>
  </>
}
