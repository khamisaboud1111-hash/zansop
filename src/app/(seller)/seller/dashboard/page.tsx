'use client'


import { sellerCopy } from '@/i18n/seller-copy'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Bell, Package, Plus, RefreshCw, ShoppingBag, Wallet, ShieldCheck } from 'lucide-react'
import { useSeller } from '@/hooks/useSeller'
import { useDashboardStats, useOrders } from '@/lib/query/hooks'
import { useNotifications } from '@/hooks/useNotifications'
import { formatTZS, formatDate } from '@/utils'
import { PageLoader } from '@/components/ui'
import { OrderStatusBadge } from '@/components/ui/Badge'
import type { OrderStatus } from '@/types'
import { useLangStore } from '@/store'

export default function SellerDashboardPage() {
  const { seller, loading } = useSeller()
  const { data: stats, isLoading, error, refetch } = useDashboardStats()
  const recent = useOrders({ page: 1, limit: 5 })
  const { unreadCount } = useNotifications()
  const lang = useLangStore(state => state.lang)

  const copy = (en: string, kiswahili: string) =>sellerCopy(lang,en,kiswahili)

  if (loading) return <PageLoader />
  if (!seller) return (
    <section className="p-6 max-w-lg mx-auto">
      <div className="card p-6">
        <h1 className="font-semibold text-xl">{copy('Set up your store', 'Tengeneza duka lako')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{copy('Create your store profile before selling.', 'Unda maelezo ya duka kabla ya kuanza kuuza.')}</p>
        <Link href="/seller/settings?onboarding=true" className="btn-primary inline-flex mt-5 gap-2">{copy('Create store', 'Unda duka')} <ArrowRight className="h-4 w-4" /></Link>
      </div>
    </section>
  )

  return (
    <section className="p-4 sm:p-6 lg:p-8 mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground truncate max-w-[60vw]">{seller.store_name}</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">{copy('Store overview', 'Muhtasari wa duka')}</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/seller/notifications" aria-label={copy('Notifications', 'Arifa')} className="relative flex items-center justify-center rounded-xl border border-border bg-card w-11 h-11">
            <Bell className="w-5 h-5" />
            {!!unreadCount && <span className="absolute -top-1 -right-1 rounded-full bg-brand-600 text-white px-1.5 text-[10px]">{unreadCount > 9 ? '9+' : unreadCount}</span>}
          </Link>
          <Link href="/seller/products/new" className="btn-primary inline-flex gap-2 min-h-11"><Plus className="h-4 w-4" />{copy('Add product', 'Ongeza bidhaa')}</Link>
        </div>
      </header>
      {error && <div role="alert" className="card p-4 flex flex-wrap items-center justify-between gap-3"><p className="text-sm">{copy('Store totals could not be loaded.', 'Takwimu za duka hazijapakiwa.')}</p><button className="btn-secondary gap-2" onClick={() => refetch()}><RefreshCw className="h-4 w-4" />{copy('Retry', 'Jaribu tena')}</button></div>}
      {isLoading && <div aria-label={copy("Loading store statistics","Inapakia takwimu za duka")} className="grid grid-cols-2 lg:grid-cols-4 gap-3">{[0,1,2,3].map(i => <div key={i} className="bg-muted h-28 rounded-xl motion-safe:animate-pulse" />)}</div>}
      {stats && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: copy('Delivered sales · 30d','Mauzo yaliyofikishwa · siku 30'), value: formatTZS(stats.totalRevenue,lang), href:'/seller/analytics', hint: copy('Last 30 days','Siku 30 zilizopita') },
              { label: copy('Orders · 30d','Maagizo · siku 30'), value: String(stats.totalOrders), href:'/seller/orders', hint: sellerCopy(lang,"{0} delivered","{0} yamefikishwa",[stats.completedOrders]) },
              { label: copy('Products','Bidhaa'), value: String(stats.totalProducts), href:'/seller/products', hint: sellerCopy(lang,"{0} need stock","{0} zina uhaba",[stats.lowStockProducts]) },
              { label: copy('Wallet balance','Salio la pochi'), value: formatTZS(stats.walletBalance,lang), href:'/seller/wallet', hint: copy('Available balance','Salio linalopatikana') },
            ].map(metric => <Link key={metric.href} href={metric.href} className="card p-4 min-w-0 focus-visible:ring-2 focus-visible:ring-brand-500 hover:border-brand-500 transition-colors">
              <div className="flex items-start justify-between gap-2 text-xs text-muted-foreground"><span>{metric.label}</span><ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0" /></div>
              <p className="mt-2 text-lg sm:text-xl lg:text-2xl font-semibold tabular-nums break-words">{metric.value}</p><p className="mt-1 text-xs text-muted-foreground">{metric.hint}</p>
            </Link>)}
          </div>
          <section className="card overflow-hidden">
            <header className="p-4 sm:px-5 border-b border-border"><h2 className="font-semibold">{copy('Needs your attention', 'Inahitaji hatua yako')}</h2></header>
            {[
              { icon: ShoppingBag, count: stats.pendingOrders, label: copy('Orders to prepare / dispatch','Maagizo ya kuandaa au kusafirisha'), href:'/seller/orders' },
              { icon: Package, count: stats.lowStockProducts, label: copy('Products running low','Bidhaa zinazokaribia kuisha'), href:'/seller/products' },
              { icon: Wallet, count: stats.pendingWithdrawals, label: copy('Pending withdrawals','Maombi ya kutoa pesa'), href:'/seller/wallet', money:true },
            ].map(item => <Link key={item.href} href={item.href} className="flex items-center gap-3 p-4 sm:px-5 border-b last:border-b-0 border-border hover:bg-muted/50 transition-colors">
              <item.icon aria-hidden="true" className="w-5 h-5 text-muted-foreground shrink-0" /><span className="flex-1 text-sm font-medium">{item.label}</span>
              <span className="text-sm tabular-nums font-semibold">{item.money ? formatTZS(item.count,lang) : item.count}</span><ArrowRight aria-hidden="true" className="w-4 h-4 text-muted-foreground" />
            </Link>)}
          </section>
        </>
      )}
      <section className="card overflow-hidden">
        <header className="p-4 sm:px-5 border-b border-border flex items-center justify-between gap-3">
          <h2 className="font-semibold">{copy('Recent orders','Maagizo ya hivi karibuni')}</h2>
          <Link href="/seller/orders" className="text-sm font-medium text-brand-600 dark:text-brand-300 inline-flex gap-1 items-center">{copy('View all','Ona yote')}<ArrowRight className="h-4 w-4" /></Link>
        </header>
        {recent.isLoading ? <p className="p-5 text-sm text-muted-foreground">{copy('Loading orders…','Inapakia maagizo…')}</p> : recent.error ? <div className="p-5 text-sm"><p role="alert">{copy('Could not load recent orders.','Maagizo hayajapakiwa.')}</p><button className="btn-secondary mt-3" onClick={() => recent.refetch()}>{copy('Retry','Jaribu tena')}</button></div> : !recent.data?.orders.length ? <p className="p-5 text-sm text-muted-foreground">{copy('Your first customer order will appear here.','Agizo la kwanza la mteja litaonekana hapa.')}</p> : (
          <ul className="divide-y divide-border">{recent.data.orders.map(order => <li key={order.id}>
            <Link href={'/seller/orders?order=' + encodeURIComponent(order.id)} className="flex items-center justify-between gap-3 p-4 sm:px-5 hover:bg-muted/50 transition-colors">
              <div className="min-w-0"><p className="font-medium text-sm">#{order.id.slice(-8).toUpperCase()}</p><p className="text-xs text-muted-foreground truncate">{formatDate(order.created_at,lang)}</p></div>
              <OrderStatusBadge status={order.status as OrderStatus} /><ArrowRight aria-hidden="true" className="w-4 h-4 shrink-0 text-muted-foreground" />
            </Link>
          </li>)}</ul>
        )}
      </section>
      {!seller.national_id_verified && <Link href="/seller/verification" className="card p-4 flex items-center gap-3 hover:border-brand-500 transition-colors"><ShieldCheck className="w-5 h-5 text-muted-foreground" /><span className="flex-1 text-sm">{copy('Manage store verification','Dhibiti uthibitisho wa duka')}</span><ArrowRight className="w-4 h-4" /></Link>}
    </section>
  )
}
