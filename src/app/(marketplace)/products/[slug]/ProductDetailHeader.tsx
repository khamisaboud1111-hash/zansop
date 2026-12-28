'use client'
import Link from 'next/link'
import { ChevronLeft, ShoppingBag } from 'lucide-react'
import { selectCartItemCount, useCartStore, useLangStore } from '@/store'
import { t } from '@/i18n/translations'
import ShareButton from '@/components/shared/ShareButton'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'

export default function ProductDetailHeader({name,slug}:{name:string;slug:string}) {
  const lang=useLangStore(s=>s.lang)
  const count=useCartStore(selectCartItemCount)
  return <header className="sticky top-0 z-40 flex h-16 items-center gap-2 border-b border-border/60 bg-white/95 px-3 backdrop-blur-xl dark:bg-slate-950/95 lg:hidden">
    <Link href="/products" aria-label={t('backToShop',lang)} className="product-round-action">
      <ChevronLeft className="size-5 rtl:rotate-180"/>
    </Link>
    <p className="min-w-0 flex-1 truncate text-center font-display text-sm font-extrabold text-foreground">{name}</p>
    <ShareButton path={'/products/'+slug} title={name} className="product-round-action"/>
    <Link href="/cart" aria-label={t('cart',lang)} className="product-round-action relative">
      <ShoppingBag className="size-5"/>
      {count>0 && <span className="absolute -end-1 -top-1 grid size-4 place-items-center rounded-full bg-[#0758A7] text-[10px] font-bold text-white">{Math.min(count,99)}</span>}
    </Link>
    <LanguageSwitcher variant="icon" className="shrink-0"/>
  </header>
}
