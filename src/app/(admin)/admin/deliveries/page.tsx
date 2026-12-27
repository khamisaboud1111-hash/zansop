'use client'

import { useAdminCopy, type AdminText } from '@/i18n/admin-copy'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Truck, Star, RefreshCw, ChevronRight, MapPin } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { EmptyState } from '@/components/ui'
import { AdminPage, AdminLoadError } from '@/components/admin/AdminUI'
import { checkedPoint, readMapPoint, type MapPoint } from '@/components/admin/mapPoint'
import LiveDeliveryMap from '@/components/delivery/LiveDeliveryMap'
import toast from 'react-hot-toast'

interface OnlineRider {
  rider_id: string
  full_name: string
  lat: number
  lng: number
  is_verified: boolean
  rating_average: number
  total_deliveries: number
  active_delivery_id: string | null
  active_delivery_status: string | null
}

interface DeliveryDetail { id: string; pickup: MapPoint; dropoff: MapPoint | null; rider: MapPoint | null }
const STATUS: Record<string,AdminText> = {
  pending_dispatch:'Ombi limetumwa', accepted:'Anakwenda kuchukua', picked_up:'Amechukua',
  in_transit:'Anasafirisha', out_for_delivery:'Anasafirisha', delivered:'Amefikisha',
}

