'use client'

import { marketplaceCopy } from '@/i18n/marketplace-copy'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { ShoppingBag, ChevronRight } from 'lucide-react'
import { useCartStore, useLangStore, selectCartItemCount, selectCartSubtotal } from '@/store'
import {formatTZS} from '@/utils'

/** Shop-inspired persistent checkout affordance: real cart state, no timed popup or hidden gesture. */
export default function CartQuickAccess() {
  const pathname = usePathname(), lang = useLangStore(s=>s.lang)
  const sw = lang==='sw', count = useCartStore(selectCartItemCount), subtotal = useCartStore(selectCartSubtotal)
  const last = useCartStore(s=>s.items[s.items.length-1]), hydrated = useCartStore(s=>s.hasHydrated)
  if (!hydrated || !count || !(pathname==='/' || pathname==='/search' || pathname==='/products' || pathname.startsWith('/category/'))) return null
  const photo = last?.product.images?.find(i=>i.is_primary) ?? last?.product.images?.[0]
  return <>
    <div className="h-[74px] lg:hidden" aria-hidden/>
    <Link href="/cart" className="fixed inset-x-3 bottom-[calc(3.5rem+env(safe-area-inset-bottom,0px)+8px)] z-40 flex min-h-14 items-center gap-3 rounded-xl border border-white/10 bg-[#17483c] p-2.5 text-white shadow-lg motion-safe:animate-in motion-safe:slide-in-from-bottom-2 lg:hidden" aria-label={marketplaceCopy(lang,"View bag: {n} items","Fungua kikapu: bidhaa {n}",{n:count})}>
      <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-md bg-white/15">{photo?.url?<Image src={photo.url} alt="" fill sizes="40px" className="object-contain bg-white"/>:<ShoppingBag className="size-5"/>}</span>
      <span className="min-w-0 flex-1 leading-tight"><span className="block font-semibold">{marketplaceCopy(lang,"View your bag","Kikapu chako")}</span><span className="block text-xs text-white/85">{count} {marketplaceCopy(lang,"items","bidhaa")} · {formatTZS(subtotal,lang)}</span></span>
      <ChevronRight className="size-5 shrink-0"/>
    </Link>
  </>
}
