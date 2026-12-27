'use client'

import { marketplaceCopy } from '@/i18n/marketplace-copy'

import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, ArrowRight, ShoppingBag, Minus, Plus, Trash2, Package, Store } from 'lucide-react'
import { useCartStore, useLangStore, selectCartItemCount, selectCartSubtotal } from '@/store'
import { formatTZS } from '@/utils'
import type { CartItem } from '@/types'

function groupCartBySeller(items: CartItem[]) {
  const groups = new Map<string, CartItem[]>()
  for (const item of items) {
    if (!item.product?.id) continue
    const seller = item.product.seller_id
    groups.set(seller, [...(groups.get(seller) ?? []), item])
  }
  return [...groups.entries()]
}
export default function CartPage() {
  const lang = useLangStore(s => s.lang), sw = lang === 'sw'
  const items = useCartStore(s => s.items), hydrated = useCartStore(s => s.hasHydrated)
  const update = useCartStore(s => s.updateQuantity), remove = useCartStore(s => s.removeItem)
  const count = useCartStore(selectCartItemCount), subtotal = useCartStore(selectCartSubtotal)
  const money = (n:number) => formatTZS(n,lang)
  if (!hydrated) return <section className="page-container py-12" aria-busy="true"><div className="h-24 animate-pulse rounded-xl bg-muted"/></section>
  if (!items.length) return <section className="page-container py-16 sm:py-24"><div className="mx-auto max-w-md rounded-xl border border-border bg-card p-8 text-center"><span className="mx-auto grid size-16 place-items-center rounded-full bg-primary/10 text-primary"><ShoppingBag className="size-7"/></span><h1 className="mt-5 text-2xl font-semibold">{marketplaceCopy(lang,"Your bag is empty","Kikapu chako hakina bidhaa")}</h1><p className="mt-3 text-sm text-muted-foreground">{marketplaceCopy(lang,"Browse the market and add the products you need.","Vinjari sokoni na uongeze bidhaa.")}</p><Link href="/search" className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#17483c] px-5 font-semibold text-white">{marketplaceCopy(lang,"Browse products","Vinjari bidhaa")}<ArrowRight className="size-4"/></Link></div></section>
  const groups = groupCartBySeller(items)
  return <section className="page-container py-5 sm:py-8">
    <Link href="/search" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="size-4"/>{marketplaceCopy(lang,"Continue shopping","Endelea kununua")}</Link>
    <div className="mt-2 flex items-baseline gap-3"><h1 className="text-3xl font-semibold tracking-tight">{marketplaceCopy(lang,"Your bag","Kikapu chako")}</h1><span className="text-sm text-muted-foreground">{count} {marketplaceCopy(lang,"items","bidhaa")}</span></div>
    <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_330px]">
      <div className="space-y-4">
        {groups.length>1&&<div className="rounded-xl border border-border bg-primary/5 p-4 text-sm"><p className="font-semibold">{marketplaceCopy(lang,"Checkout one store at a time","Agiza kutoka duka moja kwa wakati")}</p><p className="mt-1 text-muted-foreground">{marketplaceCopy(lang,"Your other stores will stay in your bag. Each store has its own delivery.","Bidhaa za maduka mengine zitabaki kwenye kikapu.")}</p></div>}
        {groups.map(([sellerId,lines])=>{
          const total=lines.reduce((sum,i)=>sum+i.product.price*i.quantity,0)
          return <article key={sellerId} className="overflow-hidden rounded-xl border border-border bg-card">
            <header className="flex items-center gap-2 border-b border-border px-4 py-3 sm:px-5"><Store className="size-5 text-primary"/><h2 className="flex-1 text-base font-semibold">{lines[0].product.seller?.store_name || (marketplaceCopy(lang,"Store","Duka"))}</h2><span className="text-xs text-muted-foreground">{lines.length} {marketplaceCopy(lang,"items","bidhaa")}</span></header>
            <div className="divide-y divide-border">
            {lines.map(({product,quantity})=>{const photo=product.images?.find(i=>i.is_primary)??product.images?.[0];return <div key={product.id} className="flex items-start gap-3 p-4 sm:gap-4 sm:p-5"><div className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-lg bg-white sm:size-24">{photo?.url?<Image src={photo.url} alt="" fill sizes="96px" className="object-contain"/>:<Package className="size-7 text-muted-foreground"/>}</div>
              <div className="min-w-0 flex-1"><p className="font-semibold leading-tight">{product.slug?<Link href={`/products/${product.slug}`} className="hover:underline">{product.name}</Link>:product.name}</p><p className="mt-1 text-sm font-bold">{money(product.price*quantity)}</p>
                <div className="mt-2 flex flex-wrap items-center gap-3"><div className="flex items-center rounded-lg border border-border"><button aria-label={marketplaceCopy(lang,"Decrease quantity","Punguza idadi")} disabled={quantity<=1} onClick={()=>update(product.id,quantity-1)} className="grid size-11 place-items-center disabled:opacity-35"><Minus className="size-4"/></button><span className="w-7 text-center text-sm font-semibold" aria-live="polite">{quantity}</span><button aria-label={marketplaceCopy(lang,"Increase quantity","Ongeza idadi")} disabled={quantity>=product.stock_quantity} onClick={()=>update(product.id,quantity+1)} className="grid size-11 place-items-center disabled:opacity-35"><Plus className="size-4"/></button></div><button aria-label={`${marketplaceCopy(lang,"Remove","Ondoa")} ${product.name}`} onClick={()=>remove(product.id)} className="grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 className="size-4"/></button></div></div></div>})}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-4"><div><p className="text-xs text-muted-foreground">{marketplaceCopy(lang,"Subtotal before delivery","Jumla kabla ya usafirishaji")}</p><p className="text-lg font-bold">{money(total)}</p></div><Link href={`/checkout?seller=${encodeURIComponent(sellerId)}`} className="flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#17483c] px-4 text-sm font-semibold text-white hover:bg-[#0d3229]">{marketplaceCopy(lang,"Continue to checkout","Endelea kwenye malipo")}<ArrowRight className="size-4"/></Link></div>
          </article>
        })}
      </div>
      <aside className="h-fit rounded-xl border border-border bg-card p-5 lg:sticky lg:top-40"><h2 className="text-lg font-semibold">{marketplaceCopy(lang,"Bag overview","Muhtasari wa kikapu")}</h2><dl className="mt-4 space-y-3 text-sm"><div className="flex justify-between"><dt className="text-muted-foreground">{marketplaceCopy(lang,"All items","Bidhaa zote")}</dt><dd>{money(subtotal)}</dd></div><div className="flex justify-between"><dt className="text-muted-foreground">{marketplaceCopy(lang,"Stores","Maduka")}</dt><dd>{groups.length}</dd></div></dl><p className="mt-4 border-t border-border pt-4 text-xs text-muted-foreground">{marketplaceCopy(lang,"Delivery costs and the final total are confirmed for each store at checkout.","Gharama kamili huonyeshwa kabla ya kuthibitisha agizo la kila duka.")}</p></aside>
    </div>
  </section>
}
