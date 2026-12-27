'use client'

import { useAdminCopy } from '@/i18n/admin-copy'

import { useCallback, useMemo } from 'react'
import Link from 'next/link'
import { Store, Package, ShoppingBag, ArrowUpRight, ShieldCheck, Bike, RefreshCw, Wallet, ChevronRight } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { AdminPage, AdminLoadError } from '@/components/admin/AdminUI'
import { readAdminPages, useAdminQuery } from '@/components/admin/useAdminQuery'
import { OrderStatusBadge, SellerStatusBadge } from '@/components/ui/Badge'
import { formatTZS, formatDate } from '@/utils'
import type { SellerStatus } from '@/types'

type RecentOrder = {
  id: string; status: string; total_amount: number; created_at: string;
  buyer?: { full_name: string } | null
}
type PendingSeller = { id: string; store_name: string; status: SellerStatus; created_at: string }
type Dashboard = {
  totalSellers: number; pendingSellers: number; totalProducts: number;
  pendingProducts: number; totalOrders: number; paidGross: number;
  pendingDocs: number; pendingRiders: number; unpaidCommissions: number;
  recentOrders: RecentOrder[]; pendingSellerRows: PendingSeller[]
}

export default function AdminDashboardPage() {
  const { lang, c: copy } = useAdminCopy()
  const supabase = useMemo(() => createClient(), [])
  const query = useCallback(async () => {
    const [sellers, pendingSellerCount, products, pendingProductCount, orders,
      pendingDocs, pendingRiders, paidRows, unpaidRows, recentOrders, pendingSellerRows] = await Promise.all([
      supabase.from('sellers').select('id', { count: 'exact', head: true }),
      supabase.from('sellers').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('products').select('id', { count: 'exact', head: true }),
      supabase.from('products').select('id', { count: 'exact', head: true }).eq('status', 'draft'),
      supabase.from('orders').select('id', { count: 'exact', head: true }),
      supabase.from('seller_verification_documents').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('rider_profiles').select('id', { count: 'exact', head: true }).eq('is_verified', false).eq('account_status', 'active'),
      readAdminPages<{total_amount:number}>((from, to) => supabase.from('orders').select('total_amount').eq('payment_confirmed', true).not('status','in','(cancelled,refunded)').order('id').range(from,to)),
      readAdminPages<{commission_amount:number}>((from,to) => supabase.from('commissions').select('commission_amount').eq('is_paid',false).order('id').range(from,to)),
      supabase.from('orders').select('id,status,total_amount,created_at,buyer:profiles(full_name)').order('created_at', { ascending: false }).limit(5),
      supabase.from('sellers').select('id,store_name,status,created_at').eq('status', 'pending').order('created_at', { ascending: false }).limit(5),
    ])
    const resultError = [sellers, pendingSellerCount, products, pendingProductCount, orders,pendingDocs,pendingRiders,paidRows,unpaidRows,recentOrders,pendingSellerRows].find(x=>x.error)?.error
    if (resultError) return { data: null, error: resultError }
    const dashboard: Dashboard = {
      totalSellers:sellers.count ?? 0, pendingSellers:pendingSellerCount.count ?? 0,
      totalProducts:products.count ?? 0, pendingProducts:pendingProductCount.count ?? 0, totalOrders:orders.count ?? 0,
      pendingDocs:pendingDocs.count ?? 0, pendingRiders:pendingRiders.count ?? 0,
      paidGross:(paidRows.data ?? []).reduce((sum,row)=>sum+Number(row.total_amount),0),
      unpaidCommissions:(unpaidRows.data ?? []).reduce((sum,row)=>sum+Number(row.commission_amount),0),
      recentOrders:(recentOrders.data ?? []) as unknown as RecentOrder[],
      pendingSellerRows:(pendingSellerRows.data ?? []) as PendingSeller[]
    }
    return { data:[dashboard], error:null }
  }, [supabase])
  const { rows, error, loading, load } = useAdminQuery(query)
  const stats = rows[0]
  const queue = stats ? [
    { label:copy("Maombi ya maduka"), count:stats.pendingSellers, href:'/admin/sellers', icon:Store },
    { label:copy("Bidhaa za rasimu"), count:stats.pendingProducts, href:'/admin/products', icon:Package },
    { label:copy("Hati zinazosubiri"), count:stats.pendingDocs, href:'/admin/verification', icon:ShieldCheck },
    { label:copy("Maombi ya madereva"), count:stats.pendingRiders, href:'/admin/riders', icon:Bike },
  ] : []

  return <AdminPage title={copy("Dashibodi")} description={copy("Muhtasari wa soko na kazi zinazohitaji ukaguzi.")}
    action={<button onClick={load} disabled={loading} className="btn-secondary min-h-11 gap-2 px-3 text-sm"><RefreshCw className={`size-4 ${loading?'motion-safe:animate-spin':''}`} aria-hidden />{copy("Onyesha upya")}</button>}>
    {loading ? <div role="status" aria-label={copy("Inapakia")} className="grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({length:4},(_,i)=><div key={i} className="h-32 rounded-xl border border-border bg-muted/60 motion-safe:animate-pulse" />)}</div>
      : error || !stats ? <AdminLoadError retry={load} message={copy("Takwimu hazijathibitishwa. Hakuna makadirio yaliyoonyeshwa.")} />
      : <>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-7">
          {[
            {label:copy("Wauzaji wote"), value:stats.totalSellers, icon:Store, href:'/admin/sellers'},
            {label:copy("Bidhaa zote"), value:stats.totalProducts, icon:Package, href:'/admin/products'},
            {label:copy("Maagizo yote"), value:stats.totalOrders, icon:ShoppingBag, href:'/admin/orders'},
            {label:copy("Malipo yaliyothibitishwa"), value:formatTZS(stats.paidGross, lang), icon:Wallet, href:'/admin/orders'},
          ].map(({label,value,icon:Icon,href})=><Link key={label} href={href} className="group min-w-0 rounded-xl border border-border bg-card p-3.5 sm:p-4 hover:border-brand-400 motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-brand-500">
            <div className="flex items-center justify-between gap-2 text-muted-foreground"><Icon className="w-4 h-4" aria-hidden/><ArrowUpRight className="w-3.5 h-3.5" aria-hidden/></div>
            <p className="mt-3 text-xs font-medium text-muted-foreground">{label}</p>
            <p className="mt-1 break-words text-lg sm:text-2xl font-bold tabular-nums tracking-tight">{value}</p>
          </Link>)}
        </div>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] mb-5">
          <section className="rounded-xl border border-border bg-card">
            <div className="p-4 border-b border-border"><h2 className="font-semibold text-foreground">{copy("Kazi za ukaguzi")}</h2><p className="text-xs mt-1 text-muted-foreground">{copy("Fungua kundi linalohitaji hatua.")}</p></div>
            <div className="divide-y divide-border">
              {queue.map(({label, count, href, icon:Icon})=><Link key={href} href={href} className="flex items-center gap-3 px-4 py-3 min-h-14 hover:bg-muted/50 motion-safe:transition-colors">
                <Icon className="size-4 text-muted-foreground" aria-hidden/><span className="flex-1 text-sm font-medium">{label}</span>
                <span className={`rounded-full px-2.5 py-1 text-xs tabular-nums font-semibold ${count?'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200':'bg-muted text-muted-foreground'}`}>{count}</span>
                <ChevronRight className="size-4 text-muted-foreground" aria-hidden/>
              </Link>)}
            </div>
            <Link href="/admin/commissions" className="border-t border-border flex flex-wrap items-center gap-3 p-4 min-h-14 hover:bg-muted/50">
              <Wallet className="size-4 text-muted-foreground" aria-hidden/><span className="flex-1 text-sm font-medium">{copy("Kamisheni isiyolipwa")}</span><strong className="text-sm">{formatTZS(stats.unpaidCommissions, lang)}</strong><ChevronRight className="size-4 text-muted-foreground" aria-hidden/>
            </Link>
          </section>
          <section className="rounded-xl border border-border bg-card">
            <div className="p-4 border-b border-border flex items-center justify-between gap-2"><h2 className="font-semibold text-foreground">{copy("Maagizo ya hivi karibuni")}</h2><Link href="/admin/orders" className="text-sm font-semibold text-brand-600 dark:text-brand-300">{copy("Yote →")}</Link></div>
            {stats.recentOrders.length === 0 ? <p className="p-5 text-sm text-muted-foreground">{copy("Bado hakuna maagizo.")}</p> :
              <div className="divide-y divide-border">{stats.recentOrders.map(order=><Link key={order.id} href="/admin/orders" className="flex flex-wrap justify-between gap-3 p-4 min-h-16 hover:bg-muted/50">
                <div className="min-w-0"><p className="font-semibold text-sm">#{order.id.slice(-8).toUpperCase()}</p><p className="text-xs text-muted-foreground mt-1">{order.buyer?.full_name || copy("Mteja")} · {formatDate(order.created_at, lang)}</p></div>
                <div className="text-end"><p className="mb-1 text-sm font-semibold tabular-nums">{formatTZS(order.total_amount, lang)}</p><OrderStatusBadge status={order.status}/></div>
              </Link>)}</div>}
          </section>
        </div>
        <section className="rounded-xl border border-border bg-card">
          <div className="p-4 border-b border-border flex items-center justify-between"><h2 className="font-semibold">{copy("Wauzaji wanaosubiri")}</h2><Link href="/admin/sellers" className="text-sm font-semibold text-brand-600 dark:text-brand-300">{copy("Wote →")}</Link></div>
          {stats.pendingSellerRows.length === 0 ? <p className="p-5 text-sm text-muted-foreground">{copy("Hakuna maombi mapya.")}</p> : <div className="divide-y divide-border">{stats.pendingSellerRows.map(s=><Link key={s.id} href="/admin/sellers" className="flex flex-wrap justify-between items-center gap-3 p-4 min-h-14 hover:bg-muted/50">
            <div><p className="text-sm font-medium">{s.store_name}</p><p className="text-xs text-muted-foreground">{formatDate(s.created_at, lang)}</p></div><SellerStatusBadge status={s.status}/>
          </Link>)}</div>}
        </section>
      </>}
  </AdminPage>
}
