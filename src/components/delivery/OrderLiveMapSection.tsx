'use client'

import { marketplaceCopy } from '@/i18n/marketplace-copy'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import { useLangStore } from '@/store'
import type { MapPoint } from '@/components/admin/mapPoint'
const LiveDeliveryMap = dynamic(() => import('./LiveDeliveryMap'), { ssr: false })
type State = {
  delivery?: { id: string; status: string; pickup: MapPoint; dropoff: MapPoint | null }
  rider?: MapPoint & { ts: number }
}

export default function OrderLiveMapSection({
  orderId,
  status,
  paid,
}: {
  orderId: string
  status: string
  paid: boolean
}) {
  const router = useRouter()
  const lang = useLangStore((s) => s.lang); const sw = lang === "sw"
  const [state, setState] = useState<State | null>(null)
  const [offline, setOffline] = useState(false)
  useEffect(() => {
    let ended = false,
      busy = false
    const controller = new AbortController()
    async function load() {
      if (busy || document.hidden) return
      busy = true
      try {
        const r = await fetch('/api/orders/' + orderId + '/tracking', {
          cache: 'no-store',
          signal: controller.signal,
        })
        if (!r.ok) throw new Error()
        const data = await r.json()
        if (ended) return
        setOffline(false)
        setState(data)
        if (data.order.status !== status || data.order.payment_confirmed !== paid) router.refresh()
      } catch {
        if (!ended) {
          setState(null)
          setOffline(true)
        }
      } finally {
        busy = false
      }
    }
    void load()
    const timer = setInterval(load, 15000)
    document.addEventListener('visibilitychange', load)
    return () => {
      ended = true
      controller.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', load)
    }
  }, [orderId, status, paid, router])
  if (offline)
    return (
      <p role="status">{marketplaceCopy(lang,"Status unavailable. Retrying…","Hali haijasasishwa. Tunajaribu tena.")}</p>
    )
  const d = state?.delivery
  if (!d)
    return state && status === 'packed' ? (
      <p role="status" className="mb-4 rounded-2xl bg-card p-4">
        {marketplaceCopy(lang,"Packed. Waiting for a rider.","Agizo limefungwa. Tunasubiri dereva.")}
      </p>
    ) : null
  return (
    <section className="mb-4 rounded-2xl border border-border bg-card p-4">
      <h2 className="mb-3 text-base font-bold">
        {d.status === 'accepted'
          ? marketplaceCopy(lang,"Rider heading to the store","Dereva anakwenda dukani")
          : marketplaceCopy(lang,"On the way to you","Agizo liko njiani")}
      </h2>
      <LiveDeliveryMap
        key={d.id}
        deliveryId={d.id}
        pickupLocation={d.pickup}
        deliveryLocation={d.dropoff}
        initialRiderLocation={state?.rider}
      />
    </section>
  )
}
