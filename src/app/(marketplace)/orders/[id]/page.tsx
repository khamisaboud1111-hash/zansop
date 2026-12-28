
import { marketplaceCopy } from '@/i18n/marketplace-copy'
import { createServerClient } from '@/lib/supabase/server'
import {cookies} from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import Image from 'next/image'
import { Package, CheckCircle2, ArrowUpRight, Star } from 'lucide-react'
import Link from 'next/link'
import { orderCopy, orderStage } from '@/components/order/orderPresentation'
import OrderTracker, { OrderProgress } from '@/components/order/OrderTracker'
import { formatTZS, formatDate, DELIVERY_ZONES, PAYMENT_METHODS } from '@/utils'
import { OrderStatusBadge } from '@/components/ui/Badge'
import LText from '@/components/shared/LText'
import { PageHeader } from '@/components/shared/PageHeader'
import PayNowButton from '@/components/order/PayNowButton'
import OrderReviewSection from '@/components/reviews/OrderReviewSection'
import OrderLiveMapSection from '@/components/delivery/OrderLiveMapSection'


export default async function OrderPage({ params }: { params: { id: string } }) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login?redirect='+encodeURIComponent('/orders/'+params.id))

  const { data: order, error } = await supabase
    .from('orders')
    .select(`
      *,
      items:order_items(*, product:products(*, images:product_images(*)), seller:sellers(store_name)),
      tracking:order_tracking(*)
    `)
    .eq('id', params.id)
    .eq('buyer_id', user.id)
    .maybeSingle() as { data: any; error: any }

  if (error) throw new Error('Unable to load order details')
  if (!order) notFound()

  // PostgREST no longer accepts "order:" inside an embed, so the tracking
  // rows are sorted here. Without this the whole select failed to parse and
  // the page answered 404 for every order.
  if (Array.isArray(order.tracking)) {
    order.tracking = [...order.tracking].sort(
      (a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )
  }

  const zone = DELIVERY_ZONES[order.delivery_zone as keyof typeof DELIVERY_ZONES]
  const value=cookies().get('lang')?.value; const lang = value==='en'||value==='fr'||value==='ar'?value:'sw'
  const c=(en:string,sw:string,fr:string,ar:string)=>orderCopy(lang,en,sw,fr,ar)
  const stage=orderStage(lang,order.status)
  const delivered=order.status==='delivered'
  const payment=order.payment_method==='cod'?(marketplaceCopy(lang,"Cash on delivery","Lipa ukipokea")):
    order.payment_reference?.startsWith('zanshop-')?(marketplaceCopy(lang,"Online payment","Malipo ya mtandaoni")):PAYMENT_METHODS.find(p=>p.id===order.payment_method)?.label

  return (
    <main className="pb-20 sm:pb-8 min-h-screen">
      <div className="page-container py-4 sm:py-8 max-w-2xl">
        <PageHeader
          title={<><LText k="orderNumber" /> #{order.id.slice(-8).toUpperCase()}</>}
          subtitle={<><LText k="orderDate" /> {formatDate(order.created_at,lang)}</>}
          backHref="/orders"
          backLabel={<LText k="orders" />}
          actions={<OrderStatusBadge status={order.status} />}
          className="mb-6"
        />

        {!['delivered','cancelled','refunded'].includes(order.status)&&<OrderLiveMapSection key={order.id} orderId={order.id} status={order.status} paid={order.payment_confirmed} paymentMethod={order.payment_method}/>}
        {delivered&&<section className="mb-4 overflow-hidden rounded-[24px] border border-border bg-card">
          <div className="bg-[#17483c] p-5 text-white sm:p-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold"><span className="size-2 rounded-full bg-[#d2e7ac]"/>{c('Completed','Limekamilika','Terminée','مكتمل')}</span>
            <h2 className="mt-4 text-2xl font-bold tracking-tight">{stage.title}</h2><p className="mt-1 text-sm text-white/80">{stage.subtitle}</p>
            <div className="mt-5"><OrderProgress status={order.status} lang={lang} inverse/></div>
          </div>
          <div className="p-5 text-center sm:p-7">
            <div className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"><CheckCircle2 className="size-9" aria-hidden/></div>
            <p className="mt-3 text-lg font-semibold">{c('Delivery complete','Usafirishaji umekamilika','Livraison terminée','اكتمل التوصيل')}</p>
            <p className="mt-1 text-sm text-muted-foreground">{c('Tell us how your order went.','Tuambie jinsi agizo lako lilivyokuwa.','Dites-nous comment s’est passée votre commande.','أخبرنا عن تجربتك مع الطلب.')}</p>
            <div className="mt-5 grid gap-2 sm:grid-cols-2"><a href="#order-review" className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#17483c] px-4 font-semibold text-white hover:opacity-90"><Star className="size-4" aria-hidden/>{c('Rate your order','Tathmini agizo','Noter la commande','قيّم طلبك')}</a><Link href="/" className="flex min-h-12 items-center justify-center gap-2 rounded-full border border-border font-semibold hover:bg-muted"><ArrowUpRight className="size-4" aria-hidden/>{c('Back to shop','Rudi dukani','Retour à la boutique','العودة للتسوق')}</Link></div>
          </div>
        </section>}
        <div className="mb-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
          <h2 className="mb-4 font-semibold text-foreground"><LText k="orderStatus" /></h2>
          <OrderTracker currentStatus={order.status} tracking={order.tracking} hideProgress/>
        </div>

        {/* Items */}
        <div className="bg-card border border-border rounded-2xl p-4 mb-4">
          <h2 className="font-semibold text-sm text-foreground mb-4"><LText k="items" /> ({order.items?.length})</h2>
          <div className="space-y-4 divide-y divide-border">
            {order.items?.map((item: any) => {
              const img = item.product?.images?.find((i: any) => i.is_primary) ?? item.product?.images?.[0]
              return (
                <div key={item.id} className="flex gap-3 pt-4 first:pt-0">
                  <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-muted flex-shrink-0">
                    {img ? <Image src={img.url} alt={item.product?.name ?? ''} fill sizes="56px" className="object-cover" /> : <Package className="absolute inset-0 m-auto w-5 h-5 text-muted-foreground" />}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm text-foreground">{item.product?.name}</p>
                    <p className="text-xs text-muted-foreground"><LText k="quantity" />: {item.quantity}</p>
                  </div>
                  <p className="font-bold text-sm text-foreground">{formatTZS(item.total_price,lang)}</p>
                </div>
              )
            })}
          </div>
        </div>

        {/* Summary */}
        <div className="bg-card border border-border rounded-2xl p-4 mb-4">
          <h2 className="font-semibold text-sm text-foreground mb-3"><LText k="orderSummary" /></h2>
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-muted-foreground"><span><LText k="items" /></span><span>{formatTZS(order.subtotal,lang)}</span></div>
            <div className="flex justify-between text-muted-foreground"><span><LText k="shipping" /></span><span>{formatTZS(order.delivery_fee,lang)}</span></div>
            <div className="flex justify-between font-bold text-foreground pt-1.5 border-t border-border">
              <span><LText k="total" /></span><span>{formatTZS(order.total_amount,lang)}</span>
            </div>
          </div>
        </div>

        {/* Delivery & payment */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="bg-card border border-border rounded-2xl p-4">
            <h2 className="font-semibold text-xs text-muted-foreground uppercase tracking-wide mb-2"><LText k="delivery" /></h2>
            <p className="font-semibold text-sm text-foreground">{order.delivery_name}</p>
            <p className="text-xs text-muted-foreground">{order.delivery_phone}</p>
            <p className="text-xs text-muted-foreground mt-1">{lang==='sw'?zone?.nameSw:zone?.nameEn}</p>
            <p className="text-xs text-muted-foreground">{order.delivery_address}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <h2 className="font-semibold text-xs text-muted-foreground uppercase tracking-wide mb-2"><LText k="payment" /></h2>
            <p className="font-semibold text-sm text-foreground">{payment ?? order.payment_method}</p>
            {order.payment_reference && <p className="break-all text-xs text-muted-foreground mt-1">Ref: {order.payment_reference}</p>}
            <span className={`mt-2 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${order.payment_confirmed ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-muted text-muted-foreground'}`}>
              {!order.payment_confirmed&&order.payment_method==='cod'&&order.status==='delivered'?(marketplaceCopy(lang,"Payment unverified","Malipo hayajathibitishwa")):<LText k={order.payment_confirmed ? 'confirmed' : 'pending'} />}
            </span>
            {!order.payment_confirmed && order.payment_method !== 'cod' && !['cancelled','refunded','delivered'].includes(order.status) && (
              <div>
                <PayNowButton orderId={order.id} />
              </div>
            )}
          </div>
        </div>

        {delivered && (
          <div id="order-review" className="scroll-mt-24"><OrderReviewSection
            orderId={order.id}
            buyerId={order.buyer_id}
            items={(order.items ?? []).map((item: any) => ({
              product_id: item.product_id,
              product_name: item.product?.name ?? '',
              seller_id: item.seller_id,
              seller_name: item.seller?.store_name ?? '',
            }))}
          /></div>
        )}
      </div>
    </main>
  )
}
