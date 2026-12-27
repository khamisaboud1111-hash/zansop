'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Search, Navigation, MapPin, Package, RefreshCw, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useUser } from '@/hooks/useUser'
import { createClient } from '@/lib/supabase/client'
import { PageLoader } from '@/components/ui'
import { cn, formatTZS } from '@/utils'
import { useLangStore } from '@/store'
import { t } from '@/i18n/translations'
import toast from 'react-hot-toast'

interface Delivery {
  id: string
  pickup_address: string

  delivery_fee: number
  delivery_type: 'express' | 'standard'
}
type Filter = 'all' | 'express' | 'standard'

export default function RiderAvailablePage() {
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()
  const { profile, loading: userLoading } = useUser()
  const lang = useLangStore(s => s.lang)
  const words = (en: string, sw: string) => lang === 'sw' ? sw : en
  const [deliveries, setDeliveries] = useState<Delivery[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [canAccept, setCanAccept] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [claiming, setClaiming] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!profile?.id) return
    setLoading(true)
    setError(false)
    try {
      const { error: expiryError } = await supabase.rpc('release_expired_rider_offers')
      if (expiryError) throw expiryError
      const [rider, jobs, active] = await Promise.all([
        supabase.from('rider_profiles').select('is_verified,is_online,account_status').eq('id', profile.id).single(),
        supabase.from('deliveries').select('id,pickup_address,delivery_fee,delivery_type').eq('status', 'pending_dispatch').is('rider_id', null).order('created_at', { ascending: false }).limit(50),
        supabase.from('deliveries').select('id').eq('rider_id', profile.id).in('status', ['pending_dispatch', 'accepted', 'picked_up']).limit(1),
      ])
      if (rider.error || jobs.error || active.error) throw new Error('Unable to read job board')
      setCanAccept(Boolean(rider.data?.is_online && rider.data?.is_verified && rider.data?.account_status === 'active' && !active.data?.length))
      setDeliveries((jobs.data ?? []) as Delivery[])
    } catch { setError(true); setCanAccept(false) }
    finally { setLoading(false) }
  }, [profile?.id, supabase])

  useEffect(() => { void load() }, [load])
  const filtered = useMemo(() => deliveries.filter(d =>
    (filter === 'all' || filter === d.delivery_type) &&
    (!search.trim() || [d.pickup_address].some(s => s?.toLowerCase().includes(search.trim().toLowerCase())))
  ), [deliveries, search, filter])

  async function accept(id: string) {
    if (!canAccept || claiming) return
    setClaiming(id)
    try {
      const { error: claimError } = await supabase.rpc('claim_delivery', { p_delivery_id: id })
      if (claimError) throw claimError
      toast.success(t('deliveryAccepted', lang))
      router.push('/rider/dashboard')
    } catch {
      toast.error(words('Could not accept this job. Refresh to check availability.', 'Imeshindikana kukubali safari. Sasisha orodha.'))
      await load()
    } finally { setClaiming(null) }
  }

  if (userLoading || loading) return <PageLoader />
  return (
    <div className="min-h-screen bg-black">
      <header className="sticky top-0 z-30 bg-black/95 border-b border-neutral-800">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between gap-3">
          <div><h1 className="font-display font-bold text-2xl text-white">{t('availableDeliveries', lang)}</h1><p className="text-sm text-neutral-400 mt-1">{error ? words('Could not load jobs', 'Imeshindikana kupakia safari') : `${deliveries.length} ${t('deliveriesAvailable', lang)}`}</p></div>
          <button onClick={load} disabled={Boolean(claiming)} aria-label={words('Refresh deliveries', 'Sasisha safari')} className="rounded-xl bg-neutral-800 w-12 h-12 flex justify-center items-center text-white"><RefreshCw className="h-5 w-5"/></button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-4 space-y-4">
        {!canAccept && !error && <div role="status" className="flex items-center flex-wrap justify-between gap-3 p-4 rounded-xl bg-neutral-900 border border-neutral-700"><p className="text-sm text-neutral-200 max-w-md">{words('Check your dashboard to go online, verify your account or finish your current delivery before accepting another job.', 'Angalia dashibodi yako ili uende mtandaoni, uthibitishe akaunti au umalize safari ya sasa.')}</p><Link href="/rider/dashboard" className="inline-flex gap-2 items-center text-brand-300 font-semibold min-h-11">{t('navDashboard', lang)} <ArrowRight className="w-4 h-4"/></Link></div>}
        <label className="relative block"><span className="sr-only">{words('Search pickup locations','Tafuta mahali pa kuchukua')}</span>
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-neutral-400" />
          <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder={words('Search pickup locations','Tafuta mahali pa kuchukua')} className="w-full min-h-12 rounded-xl bg-neutral-900 border border-neutral-700 pl-12 pr-4 text-white placeholder:text-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"/>
        </label>
        <div role="group" aria-label={words('Delivery type', 'Aina ya safari')} className="grid grid-cols-3 gap-1 bg-neutral-900 p-1 rounded-xl">
          {(['all','express','standard'] as const).map(f => <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)} className={cn('min-h-11 rounded-lg text-sm font-semibold motion-safe:transition-colors', filter === f ? 'bg-white text-black' : 'text-neutral-300 hover:bg-neutral-800')}>{f === 'all' ? t('all',lang) : f === 'express' ? 'Express' : 'Standard'}</button>)}
        </div>
        {error ? <div role="alert" className="rounded-xl border border-red-500/40 bg-neutral-900 p-6 text-center text-white"><p>{words('Unable to load deliveries. Check your connection and try again.', 'Imeshindikana kupakia safari. Angalia mtandao kisha jaribu tena.')}</p><button className="mt-4 min-h-11 px-6 bg-white text-black font-semibold rounded-xl" onClick={load}>{t('retry', lang)}</button></div> : filtered.length === 0 ? <div className="rounded-xl bg-neutral-900 border border-neutral-800 text-center py-10 px-5"><Package className="w-9 h-9 mx-auto text-neutral-400 mb-3"/><h2 className="font-semibold text-white">{t('noDeliveries', lang)}</h2><p className="text-neutral-400 text-sm mt-1">{search || filter !== 'all' ? words('Try another search or filter.', 'Jaribu kichujio au utafutaji mwingine.') : t('noDeliveriesDesc', lang)}</p></div> : <ul className="space-y-3">
          {filtered.map(d => <li key={d.id} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-4">
            <div className="flex items-baseline justify-between gap-3"><span className="text-xs font-semibold text-neutral-400 uppercase">{d.delivery_type === 'express' ? 'Express' : 'Standard'}</span><strong className="text-2xl font-display font-bold text-white">{formatTZS(d.delivery_fee)}</strong></div>
            <ol className="space-y-3">
              <li className="flex gap-3 items-start"><MapPin className="h-5 w-5 shrink-0 text-brand-300 mt-1"/><div className="min-w-0"><p className="text-xs text-neutral-400">{t('pickup',lang)}</p><p className="text-base font-medium break-words text-white">{d.pickup_address}</p></div></li>
              <li className="flex gap-3 items-start"><Navigation className="h-5 w-5 shrink-0 text-neutral-300 mt-1"/><div className="min-w-0"><p className="text-xs text-neutral-400">{t('delivery',lang)}</p><p className="text-base font-medium break-words text-white">{words('Address available after acceptance','Anwani itaonekana ukikubali')}</p></div></li>
            </ol>
            <button onClick={() => accept(d.id)} disabled={!canAccept || Boolean(claiming)} className="min-h-12 w-full flex justify-center items-center gap-2 font-bold bg-white text-black rounded-xl disabled:bg-neutral-800 disabled:text-neutral-400">{claiming === d.id ? words('Accepting…','Inakubali…') : t('accept',lang)} <ArrowRight className="h-4 w-4"/></button>
          </li>)}
        </ul>}
      </div>
    </div>
  )
}
