'use client'

import { useEffect,useMemo,useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowUpRight,Package,ChevronRight,Search,Truck,RefreshCw } from 'lucide-react'
import { useBuyerOrders } from '@/hooks/useOrders'
import { useUser } from '@/hooks/useUser'
import { OrderStatusBadge } from '@/components/ui/Badge'
import { formatTZS,formatDate,cn } from '@/utils'
import { useLangStore } from '@/store'
import { t } from '@/i18n/translations'
import { PageLoader,EmptyState } from '@/components/ui'
import { Skeleton } from '@/components/shared/SkeletonComposites'
import { OrderProgress } from '@/components/order/OrderTracker'
import { orderCopy,orderStage,terminalOrder } from '@/components/order/orderPresentation'
import type { Order } from '@/types'

export default function OrdersPage() {
  const router=useRouter()
  const {profile,loading:authLoading}=useUser()
  const {orders,loading,error,refetch}=useBuyerOrders()
  const lang=useLangStore(s=>s.lang)
  const c=(en:string,sw:string,fr:string,ar:string)=>orderCopy(lang,en,sw,fr,ar)
  const [search,setSearch]=useState('')
  const [filter,setFilter]=useState<'all'|'active'|'history'>('all')
  useEffect(()=>{if(!authLoading&&!profile)router.replace('/login?redirect=%2Forders')},[authLoading,profile,router])
  const current=useMemo(()=>orders.find(o=>o.status==='out_for_delivery')??orders.find(o=>!terminalOrder(o.status)),[orders])
  const active=orders.filter(o=>!terminalOrder(o.status))
  const history=orders.filter(o=>terminalOrder(o.status))
  const term=search.trim().toLowerCase().replace(/^#/,'')
  const filtered=(filter==='all'?orders:filter==='active'?active:history).filter(o=>!term||o.id.toLowerCase().includes(term)||o.items?.some(i=>i.product?.name?.toLowerCase().includes(term)))
  if(authLoading||!profile)return <PageLoader/>
  const stage=current?orderStage(lang,current.status,undefined,!current.payment_confirmed&&current.payment_method!=='cod'):null
  return <main className="min-h-screen pb-24 sm:pb-10">
    <div className="page-container max-w-4xl py-5 sm:py-8">
      <header className="mb-6 flex items-end justify-between gap-3">
        <div><p className="mb-1 text-xs font-semibold tracking-widest text-muted-foreground uppercase">{c('Your account','Akaunti yako','Votre compte','حسابك')}</p><h1 className="font-display text-[2rem] font-bold leading-tight tracking-tight">{t('orders',lang)}</h1><p className="mt-2 text-sm text-muted-foreground">{c('Track deliveries and revisit your purchases.','Fuatilia maagizo na bidhaa ulizonunua.','Suivez vos livraisons et retrouvez vos achats.','تتبع عمليات التوصيل وراجع مشترياتك.')}</p></div>
        <button type="button" onClick={refetch} disabled={loading} aria-label={c('Refresh orders','Sasisha maagizo','Actualiser les commandes','تحديث الطلبات')} className="grid size-11 shrink-0 place-items-center rounded-full border border-border bg-card text-foreground hover:bg-muted disabled:opacity-50"><RefreshCw className={cn('size-4',loading&&'motion-safe:animate-spin')} aria-hidden/></button>
      </header>
      {loading?<div className="space-y-3"><Skeleton className="h-48 rounded-[24px]"/>{[1,2,3].map(i=><Skeleton key={i} className="h-24 rounded-xl"/>)}</div>:
      error?<div role="alert" className="rounded-2xl border border-border bg-card p-6 text-center"><p className="font-semibold">{c('Unable to load orders','Imeshindwa kupakia maagizo','Impossible de charger les commandes','تعذر تحميل الطلبات')}</p><button onClick={refetch} className="btn-primary mt-4">{c('Retry','Jaribu tena','Réessayer','إعادة المحاولة')}</button></div>:
      !orders.length?<EmptyState icon={<Package className="size-12"/>} title={t('noOrders',lang)} description={t('noOrdersDesc',lang)} action={<Link href="/products" className="btn-primary">{t('startShopping',lang)}</Link>}/>:
      <>
        {current&&stage&&<section className="relative isolate mb-7 overflow-hidden rounded-[24px] bg-[#17483c] p-5 text-white sm:p-7">
          <span aria-hidden className="absolute end-[-35px] top-[-100px] -z-10 size-72 rounded-full border border-white/15"/><span aria-hidden className="absolute end-[-85px] top-[-145px] -z-10 size-96 rounded-full border border-white/10"/>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium"><span className="size-2 rounded-full bg-[#d2e7ac]"/>{c('Current delivery','Agizo la sasa','Livraison actuelle','التوصيل الحالي')}</span>
              <h2 className="mt-3 break-words text-2xl font-bold tracking-tight sm:text-3xl">#{current.id.slice(-8).toUpperCase()}</h2>
              <p className="mt-1 text-sm font-semibold text-white/95">{stage.title}</p>
            </div>
            <Link href={`/orders/${current.id}`} aria-label={c('Track this order','Fuatilia agizo hili','Suivre cette commande','تتبع هذا الطلب')} className="grid size-12 shrink-0 place-items-center rounded-full bg-[#d2e7ac] text-[#173e35] shadow-sm transition-transform motion-safe:active:scale-95"><ArrowUpRight className="size-6"/></Link>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-white/80"><span>{formatDate(current.created_at,lang)}</span><span className="font-semibold text-white">{formatTZS(current.total_amount,lang)}</span></div>
          <div className="mt-4"><OrderProgress status={current.status} inverse lang={lang}/></div>
          <Link href={`/orders/${current.id}`} className="mt-5 flex min-h-12 items-center justify-center gap-2 rounded-full bg-white text-[#173e35] font-semibold transition-opacity hover:opacity-90"><Truck className="size-4" aria-hidden/>{c('Track order','Fuatilia agizo','Suivre la commande','تتبع الطلب')}</Link>
        </section>}
        <section aria-label={c('Order history','Historia ya maagizo','Historique des commandes','سجل الطلبات')}>
          <div className="mb-3 flex items-end justify-between"><h2 className="text-xl font-semibold tracking-tight">{c('Your purchases','Manunuzi yako','Vos achats','مشترياتك')}</h2><span className="text-xs text-muted-foreground">{filtered.length} {t('orders',lang)}</span></div>
          <label className="mb-4 flex items-center gap-3 rounded-full border border-border bg-card px-4 focus-within:ring-2 focus-within:ring-emerald-600/40"><Search className="size-5 shrink-0 text-muted-foreground" aria-hidden/><span className="sr-only">{c('Search orders','Tafuta maagizo','Chercher une commande','ابحث عن الطلبات')}</span><input type="search" value={search} onChange={e=>setSearch(e.target.value)} className="min-h-[3.25rem] min-w-0 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" placeholder={c('Search by order number or product','Tafuta namba ya agizo au bidhaa','Chercher par numéro ou produit','ابحث برقم الطلب أو المنتج')}/></label>
          <div className="mb-4 grid grid-cols-3 gap-1 rounded-2xl border border-border bg-muted p-1" role="group" aria-label={c('Filter orders','Chuja maagizo','Filtrer les commandes','تصفية الطلبات')}>
            {([{value:'all',label:c('All','Yote','Toutes','الكل')},{value:'active',label:c('Active','Yanayoendelea','Actives','نشطة')},{value:'history',label:c('History','Historia','Historique','السجل')} ] as const).map(({value,label})=><button key={value} type="button" aria-pressed={filter===value} onClick={()=>setFilter(value)} className={cn('min-h-11 rounded-xl px-2 text-xs font-semibold transition-colors sm:text-sm',filter===value?'bg-card text-foreground shadow-sm':'text-muted-foreground hover:text-foreground')}>{label}</button>)}
          </div>
          {!filtered.length?<EmptyState icon={<Search className="size-8"/>} title={c('No matching orders','Hakuna maagizo yanayolingana','Aucune commande correspondante','لا توجد طلبات مطابقة')} action={<button className="btn-secondary" onClick={()=>{setSearch('');setFilter('all')}}>{c('Clear filters','Ondoa vichujio','Effacer les filtres','إزالة عوامل التصفية')}</button>}/>:
            <div className="space-y-3">{filtered.map(order=><OrderRow key={order.id} order={order}/>)}</div>}
        </section>
      </>}
    </div>
  </main>
}

function OrderRow({order}:{order:Order}){
 const lang=useLangStore(s=>s.lang)
 const first=order.items?.[0]
 const img=first?.product?.images?.find(i=>i.is_primary)??first?.product?.images?.[0]
 const extra=Math.max(0,(order.items?.length??0)-1)
 return <Link href={`/orders/${order.id}`} className="flex min-h-[96px] items-center gap-3 rounded-2xl border border-border bg-card p-3 transition-colors hover:border-emerald-600/50 focus-visible:ring-2 focus-visible:ring-emerald-700 sm:gap-4 sm:p-4">
  <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-muted sm:size-[76px]">{img?<Image src={img.url} alt="" fill sizes="76px" className="object-cover"/>:<Package className="size-7 text-muted-foreground" aria-hidden/>}{extra>0&&<span className="absolute bottom-1 end-1 rounded-lg bg-black/70 px-1.5 py-1 text-[10px] font-semibold text-white">+{extra}</span>}</div>
  <div className="min-w-0 flex-1">
   <div className="flex flex-wrap items-center justify-between gap-1.5"><p className="text-xs font-medium text-muted-foreground">#{order.id.slice(-8).toUpperCase()}</p><OrderStatusBadge status={order.status}/></div>
   <p className="mt-1 truncate text-sm font-semibold">{first?.product?.name??t('product',lang)}{extra>0&&<span className="font-normal text-muted-foreground"> +{extra} {t('more',lang)}</span>}</p>
   <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs"><strong>{formatTZS(order.total_amount,lang)}</strong><span className="text-muted-foreground">{formatDate(order.created_at,lang)}</span></div>
  </div><ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" aria-hidden/>
 </Link>
}
