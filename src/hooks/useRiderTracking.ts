'use client'

import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useDeliveryBroadcastPublisher } from './useDeliveryBroadcast'

export interface ActiveOffer {
  id: string
  pickup_address: string
  delivery_address: string
  delivery_fee: number
  distance_meters: number | null
  timeout_expires_at: string | null
  status: string
}

/**
 * Manages a rider's online/offline state, periodic GPS pings while online,
 * listens for incoming delivery offers via Supabase Realtime + a client-side
 * timeout poller (see Phase 9 notes on zero-budget dispatch), and tracks
 * whichever delivery is currently accepted/picked_up so its location can be
 * broadcast live to the buyer/admin tracking map (Phase 11).
 */
export function useRiderTracking(riderId: string | undefined) {
  const supabase = useMemo(() => createClient(), [])
  const [isOnline, setIsOnline] = useState(false)
  const [offer, setOffer] = useState<ActiveOffer | null>(null)
  const [activeDeliveryId, setActiveDeliveryId] = useState<string | null>(null)
  const [activeDeliveryStatus, setActiveDeliveryStatus] = useState<string | null>(null)
  const watchIdRef = useRef<number | null>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const { publish } = useDeliveryBroadcastPublisher(activeDeliveryId)

  const pingLocation = useCallback(
    (lat: number, lng: number, heading?: number | null) => {
      fetch('/api/rider/location', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat, lng }),
      }).catch(() => {})

      if (activeDeliveryId) {
        publish({ lat, lng, heading, ts: Date.now() })
      }
    },
    [activeDeliveryId, publish]
  )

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
      (pos) => pingLocation(pos.coords.latitude,pos.coords.longitude,pos.coords.heading),
      (err) => console.warn('[useRiderTracking] geolocation error:', err.message),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    )

    const heartbeat = setInterval(() => navigator.geolocation.getCurrentPosition(
      pos => pingLocation(pos.coords.latitude,pos.coords.longitude,pos.coords.heading),
      () => {}, {enableHighAccuracy:true,maximumAge:5000,timeout:10000}
    ), 30000)
    return () => { clearInterval(heartbeat); if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current) }
  }, [isOnline, riderId, pingLocation])

  // Load the delivery the rider is already working on.
  // The realtime listener below only fires on a row change, so without this
  // the active job is missing on every page load and after a refresh: the
  // rider sees no trip and cannot pick up or deliver it.
  useEffect(() => {
    if (!riderId) return
    let cancelled = false
    ;(async () => {
      const { data } = await supabase
        .from('deliveries')
        .select('id,status,pickup_address,delivery_address,delivery_fee,distance_meters,timeout_expires_at')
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

  // Realtime: listen for deliveries assigned to this rider.
  useEffect(() => {
    if (!riderId) return

    const channel = supabase
      .channel(`rider-offers-${riderId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'deliveries', filter: `rider_id=eq.${riderId}` },
        (payload: { new: unknown }) => {
          const row = payload.new as ActiveOffer
          if (row.status === 'pending_dispatch' && row.id && (payload.new as {rider_id?: string}).rider_id === riderId) {
            setOffer(row)
          } else {
            setOffer((current) => (current?.id === row.id ? null : current))
          }

          if (row.status === 'accepted' || row.status === 'picked_up') {
            setActiveDeliveryId(row.id)
            setActiveDeliveryStatus(row.status)
          } else if (row.status === 'delivered' || row.status === 'cancelled' || row.status === 'declined') {
            setActiveDeliveryId((current) => (current === row.id ? null : current))
            setActiveDeliveryStatus(null)
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [riderId, supabase])

  // Recover missed realtime updates and release expired offers to the board.
  useEffect(() => {
    if (!riderId || !isOnline) return
    let cancelled = false
    let busy = false
    const poll = async () => {
      if (busy) return
      busy = true
      try {
        const { data, error } = await supabase.from('deliveries')
          .select('id,status,pickup_address,delivery_address,delivery_fee,distance_meters,timeout_expires_at')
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
    pollRef.current = setInterval(poll, 10000)
    return () => { cancelled = true; if (pollRef.current) clearInterval(pollRef.current) }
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

