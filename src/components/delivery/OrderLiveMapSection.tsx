'use client'

import { useEffect,useState,useCallback,useRef } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import { Bike, CircleDot, Loader2, RefreshCw, Star, Navigation } from 'lucide-react'
import { useLangStore } from '@/store'
import type { MapPoint } from '@/components/admin/mapPoint'
import type {OrderStatus} from '@/types'
import { OrderProgress } from '@/components/order/OrderTracker'
import { orderCopy, orderStage } from '@/components/order/orderPresentation'

const LiveDeliveryMap=dynamic(()=>import('./LiveDeliveryMap'),{ssr:false})
type State = {
  order?:{status?:string; payment_confirmed?:boolean}
  delivery?:{id:string;status:string;pickup:MapPoint|null;dropoff:MapPoint|null}
  rider?:MapPoint&{ts:number}
  courier?:{name:string;plate:string|null;rating:number|null;completed:number|null}|null
}

export default function OrderLiveMapSection({orderId,status,paid,paymentMethod}:{orderId:string;status:OrderStatus;paid:boolean;paymentMethod?:string}) {
 const router=useRouter();const routerRef=useRef(router);routerRef.current=router
 const lang=useLangStore(s=>s.lang)
 const c=(en:string,sw:string,fr:string,ar:string)=>orderCopy(lang,en,sw,fr,ar)
 const [state,setState]=useState<State|null>(null)
 const [offline,setOffline]=useState(false)
 const [loading,setLoading]=useState(true)
 const control=useRef<AbortController|null>(null)
 const pending=useRef(false)
 const generation=useRef(0)
 const load=useCallback(async()=>{
  if(pending.current||document.hidden)return
  pending.current=true
  const current=generation.current
  const controller=new AbortController()
  control.current=controller
  try{
   const r=await fetch('/api/orders/'+orderId+'/tracking',{cache:'no-store',signal:controller.signal})
   if(!r.ok)throw new Error()
   const data:State=await r.json()
   if(current!==generation.current)return
   if(!data.order?.status)throw new Error()
   setState(data);setOffline(false)
   if(data.order.status!==status||data.order.payment_confirmed!==paid)routerRef.current.refresh()
  }catch{
   if(current===generation.current){setOffline(true);setState(null)}
  }finally{if(current===generation.current){pending.current=false;setLoading(false)}}
 },[orderId,status,paid])
 useEffect(()=>{
  generation.current++;pending.current=false;setState(null);setOffline(false);setLoading(true)
  void load();const timer=setInterval(load,15000);document.addEventListener('visibilitychange',load)
  return()=>{generation.current++;control.current?.abort();clearInterval(timer);document.removeEventListener('visibilitychange',load)}
 },[load])
 const delivery=state?.delivery
 const courier=state?.courier
 const stage=orderStage(lang,status,delivery?.status,!paid&&!!paymentMethod&&paymentMethod!=='cod')
 const mapAvailable=!!delivery?.pickup
 const assigned=!!delivery&&['accepted','picked_up'].includes(delivery.status)
 const waiting=status==='packed'&&!assigned
 return <section className="mb-4 overflow-hidden rounded-[24px] border border-border bg-card">
  {mapAvailable&&delivery?.pickup?<LiveDeliveryMap key={delivery.id} deliveryId={delivery.id} pickupLocation={delivery.pickup} deliveryLocation={delivery.dropoff} initialRiderLocation={state?.rider} compact routeLeg={delivery.status==='accepted'?'to_pickup':delivery.status==='picked_up'?'to_delivery':undefined}/>:
    <div className="relative flex min-h-[148px] items-center gap-5 overflow-hidden bg-[#17483c] px-5 py-6 text-white sm:min-h-[180px] sm:p-7">
      <div className="relative z-10 min-w-0 flex-1">
        <span className="text-xs font-medium text-white/75">{c('Delivery tracking','Ufuatiliaji wa usafirishaji','Suivi de livraison','تتبع التوصيل')}</span>
        <p className="mt-2 max-w-[24rem] text-xl font-semibold tracking-tight">{c('Track your delivery','Fuatilia usafirishaji','Suivez votre livraison','تتبع توصيل طلبك')}</p>
        <p className="mt-2 text-xs text-white/75">{c('The map appears when delivery locations are available.','Ramani itaonekana maeneo ya usafirishaji yatakapopatikana.','La carte s’affiche lorsque les positions sont disponibles.','تظهر الخريطة عندما تتوفر مواقع التوصيل.')}</p>
      </div>
      <div aria-hidden className="relative z-10 grid size-[76px] shrink-0 place-items-center rounded-[24px] border border-white/20 bg-white/10"><Navigation className="size-9 -rotate-6"/></div>
      <span aria-hidden className="absolute end-[-32px] top-[-60px] size-52 rounded-full border border-white/15"/><span aria-hidden className="absolute end-[-70px] top-[-95px] size-72 rounded-full border border-white/10"/>
    </div>}
  <div className="p-4 sm:p-6">
    <div className="flex items-center justify-between gap-3">
      <div role="status" className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
        {loading?<Loader2 className="size-3 motion-safe:animate-spin" aria-hidden/>: <CircleDot className={offline?'size-3 text-amber-600':'size-3 text-emerald-700 dark:text-emerald-400'} aria-hidden/>}
        {loading?c('Checking status','Tunahakiki hali','Vérification','جارٍ التحقق'):offline?c('Update unavailable','Taarifa haipatikani','Mise à jour indisponible','التحديث غير متاح'):c('Status updated','Hali imesasishwa','Statut actualisé','تم تحديث الحالة')}
      </div>
      <button type="button" onClick={load} disabled={loading} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2 text-xs font-medium text-muted-foreground hover:bg-muted disabled:opacity-50"><RefreshCw className="size-4" aria-hidden/>{c('Refresh','Sasisha','Actualiser','تحديث')}</button>
    </div>
    <h2 className="mt-3 text-2xl font-bold leading-tight tracking-tight">{stage.title}</h2>
    <p className="mt-1 text-sm text-muted-foreground">{stage.subtitle}</p>
    <div className="mt-5"><OrderProgress status={status} lang={lang}/></div>
    {offline&&<p role="alert" className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">{c('Could not update tracking. Please try again.','Hatujaweza kusasisha hali. Jaribu tena.','Impossible d’actualiser le suivi. Réessayez.','تعذر تحديث التتبع. حاول مجدداً.')}</p>}
    {courier&&<div className="mt-5 rounded-2xl border border-border bg-background p-4">
      <p className="mb-3 text-xs font-semibold text-muted-foreground">{c('Your rider','Dereva wako','Votre livreur','مندوبك')}</p>
      <div className="flex items-center gap-3"><div className="grid size-12 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"><Bike className="size-6" aria-hidden/></div><div className="min-w-0 flex-1"><p className="break-words font-semibold">{courier.name}</p><div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">{courier.rating!==null&&<span className="inline-flex items-center gap-1"><Star className="size-3.5 fill-amber-400 text-amber-500" aria-hidden/>{courier.rating.toFixed(1)}</span>}{courier.completed!==null&&<span>{courier.completed} {c('deliveries','usafirishaji','livraisons','عملية توصيل')}</span>}</div></div></div>
      {!!courier.plate&&<div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted p-3 text-sm"><span className="flex items-center gap-2 text-muted-foreground"><Bike className="size-4" aria-hidden/>{c('Registration','Namba ya usajili','Immatriculation','رقم التسجيل')}</span><span className="rounded-md bg-card px-2 py-1 font-mono text-xs font-semibold">{courier.plate}</span></div>}
    </div>}
    {assigned&&!courier&&!offline&&<p className="mt-4 rounded-xl bg-muted p-3 text-sm font-medium">{c('Rider assigned. Details are not available yet.','Dereva amepatikana. Taarifa hazijapatikana bado.','Livreur assigné. Détails indisponibles pour le moment.','تم تعيين مندوب. التفاصيل غير متاحة بعد.')}</p>}
    {waiting&&!offline&&<div className="mt-5 flex items-center gap-3 rounded-xl bg-muted p-4"><Loader2 className="size-5 shrink-0 text-emerald-700 motion-safe:animate-spin" aria-hidden/><p className="text-sm font-semibold">{c('Waiting for a rider','Tunasubiri dereva','En attente d’un livreur','في انتظار مندوب')}</p></div>}
  </div>
 </section>
}
