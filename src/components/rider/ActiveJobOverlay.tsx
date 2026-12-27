'use client'

import { riderCopy } from '@/i18n/rider-copy'

import { useEffect, useState, useRef } from 'react'
import { MapPin, Navigation, Clock } from 'lucide-react'
import * as Dialog from '@radix-ui/react-dialog'
import type { ActiveOffer } from '@/hooks/useRiderTracking'
import { formatTZS } from '@/utils'
import { useLangStore } from '@/store'

interface Props { offer: ActiveOffer; onAccept: () => Promise<boolean>; onDecline: () => Promise<boolean> }

export default function ActiveJobOverlay({ offer, onAccept, onDecline }: Props) {
  const lang = useLangStore(s => s.lang)
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)
  const [busy, setBusy] = useState<'accept' | 'decline' | null>(null)
  const [error, setError] = useState(false)
  const lock = useRef(false)

  useEffect(() => {
    if (!offer.timeout_expires_at) { setSecondsLeft(null); return }
    const target = new Date(offer.timeout_expires_at).getTime()
    const tick = () => setSecondsLeft(Math.max(0, Math.ceil((target - Date.now()) / 1000)))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [offer.timeout_expires_at])

  async function handle(action: 'accept' | 'decline') {
    if (lock.current) return
    lock.current = true
    setBusy(action)
    setError(false)
    try {
      const ok = await (action === 'accept' ? onAccept() : onDecline())
      if (!ok) setError(true)
    } catch { setError(true) }
    finally { lock.current = false; setBusy(null) }
  }

  const expired = secondsLeft === 0
  return (
    <Dialog.Root open>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/70 z-50" />
        <Dialog.Content onEscapeKeyDown={e => e.preventDefault()} onPointerDownOutside={e => e.preventDefault()} className="fixed z-50 inset-x-0 bottom-0 w-full sm:bottom-auto sm:top-1/2 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:-translate-y-1/2 sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-neutral-950 text-white border border-neutral-700 shadow-2xl max-h-[90dvh] overflow-y-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] motion-safe:animate-in motion-safe:slide-in-from-bottom motion-safe:duration-200">
          <div className="flex items-center justify-between gap-2">
            <Dialog.Title className="text-xl font-bold">{riderCopy(lang,'New delivery')}</Dialog.Title>
            {secondsLeft !== null && <span className={`inline-flex gap-1 items-center font-mono text-sm font-semibold ${secondsLeft <= 10 ? 'text-red-300' : 'text-neutral-300'}`} aria-label={riderCopy(lang,'Seconds remaining')}><Clock className="w-4 h-4"/>{secondsLeft}s</span>}
          </div>
          <Dialog.Description className="text-sm text-neutral-400 mt-1">{riderCopy(lang,'Check the pickup and fee before accepting.')}</Dialog.Description>
          {secondsLeft !== null && <div role="progressbar" aria-label={riderCopy(lang,'Time remaining')} aria-valuemin={0} aria-valuemax={30} aria-valuenow={Math.min(secondsLeft,30)} className="mt-4 h-1 rounded-full bg-neutral-800 overflow-hidden"><div style={{ width: `${Math.min(100, secondsLeft / 30 * 100)}%` }} className={`h-full motion-safe:transition-[width] motion-safe:duration-1000 ${secondsLeft <= 10 ? 'bg-red-400' : 'bg-brand-400'}`}/></div>}
          <strong className="text-3xl font-display font-bold block mt-4">{formatTZS(offer.delivery_fee,lang)}</strong><p className="text-xs text-neutral-400">{riderCopy(lang,'Delivery fee')}</p>
          <ol className="my-5 space-y-4">
            <li className="flex gap-3"><MapPin className="w-5 h-5 shrink-0 text-brand-300 mt-1"/><div className="min-w-0"><p className="text-xs text-neutral-400">{riderCopy(lang,'Pickup')}</p><p className="text-base font-medium break-words">{offer.pickup_address}</p></div></li>
            <li className="flex gap-3"><Navigation className="w-5 h-5 shrink-0 text-neutral-300 mt-1"/><div className="min-w-0"><p className="text-xs text-neutral-400">{riderCopy(lang,'Delivery')}</p><p className="text-base font-medium break-words">{riderCopy(lang,'Address available after acceptance')}</p></div></li>
          </ol>
          {expired && <p role="status" className="text-sm text-amber-300 mb-3">{riderCopy(lang,'Offer expired.')}</p>}
          {error && <p role="alert" className="text-sm text-red-300 mb-3">{riderCopy(lang,'Could not confirm. Check your connection and try again.')}</p>}
          <div className="grid grid-cols-[1fr_2fr] gap-3">
            <button className="min-h-12 rounded-xl bg-neutral-800 text-white font-semibold disabled:opacity-50" disabled={Boolean(busy)} onClick={() => handle('decline')}>{busy==='decline' ? '…' : riderCopy(lang,'Decline')}</button>
            <button className="min-h-12 rounded-xl bg-white text-black font-bold disabled:opacity-50" disabled={Boolean(busy) || expired} onClick={() => handle('accept')}>{busy==='accept' ? '…' : riderCopy(lang,'Accept')}</button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
