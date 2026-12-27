'use client'

import { riderCopy, riderDuration } from '@/i18n/rider-copy'

import { useEffect, useState, useCallback } from 'react'
import dynamic from 'next/dynamic'
import * as Dialog from '@radix-ui/react-dialog'
import { ArrowUpRight, Check, ChevronDown, ChevronUp, Compass, MapPin, Package, Phone, RefreshCw, Navigation } from 'lucide-react'
import {formatTZS} from '@/utils'
import { useLangStore } from '@/store'
import type { Language } from '@/i18n/translations'
import { coordinate, getDestination, mapsLink, type GpsState, type RouteState, type DeliveryLeg } from './navigation'

const FullMap = dynamic(
  () => import('./RiderNavigationMap').then(mod => mod.RiderNavigationMap),
  { ssr: false, loading: () => <MapLoading /> }
)

function MapLoading() {
  const lang = useLangStore(s => s.lang)
  return <div className="h-full w-full bg-[#dfe8e2] grid place-items-center text-neutral-700 text-sm">{riderCopy(lang,'Loading map…')}</div>
}

interface Props {
  delivery: {
    status: 'accepted' | 'picked_up'
    pickup_lat: number | null
    pickup_lng: number | null
    delivery_lat: number | null
    delivery_lng: number | null
    pickup_address: string
    delivery_address: string
    customer_name?: string
    customer_phone?: string
    payment?:{payment_method:string;payment_confirmed:boolean;total_amount:number}
    paymentUnavailable?:boolean
    delivery_fee?:number
  }
  lang: Language
  sharingLocation: boolean
  togglingOnline: boolean
  onGoOnline: () => void
  onPrimaryAction: () => void
  confirmDelivery: boolean
  onCancelConfirmation: () => void
  updating: boolean
}

function useNavigationGps() {
  const [gps,setGps] = useState<GpsState>({status:'locating',point:null,accuracy:null})
  const [attempt,setAttempt] = useState(0)
  const retry = () => { setGps({status:'locating',point:null,accuracy:null}); setAttempt(n=>n+1) }
  useEffect(() => {
    if (!navigator.geolocation) { setGps({status:'unavailable',point:null,accuracy:null}); return }
    let mounted = true
    const onPosition = (position: GeolocationPosition) => {
      if (!mounted) return
      const point = coordinate(position.coords.latitude,position.coords.longitude)
      const accuracy = position.coords.accuracy
      if (point && Number.isFinite(accuracy) && accuracy>=0) setGps({status:'ready',point,accuracy})
      else setGps({status:'unavailable',point:null,accuracy:null})
    }
    const onError = (error: GeolocationPositionError) => {
      if (mounted) setGps({status:error.code===1?'denied':'unavailable',point:null,accuracy:null})
    }
    let id: number | null = null
    try {
      id = navigator.geolocation.watchPosition(onPosition,onError,{enableHighAccuracy:true,maximumAge:5000,timeout:12000})
    } catch {
      setGps({status:'unavailable',point:null,accuracy:null})
    }
    return () => {mounted=false;if(id!==null) navigator.geolocation.clearWatch(id)}
  },[attempt])
  return {gps,retry}
}

function useNetworkOnline() {
  const [online,setOnline] = useState(true)
  useEffect(() => {
    const refresh=()=>setOnline(navigator.onLine)
    refresh()
    window.addEventListener('online',refresh)
    window.addEventListener('offline',refresh)
    return()=>{window.removeEventListener('online',refresh);window.removeEventListener('offline',refresh)}
  },[])
  return online
}

