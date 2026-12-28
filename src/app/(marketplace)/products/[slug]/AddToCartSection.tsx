'use client'

import { marketplaceCopy } from '@/i18n/marketplace-copy'
import { useState } from 'react'
import { ShoppingBag, Minus, Plus, Check, ArrowRight } from 'lucide-react'
import { useCartStore,useLangStore } from '@/store'
import { formatTZS } from '@/utils'
import { useRouter } from 'next/navigation'
import type { Product } from '@/types'
import type { Language } from '@/i18n/translations'
import toast from 'react-hot-toast'

const addedLabel = {
  en:'Added to bag',sw:'Imeongezwa kikapuni',fr:'Ajouté au panier',ar:'تمت الإضافة إلى السلة',
} satisfies Record<Language,string>

export default function AddToCartSection({product}:{product:Product}) {
  const router=useRouter()
  const [qty,setQty]=useState(1)
  const [added,setAdded]=useState(false)
  const lang=useLangStore(s=>s.lang)
  const addItem=useCartStore(s=>s.addItem)
  const hasHydrated=useCartStore(s=>s.hasHydrated)
  const already=useCartStore(s=>s.items.find(i=>i.product.id===product.id)?.quantity??0)
  const remaining=Math.max(0,product.stock_quantity-already)
  const available=product.delivery_available!==false && product.stock_quantity>0 && product.status!=='out_of_stock'
  const canAdd=hasHydrated && available && remaining>0
  const quantity=Math.min(qty,Math.max(1,remaining))
  const viewBag=marketplaceCopy(lang,"View bag","Tazama kikapu")
  const buyLabel=marketplaceCopy(lang,"Add to bag","Ongeza kikapuni")
  const addedText=addedLabel[lang]??addedLabel.en

  function add() {
    if (!canAdd) return
    addItem(product,quantity)
    setAdded(true)
    toast.success(marketplaceCopy(lang,"{name} added to your bag","{name} imeongezwa kikapuni",{name:product.name}))
  }

  const inBag=added || remaining===0
  const label=!available ? (product.stock_quantity<=0
    ? marketplaceCopy(lang,"Sold out","Imeisha")
    : marketplaceCopy(lang,"Delivery unavailable","Hakuna usafirishaji"))
    : added ? addedText : inBag ? viewBag : buyLabel

  return <div className="market-glass-nav fixed inset-x-0 bottom-0 z-30 rounded-t-[24px] p-3 pb-[max(.75rem,env(safe-area-inset-bottom))] lg:static lg:z-auto lg:rounded-xl lg:!border-0 lg:!bg-transparent lg:!shadow-none lg:!backdrop-blur-none lg:p-0">
    <div className="mx-auto flex max-w-lg items-center gap-2 lg:max-w-none">
      <div className="hidden min-w-fit lg:block"><p className="text-xs text-muted-foreground">{marketplaceCopy(lang,"Quantity","Idadi")}</p></div>
      <div className="market-surface flex shrink-0 items-center rounded-full">
        <button type="button" aria-label={marketplaceCopy(lang,"Decrease quantity","Punguza idadi")} onClick={()=>{setQty(Math.max(1,quantity-1));setAdded(false)}} disabled={quantity<=1} className="native-press grid size-10 place-items-center disabled:opacity-40"><Minus className="size-4"/></button>
        <span className="w-6 text-center text-sm font-semibold">{quantity}</span>
        <button type="button" aria-label={marketplaceCopy(lang,"Increase quantity","Ongeza idadi")} disabled={!canAdd||quantity>=remaining} onClick={()=>{setQty(Math.min(remaining,quantity+1));setAdded(false)}} className="native-press grid size-10 place-items-center disabled:opacity-40"><Plus className="size-4"/></button>
      </div>
      <button type="button" disabled={!hasHydrated || !available || (!inBag&&!canAdd)}
        aria-label={added ? `${addedText} · ${viewBag}` : undefined}
        onClick={()=>inBag?router.push('/cart'):add()}
        className="native-press flex min-h-12 flex-1 items-center justify-center gap-2 market-primary rounded-full px-3 py-3 text-sm font-semibold disabled:opacity-50">
        {!available ? label : inBag ? <><Check className="size-4 product-added-check"/><span>{label}</span><ArrowRight className="size-4 rtl:rotate-180"/></> : <><ShoppingBag className="size-4"/><span>{label}</span><span className="ml-1 hidden sm:inline">· {formatTZS(product.price*quantity,lang)}</span></>}
      </button>
    </div>
    <div aria-live="polite" aria-atomic="true">{added&&<p className="mt-2 text-center text-xs font-medium text-[#0758A7] dark:text-sky-300 lg:text-left">{marketplaceCopy(lang,"Added. Continue to your shopping bag.","Imeongezwa. Endelea kwenye kikapu.")}</p>}</div>
  </div>
}
