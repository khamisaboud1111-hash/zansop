'use client'

import { useCallback, useMemo, useState } from 'react'
import { ShoppingBag, Search, ChevronRight } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { AdminPage, AdminFilter, AdminLoadError } from '@/components/admin/AdminUI'
import { useAdminQuery, readAdminPages } from '@/components/admin/useAdminQuery'
import { OrderStatusBadge } from '@/components/ui/Badge'
import { EmptyState, LoadingSpinner } from '@/components/ui'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { formatTZS, formatDate } from '@/utils'
import type { Order, OrderStatus } from '@/types'

export default function AdminOrdersPage() {
  const supabase = useMemo(() => createClient(), [])
  const [filter, setFilter] = useState<'all' | OrderStatus>('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Order | null>(null)
  const query = useCallback(() => readAdminPages<Order>((from,to) => {
    let q = supabase.from('orders').select('*, buyer:profiles(full_name, phone), items:order_items(id)')
      .order('created_at',{ascending:false}).order('id',{ascending:false})
    if (filter !== 'all') q = q.eq('status',filter)
    return q.range(from,to)
  }), [supabase,filter])
  const { rows: orders, loading, error, load } = useAdminQuery(query)
  const term = search.trim().toLowerCase().replace(/^#/, '')
  const visible = orders.filter(o => !term || [o.id,o.buyer?.full_name,o.delivery_name,o.delivery_phone].some(value=>value?.toLowerCase().includes(term)))

  return <AdminPage title="Maagizo yote" description="Fuatilia kila agizo kutoka kwa mteja hadi usafirishaji.">
    <div className="mb-4 flex items-center gap-2 rounded-xl border border-border bg-card px-3">
      <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden/>
      <input aria-label="Tafuta agizo" placeholder="Tafuta namba ya agizo au jina la mteja" value={search} onChange={e=>setSearch(e.target.value)} className="min-h-11 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" type="search"/>
    </div>
    <AdminFilter value={filter} onChange={setFilter} options={[{value:'all',label:'Zote'},{value:'pending',label:'Inasubiri'},{value:'confirmed',label:'Imethibitishwa'},{value:'packed',label:'Imepakiwa'},{value:'out_for_delivery',label:'Inasafirishwa'},{value:'delivered',label:'Imefika'},{value:'cancelled',label:'Imeghairiwa'},{value:'refunded',label:'Imerejeshwa'}]}/>
    {loading ? <div className="py-12"><LoadingSpinner/></div> : error ? <AdminLoadError message="Maagizo hayajathibitishwa. Jaribu tena." retry={load}/> : !visible.length ?
      <EmptyState icon={<ShoppingBag className="size-7"/>} title={term?'Hakuna agizo linalolingana':'Hakuna maagizo'} description={term?'Jaribu jina au namba tofauti.':undefined}/> :
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="px-4 py-3 border-b border-border text-sm text-muted-foreground">{visible.length} maagizo</div>
        <div className="divide-y divide-border">
          {visible.map(order=><button type="button" key={order.id} onClick={()=>setSelected(order)} className="grid w-full text-left grid-cols-[minmax(0,1fr)_auto_auto] gap-2 sm:gap-5 items-center px-4 py-3.5 min-h-20 hover:bg-muted/50 motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-brand-500">
            <div className="min-w-0"><p className="font-semibold text-sm">#{order.id.slice(-8).toUpperCase()}</p><p className="truncate text-xs text-muted-foreground mt-1">{order.buyer?.full_name || order.delivery_name || 'Mteja'}</p><p className="text-xs text-muted-foreground">{formatDate(order.created_at)}</p></div>
            <div className="min-w-0 text-right"><p className="text-sm font-semibold tabular-nums mb-1">{formatTZS(order.total_amount)}</p><OrderStatusBadge status={order.status}/></div>
            <ChevronRight className="size-4 text-muted-foreground" aria-hidden/>
          </button>)}
        </div>
      </div>}
    <Sheet open={!!selected} onOpenChange={open=>{if(!open)setSelected(null)}}>
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto z-[60] bg-card motion-reduce:animate-none">
        <SheetHeader><SheetTitle>Agizo #{selected?.id.slice(-8).toUpperCase()}</SheetTitle><SheetDescription>{selected ? formatDate(selected.created_at) : ''}</SheetDescription></SheetHeader>
        {selected && <div className="space-y-4 mt-6">
          <div className="flex flex-wrap items-center gap-2"><OrderStatusBadge status={selected.status}/><span className={`rounded-full px-3 py-1 text-xs font-semibold ${selected.payment_confirmed?'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200':'bg-muted text-muted-foreground'}`}>{selected.payment_confirmed?'Malipo yamethibitishwa':'Malipo hayajathibitishwa'}</span></div>
          <section className="rounded-xl border border-border p-4"><h3 className="font-semibold text-sm mb-3">Taarifa za mteja</h3><p>{selected.delivery_name || selected.buyer?.full_name || '—'}</p><p className="text-sm text-muted-foreground break-words mt-1">{selected.delivery_phone || selected.buyer?.phone || '—'}</p><p className="text-sm text-muted-foreground break-words mt-1">{selected.delivery_address || '—'}</p></section>
          <section className="rounded-xl border border-border p-4">
            <h3 className="font-semibold text-sm mb-3">Muhtasari wa agizo</h3>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3"><dt>Rekodi za bidhaa</dt><dd>{selected.items?.length ?? 0}</dd></div>
              <div className="flex justify-between gap-3"><dt>Bidhaa</dt><dd>{formatTZS(selected.subtotal)}</dd></div>
              <div className="flex justify-between gap-3"><dt>Usafirishaji</dt><dd>{formatTZS(selected.delivery_fee)}</dd></div>
              <div className="flex justify-between gap-3 border-t border-border font-semibold pt-3"><dt>Jumla</dt><dd>{formatTZS(selected.total_amount)}</dd></div>
              <div className="flex justify-between gap-3 text-muted-foreground"><dt>Njia ya malipo</dt><dd>{selected.payment_method?.replace(/_/g,' ') || '—'}</dd></div>
            </dl>
          </section>
        </div>}
      </SheetContent>
    </Sheet>
  </AdminPage>
}
