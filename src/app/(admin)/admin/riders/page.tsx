'use client'

import { useAdminCopy, adminPaymentLabel } from '@/i18n/admin-copy'

import { useCallback, useMemo, useState } from 'react'
import { Check, X, ExternalLink, Bike, Star } from 'lucide-react'
import { AdminPage, AdminFilter, AdminLoadError, AdminConfirm, AdminListLoading, requireAdminUpdate } from '@/components/admin/AdminUI'
import { useAdminQuery, readAdminPages } from '@/components/admin/useAdminQuery'
import { createClient } from '@/lib/supabase/client'
import { EmptyState } from '@/components/ui'
import { formatDate } from '@/utils'
import toast from 'react-hot-toast'

interface RiderRow {
  id: string
  national_id: string
  driving_license: string
  motorcycle_registration: string
  emergency_contact: string
  payout_method: string
  payout_account_number: string
  selfie_url: string | null
  license_scan_url: string | null
  is_verified: boolean
  account_status: 'active' | 'suspended'
  rating_average: number
  total_deliveries: number
  created_at: string
  profile?: { full_name: string; phone: string | null }
}

type FilterTab = 'pending' | 'verified' | 'suspended' | 'all'

export default function AdminRidersPage() {
  const { lang, c: copy } = useAdminCopy()
  const supabase = useMemo(() => createClient(), [])
  const [filter, setFilter] = useState<FilterTab>('pending')
  const [processing, setProcessing] = useState<string | null>(null)
  const [opening, setOpening] = useState<string | null>(null)
  const [selection, setSelection] = useState<{rider: RiderRow; action: 'approve' | 'suspend' | 'reactivate'} | null>(null)

  const query = useCallback(() => readAdminPages<RiderRow>((from,to) => {
    let q = supabase.from('rider_profiles').select('*, profile:profiles(full_name, phone)').order('created_at', { ascending: false }).order('id', { ascending: false })
    if (filter === 'pending') q = q.eq('is_verified', false).eq('account_status', 'active')
    if (filter === 'verified') q = q.eq('is_verified', true).eq('account_status', 'active')
    if (filter === 'suspended') q = q.eq('account_status', 'suspended')
    return q.range(from,to)
  }), [supabase,filter])
  const { rows: riders, loading, error, load } = useAdminQuery(query)

  async function openDoc(path: string | null) {
    if (!path || opening) return
    const preview = window.open('about:blank', '_blank')
    if (!preview) { toast.error(copy("Ruhusu tabo mpya kisha ujaribu tena.")); return }
    preview.opener = null
    setOpening(path)
    try {
      const { data, error } = await supabase.storage.from('rider-documents').createSignedUrl(path, 300)
      if (error || !data) throw new Error('Document unavailable')
      preview.location.replace(data.signedUrl)
    } catch { preview.close(); toast.error(copy("Imeshindikana kufungua hati")) }
    finally { setOpening(null) }
  }

  async function reviewRider() {
    if (!selection || processing) return
    const { rider, action } = selection
    if (action !== 'suspend' && (!rider.selfie_url || !rider.license_scan_url)) {toast.error(copy("Selfie na leseni zinahitajika kabla ya uthibitisho."));return}
    setProcessing(rider.id)
    try {
      const change = action === 'suspend'
        ? { is_verified: false, account_status: 'suspended', is_online: false }
        : { is_verified: true, account_status: 'active' }
      requireAdminUpdate(await supabase.from('rider_profiles').update(change)
        .eq('id', rider.id).eq('is_verified', rider.is_verified).eq('account_status', rider.account_status).select('id,is_verified,account_status,is_online').maybeSingle(), {id:rider.id,...change})
      toast.success(action === 'suspend' ? copy("Dereva amesimamishwa") : copy("Dereva amethibitishwa"))
    } catch { toast.error(copy("Imeshindikana kuhifadhi hali ya dereva.")) }
    finally { setSelection(null); setProcessing(null); void load() }
  }

  return (
    <AdminPage title={copy("Madereva")} description={copy("Kagua maombi ya dereva, hati na hali ya akaunti.")}>
      <AdminFilter value={filter} onChange={setFilter} options={[{value: 'pending', label: copy("Wanasubiri")}, {value: 'verified', label: copy("Wamethibitishwa")}, {value: 'suspended', label: copy("Wamesimamishwa")}, {value: 'all', label: copy("Wote")}]} />
      {loading ? <AdminListLoading /> : error ? <AdminLoadError message={copy("Hakuna rekodi zilizothibitishwa. Jaribu tena.")} retry={load} /> : riders.length === 0 ? (
        <EmptyState icon={<Bike className="w-10 h-10" />} title={copy("Hakuna madereva")} description={copy("Hakuna madereva katika kundi hili")} />
      ) : (
        <div className="space-y-3">
          {riders.map((rider) => (
            <div key={rider.id} className="card p-4">
              <div className="flex items-start justify-between flex-wrap gap-3">
                <div className="flex-1 min-w-0 basis-52">
                  <div className="flex flex-wrap gap-2 items-center"><p className="font-semibold text-sm text-foreground">{rider.profile?.full_name ?? copy("Dereva")}</p><span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-foreground">{rider.account_status === 'suspended' ? copy("Amesimamishwa") : rider.is_verified ? copy("Amethibitishwa") : copy("Anasubiri")}</span></div>
                  <p className="text-xs text-muted-foreground">{rider.profile?.phone} {copy("· Tarehe:")} {formatDate(rider.created_at, lang)}</p>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-2 text-xs text-ink-600">
                    <span>{copy("Kitambulisho:") + ' '}<strong>{rider.national_id}</strong></span>
                    <span>{copy("Leseni:") + ' '}<strong>{rider.driving_license}</strong></span>
                    <span>{copy("Pikipiki:") + ' '}<strong>{rider.motorcycle_registration}</strong></span>
                    <span>{copy("Dharura:") + ' '}<strong>{rider.emergency_contact}</strong></span>
                    <span>{copy("Malipo:") + ' '}<strong>{adminPaymentLabel(rider.payout_method, lang)} — {rider.payout_account_number}</strong></span>
                  </div>
                  {rider.total_deliveries > 0 && (
                    <div className="flex items-center gap-1 mt-2 text-xs text-amber-600">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {Number(rider.rating_average ?? 0).toFixed(1)} · {copy(rider.total_deliveries === 1 ? "deliveryCountOne" : "deliveryCount", { count: rider.total_deliveries })}</div>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <button disabled={!rider.selfie_url || !!opening} onClick={() => openDoc(rider.selfie_url)} className="btn-secondary min-h-11 justify-center gap-1 text-xs disabled:opacity-50">{copy("Selfie") + ' '}<ExternalLink className="w-3 h-3" />
                  </button>
                  <button disabled={!rider.license_scan_url || !!opening} onClick={() => openDoc(rider.license_scan_url)} className="btn-secondary min-h-11 justify-center gap-1 text-xs disabled:opacity-50">{copy("Leseni") + ' '}<ExternalLink className="w-3 h-3" />
                  </button>
                </div>

                <div className="flex flex-col gap-2">
                  {!rider.is_verified && (!rider.selfie_url || !rider.license_scan_url) && <p className="max-w-52 text-xs text-amber-700 dark:text-amber-300">{copy("Selfie na leseni zinahitajika kabla ya uthibitisho.")}</p>}
                  {!rider.is_verified && rider.account_status === 'active' && (
                    <>
                      <button
                        disabled={!!processing || !rider.selfie_url || !rider.license_scan_url}
                        onClick={() => setSelection({ rider, action: 'approve' })}
                        className="btn-primary min-h-11 px-3 text-xs gap-1"
                        title={copy("Thibitisha")}
                      >
                        <Check className="w-4 h-4" aria-hidden />{copy("Thibitisha")}</button>
                      <button
                        disabled={!!processing}
                        onClick={() => setSelection({ rider, action: 'suspend' })}
                        className="btn-danger min-h-11 px-3 text-xs gap-1"
                        title={copy("Kataa")}
                      >
                        <X className="w-4 h-4" aria-hidden />{copy("Kataa")}</button>
                    </>
                  )}
                  {rider.is_verified && rider.account_status === 'active' && (
                    <button
                      disabled={!!processing}
                      onClick={() => setSelection({ rider, action: 'suspend' })}
                      className="btn-danger min-h-11 px-3 text-xs"
                    >{copy("Simamisha")}</button>
                  )}
                  {rider.account_status === 'suspended' && (
                    <button
                      disabled={!!processing || !rider.selfie_url || !rider.license_scan_url}
                      onClick={() => setSelection({ rider, action: 'reactivate' })}
                      className="btn-primary min-h-11 px-3 text-xs"
                    >{copy("Rejesha")}</button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <AdminConfirm open={!!selection} onClose={() => setSelection(null)} onConfirm={reviewRider} title={copy("Thibitisha hali ya dereva")}
        description={selection ? copy(selection.action === "suspend" ? "riderSuspendConfirm" : "riderApproveConfirm", { name: selection.rider.profile?.full_name || copy("Dereva") }) : ""}
        danger={selection?.action === 'suspend'} confirmLabel={selection?.action === 'suspend' ? copy("Simamisha") : copy("Thibitisha")} busy={!!processing} />
    </AdminPage>
  )
}

