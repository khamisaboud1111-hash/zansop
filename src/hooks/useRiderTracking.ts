'use client'

import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { coordinate, pointFromPostgis, type Coordinate } from '@/components/rider/navigation'


export interface ActiveOffer {
  id: string
  pickup_address: string
  pickup: Coordinate | null

  delivery_fee: number
  distance_meters: number | null
  timeout_expires_at: string | null
  status: string
}

/**
 * Manages a rider's online/offline state, periodic GPS pings while online,
 * reads a limited offer projection and tracks the current active delivery.
 */
const OFFER_COLUMNS='id,status,pickup_address,delivery_fee,distance_meters,timeout_expires_at'
type LocalPosition={point:Coordinate;accuracy:number;heading:number|null;timestamp:number}
type OfferRow=Omit<ActiveOffer,'pickup'> & {pickup_location?:unknown}
function toOffer(row:OfferRow):ActiveOffer {
  return {id:row.id,status:row.status,pickup_address:row.pickup_address,delivery_fee:row.delivery_fee,
    distance_meters:row.distance_meters,timeout_expires_at:row.timeout_expires_at,pickup:pointFromPostgis(row.pickup_location)}
}

export function useRiderTracking(riderId: string | undefined) {
  const supabase = useMemo(() => createClient(), [])
  const [isOnline, setIsOnline] = useState(false)
  const [position,setPosition]=useState<LocalPosition|null>(null)
  const [offer, setOffer] = useState<ActiveOffer | null>(null)
  const [activeDeliveryId, setActiveDeliveryId] = useState<string | null>(null)
  const [activeDeliveryStatus, setActiveDeliveryStatus] = useState<string | null>(null)
  const watchIdRef = useRef<number | null>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const mutationEpoch=useRef(0)

  // The same real GPS fix drives the rider map and authenticated heartbeat.
  // Expired fixes are removed rather than presenting stale or invented positions.
  useEffect(() => {
    setPosition(null)
    if (!isOnline || !riderId || !('geolocation' in navigator)) return
    let active=true
    let expires:ReturnType<typeof setTimeout>|undefined
    const onPosition=(pos:GeolocationPosition)=>{
      if(!active)return
      const {latitude:lat,longitude:lng,accuracy,heading}=pos.coords
      const point=coordinate(lat,lng)
      if(!point || !Number.isFinite(accuracy) || accuracy<0 || accuracy>250 || !Number.isFinite(pos.timestamp) || Math.abs(Date.now()-pos.timestamp)>15000) {
        return
      }
      setPosition({point,accuracy,heading:Number.isFinite(heading)?heading:null,timestamp:pos.timestamp})
      if(expires) clearTimeout(expires)
      expires=setTimeout(()=>{if(active)setPosition(null)},45000)
      fetch('/api/rider/location',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lat,lng})}).catch(()=>{})
    }
    const onError=()=>{ if(active)setPosition(null) }
    const options={enableHighAccuracy:true,maximumAge:5000,timeout:10000}
    try { watchIdRef.current=navigator.geolocation.watchPosition(onPosition,onError,options) }
    catch { onError() }
    const heartbeat=setInterval(()=>{if(active)navigator.geolocation.getCurrentPosition(onPosition,onError,options)},30000)
    return ()=>{
      active=false
      clearInterval(heartbeat)
      if(expires)clearTimeout(expires)
      if(watchIdRef.current!==null) navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current=null
    }
  }, [isOnline,riderId])

  // The offer feed is deliberately restricted to the public pickup, fee,
  // distance and timeout fields. If the geography column is unavailable on
  // an older schema, the offer is still actionable without a map pin.
  const loadOfferRows=useCallback(async()=>{
    if(!riderId) return {data:null,error:null}
    const query=(columns:string)=>supabase.from('deliveries').select(columns)
      .eq('rider_id',riderId).in('status',['pending_dispatch','accepted','picked_up'])
      .order('updated_at',{ascending:false}).limit(1)
    const located=await query(OFFER_COLUMNS+',pickup_location')
    if(located.error && ['42501','42703','PGRST204'].includes(located.error.code)) return query(OFFER_COLUMNS)
    return located
  },[riderId,supabase])

  // Load the delivery the rider is already working on.
  // This also restores an accepted trip if the rider went offline.
  useEffect(() => {
    setOffer(null)
    setActiveDeliveryId(null)
    setActiveDeliveryStatus(null)
    mutationEpoch.current++
    if (!riderId) return
    let cancelled = false
    const epoch=mutationEpoch.current
    ;(async () => {
      try {
        const {data,error}=await loadOfferRows()
        if(error||cancelled||epoch!==mutationEpoch.current)return
        const first=(data??[])[0] as OfferRow | undefined
        const row=first?toOffer(first):undefined
        setOffer(row?.status === 'pending_dispatch' ? row : null)
        setActiveDeliveryId(row && ['accepted', 'picked_up'].includes(row.status) ? row.id : null)
        setActiveDeliveryStatus(row && ['accepted','picked_up'].includes(row.status) ? row.status : null)
      } catch { /* polling retries while online */ }
    })()
    return () => { cancelled = true }
  }, [riderId, loadOfferRows])

  // Realtime row changes include the private drop-off address and pin even
  // before acceptance. Poll only public offer fields instead. An accepted
  // rider gets customer details separately via get_active_delivery_for_rider.
  useEffect(() => {
    if (!riderId || !isOnline) return
    let cancelled = false
    let busy = false
    const poll = async () => {
      if (busy) return
      busy = true
      const epoch=mutationEpoch.current
      try {
        const {data,error}=await loadOfferRows()
        if (cancelled || error || epoch!==mutationEpoch.current) return
        const first=(data??[])[0] as OfferRow | undefined
        const row=first?toOffer(first):undefined
        if (row?.status === 'pending_dispatch') {
          if (row.timeout_expires_at && new Date(row.timeout_expires_at).getTime() <= Date.now()) {
            const { data: released } = await supabase.rpc('release_rider_offer', {p_delivery_id: row.id, p_expired: true})
            if (released && !cancelled && epoch===mutationEpoch.current) setOffer(null)
          } else if (!cancelled) setOffer(row)
        } else if (!cancelled) {
          setOffer(null)
          setActiveDeliveryId(row?.id ?? null)
          setActiveDeliveryStatus(row?.status ?? null)
        }
      } catch { /* next poll retries */ } finally { busy = false }
    }
    void poll()
    const onVisible = () => { if (!document.hidden) void poll() }
    document.addEventListener('visibilitychange', onVisible)
    pollRef.current = setInterval(poll, 10000)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [riderId, isOnline, supabase,loadOfferRows])

  async function toggleOnline(next: boolean) {
    if (!riderId) return
    const { error } = await supabase.from('rider_profiles').update({ is_online: next }).eq('id', riderId)
    if (!error) setIsOnline(next)
    return !error
  }

  async function acceptOffer() {
    if (!offer) return false
    try {
      const { error } = await supabase.rpc('claim_delivery', {p_delivery_id: offer.id})
      if (error) return false
      mutationEpoch.current++
      setActiveDeliveryId(offer.id)
      setActiveDeliveryStatus('accepted')
      setOffer(null)
      return true
    } catch { return false }
  }

  async function declineOffer() {
    if (!offer) return false
    try {
      const res = await fetch('/api/delivery/decline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delivery_id: offer.id }),
      })
      if (!res.ok) return false
      mutationEpoch.current++
      setOffer(null)
      return true
    } catch { return false }
  }

  return { position,isOnline, setIsOnline, toggleOnline, offer, acceptOffer, declineOffer, activeDeliveryId, activeDeliveryStatus }
}

