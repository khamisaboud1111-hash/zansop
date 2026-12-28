'use client'

import { riderCopy, riderT } from '@/i18n/rider-copy'

import { useEffect, useMemo, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { Power, Wallet, Package, Star, TrendingUp, ShieldAlert, RefreshCw, Banknote, Zap, ArrowUpRight } from 'lucide-react'
import { useUser } from '@/hooks/useUser'
import { useRiderTracking } from '@/hooks/useRiderTracking'
import { createClient } from '@/lib/supabase/client'
import { PageLoader } from '@/components/ui'
import ActiveJobOverlay from '@/components/rider/ActiveJobOverlay'
import { RiderDriveMap } from '@/components/rider/RiderDriveMap'
import { RiderBootIllustration } from '@/components/rider/scooter'
import { formatTZS } from '@/utils'
import { useLangStore } from '@/store'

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
  const [metricsAvailable,setMetricsAvailable]=useState(false)
  const [loadingData, setLoadingData] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [togglingOnline, setTogglingOnline] = useState(false)
  const [activeDelivery, setActiveDelivery] = useState<ActiveDelivery | null>(null)
  const [deliveryLoadError,setDeliveryLoadError] = useState(false)
  const [deliveryRetry,setDeliveryRetry] = useState(0)
  const [lastCompletedId,setLastCompletedId] = useState<string|null>(null)
  const [updatingDeliveryStatus, setUpdatingDeliveryStatus] = useState(false)
  const [confirmDelivery, setConfirmDelivery] = useState(false)

  const { position,isOnline, setIsOnline, toggleOnline, offer, acceptOffer, declineOffer, activeDeliveryId, activeDeliveryStatus } = useRiderTracking(profile?.id)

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
        setMetricsAvailable(true)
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
        setLoadError(err.message || riderT('riderProfileLoadFailed',lang))
        toast.error(riderT('networkErrorOccurred',lang))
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
    if (activeDelivery && isOnline) { toast.error(riderCopy(lang,'Finish your active delivery first.')); return }
    if (!riderProfile.is_verified || riderProfile.account_status !== 'active') { toast.error(riderT('accountPendingVerification',lang)); return }
    const previousState = isOnline
    setTogglingOnline(true)
    setIsOnline(!previousState)
    setRiderProfile((prev) => prev ? { ...prev, is_online: !previousState } : null)
    const ok = await toggleOnline(!previousState).catch(() => false)
    if (!ok) {
      setIsOnline(previousState)
      setRiderProfile((prev) => prev ? { ...prev, is_online: previousState } : null)
      toast.error(riderT('onlineStatusFailed',lang))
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
          toast.success(riderT('tripCompleted',lang))
          loadRiderData()
        } else {
          setActiveDelivery({ ...activeDelivery, status: DeliveryStatus.PickedUp })
          toast.success(riderT('itemsPickedUp',lang))
        }
      } else {
        toast.error(riderT('statusUpdateFailed',lang))
      }
    } catch {
      toast.error(riderT('networkErrorOccurred',lang))
    } finally {
      setUpdatingDeliveryStatus(false)
    }
  }

  if (userLoading || loadingData) {
    return <div role="status" className="min-h-[calc(100dvh_-_96px)] bg-white text-neutral-900 grid place-items-center px-5 text-center">
      <div className="flex flex-col items-center gap-4 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300">
        <RiderBootIllustration/>
        <div><p className="text-2xl font-bold tracking-tight">Zanshop <span className="text-[#2478ed]">{riderCopy(lang,'Drive')}</span></p>
        <p className="text-sm text-neutral-500 mt-1">{riderT('riderDashboard',lang)}</p></div>
        <span aria-hidden className="h-1 w-16 rounded-full bg-neutral-200 overflow-hidden"><span className="h-full block w-1/2 bg-[#2478ed] rounded-full motion-safe:animate-pulse"/></span>
      </div>
    </div>
  }

  if (loadError && !activeDelivery) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="bg-neutral-900 rounded-2xl p-8 text-center max-w-md border border-neutral-800">
          <p className="text-red-400 font-medium mb-4">{riderT('loadDashboardFailed',lang)}</p>
          <button onClick={loadRiderData} className="bg-white text-black font-semibold px-6 py-3 rounded-full text-sm inline-flex items-center gap-2 hover:bg-neutral-200 transition-colors">
            <RefreshCw className="w-4 h-4" /> {riderT('retry',lang)}
          </button>
        </div>
      </div>
    )
  }

  if (!profile || profile.role !== 'rider') {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="bg-neutral-900 rounded-2xl p-8 text-center max-w-sm border border-neutral-800">
          <p className="text-neutral-300 mb-4">{riderT('riderOnlyPage',lang)}</p>
          <button onClick={() => router.replace('/rider/apply')} className="bg-white text-black font-semibold px-6 py-3 rounded-full text-sm inline-flex items-center gap-2 hover:bg-neutral-200 transition-colors">
            {riderT('joinAsRider',lang)}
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
          <h1 className="font-display font-bold text-xl text-white mb-2">{riderT('accountSuspended',lang)}</h1>
          <p className="text-neutral-400 text-sm">{riderT('contactAdmin',lang)}</p>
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
          <h1 className="font-display font-bold text-xl text-white mb-2">{riderT('verificationPending',lang)}</h1>
          <p className="text-neutral-400 text-sm">{riderT('accountPendingVerificationDesc',lang)}</p>
        </div>
      </div>
    )
  }

  if (activeDelivery && (activeDelivery.status===DeliveryStatus.Accepted || activeDelivery.status===DeliveryStatus.PickedUp)) {
    return <ActiveDeliveryNavigation
      delivery={{...activeDelivery,status:activeDelivery.status}}
      lang={lang}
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
        <p>{deliveryLoadError?(riderCopy(lang,'Unable to load the active delivery.')):(riderCopy(lang,'Loading your active delivery…'))}</p>
        {deliveryLoadError && <button type="button" onClick={()=>setDeliveryRetry(n=>n+1)} className="bg-white text-black rounded-xl min-h-12 px-5 mt-4 font-semibold">{riderT('retry',lang)}</button>}
      </div>
    </div>
  }

  if(offer) return <ActiveJobOverlay
    key={offer.id}
    offer={offer}
    onAccept={acceptOffer}
    onDecline={declineOffer}
    driverName={profile.full_name??undefined}
    isOnline={isOnline}
    todayEarnings={metricsAvailable?metrics.todayEarnings:undefined}
    position={position}
  />

  return (
    <div className="bg-[#f5f6f3] min-h-[calc(100dvh_-_90px)] text-[#18212a]">
      <section aria-label={riderCopy(lang,'Driver overview')} className="h-[clamp(250px,48dvh,520px)] sm:h-[min(54dvh,540px)]">
        <RiderDriveMap lang={lang} name={profile.full_name??undefined} isOnline={isOnline} todayEarnings={metricsAvailable?metrics.todayEarnings:undefined} position={position}/>
      </section>

      <div className="relative rounded-t-[30px] bg-white border-t border-white shadow-[0_-8px_28px_rgba(25,35,52,.10)] p-5 sm:px-8 sm:py-6">
        <div className="w-full max-w-3xl mx-auto space-y-5">
          <div className="h-1 w-10 mx-auto bg-neutral-200 rounded-full" aria-hidden/>
          <div className="flex gap-3 items-center">
            <div className={`w-12 h-12 rounded-2xl grid place-items-center shrink-0 ${isOnline?'bg-[#edf5e5] text-[#68863b]':'bg-neutral-100 text-neutral-500'}`}>
              {isOnline?<Zap className="w-6 h-6"/>:<Power className="w-6 h-6"/>}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-lg font-bold tracking-tight">{isOnline?riderT('searchingForTrips',lang):riderT('offline',lang)}</p>
              <p className="text-sm text-neutral-500">{isOnline?riderCopy(lang,'New offers will appear here.'):riderT('switchOnlineDesc',lang)}</p>
            </div>
            <button
              onClick={handleToggle}
              disabled={togglingOnline || Boolean(activeDeliveryId&&isOnline)}
              role="switch" aria-label={riderCopy(lang,'Accept new deliveries')} aria-checked={isOnline}
              className={`w-[56px] h-[34px] rounded-full relative flex-shrink-0 disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2478ed] motion-safe:transition-colors ${isOnline?'bg-[#789746]':'bg-[#d0d3cf]'}`}
            >
              <span className={`absolute top-[4px] start-[4px] w-[26px] h-[26px] rounded-full bg-white shadow-sm motion-safe:transition-transform ${isOnline?'translate-x-[22px] rtl:-translate-x-[22px]':''}`}/>
            </button>
          </div>
          {isOnline && <Link href="/rider/available" className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#ffcb61] text-neutral-950 font-bold motion-safe:transition-transform motion-safe:active:scale-[.98]"><Package className="w-5 h-5"/>{riderT('availableDeliveries',lang)}<ArrowUpRight className="w-4 h-4"/></Link>}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-[#f7f8f6] rounded-[18px] border border-[#eef0ed] p-3.5">
              <Wallet className="w-4.5 h-4.5 text-[#326faf] mb-3"/>
              <p className="text-xs leading-tight font-medium text-neutral-500">{riderT('todayEarnings',lang)}</p>
              <p className="font-bold text-base tracking-tight tabular-nums mt-1">{metricsAvailable?formatTZS(metrics.todayEarnings,lang):'—'}</p>
            </div>
            <div className="bg-[#f7f8f6] rounded-[18px] border border-[#eef0ed] p-3.5">
              <TrendingUp className="w-4.5 h-4.5 text-[#68863b] mb-3"/>
              <p className="text-xs leading-tight font-medium text-neutral-500">{riderT('weekEarnings',lang)}</p>
              <p className="font-bold text-base tracking-tight tabular-nums mt-1">{metricsAvailable?formatTZS(metrics.weekEarnings,lang):'—'}</p>
            </div>
            <Link href="/rider/wallet" className="bg-[#f7f8f6] rounded-[18px] border border-[#eef0ed] p-3.5 motion-safe:active:scale-[.98]">
              <Banknote className="w-4.5 h-4.5 text-[#aa7927] mb-3"/>
              <p className="text-xs leading-tight font-medium text-neutral-500">{riderT('walletBalance',lang)}</p>
              <p className="font-bold text-base tracking-tight tabular-nums mt-1">{formatTZS(riderProfile.wallet_balance,lang)}</p>
            </Link>
            <div className="bg-[#f7f8f6] rounded-[18px] border border-[#eef0ed] p-3.5">
              <Star className="w-4.5 h-4.5 text-[#aa7927] mb-3"/>
              <p className="text-xs leading-tight font-medium text-neutral-500">{riderT('rating',lang)}</p>
              <p className="font-bold text-base tracking-tight tabular-nums mt-1">{Number(riderProfile.rating_average??0).toFixed(1)}</p>
              <p className="text-[10px] text-neutral-500">{riderProfile.total_ratings} {riderT('ratingCount',lang)}</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2.5 border-t border-neutral-100 pt-4 pb-3 text-center">
            <div><p className="font-bold text-lg tabular-nums">{riderProfile.total_deliveries}</p><p className="text-xs text-neutral-500">{riderT('totalDeliveries',lang)}</p></div>
            <div><p className="font-bold text-lg tabular-nums">{metricsAvailable?metrics.completedToday:'—'}</p><p className="text-xs text-neutral-500">{riderT('today',lang)}</p></div>
            <div><p className="font-bold text-lg tabular-nums">{metricsAvailable?metrics.completedWeek:'—'}</p><p className="text-xs text-neutral-500">{riderT('week',lang)}</p></div>
          </div>
        </div>
      </div>
    </div>
  )
}
