'use client'


import { sellerCopy } from '@/i18n/seller-copy'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Search, Download, ChevronLeft, ChevronRight, ArrowRight, RefreshCw, ShoppingBag } from 'lucide-react'
import { useSeller } from '@/hooks/useSeller'
import { useOrders, useUpdateOrderStatus } from '@/lib/query/hooks'
import type { Order } from '@/lib/query/hooks'
import { OrderStatusBadge } from '@/components/ui/Badge'
import { PageLoader } from '@/components/ui'
import { Sheet, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { SellerActionSheet } from '@/components/seller/SellerActionSheet'
import { formatTZS, formatDate } from '@/utils'
import type { OrderStatus } from '@/types'
import toast from 'react-hot-toast'
import ReadyForPickupButton from '@/components/seller/ReadyForPickupButton'
import { useLangStore } from '@/store'

const TABS = [
  ['all','All','Yote'], ['pending','New','Mapya'], ['confirmed','Preparing','Yanaandaliwa'],
  ['packed','Ready','Tayari'], ['out_for_delivery','On the way','Njiani'], ['delivered','Delivered','Yamefikishwa'],
  ['cancelled','Cancelled','Yamefutwa'],
] as const
const SELLER_NEXT_STATUS: Partial<Record<string, OrderStatus>> = { pending:'confirmed', confirmed:'packed' }
const CAN_CANCEL = ['pending','confirmed']

function orderTotal(order: Order, sellerId: string) {
  return (order.items ?? []).filter(item => item.seller_id === sellerId).reduce((sum, item) => sum + Number(item.total_price || 0), 0)
}
function csvCell(value: unknown) {
  const text = String(value ?? '')
  return '"' + (/^[=+\-@\t\r]/.test(text) ? "'" + text : text).replace(/"/g, '""') + '"'
}

export default function SellerOrdersPage() {
  const { seller, loading: sellerLoading } = useSeller()
  const lang = useLangStore(state => state.lang)

  const copy = (en: string, kiswahili: string) =>sellerCopy(lang,en,kiswahili)
  const linkedOrder = useSearchParams().get('order') ?? ''
  const [search, setSearch] = useState(linkedOrder)
  const [committedSearch, setCommittedSearch] = useState(linkedOrder)
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const opener = useRef<HTMLButtonElement|null>(null)
  const [activeId, setActiveId] = useState<string | null>(linkedOrder || null)
  const [note, setNote] = useState('')
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [mutationError, setMutationError] = useState<string | null>(null)
  const request = useOrders({ page, limit: 20, search: committedSearch, status })
  const update = useUpdateOrderStatus()
  const orders = request.data?.orders ?? []
  const pagination = request.data?.pagination
  const active = orders.find(order => order.id === activeId)
  const pending = update.isPending || request.isPlaceholderData

  useEffect(() => {
    if (search === committedSearch) return
    const timer = setTimeout(() => { setCommittedSearch(search.trim()); setPage(1); setActiveId(null) }, 250)
    return () => clearTimeout(timer)
  }, [search, committedSearch])

  function selectOrder(id: string | null) { setActiveId(id); setNote(''); setConfirmCancel(false); setMutationError(null) }
  async function changeStatus(order: Order, next: OrderStatus) {
    setMutationError(null)
    try {
      await update.mutateAsync({ orderId: order.id, status: next, note: note.trim() })
      toast.success(copy('Order updated','Agizo limesasishwa'))
      selectOrder(null)
    } catch (err) { setMutationError(copy('Please try again','Jaribu tena')) }
  }
  function exportPage() {
    if (!seller) return
    const rows = [[copy('Order ID','Namba ya agizo'),copy('Recipient','Mpokeaji'),copy('Date','Tarehe'),copy('Seller items subtotal','Jumla ndogo ya bidhaa za duka'),copy('Status','Hali')], ...orders.map(order => [order.id, order.delivery_name, formatDate(order.created_at,lang), orderTotal(order, seller.id), order.status])]
    const url = URL.createObjectURL(new Blob([rows.map(row => row.map(csvCell).join(',')).join('\n')], { type:'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a'); anchor.href=url; anchor.download='orders-page-'+page+'.csv'; anchor.click(); URL.revokeObjectURL(url)
  }

  if (sellerLoading) return <PageLoader />
  if (!seller) return <div className="p-5"><Link href="/seller/settings?onboarding=true" className="btn-primary">{copy('Create your store','Unda duka lako')}</Link></div>

  return (
    <section className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8 space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">{copy('Orders','Maagizo')}</h1><p aria-live="polite" className="text-sm text-muted-foreground">{pagination ? sellerCopy(lang,"{0} matching orders","Maagizo {0}",[pagination.total]) : copy('Manage your customer orders','Dhibiti maagizo ya wateja')}</p></div>
        <button onClick={exportPage} disabled={!orders.length || pending} className="btn-secondary gap-2"><Download className="h-4 w-4" />{copy('Export page','Pakua ukurasa')}</button>
      </header>
      <div className="relative"><Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><input aria-label={copy('Search orders','Tafuta maagizo')} value={search} onChange={e=>setSearch(e.target.value)} placeholder={copy('Order ID, name or address','Namba, jina au anwani')} className="input pl-10 w-full min-h-11" /></div>
      <div aria-label={copy('Filter order status','Chuja hali za maagizo')} className="flex overflow-x-auto gap-1.5 pb-1">
        {TABS.map(([value,en,kiswahili]) => <button key={value} aria-pressed={status===value} onClick={()=>{setStatus(value);setPage(1);selectOrder(null)}} className={'whitespace-nowrap rounded-full border min-h-10 px-4 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-brand-500 '+(status===value?'bg-foreground text-background border-foreground':'bg-card border-border text-muted-foreground')}>{copy(en,kiswahili)}</button>)}
      </div>
      {request.error ? <div className="card p-5" role="alert"><p>{copy('Orders could not be loaded.','Imeshindwa kupakia maagizo.')}</p><button className="btn-secondary mt-3 gap-2" onClick={()=>request.refetch()}><RefreshCw className="h-4 w-4" />{copy('Retry','Jaribu tena')}</button></div> : request.isLoading ? (
        <div className="space-y-2" aria-label={copy('Loading orders','Inapakia maagizo')}>{[0,1,2].map(i=><div key={i} className="h-20 card bg-muted motion-safe:animate-pulse" />)}</div>
      ) : !orders.length ? (
        <div className="card p-10 text-center"><ShoppingBag className="h-8 w-8 mx-auto text-muted-foreground mb-3" /><h2 className="font-semibold">{copy('No matching orders','Hakuna maagizo')}</h2><p className="text-sm text-muted-foreground mt-1">{copy('Try another filter or wait for your next order.','Jaribu kichujio kingine au subiri agizo jipya.')}</p></div>
      ) : <ul aria-busy={request.isFetching} className="card divide-y divide-border overflow-hidden">
        {orders.map(order => <li key={order.id}>
          <button type="button" disabled={pending} onClick={e=>{opener.current=e.currentTarget;selectOrder(order.id)}} className="w-full p-4 flex items-center gap-3 text-left hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500 transition-colors">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-sm">#{order.id.slice(-8).toUpperCase()}</p>
              <p className="text-sm truncate text-muted-foreground">{order.delivery_name || copy('Customer','Mteja')} · {formatDate(order.created_at,lang)}</p>
              <p className="text-sm font-medium mt-1 tabular-nums">{formatTZS(orderTotal(order,seller.id),lang)}</p>
            </div>
            <OrderStatusBadge status={order.status as OrderStatus} />
            <ArrowRight className="shrink-0 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </button>
        </li>)}
      </ul>}
      {!!pagination && pagination.totalPages>1 && <nav aria-label={copy('Order pages','Kurasa za maagizo')} className="flex items-center justify-between"><button onClick={()=>setPage(p=>p-1)} disabled={page===1||pending} className="btn-secondary"><ChevronLeft className="h-4 w-4" />{copy('Previous','Iliyopita')}</button><span className="text-sm text-muted-foreground">{page} / {pagination.totalPages}</span><button onClick={()=>setPage(p=>p+1)} disabled={page>=pagination.totalPages||pending} className="btn-secondary">{copy('Next','Ifuatayo')}<ChevronRight className="h-4 w-4" /></button></nav>}
      <Sheet open={!!active} onOpenChange={v=>{if(!v&&!update.isPending)selectOrder(null)}}>
        {active && <SellerActionSheet onCloseAutoFocus={e=>{if(opener.current){e.preventDefault();opener.current.focus()}}}>
          <SheetHeader><SheetTitle>#{active.id.slice(-8).toUpperCase()}</SheetTitle><SheetDescription>{formatDate(active.created_at,lang)} · {copy('Order details','Maelezo ya agizo')}</SheetDescription></SheetHeader>
          <div className="mt-5 space-y-5">
            <OrderStatusBadge status={active.status as OrderStatus} />
            <section><h3 className="font-semibold text-sm">{copy('Items from your store','Bidhaa kutoka dukani kwako')}</h3><div className="divide-y divide-border mt-2 border-y border-border">
            {(active.items??[]).filter(item=>item.seller_id===seller.id).map(item=><div key={item.id} className="py-3 flex items-center justify-between gap-2 text-sm"><p>{item.quantity} × {item.product?.name ?? copy('Product','Bidhaa')}</p><span className="shrink-0 tabular-nums">{formatTZS(item.total_price,lang)}</span></div>)}</div><div className="flex justify-between mt-3 font-semibold"><span>{copy('Store subtotal','Jumla ya duka')}</span><span>{formatTZS(orderTotal(active,seller.id),lang)}</span></div></section>
            <section><h3 className="font-semibold text-sm">{copy('Delivery','Usafirishaji')}</h3><p className="mt-2 text-sm break-words">{active.delivery_address}</p><p className="text-sm text-muted-foreground">{active.delivery_phone}</p></section>
            {active.status==='packed' && <ReadyForPickupButton orderId={active.id} sellerId={seller.id} sellerLatitude={(seller as any).latitude} sellerLongitude={(seller as any).longitude} sellerAddress={seller.store_name} deliveryAddress={active.delivery_address} suggestedFee={active.delivery_fee} />}
            {active.status==='out_for_delivery' && <p className="p-3 rounded-lg bg-muted text-sm">{copy('The rider will complete delivery.','Dereva atakamilisha usafirishaji.')}</p>}
            {(active.payment_confirmed||active.payment_method==='cod')&&!!SELLER_NEXT_STATUS[active.status] && <label className="block text-sm font-medium">{copy('Note (optional)','Maelezo (hiari)')}<textarea className="input mt-2 min-h-20 w-full" value={note} onChange={e=>setNote(e.target.value)} maxLength={500} /></label>}
            {mutationError && <p className="text-sm text-destructive" role="alert">{mutationError}</p>}
            {!active.payment_confirmed&&active.payment_method!=='cod'&&!!SELLER_NEXT_STATUS[active.status]&&<p role="status" className="text-sm">{copy('Waiting for online payment','Inasubiri malipo ya mtandaoni')}</p>}
            {(active.payment_confirmed||active.payment_method==='cod')&&!!SELLER_NEXT_STATUS[active.status] && <button disabled={update.isPending} onClick={()=>changeStatus(active,SELLER_NEXT_STATUS[active.status]!)} className="btn-primary w-full min-h-11">{update.isPending ? copy('Updating…','Inasasishwa…') : active.status==='pending'?copy('Confirm order','Thibitisha agizo'):copy('Mark as packed','Tayari kusafirishwa')}</button>}
            {CAN_CANCEL.includes(active.status) && active.payment_confirmed && <p className="text-sm text-muted-foreground">{copy('This order is paid. Contact support to arrange cancellation or refund.','Agizo limelipiwa. Wasiliana na msaada kuhusu kufuta au kurejesha pesa.')}</p>}
            {CAN_CANCEL.includes(active.status) && !active.payment_confirmed && (!confirmCancel ? <button disabled={update.isPending} onClick={()=>setConfirmCancel(true)} className="btn-secondary w-full">{copy('Cancel order','Futa agizo')}</button> : <div className="border rounded-lg p-3 space-y-3 border-destructive"><p className="text-sm">{copy('Cancel this customer order? This affects the buyer.','Futa agizo la mteja? Hii itaathiri mnunuzi.')}</p><div className="flex gap-2"><button disabled={update.isPending} onClick={()=>setConfirmCancel(false)} className="btn-secondary flex-1">{copy('Keep order','Hifadhi')}</button><button disabled={update.isPending} onClick={()=>changeStatus(active,'cancelled')} className="btn-danger flex-1">{copy('Confirm cancellation','Thibitisha kufuta')}</button></div></div>)}
          </div>
        </SellerActionSheet>}
      </Sheet>
    </section>
  )
}
