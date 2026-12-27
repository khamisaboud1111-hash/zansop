'use client'

import { useAdminCopy } from '@/i18n/admin-copy'

import { useCallback, useMemo, useState } from 'react'
import { Check, X, Pause, Play, MessageCircle, Star } from 'lucide-react'
import { AdminPage, AdminFilter, AdminLoadError, AdminConfirm, AdminListLoading, requireAdminUpdate } from '@/components/admin/AdminUI'
import { useAdminQuery, readAdminPages } from '@/components/admin/useAdminQuery'
import { createClient } from '@/lib/supabase/client'
import { SellerStatusBadge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui'
import { formatDate, whatsappUrl } from '@/utils'
import Image from 'next/image'
import type { Seller, SellerStatus } from '@/types'
import toast from 'react-hot-toast'

export default function AdminSellersPage() {
  const { lang, c: copy } = useAdminCopy()
  const supabase = useMemo(() => createClient(), [])
  const [filter, setFilter] = useState<'all' | SellerStatus>('pending')
  const [confirmAction, setConfirmAction] = useState<{ seller: Seller; action: SellerStatus } | null>(null)
  const [processing, setProcessing] = useState(false)

  const query = useCallback(() => readAdminPages<Seller>((from,to) => {
    let q = supabase.from('sellers').select(`*, profile:profiles(full_name, email, phone, created_at)`).order('created_at', { ascending: false }).order('id', { ascending: false })
    if (filter !== 'all') q = q.eq('status', filter)
    return q.range(from,to)
  }), [supabase, filter])
  const { rows: sellers, loading, error, load } = useAdminQuery(query)

  async function handleAction() {
    if (!confirmAction || processing) return
    setProcessing(true)
    const { seller, action } = confirmAction

    try {
    requireAdminUpdate(await supabase.from('sellers').update({
      status: action,
      verified_at: action === 'approved' ? new Date().toISOString() : null,
    }).eq('id', seller.id).eq('status', seller.status).select('id,status').maybeSingle(), {id:seller.id,status:action})

    // Notify seller
    const messages: Record<string, { titleEn: string; titleSw: string; bodyEn: string; bodySw: string; type: string }> = {
      approved:  { titleEn: 'Seller approved!', titleSw: 'Umeidhinishwa!', bodyEn: 'Your store is now live on Zanshop.', bodySw: 'Duka lako sasa linaonekana kwenye Zanshop.', type: 'seller_approved' },
      suspended: { titleEn: 'Account suspended', titleSw: 'Akaunti imesimamishwa', bodyEn: 'Your seller account has been suspended.', bodySw: 'Akaunti yako ya muuzaji imesimamishwa.', type: 'seller_suspended' },
      pending:   { titleEn: 'Account reactivated', titleSw: 'Akaunti imerejeshwa', bodyEn: 'Your account is active again.', bodySw: 'Akaunti yako sasa imeanza kufanya kazi tena.', type: 'seller_approved' },
    }
    const msg = messages[action]
    if (msg) {
      const { error: notifyError } = await supabase.from('notifications').insert({
        user_id: seller.user_id,
        type: msg.type,
        title_en: msg.titleEn, title_sw: msg.titleSw,
        body_en: msg.bodyEn, body_sw: msg.bodySw,
        link: '/seller/dashboard',
      })
      if (notifyError) toast.error(copy("Hali imebadilishwa lakini taarifa haikutumwa."))
    }

    toast.success(copy("sellerUpdated", { name: seller.store_name }))
    setConfirmAction(null)
    void load()
    } catch {
      toast.error(copy("Hali haikubadilishwa. Hakiki rekodi na ujaribu tena."))
      void load()
      setConfirmAction(null)
    } finally { setProcessing(false) }
  }


  return (
    <AdminPage title={copy("Wauzaji")} description={copy("Kagua maombi ya duka, thibitisha au simamisha akaunti.")}>
      <AdminFilter value={filter} onChange={setFilter} options={[{value: 'pending', label: copy("Wanasubiri")}, {value: 'approved', label: copy("Wameidhinishwa")}, {value: 'suspended', label: copy("Wamesimamishwa")}, {value: 'all', label: copy("Wote")}]} />
      {loading ? <AdminListLoading /> : error ? <AdminLoadError message={copy("Hakuna rekodi zilizothibitishwa. Jaribu tena.")} retry={load} /> : sellers.length === 0 ? (
        <EmptyState title={copy("Hakuna wauuzaji")} description={copy("noSellersInGroup")} />
      ) : (
        <div className="space-y-3">
          {sellers.map((seller: any) => {
            const waUrl = whatsappUrl(seller.whatsapp_number, copy("whatsappGreeting", { name: seller.store_name }))
            return (
              <div key={seller.id} className="card p-4">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex items-start gap-3">
                    {seller.logo_url ? (
                      <Image src={seller.logo_url} alt="" width={48} height={48} unoptimized className="w-12 h-12 rounded-xl object-cover" />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-brand-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-brand-700 font-bold text-lg">{seller.store_name.charAt(0)}</span>
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-foreground">{seller.store_name}</p>
                        <SellerStatusBadge status={seller.status} />
                      </div>
                      <p className="text-xs text-muted-foreground">{seller.profile?.full_name} · {seller.profile?.email}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{copy("Aliomba:") + ' '}{formatDate(seller.created_at, lang)}</p>
                      {seller.average_rating > 0 && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {Number(seller.average_rating || 0).toFixed(1)} {copy("· Mauzo")} {seller.total_sales}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {waUrl && <a href={waUrl} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${seller.store_name}`} className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors">
                      <MessageCircle className="w-4 h-4" />
                    </a>}
                    {seller.status === 'pending' && (
                      <>
                        <button disabled={processing} onClick={() => setConfirmAction({ seller, action: 'approved' })} className="btn-primary text-xs py-2 px-3 gap-1">
                          <Check className="w-3.5 h-3.5" />{copy("Idhinisha")}</button>
                        <button disabled={processing} onClick={() => setConfirmAction({ seller, action: 'suspended' })} className="btn-danger text-xs py-2 px-3 gap-1">
                          <X className="w-3.5 h-3.5" />{copy("Kataa")}</button>
                      </>
                    )}
                    {seller.status === 'approved' && (
                      <button disabled={processing} onClick={() => setConfirmAction({ seller, action: 'suspended' })} className="btn-secondary text-xs py-2 px-3 gap-1 text-red-600">
                        <Pause className="w-3.5 h-3.5" />{copy("Simamisha")}</button>
                    )}
                    {seller.status === 'suspended' && (
                      <button disabled={processing} onClick={() => setConfirmAction({ seller, action: 'approved' })} className="btn-secondary text-xs py-2 px-3 gap-1 text-emerald-600">
                        <Play className="w-3.5 h-3.5" />{copy("Rejesha")}</button>
                    )}
                  </div>
                </div>
                {seller.description && (
                  <p className="text-xs text-muted-foreground mt-3 pt-3 border-t border-ink-100">{seller.description}</p>
                )}
              </div>
            )
          })}
        </div>
      )}

      <AdminConfirm open={!!confirmAction} onClose={() => setConfirmAction(null)} onConfirm={handleAction} title={copy("Thibitisha hali ya duka")}
        description={confirmAction ? copy(confirmAction.action === "approved" ? "sellerApproveConfirm" : "sellerSuspendConfirm", { name: confirmAction.seller.store_name }) : ""}
        busy={processing} danger={confirmAction?.action !== 'approved'} confirmLabel={confirmAction?.action === 'approved' ? copy("Idhinisha") : copy("Simamisha")} />
    </AdminPage>
  )
}


