'use client'

import { useEffect, useMemo, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { Power, Wallet, Package, Star, TrendingUp, ShieldAlert, RefreshCw, Clock, MapPin, Navigation, Banknote, Phone, MessageCircle, ChevronRight, Zap, ArrowUpRight, Calendar, CheckCircle, Car, Route, DollarSign, Activity, Gauge, TrendingDown } from 'lucide-react'
import { useUser } from '@/hooks/useUser'
import { useRiderTracking } from '@/hooks/useRiderTracking'
import { createClient } from '@/lib/supabase/client'
import { PageLoader } from '@/components/ui'
import ActiveJobOverlay from '@/components/rider/ActiveJobOverlay'
import { formatTZS } from '@/utils'
import { useLangStore } from '@/store'
import { t, type Language } from '@/i18n/translations'

import ActiveDeliveryNavigation from '@/components/rider/ActiveDeliveryNavigation'

enum DeliveryStatus {
  Accepted = 'accepted',
  PickedUp = 'picked_up',
  Delivered = 'delivered',
}

interface RiderProfileRow {
  id: string
  is_verified: boolean
  is_online: boolean
  account_status: 'active' | 'suspended'
  wallet_balance: number
  rating_average: number
  total_ratings: number
  total_deliveries: number
}

interface Metrics {
  todayEarnings: number
  weekEarnings: number
  monthEarnings: number
  completedToday: number
  completedWeek: number
  avgRating: number
}

interface ActiveDelivery {
  delivery_id: string
  status: DeliveryStatus
  pickup_lat: number
  pickup_lng: number
  delivery_lat: number | null
  delivery_lng: number | null
  pickup_address: string
  delivery_address: string
  customer_name?: string
  customer_phone?: string
  payment?: {payment_method:string;payment_confirmed:boolean;total_amount:number}
  paymentUnavailable?:boolean
  delivery_fee: number
  distance_meters?: number
}

export default function RiderDashboardPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const { profile, loading: userLoading } = useUser()
  const lang = useLangStore((s) => s.lang)

  const [riderProfile, setRiderProfile] = useState<RiderProfileRow | null>(null)
  const [metrics, setMetrics] = useState<Metrics>({ todayEarnings: 0, weekEarnings: 0, monthEarnings: 0, completedToday: 0, completedWeek: 0, avgRating: 0 })
  const [loadingData, setLoadingData] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [togglingOnline, setTogglingOnline] = useState(false)
  const [activeDelivery, setActiveDelivery] = useState<ActiveDelivery | null>(null)
  const [deliveryLoadError,setDeliveryLoadError] = useState(false)
  const [deliveryRetry,setDeliveryRetry] = useState(0)
  const [lastCompletedId,setLastCompletedId] = useState<string|null>(null)
  const [updatingDeliveryStatus, setUpdatingDeliveryStatus] = useState(false)
  const [confirmDelivery, setConfirmDelivery] = useState(false)

  const { isOnline, setIsOnline, toggleOnline, offer, acceptOffer, declineOffer, activeDeliveryId, activeDeliveryStatus } = useRiderTracking(profile?.id)

  const loadRiderData = useCallback(async () => {
    if (!profile) return
    setLoadError(null)
    let isMounted = true

    try {
      const [profileResult, metricsResult] = await Promise.all([
        supabase.from('rider_profiles').select('*').eq('id', profile.id).single(),
        (async () => {
          try { return await supabase.rpc('get_rider_metrics', { p_rider_id: profile.id }) }
          catch { return { data: null, error: null } }
        })()
      ])

      if (!isMounted) return

      if (profileResult.error && profileResult.error.code !== 'PGRST116') {
        throw new Error(profileResult.error.message)
      }

      if (profileResult.data) {
        setRiderProfile(profileResult.data)
        setIsOnline(profileResult.data.is_online)
      }

      if (metricsResult.error) throw new Error(metricsResult.error.message)
      if (metricsResult.data) {
        setMetrics({
          todayEarnings: metricsResult.data.todayEarnings || 0,
          weekEarnings: metricsResult.data.weekEarnings || 0,
          monthEarnings: metricsResult.data.monthEarnings || 0,
          completedToday: metricsResult.data.completedToday || 0,
          completedWeek: metricsResult.data.completedWeek || 0,
          avgRating: metricsResult.data.avgRating || 0,
        })
      }
    } catch (err: any) {
      if (isMounted) {
        setLoadError(err.message || t('riderProfileLoadFailed', lang))
        toast.error(t('networkErrorOccurred', lang))
      }
    } finally {
      if (isMounted) setLoadingData(false)
    }

    return () => { isMounted = false }
  }, [profile, supabase, setIsOnline, lang])

  useEffect(() => { if (profile) loadRiderData() }, [profile, loadRiderData])

  useEffect(() => {
    if (!profile) return
    const channel = supabase
      .channel(`rider-profile-changes-${profile.id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'rider_profiles', filter: `id=eq.${profile.id}` },
        (payload: { new: unknown }) => setRiderProfile(payload.new as RiderProfileRow))
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [profile, supabase])

  useEffect(() => {
    const interval = setInterval(() => { if (profile) loadRiderData() }, 60000)
    return () => clearInterval(interval)
  }, [profile, loadRiderData])

  useEffect(() => {
    if (!loadingData && !loadError && profile?.role === 'rider' && !riderProfile) router.replace('/rider/apply')
  }, [loadingData, loadError, profile, riderProfile, router])

  useEffect(() => {
    if (!activeDeliveryId || !profile || activeDeliveryId===lastCompletedId) {
      setActiveDelivery(null)
      setDeliveryLoadError(false)
      return
    }
    let cancelled=false
    setDeliveryLoadError(false)
    async function loadActive() {
      try {
        const {data,error}=await supabase.rpc('get_active_delivery_for_rider',{p_rider_id:profile!.id})
        if(cancelled) return
        if(error) {setDeliveryLoadError(true);return}
        const row=Array.isArray(data)?data[0]:null
        if(row?.delivery_id===activeDeliveryId && ['accepted','picked_up'].includes(row.status)){
          const {data:job}=await supabase.from('deliveries')
            .select('order:orders(payment_method,payment_confirmed,total_amount)')
            .eq('id',row.delivery_id).eq('rider_id',profile!.id).in('status',['accepted','picked_up']).maybeSingle()
          if(cancelled)return
          const payment=Array.isArray(job?.order)?job.order[0]:job?.order
          setActiveDelivery({...row,payment,paymentUnavailable:!payment})
        }
        else setDeliveryLoadError(true)
      } catch { if(!cancelled) setDeliveryLoadError(true) }
    }
    void loadActive()
    return()=>{cancelled=true}
  }, [activeDeliveryId, activeDeliveryStatus, profile, supabase, deliveryRetry,lastCompletedId])

  const handleToggle = useCallback(async () => {
    if (!riderProfile) return
    if (activeDelivery && isOnline) { toast.error(lang === 'sw' ? 'Maliza safari kwanza.' : 'Finish your active delivery first.'); return }
    if (!riderProfile.is_verified || riderProfile.account_status !== 'active') { toast.error(t('accountPendingVerification', lang)); return }
    const previousState = isOnline
    setTogglingOnline(true)
    setIsOnline(!previousState)
    setRiderProfile((prev) => prev ? { ...prev, is_online: !previousState } : null)
    const ok = await toggleOnline(!previousState).catch(() => false)
    if (!ok) {
      setIsOnline(previousState)
      setRiderProfile((prev) => prev ? { ...prev, is_online: previousState } : null)
      toast.error(t('onlineStatusFailed', lang))
    }
    setTogglingOnline(false)
  }, [riderProfile, activeDelivery, isOnline, toggleOnline, setIsOnline, lang])

  async function handleUpdateStatus() {
    if (!activeDelivery || updatingDeliveryStatus) return
    setUpdatingDeliveryStatus(true)
    try {
      const nextStatus = activeDelivery.status === DeliveryStatus.Accepted ? DeliveryStatus.PickedUp : DeliveryStatus.Delivered
      const res = await fetch('/api/delivery/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delivery_id: activeDelivery.delivery_id, status: nextStatus }),
      })
      const json = await res.json()
      if (res.ok) {
        setConfirmDelivery(false)
        if (nextStatus === DeliveryStatus.Delivered) {
          setLastCompletedId(activeDelivery.delivery_id)
          setActiveDelivery(null)
          toast.success(t('tripCompleted', lang))
          loadRiderData()
        } else {
          setActiveDelivery({ ...activeDelivery, status: DeliveryStatus.PickedUp })
          toast.success(t('itemsPickedUp', lang))
        }
      } else {
        toast.error(json.error || json.message || t('statusUpdateFailed', lang))
      }
    } catch {
      toast.error(t('networkErrorOccurred', lang))
    } finally {
      setUpdatingDeliveryStatus(false)
    }
  }

  if (userLoading || loadingData) {
    return (
      <div className="min-h-screen bg-black p-4 sm:p-6">
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="h-32 bg-neutral-900 rounded-2xl motion-safe:animate-pulse" />
          <div className="grid grid-cols-2 gap-3">
            {[1,2,3,4].map(i => <div key={i} className="h-24 bg-neutral-900 rounded-2xl motion-safe:animate-pulse" />)}
          </div>
          <div className="h-48 bg-neutral-900 rounded-2xl motion-safe:animate-pulse" />
        </div>
      </div>
    )
  }

  if (loadError && !activeDelivery) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="bg-neutral-900 rounded-2xl p-8 text-center max-w-md border border-neutral-800">
          <p className="text-red-400 font-medium mb-4">{t('loadDashboardFailed', lang)}</p>
          <button onClick={loadRiderData} className="bg-white text-black font-semibold px-6 py-3 rounded-full text-sm inline-flex items-center gap-2 hover:bg-neutral-200 transition-colors">
            <RefreshCw className="w-4 h-4" /> {t('retry', lang)}
          </button>
        </div>
      </div>
    )
  }

  if (!profile || profile.role !== 'rider') {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="bg-neutral-900 rounded-2xl p-8 text-center max-w-sm border border-neutral-800">
          <p className="text-neutral-300 mb-4">{t('riderOnlyPage', lang)}</p>
          <button onClick={() => router.replace('/rider/apply')} className="bg-white text-black font-semibold px-6 py-3 rounded-full text-sm inline-flex items-center gap-2 hover:bg-neutral-200 transition-colors">
            {t('joinAsRider', lang)}
          </button>
        </div>
      </div>
    )
  }

  if (!riderProfile) return null

  if (riderProfile.account_status === 'suspended') {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="bg-neutral-900 rounded-2xl p-8 text-center max-w-sm border border-neutral-800">
          <div className="w-16 h-16 rounded-full bg-red-900/30 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-8 h-8 text-red-400" />
          </div>
          <h1 className="font-display font-bold text-xl text-white mb-2">{t('accountSuspended', lang)}</h1>
          <p className="text-neutral-400 text-sm">{t('contactAdmin', lang)}</p>
        </div>
      </div>
    )
  }

  if (!riderProfile.is_verified) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="bg-neutral-900 rounded-2xl p-8 text-center max-w-sm border border-neutral-800">
          <div className="w-16 h-16 rounded-full bg-amber-900/30 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-8 h-8 text-amber-400" />
          </div>
          <h1 className="font-display font-bold text-xl text-white mb-2">{t('verificationPending', lang)}</h1>
          <p className="text-neutral-400 text-sm">{t('accountPendingVerificationDesc', lang)}</p>
        </div>
      </div>
    )
  }

  if (activeDelivery && (activeDelivery.status===DeliveryStatus.Accepted || activeDelivery.status===DeliveryStatus.PickedUp)) {
    return <ActiveDeliveryNavigation
      delivery={{...activeDelivery,status:activeDelivery.status}}
      sw={lang==='sw'}
      sharingLocation={isOnline}
      togglingOnline={togglingOnline}
      onGoOnline={handleToggle}
      onPrimaryAction={()=>activeDelivery.status===DeliveryStatus.PickedUp && !confirmDelivery?setConfirmDelivery(true):handleUpdateStatus()}
      confirmDelivery={confirmDelivery}
      onCancelConfirmation={()=>setConfirmDelivery(false)}
      updating={updatingDeliveryStatus}
    />
  }

  if (activeDeliveryId && activeDeliveryId!==lastCompletedId) {
    return <div className="min-h-[60vh] grid place-items-center px-5 text-center">
      <div role="status" className="text-neutral-200">
        <p>{deliveryLoadError?(lang==='sw'?'Imeshindikana kupakia safari.':'Unable to load the active delivery.'):(lang==='sw'?'Inapakia safari…':'Loading your active delivery…')}</p>
        {deliveryLoadError && <button type="button" onClick={()=>setDeliveryRetry(n=>n+1)} className="bg-white text-black rounded-xl min-h-12 px-5 mt-4 font-semibold">{t('retry',lang)}</button>}
      </div>
    </div>
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-black/80 backdrop-blur-xl border-b border-neutral-800">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-xs text-neutral-500">{t('riderDashboard', lang)}</p>
            <p className="font-display font-bold text-lg text-white">{profile.full_name ?? 'Dereva'}</p>
          </div>
          <div className="flex items-center gap-2">
            <div className={`w-2.5 h-2.5 rounded-full ${isOnline ? 'bg-emerald-400 motion-safe:animate-pulse' : 'bg-neutral-600'}`} />
            <span className="text-xs text-neutral-400">{isOnline ? t('online', lang) : t('offline', lang)}</span>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-4 space-y-4">
        {/* Online Toggle */}
        <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${isOnline ? 'bg-emerald-400 motion-safe:animate-pulse' : 'bg-neutral-600'}`} />
            <div>
              <p className="font-display font-bold text-white">{isOnline ? t('online', lang) : t('offline', lang)}</p>
              <p className="text-xs text-neutral-500">{activeDelivery ? (lang === 'sw' ? 'Safari inaendelea' : 'Delivery in progress') : isOnline ? t('receivingNewTrips', lang) : t('goOnlineToStart', lang)}</p>
            </div>
          </div>
          <button
            onClick={handleToggle}
            disabled={togglingOnline || Boolean(activeDeliveryId && isOnline)}
            role="switch" aria-label={lang === 'sw' ? 'Badili hali ya kupokea safari' : 'Accept new deliveries'} aria-checked={isOnline}
            className={`w-14 h-8 rounded-full relative transition-colors flex-shrink-0 ${isOnline ? 'bg-emerald-500' : 'bg-neutral-700'} disabled:opacity-60 cursor-pointer`}
          >
            <span className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white shadow-sm flex items-center justify-center transition-transform ${isOnline ? 'translate-x-6' : ''}`}>
              <Power className={`w-3 h-3 ${isOnline ? 'text-emerald-600' : 'text-neutral-400'}`} />
            </span>
          </button>
        </div>

        {/* Waiting State */}
        {!activeDelivery && isOnline && (
          <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-brand-500/20 flex items-center justify-center mx-auto mb-4">
              <Zap className="w-8 h-8 text-brand-400 motion-safe:animate-pulse" />
            </div>
            <p className="font-semibold text-white mb-1">{t('searchingForTrips', lang)}</p>
            <p className="text-sm text-neutral-300">{lang === 'sw' ? 'Safari mpya itaonekana hapa.' : 'New offers will appear here.'}</p>
            <Link href="/rider/available" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-white text-black px-5 mt-5 font-semibold">{t('availableDeliveries', lang)}</Link>
          </div>
        )}

        {!activeDelivery && !isOnline && (
          <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-neutral-800 flex items-center justify-center mx-auto mb-4">
              <Power className="w-8 h-8 text-neutral-500" />
            </div>
            <p className="font-semibold text-white mb-1">{t('offline', lang)}</p>
            <p className="text-sm text-neutral-500">{t('switchOnlineDesc', lang)}</p>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-4">
            <div className="flex items-center gap-2 mb-2">
              <Wallet className="w-4 h-4 text-brand-400" />
              <span className="text-xs text-neutral-500">{t('todayEarnings', lang)}</span>
            </div>
            <p className="font-display font-bold text-xl text-white">{formatTZS(metrics.todayEarnings)}</p>
          </div>
          <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span className="text-xs text-neutral-500">{t('weekEarnings', lang)}</span>
            </div>
            <p className="font-display font-bold text-xl text-white">{formatTZS(metrics.weekEarnings)}</p>
          </div>
          <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-4">
            <div className="flex items-center gap-2 mb-2">
              <Banknote className="w-4 h-4 text-amber-400" />
              <span className="text-xs text-neutral-500">{t('walletBalance', lang)}</span>
            </div>
            <p className="font-display font-bold text-xl text-white">{formatTZS(riderProfile.wallet_balance)}</p>
          </div>
          <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-4">
            <div className="flex items-center gap-2 mb-2">
              <Star className="w-4 h-4 text-amber-400" />
              <span className="text-xs text-neutral-500">{t('rating', lang)}</span>
            </div>
            <p className="font-display font-bold text-xl text-white">{Number(riderProfile.rating_average ?? 0).toFixed(1)}</p>
            <p className="text-[10px] text-neutral-500">{riderProfile.total_ratings} {t('ratingCount', lang)}</p>
          </div>
        </div>

        {/* Quick Summary */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-neutral-900 rounded-xl border border-neutral-800 p-3 text-center">
            <p className="font-display font-bold text-lg text-white">{riderProfile.total_deliveries}</p>
            <p className="text-[10px] text-neutral-500">{t('totalDeliveries', lang)}</p>
          </div>
          <div className="bg-neutral-900 rounded-xl border border-neutral-800 p-3 text-center">
            <p className="font-display font-bold text-lg text-emerald-400">{metrics.completedToday}</p>
            <p className="text-[10px] text-neutral-500">{t('today', lang)}</p>
          </div>
          <div className="bg-neutral-900 rounded-xl border border-neutral-800 p-3 text-center">
            <p className="font-display font-bold text-lg text-brand-400">{metrics.completedWeek}</p>
            <p className="text-[10px] text-neutral-500">{t('week', lang)}</p>
          </div>
        </div>

        {/* Offer Overlay */}
        {offer && <ActiveJobOverlay offer={offer} onAccept={acceptOffer} onDecline={declineOffer} />}
      </div>
    </div>
  )
}

