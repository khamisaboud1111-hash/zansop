'use client'

import { riderCopy } from '@/i18n/rider-copy'
import { useEffect, useState, useRef } from 'react'
import { MapPin, Navigation, Clock, CheckCircle2 } from 'lucide-react'
import * as Dialog from '@radix-ui/react-dialog'
import type { ActiveOffer } from '@/hooks/useRiderTracking'
import { formatTZS } from '@/utils'
import { useLangStore } from '@/store'
import { RiderDriveMap, type RiderMapPosition } from './RiderDriveMap'

interface Props {
  offer: ActiveOffer
  onAccept: () => Promise<boolean>
  onDecline: () => Promise<boolean>
  driverName?: string
  isOnline?: boolean
  todayEarnings?: number
  position?: RiderMapPosition|null
}

function remaining(expires:string|null) {
  if(!expires)return null
  const time=Date.parse(expires)
  return Number.isFinite(time)?Math.max(0,Math.ceil((time-Date.now())/1000)):null
}

export default function ActiveJobOverlay({ offer, onAccept, onDecline, driverName, isOnline, todayEarnings, position }: Props) {
  const lang=useLangStore(s=>s.lang)
  const [secondsLeft,setSecondsLeft]=useState<number|null>(()=>remaining(offer.timeout_expires_at))
  const [busy,setBusy]=useState<'accept'|'decline'|null>(null)
  const [error,setError]=useState(false)
  const lock=useRef(false)

  useEffect(()=>{
    const tick=()=>setSecondsLeft(remaining(offer.timeout_expires_at))
    tick()
    if(!offer.timeout_expires_at)return
    const timer=setInterval(tick,250)
    return()=>clearInterval(timer)
  },[offer.timeout_expires_at])

  async function handle(action:'accept'|'decline'){
    if(lock.current || (action==='accept' && remaining(offer.timeout_expires_at)===0))return
    lock.current=true
    setBusy(action)
    setError(false)
    try { if(!await (action==='accept'?onAccept():onDecline())) setError(true) }
    catch { setError(true) }
    finally { lock.current=false;setBusy(null) }
  }

  const expired=secondsLeft===0
  const distance=typeof offer.distance_meters==='number'&&Number.isFinite(offer.distance_meters)&&offer.distance_meters>=0
    ? new Intl.NumberFormat(lang,{maximumFractionDigits:1}).format(offer.distance_meters/1000)+' km':null
  const buttonBase='min-h-[52px] rounded-2xl text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3477bb] focus-visible:ring-offset-2 motion-safe:transition-[transform,background-color] motion-safe:active:scale-[.97] disabled:opacity-50'
  return <Dialog.Root open>
    <Dialog.Portal>
      <Dialog.Content
        onEscapeKeyDown={e=>e.preventDefault()}
        onPointerDownOutside={e=>e.preventDefault()}
        data-rider-offer-map
        className="fixed inset-0 z-[100] w-full h-[100dvh] flex flex-col bg-[#f7f7f5] text-[#18212a] overflow-hidden outline-none"
      >
        <div className="flex-1 min-h-[100px] relative pt-[env(safe-area-inset-top)] bg-[#e4e8e6]">
          <RiderDriveMap lang={lang} name={driverName} isOnline={isOnline} todayEarnings={todayEarnings} position={position} pickup={offer.pickup??null}/>
        </div>

        <section className="relative shrink-0 flex flex-col max-h-[min(72dvh,calc(100dvh_-_100px))] bg-white rounded-t-[30px] border-t border-white shadow-[0_-10px_32px_rgba(25,35,52,.12)] overflow-y-auto overscroll-contain motion-safe:animate-in motion-safe:slide-in-from-bottom-8 motion-safe:fade-in motion-safe:duration-300">
          <div className="w-full max-w-[620px] mx-auto px-5 pt-4 pb-[max(1.1rem,env(safe-area-inset-bottom))]">
            {secondsLeft!==null&&<div className="flex items-center gap-3 mb-4">
              <div role="progressbar" aria-label={riderCopy(lang,'Time remaining')} aria-valuemin={0} aria-valuemax={30} aria-valuenow={Math.min(secondsLeft,30)} className="flex-1 h-1.5 bg-[#f3f1e9] rounded-full overflow-hidden">
                <div style={{width:`${Math.min(100,secondsLeft/30*100)}%`}} className={`h-full rounded-full motion-safe:transition-[width,background-color] motion-safe:duration-300 ${secondsLeft<=10?'bg-[#db563d]':'bg-[#f9bd4e]'}`}/>
              </div>
              <span aria-label={riderCopy(lang,'Seconds remaining')} className={`tabular-nums font-bold text-sm inline-flex items-center gap-1 shrink-0 ${secondsLeft<=10?'text-[#b33b2a]':'text-neutral-700'}`}><Clock className="w-3.5 h-3.5" aria-hidden/>{secondsLeft}s</span>
            </div>}

            <div className="flex items-center gap-2 mb-1 text-[#7a673a]"><span aria-hidden className="w-2 h-2 rounded-full bg-[#baa15a] motion-safe:animate-pulse"/><Dialog.Title className="text-sm font-semibold">{riderCopy(lang,'New delivery')}</Dialog.Title></div>
            <strong className="block text-[clamp(1.8rem,7vw,2.75rem)] font-bold tracking-tight tabular-nums leading-none">{formatTZS(offer.delivery_fee,lang)}</strong>
            <p className="text-sm text-neutral-500 mt-1.5">{riderCopy(lang,'Delivery fee')}</p>
            <Dialog.Description className="sr-only">{riderCopy(lang,'Check the pickup and fee before accepting.')}</Dialog.Description>

            <ol className="my-4 py-4 border-y border-[#eeefee] space-y-4">
              <li className="flex items-start gap-3 relative">
                <span aria-hidden className="rounded-full bg-[#fff0eb] w-9 h-9 grid place-items-center shrink-0 text-[#cf553e]"><MapPin className="w-5 h-5"/></span>
                <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{riderCopy(lang,'Pickup')}{distance&&<span className="text-neutral-600 font-medium"> · {distance}</span>}</p>
                  <p className="text-sm text-neutral-700 leading-snug break-words mt-1">{offer.pickup_address}</p>
                  {distance&&<p className="text-[11px] text-neutral-500 mt-1">{riderCopy(lang,'Approx. distance to pickup')}</p>}
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span aria-hidden className="rounded-full bg-[#edf4ff] w-9 h-9 grid place-items-center shrink-0 text-[#3777cb]"><Navigation className="w-5 h-5"/></span>
                <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{riderCopy(lang,'Delivery')}</p><p className="text-sm text-neutral-500 mt-1">{riderCopy(lang,'Address available after acceptance')}</p></div>
              </li>
            </ol>

            {expired&&<p role="status" className="text-sm font-medium text-[#9b3b22] mb-3">{riderCopy(lang,'Offer expired.')}</p>}
            {error&&<p role="alert" className="text-sm font-medium text-[#b33b2a] mb-3">{riderCopy(lang,'Could not confirm. Check your connection and try again.')}</p>}
            <div className="grid grid-cols-[1fr_2fr] gap-3 sticky bottom-0 bg-white py-1">
              <button className={`${buttonBase} bg-[#f0f1ef] text-neutral-800`} disabled={Boolean(busy)} onClick={()=>handle('decline')}>{busy==='decline'?'…':riderCopy(lang,'Decline')}</button>
              <button className={`${buttonBase} bg-[#ffcb61] hover:bg-[#f6bd4e] text-neutral-950 flex items-center justify-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,.8)]`} disabled={Boolean(busy)||expired} onClick={()=>handle('accept')}>{busy==='accept'?'…':<>{riderCopy(lang,'Accept')}<CheckCircle2 aria-hidden className="w-4.5 h-4.5"/></>}</button>
            </div>
          </div>
        </section>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
}
