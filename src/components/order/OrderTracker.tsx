'use client'

import { Check, Package, PackageCheck, Truck, Home, XCircle } from 'lucide-react'
import { cn, formatDate } from '@/utils'
import { useLangStore } from '@/store'
import { t, type TranslationKey } from '@/i18n/translations'
import { orderCopy, orderSteps } from './orderPresentation'
import type { OrderStatus, OrderTracking } from '@/types'
import type { Language } from '@/i18n/translations'

const config: Record<OrderStatus, { icon: typeof Package; labelKey: TranslationKey }> = {
  pending:{icon:Package,labelKey:'pending'},confirmed:{icon:Check,labelKey:'confirmed'},
  packed:{icon:PackageCheck,labelKey:'packed'},out_for_delivery:{icon:Truck,labelKey:'outForDelivery'},
  delivered:{icon:Home,labelKey:'delivered'},cancelled:{icon:XCircle,labelKey:'cancelled'},refunded:{icon:XCircle,labelKey:'refunded'},
}
function shortLabel(step:OrderStatus,lang:Language) {
  if(step==='pending')return orderCopy(lang,'Placed','Agizo','Passée','مقدم')
  if(step==='out_for_delivery')return orderCopy(lang,'On the way','Njiani','En route','في الطريق')
  return t(config[step].labelKey,lang)
}
export function OrderProgress({status,inverse=false,lang}: {status:OrderStatus; inverse?:boolean;lang:Language}) {
  const current=orderSteps.indexOf(status)
  if(current<0)return null
  return <ol aria-label={orderCopy(lang,'Order progress','Maendeleo ya agizo','Progression de la commande','تقدم الطلب')} className="grid grid-cols-5 gap-1.5">
    {orderSteps.map((step,index)=>{
      const done=index<=current
      return <li key={step} aria-current={index===current?'step':undefined} className="min-w-0">
        <div className={cn('h-1.5 rounded-full motion-safe:transition-colors', done?(inverse?'bg-[#d2e7ac]':'bg-emerald-700 dark:bg-emerald-400'):(inverse?'bg-white/25':'bg-muted-foreground/20'))}/>
        <p className={cn('mt-2 text-[10px] sm:text-xs break-words leading-tight',done?(inverse?'font-semibold text-white':'font-semibold text-foreground'):(inverse?'text-white/70':'text-muted-foreground'))}>{shortLabel(step,lang)}</p>
      </li>
    })}
  </ol>
}

export default function OrderTracker({currentStatus,tracking=[],hideProgress=false}: {currentStatus:OrderStatus;tracking?:OrderTracking[];hideProgress?:boolean}) {
  const lang=useLangStore(s=>s.lang)
  const events=[...tracking].sort((a,b)=>new Date(a.created_at).getTime()-new Date(b.created_at).getTime())
  if (currentStatus==='cancelled'||currentStatus==='refunded') return <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900 dark:border-red-900 dark:bg-red-950/20 dark:text-red-200"><XCircle className="mt-0.5 size-6 shrink-0" aria-hidden/><div><p className="font-semibold">{t(config[currentStatus].labelKey,lang)}</p>{events.at(-1)?.note&&<p className="mt-1 text-sm">{events.at(-1)?.note}</p>}</div></div>
  if(hideProgress&&!events.length)return <p className="py-2 text-sm text-muted-foreground">{orderCopy(lang,'Detailed status updates will appear here.','Taarifa za kina zitaonekana hapa.','Les mises à jour détaillées apparaîtront ici.','ستظهر التحديثات المفصلة هنا.')}</p>
  return <div className="space-y-4">
    {!hideProgress&&<OrderProgress status={currentStatus} lang={lang}/>}
    {events.length>0&&<ol className="space-y-0">
      {events.map((event,index)=>{
        const Icon=(config[event.status]??config.pending).icon
        return <li key={event.id} className="relative flex gap-3 pb-5 last:pb-0">
          {index<events.length-1&&<span className="absolute start-[15px] top-8 h-[calc(100%-25px)] w-px bg-border" aria-hidden/>}
          <span className="z-10 grid size-8 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"><Icon className="size-4" aria-hidden/></span>
          <div className="min-w-0 flex-1 pt-1"><div className="flex flex-wrap items-baseline justify-between gap-1"><p className="text-sm font-semibold">{config[event.status]?t(config[event.status].labelKey,lang):event.status}</p><span className="text-xs text-muted-foreground">{formatDate(event.created_at,lang)}</span></div>{event.note&&<p className="mt-1 break-words text-sm text-muted-foreground">{event.note}</p>}</div>
        </li>
      })}
    </ol>}
  </div>
}