export default function ActiveDeliveryNavigation({
  delivery,lang,sharingLocation,togglingOnline,onGoOnline,onPrimaryAction,confirmDelivery,onCancelConfirmation,updating
}: Props) {
  const [expanded,setExpanded] = useState(false)
  const {gps,retry:retryGps}=useNavigationGps()
  const online=useNetworkOnline()
  const isPickup=delivery.status==='accepted'
  const leg:DeliveryLeg=isPickup?'to_pickup':'to_delivery'
  const pickup=coordinate(delivery.pickup_lat,delivery.pickup_lng)
  const dropoff=coordinate(delivery.delivery_lat,delivery.delivery_lng)
  const destination=getDestination(leg,pickup,dropoff)
  const address=isPickup?delivery.pickup_address:delivery.delivery_address
  const externalLink=mapsLink(destination,address || '')
  const [routeResult,setRouteResult]=useState<{leg:DeliveryLeg;state:RouteState}>({leg,state:{status:'waiting'}})
  const onRouteState=useCallback((state:RouteState)=>setRouteResult({leg,state}),[leg])
  const route=routeResult.leg===leg?routeResult.state:{status:'waiting' as const}
  const accurate=gps.status==='ready' && gps.accuracy<=100
  const routeOrigin=accurate?gps.point:null

  const payment=delivery.payment
  const cashDue=payment?.payment_method==='cod'&&!payment.payment_confirmed
  const unknown=delivery.paymentUnavailable||!!(payment&&!cashDue&&!payment.payment_confirmed)
  const gpsText=gps.status==='ready'
    ? (accurate?riderCopy(lang,'GPS ready'):riderCopy(lang,'Weak GPS'))+` ±${Math.round(gps.accuracy)} m`
    : gps.status==='denied'?riderCopy(lang,'Location denied')
    : gps.status==='unavailable'?riderCopy(lang,'GPS unavailable')
    : riderCopy(lang,'Finding GPS…')

  const routeText=!online?riderCopy(lang,'No internet connection')
    : !destination?riderCopy(lang,'This address has no map pin.')
    : !accurate?riderCopy(lang,'Waiting for accurate GPS to calculate route.')
    : route.status==='ready' && route.distanceMeters!==undefined && route.durationSeconds!==undefined
      ? `${lang === 'en' ? Math.max(1,Math.ceil(route.durationSeconds/60))+' min' : riderDuration(Math.max(1,Math.ceil(route.durationSeconds/60)),lang)} · ${(route.distanceMeters/1000).toFixed(1)} km · ${riderCopy(lang,'estimate')}`
      : route.status==='not_configured'?riderCopy(lang,'Road directions: open Maps. Live position and destination remain visible.')
      : route.status==='error'?riderCopy(lang,'Route unavailable; use Maps or retry.')
      : riderCopy(lang,'Calculating driving route…')

  return (
    <Dialog.Root open>
      <Dialog.Portal>
        <Dialog.Content
          data-rider-navigation
          onEscapeKeyDown={e=>e.preventDefault()}
          onPointerDownOutside={e=>e.preventDefault()}
          onOpenAutoFocus={e=>{e.preventDefault();document.getElementById('active-trip-heading')?.focus()}}
          className="fixed inset-0 z-[100] flex h-[100dvh] w-full flex-col overflow-hidden bg-neutral-950 text-white outline-none"
        >
          <header className="flex items-center gap-3 px-4 py-2.5 pt-[max(.65rem,env(safe-area-inset-top))] shrink-0 border-b border-white/10">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 grid place-items-center shrink-0 text-emerald-300">
              <Navigation className="w-5 h-5" aria-hidden/>
            </div>
            <div className="min-w-0 flex-1">
              <Dialog.Title id="active-trip-heading" tabIndex={-1} className="font-bold text-base leading-tight text-white outline-none">{isPickup?riderCopy(lang,'Go to pickup'):riderCopy(lang,'Go to customer')}</Dialog.Title>
              <Dialog.Description className="text-xs text-neutral-400">{isPickup?riderCopy(lang,'Stop 1 of 2'):riderCopy(lang,'Stop 2 of 2')} · {riderCopy(lang,'Active delivery')}</Dialog.Description>
            </div>
            <div className={`flex items-center gap-1 text-xs text-right font-semibold rounded-lg px-2 py-1.5 shrink-0 ${accurate?'bg-emerald-500/15 text-emerald-300':'bg-amber-500/15 text-amber-300'}`} title={gpsText}><Compass aria-hidden className="h-4 w-4"/><span className="max-w-[125px]">{gpsText}</span></div>
          </header>

          <section className="min-h-[90px] flex-1 relative" aria-label={riderCopy(lang,'Full-screen route map')}>
            <FullMap key={leg} riderLocation={gps.point} routeOrigin={routeOrigin} destination={destination} online={online} onRouteState={onRouteState} lang={lang}/>
          </section>

          <section className="relative z-10 shrink-0 bg-neutral-950 rounded-t-2xl max-h-[min(65dvh,calc(100dvh_-_150px))] border-t border-neutral-800 shadow-[0_-12px_40px_rgba(0,0,0,.22)] flex flex-col" aria-label={riderCopy(lang,'Delivery controls')}>
            <div className="w-full max-w-2xl mx-auto px-4 flex flex-col min-h-0">
              <button type="button" aria-expanded={expanded} aria-controls="active-trip-details" onClick={()=>setExpanded(open=>!open)} className="w-full flex justify-center items-center gap-2 text-sm text-neutral-300 min-h-10 font-medium focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-lg">
                {expanded?<ChevronDown className="w-4 h-4"/>:<ChevronUp className="w-4 h-4"/>}{expanded?riderCopy(lang,'Collapse trip details'):riderCopy(lang,'Expand trip details')}
              </button>
              <div className="min-h-0 overflow-y-auto overscroll-contain space-y-2 pb-2">
                <div className="flex gap-3 items-start">
                  <MapPin aria-hidden className="w-5 h-5 shrink-0 mt-1 text-emerald-400"/>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400">{isPickup?riderCopy(lang,'Pickup address'):riderCopy(lang,'Delivery address')}</p>
                    <p className={`text-base font-semibold leading-snug break-words ${expanded?'':'line-clamp-2'}`}>{address || riderCopy(lang,'No saved address')}</p>
                  </div>
                  {delivery.customer_phone && <a href={`tel:${delivery.customer_phone}`} aria-label={riderCopy(lang,'Call customer')} className="grid place-items-center shrink-0 w-11 h-11 rounded-xl bg-neutral-800 text-emerald-300"><Phone className="w-5 h-5"/></a>}
                </div>

                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <p role="status" aria-live="polite" className={`text-sm font-medium ${route.status==='ready' && destination && online?'text-emerald-300':'text-neutral-300'}`}>{routeText}</p>
                  {externalLink && <a href={externalLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 min-h-10 text-sm font-semibold text-emerald-300 whitespace-nowrap">
                    {destination?riderCopy(lang,'Open Maps'):riderCopy(lang,'Find address in Maps')} <ArrowUpRight className="w-4 h-4" aria-hidden/>
                  </a>}
                </div>

                {gps.status==='denied' && <div className="text-xs text-amber-300 flex items-center justify-between gap-2">
                  <p>{riderCopy(lang,'Allow location in browser settings, then retry.')}</p><button onClick={retryGps} className="min-h-10 px-2 flex items-center gap-1 text-neutral-100 underline"><RefreshCw className="w-4 h-4"/>{riderCopy(lang,'Retry')}</button>
                </div>}
                {gps.status==='unavailable' && <button type="button" onClick={retryGps} className="min-h-10 px-2 inline-flex items-center gap-2 rounded-lg bg-neutral-800 text-sm"><RefreshCw className="w-4 h-4"/>{riderCopy(lang,'Retry location')}</button>}
                {!sharingLocation && <div className="flex items-center justify-between gap-2 text-xs text-amber-300">
                  <p>{riderCopy(lang,'You are offline in Zanshop. Live tracking is paused.')}</p>
                  <button type="button" disabled={togglingOnline||!online} onClick={onGoOnline} className="min-h-10 px-2 text-white underline disabled:opacity-50">{togglingOnline?'…':riderCopy(lang,'Go online')}</button>
                </div>}

                {<div id="active-trip-details" hidden={!expanded} className="space-y-3 border-t border-neutral-800 pt-3">
                  <ol className="space-y-3">
                    <li className="flex gap-3"><span className="w-7 h-7 grid place-items-center shrink-0 rounded-full bg-neutral-800 text-emerald-300">{isPickup?'1':<Check className="w-4 h-4"/>}</span><div><p className="text-xs text-neutral-400">{riderCopy(lang,'Pickup')}</p><p className="text-sm font-medium break-words">{delivery.pickup_address || '—'}</p></div></li>
                    <li className="flex gap-3"><span className={`w-7 h-7 grid place-items-center shrink-0 rounded-full ${isPickup?'bg-neutral-800 text-neutral-300':'bg-emerald-500/20 text-emerald-300'}`}>2</span><div><p className="text-xs text-neutral-400">{riderCopy(lang,'Drop-off')}</p><p className="text-sm font-medium break-words">{delivery.delivery_address || '—'}</p></div></li>
                  </ol>
                  {delivery.customer_name && <p className="text-sm text-neutral-300">{riderCopy(lang,'Customer')}: <strong className="text-white">{delivery.customer_name}</strong></p>}
                  <p className="text-xs text-neutral-400">{riderCopy(lang,'Route estimates may differ from actual traffic and travel time.')}</p>
                </div>}
              </div>
              <div className="shrink-0 border-t border-neutral-800 pt-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">
                {unknown?<p className="mb-2 text-sm text-amber-200">{riderCopy(lang,'Payment status unavailable. Refresh or contact support before handover.')}</p>:payment&&<div className="mb-2 text-sm">
                  <p className="font-bold text-emerald-200">{cashDue?riderCopy(lang,'Cash due on delivery')+' · '+formatTZS(payment.total_amount,lang):riderCopy(lang,'Already paid · No cash due')}</p>
                  {delivery.delivery_fee!=null&&<p className="text-xs text-neutral-300">{riderCopy(lang,'Your delivery fee')} · {formatTZS(delivery.delivery_fee,lang)}</p>}
                </div>}
                {confirmDelivery && <p role="alert" className="text-sm text-neutral-200 mb-2">{cashDue?riderCopy(lang,'Check cash and hand over the goods. This confirms delivery only.'):riderCopy(lang,'Confirm the goods have been handed to the customer.')}</p>}
                {!online && <p className="text-xs text-amber-300 mb-2">{riderCopy(lang,'Reconnect to update the delivery.')}</p>}
                <button type="button" disabled={updating||!online||(!isPickup&&unknown)} onClick={onPrimaryAction} className="w-full min-h-12 px-4 rounded-xl bg-white text-neutral-950 font-bold text-base flex items-center justify-center gap-2 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-emerald-400">
                  {updating?riderCopy(lang,'Updating…'):isPickup?<><Package className="w-5 h-5"/>{riderCopy(lang,'Confirm pickup')}</>:<><Check className="w-5 h-5"/>{confirmDelivery?riderCopy(lang,'Confirm handover'):riderCopy(lang,'Mark delivered')}</>}
                </button>
                {confirmDelivery && <button type="button" onClick={onCancelConfirmation} disabled={updating} className="min-h-10 w-full text-neutral-300 text-sm mt-1">{riderCopy(lang,'Cancel')}</button>}
              </div>
            </div>
          </section>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
