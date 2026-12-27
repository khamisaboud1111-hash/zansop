'use client'


import { sellerCopy } from '@/i18n/seller-copy'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { Bike, Loader2, CheckCircle2, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { formatTZS } from '@/utils'
import { useLangStore } from '@/store'

interface ReadyForPickupButtonProps {
  orderId: string
  sellerId: string
  sellerLatitude: number | null
  sellerLongitude: number | null
  sellerAddress: string
  deliveryAddress: string
  suggestedFee: number
}
type Status = 'idle' | 'searching' | 'pending_dispatch' | 'accepted' | 'picked_up' | 'delivered' | 'no_rider'
interface DispatchState { deliveryId: string | null; status: Status }
function normalizeStatus(row: {id:string; status:string; rider_id?:string|null}): DispatchState {
  const status = row.status === 'pending_dispatch' && !row.rider_id ? 'no_rider' : row.status
  return { deliveryId: row.id, status: ['pending_dispatch','accepted','picked_up','delivered','no_rider'].includes(status) ? status as Status : 'idle' }
}

export default function ReadyForPickupButton({ orderId, sellerId, sellerLatitude, sellerLongitude, sellerAddress, deliveryAddress, suggestedFee }: ReadyForPickupButtonProps) {
  const lang = useLangStore(s=>s.lang)

  const copy=(en:string,kiswahili:string)=>sellerCopy(lang,en,kiswahili)
  const supabase = useMemo(() => createClient(), [])
  const [dispatch, setDispatch] = useState<DispatchState>({ deliveryId: null, status: 'idle' })
  const [loading, setLoading] = useState(true)
  const [lookupError, setLookupError] = useState(false)
  const [retry, setRetry] = useState(0)

  // Read the authoritative row on every mount; reopening an order must not
  // turn an accepted driver job back into an unassigned order.
  useEffect(() => {
    let active = true
    setLoading(true)
    setLookupError(false)
    async function load() {
      const { data, error } = await supabase.from('deliveries').select('id,status,rider_id')
        .eq('seller_id', sellerId).eq('order_id', orderId)
        .order('created_at',{ascending:false}).limit(1).maybeSingle()
      if (!active) return
      if (error) setLookupError(true)
      else setDispatch(data ? normalizeStatus(data) : {deliveryId:null,status:'idle'})
      setLoading(false)
    }
    load().catch(()=>{if(active){setLookupError(true);setLoading(false)}})
    return ()=>{active=false}
  }, [supabase, orderId, sellerId, retry])

  useEffect(() => {
    if (!dispatch.deliveryId) return
    const channel = supabase.channel(`delivery-status-${dispatch.deliveryId}`).on('postgres_changes', { event:'UPDATE',schema:'public',table:'deliveries',filter:`id=eq.${dispatch.deliveryId}` }, (payload: {new: {id:string;status:string;rider_id?:string|null}})=>setDispatch(normalizeStatus(payload.new))).subscribe()
    return ()=>{supabase.removeChannel(channel)}
  }, [dispatch.deliveryId, supabase])

  useEffect(() => {
    if (!dispatch.deliveryId || !['pending_dispatch','accepted','no_rider'].includes(dispatch.status)) return
    let cancelled = false, busy=false
    const timer=setInterval(async()=>{
      if (busy || document.hidden) return
      busy=true
      try {
        const {data,error}=await supabase.from('deliveries').select('id,status,rider_id,timeout_expires_at')
          .eq('id',dispatch.deliveryId).eq('seller_id',sellerId).maybeSingle()
        if(cancelled||error||!data)return
        if(data.status==='pending_dispatch'&&data.timeout_expires_at&&Date.parse(data.timeout_expires_at)<=Date.now()){
          setDispatch({deliveryId:data.id,status:'no_rider'})
        }else setDispatch(normalizeStatus(data))
      } finally {busy=false}
    },10000)
    return ()=>{cancelled=true;clearInterval(timer)}
  },[dispatch.deliveryId,dispatch.status,sellerId,supabase])

  async function handleDispatch() {
    if (salesLocationMissing || dispatch.status === 'searching' || lookupError) return
    setDispatch(d=>({...d,status:'searching'}))
    try {
      const res=await fetch('/api/delivery/dispatch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        order_id:orderId,seller_id:sellerId,pickup_lat:sellerLatitude,pickup_lng:sellerLongitude,pickup_address:sellerAddress,delivery_address:deliveryAddress,delivery_fee:suggestedFee,
      })})
      const json=await res.json()
      if(!res.ok||!json.delivery) throw new Error(json.error||copy('Could not find rider','Imeshindikana kutafuta dereva'))
      setDispatch(normalizeStatus(json.delivery))
    } catch(err){toast.error(copy('Could not find rider','Imeshindikana kutafuta dereva'));setRetry(i=>i+1)}
  }

  const salesLocationMissing = sellerLatitude == null || sellerLongitude == null || !Number.isFinite(sellerLatitude) || !Number.isFinite(sellerLongitude)
  return <section className="rounded-xl border border-border p-4 space-y-3">
    <div className="flex items-baseline justify-between gap-3"><h3 className="text-sm font-semibold">{copy('Rider pickup','Dereva wa usafirishaji')}</h3><span className="text-sm tabular-nums">{formatTZS(suggestedFee,lang)}</span></div>
    {loading ? <p className="flex gap-2 items-center text-sm text-muted-foreground"><Loader2 className="h-4 w-4 motion-safe:animate-spin"/>{copy('Checking driver status…','Inakagua hali ya dereva…')}</p> : lookupError ? <div role="alert"><p className="text-sm">{copy('Could not check driver status.','Hali ya dereva haijapatikana.')}</p><Button className="mt-2 w-full" onClick={()=>setRetry(i=>i+1)} variant="outline"><RefreshCw className="h-4 w-4"/>{copy('Retry','Jaribu tena')}</Button></div> : dispatch.status === 'idle' || dispatch.status === 'no_rider' ? <>
      {salesLocationMissing ? <p className="text-sm">{copy('Add your store location first.','Weka eneo la duka kwanza.')} <Link className="underline" href="/seller/settings">{copy('Store settings','Mipangilio ya duka')}</Link></p> : <Button onClick={handleDispatch} className="w-full"><Bike className="h-4 w-4"/>{dispatch.status==='no_rider'?copy('Find another rider','Tafuta tena'):copy('Find rider','Tafuta dereva')}</Button>}
      {dispatch.status==='no_rider' && <p role="status" className="text-sm text-muted-foreground">{copy('No rider currently available.','Hakuna dereva kwa sasa.')}</p>}
    </> : <p role="status" className="flex gap-2 items-center text-sm text-muted-foreground">
      {['searching','pending_dispatch'].includes(dispatch.status)?<Loader2 className="h-4 w-4 motion-safe:animate-spin shrink-0"/>:<CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0"/>}
      {dispatch.status==='searching'?copy('Finding a rider…','Tunatafuta dereva…'):dispatch.status==='pending_dispatch'?copy('Waiting for a rider to accept','Tunasubiri dereva'):dispatch.status==='accepted'?copy('Rider accepted, heading to pickup','Dereva amekubali, anakuja kuchukua'):dispatch.status==='picked_up'?copy('Order picked up','Bidhaa zimechukuliwa'):copy('Delivered','Imefikishwa')}
    </p>}
  </section>
}
