'use client'

import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'


export interface ActiveOffer {
  id: string
  pickup_address: string

  delivery_fee: number
  distance_meters: number | null
  timeout_expires_at: string | null
  status: string
}

/**
 * Manages a rider's online/offline state, periodic GPS pings while online,
 * reads a limited offer projection and tracks the current active delivery.
 */
export function useRiderTracking(riderId: string | undefined) {
  const supabase = useMemo(() => createClient(), [])
  const [isOnline, setIsOnline] = useState(false)
  const [offer, setOffer] = useState<ActiveOffer | null>(null)
  const [activeDeliveryId, setActiveDeliveryId] = useState<string | null>(null)
  const [activeDeliveryStatus, setActiveDeliveryStatus] = useState<string | null>(null)
  const watchIdRef = useRef<number | null>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Location is shared through the authenticated order endpoint only.
  const pingLocation = useCallback((pos:GeolocationPosition)=>{
    const {latitude:lat,longitude:lng,accuracy}=pos.coords
    if(!Number.isFinite(accuracy)||accuracy>250||Date.now()-pos.timestamp>15000)return
    fetch('/api/rider/location',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lat,lng})}).catch(()=>{})
  },[])

  // Start/stop GPS watch when online status flips.
  useEffect(() => {
    if (!isOnline || !riderId) {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current)
        watchIdRef.current = null
      }
      return
    }
    if (!('geolocation' in navigator)) return

    watchIdRef.current = navigator.geolocation.watchPosition(
      pingLocation,
      (err) => console.warn('[useRiderTracking] geolocation error:', err.message),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    )

    const heartbeat = setInterval(() => navigator.geolocation.getCurrentPosition(
      pingLocation,
      () => {}, {enableHighAccuracy:true,maximumAge:5000,timeout:10000}
    ), 30000)
    return () => { clearInterval(heartbeat); if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current) }
  }, [isOnline, riderId, pingLocation])

  // Load the delivery the rider is already working on.
  // This also restores an accepted trip if the rider went offline.
  useEffect(() => {
    if (!riderId) return
    let cancelled = false
    ;(async () => {
      const { data } = await supabase
        .from('deliveries')
        .select('id,status,pickup_address,delivery_fee,distance_meters,timeout_expires_at')
        .eq('rider_id', riderId)
        .in('status', ['pending_dispatch', 'accepted', 'picked_up'])
        .order('updated_at', { ascending: false })
        .limit(1)
      if (cancelled) return
      const row = (data ?? [])[0] as ActiveOffer | undefined
      setOffer(row?.status === 'pending_dispatch' ? row : null)
      setActiveDeliveryId(row && ['accepted', 'picked_up'].includes(row.status) ? row.id : null)
      setActiveDeliveryStatus(row && ['accepted','picked_up'].includes(row.status) ? row.status : null)
    })()
    return () => { cancelled = true }
  }, [riderId, supabase])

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
      try {
        const { data, error } = await supabase.from('deliveries')
          .select('id,status,pickup_address,delivery_fee,distance_meters,timeout_expires_at')
          .eq('rider_id', riderId).in('status', ['pending_dispatch','accepted','picked_up'])
          .order('updated_at', { ascending: false }).limit(1)
        if (cancelled || error) return
        const row = (data ?? [])[0] as ActiveOffer | undefined
        if (row?.status === 'pending_dispatch') {
          if (row.timeout_expires_at && new Date(row.timeout_expires_at).getTime() <= Date.now()) {
            const { data: released } = await supabase.rpc('release_rider_offer', {p_delivery_id: row.id, p_expired: true})
            if (released && !cancelled) setOffer(null)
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
  }, [riderId, isOnline, supabase])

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
      setOffer(null)
      return true
    } catch { return false }
  }

  return { isOnline, setIsOnline, toggleOnline, offer, acceptOffer, declineOffer, activeDeliveryId, activeDeliveryStatus }
}