export default function AdminDeliveriesPage() {
  const { lang, c: copy } = useAdminCopy()
  const supabase = useMemo(() => createClient(), [])
  const [riders, setRiders] = useState<OnlineRider[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  const [selectedDelivery, setSelectedDelivery] = useState<DeliveryDetail | null>(null)
  const [opening, setOpening] = useState<string | null>(null)
  const [detailError, setDetailError] = useState(false)
  const request = useRef(0)
  const refresh = useRef(false)

  const load = useCallback(async () => {
    if (refresh.current) return
    refresh.current = true
    setLoading(true)
    try {
      const { data, error: rpcError } = await supabase.rpc('list_online_riders')
      if (rpcError) throw rpcError
      setRiders((data as OnlineRider[]) ?? [])
      setUpdatedAt(new Date())
      setError(false)
    } catch { setError(true) }
    finally { setLoading(false); refresh.current = false }
  }, [supabase])

  useEffect(() => {
    void load()
    const timer = setInterval(load, 20000)
    return () => { clearInterval(timer); request.current++ }
  }, [load])

  async function viewDelivery(rider: OnlineRider) {
    if (!rider.active_delivery_id) return
    const current = ++request.current
    setOpening(rider.active_delivery_id)
    setDetailError(false)
    try {
      const { data, error } = await supabase.from('deliveries').select('id,pickup_location,delivery_location')
        .eq('id',rider.active_delivery_id).single()
      if (current !== request.current) return
      if (error || !data) throw new Error('Delivery unavailable')
      const pickup = readMapPoint(data.pickup_location)
      if (!pickup) throw new Error('Missing pickup coordinates')
      setSelectedDelivery({ id:data.id, pickup, dropoff:readMapPoint(data.delivery_location), rider:checkedPoint(rider.lat,rider.lng) })
    } catch {
      if (current !== request.current) return
      setSelectedDelivery(null)
      setDetailError(true)
    } finally { if (current === request.current) setOpening(null) }
  }

  // If the selected trip is no longer active, keep the monitor truthful.
  useEffect(() => {
    if (!selectedDelivery || loading || error) return
    const match=riders.find(r=>r.active_delivery_id===selectedDelivery.id)
    if(!match) setSelectedDelivery(null)
    else if(match.lat!==selectedDelivery.rider?.lat||match.lng!==selectedDelivery.rider?.lng){
      const point=checkedPoint(match.lat,match.lng)
      if(point)setSelectedDelivery({...selectedDelivery,rider:point})
    }
  }, [riders,loading,error,selectedDelivery])

  const onlineCount = new Set(riders.map(r=>r.rider_id)).size
  const activeCount = new Set(riders.filter(r=>r.active_delivery_id).map(r=>r.active_delivery_id)).size

  return <AdminPage title={copy("Ufuatiliaji wa usafirishaji")} description={copy("Angalia madereva walio mtandaoni na safari zinazoendelea.")}
    action={<button onClick={load} disabled={loading} className="btn-secondary min-h-11 gap-2 px-3 text-sm"><RefreshCw className={`size-4 ${loading?'motion-safe:animate-spin':''}`} aria-hidden/>{copy("Onyesha upya")}</button>}>
    {error && <AdminLoadError retry={load} message={updatedAt?copy("Takwimu zilizohifadhiwa hapa zinaweza kuwa za zamani."):copy("Hali ya madereva haijathibitishwa.")} />}
    {updatedAt && <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground" role="status"><span className={`size-2 rounded-full ${error?'bg-amber-500':'bg-emerald-600'}`}/>{error?copy("Data ya awali"):copy("Imesasishwa")} {updatedAt.toLocaleTimeString(lang === 'sw' ? 'sw-TZ' : lang, {hour:'2-digit', minute:'2-digit'})}</div>}
    {!updatedAt && loading ? <div className="h-48 rounded-xl bg-muted motion-safe:animate-pulse" role="status" aria-label={copy("Inapakia")} /> :
      !updatedAt ? null : <>
        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="card p-4"><p className="text-xs text-muted-foreground">{copy("Madereva mtandaoni")}</p><p className="text-2xl font-bold mt-1 tabular-nums">{onlineCount}</p></div>
          <div className="card p-4"><p className="text-xs text-muted-foreground">{copy("Safari zinazoendelea")}</p><p className="text-2xl font-bold mt-1 tabular-nums">{activeCount}</p></div>
        </div>
        {riders.length === 0 ? <EmptyState icon={<Truck className="size-7"/>} title={copy("Hakuna dereva mtandaoni")} description={copy("Madereva watakapoingia mtandaoni wataonekana hapa.")}/> :
          <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] gap-4">
            <section className="rounded-xl border border-border bg-card self-start">
              <h2 className="border-b border-border px-4 py-3 font-semibold text-sm">{copy("Madereva")}</h2>
              <div className="divide-y divide-border">
                {riders.map(r=><button key={`${r.rider_id}-${r.active_delivery_id??'free'}`} type="button" onClick={()=>viewDelivery(r)} disabled={!r.active_delivery_id || opening===r.active_delivery_id}
                  aria-pressed={!!r.active_delivery_id && r.active_delivery_id===selectedDelivery?.id}
                  className={`flex w-full items-center gap-3 p-4 text-start min-h-16 motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-brand-500 ${r.active_delivery_id===selectedDelivery?.id?'bg-brand-50 dark:bg-brand-900/30':r.active_delivery_id?'hover:bg-muted/50':'cursor-default'}`}>
                  <span className={`size-2.5 shrink-0 rounded-full ${r.active_delivery_id?'bg-emerald-500':'bg-muted-foreground/50'}`} />
                  <div className="min-w-0 flex-1"><p className="font-semibold text-sm">{r.full_name}</p><p className="text-xs text-muted-foreground flex flex-wrap items-center gap-1"><Star className="size-3 fill-amber-400 text-amber-500" aria-hidden /> {Number(r.rating_average??0).toFixed(1)} · {copy(r.total_deliveries === 1 ? "deliveryCountOne" : "deliveryCount", { count: r.total_deliveries })}</p></div>
                  <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-foreground">{opening===r.active_delivery_id && opening?copy("Inapakia…"):r.active_delivery_status?copy(STATUS[r.active_delivery_status]??"Safari inaendelea"):copy("Bure")}</span>
                  {r.active_delivery_id && <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden/>}
                </button>)}
              </div>
            </section>
            <section className="self-start rounded-xl border border-border bg-card p-3">
              <h2 className="px-1 pb-3 text-sm font-semibold">{copy("Ramani ya safari")}</h2>
              {detailError ? <div role="alert" className="p-5 text-sm text-red-700 dark:text-red-300">{copy("Mahali pa safari halijapatikana. Chagua dereva mwingine, au ujaribu tena.")}</div> :
                selectedDelivery ? <LiveDeliveryMap key={selectedDelivery.id} deliveryId={selectedDelivery.id} pickupLocation={selectedDelivery.pickup} deliveryLocation={selectedDelivery.dropoff} initialRiderLocation={error?null:selectedDelivery.rider} /> :
                  <div className="flex min-h-56 flex-col items-center justify-center rounded-xl bg-muted/50 text-center p-5 text-sm text-muted-foreground"><MapPin className="size-8 mb-3" aria-hidden/>{copy("Chagua dereva mwenye safari ili kuona ramani.")}</div>}
            </section>
          </div>}
      </>}
  </AdminPage>
}
