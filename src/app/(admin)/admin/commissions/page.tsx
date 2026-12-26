'use client'

import { useCallback, useMemo, useState } from 'react'
import { Percent, Check, DollarSign } from 'lucide-react'
import { AdminPage, AdminFilter, AdminLoadError, AdminConfirm, AdminListLoading } from '@/components/admin/AdminUI'
import { useAdminQuery, readAdminPages } from '@/components/admin/useAdminQuery'
import { createClient } from '@/lib/supabase/client'
import { StatCard, EmptyState } from '@/components/ui'
import { formatTZS, formatDate } from '@/utils'
import type { CommissionRecord } from '@/types'
import toast from 'react-hot-toast'

export default function AdminCommissionsPage() {
  const supabase = useMemo(() => createClient(), [])
  const [filter, setFilter] = useState<'unpaid' | 'paid' | 'all'>('unpaid')
  const [processing, setProcessing] = useState(false)
  const [selection, setSelection] = useState<CommissionRecord[]>([])

  const query = useCallback(() => readAdminPages<CommissionRecord>((from,to) => {
    let q = supabase
      .from('commissions')
      .select(`*, seller:sellers(store_name, whatsapp_number)`)
      .order('created_at', { ascending: false }).order('id', { ascending: false })
    return q.range(from,to)
  }), [supabase])
  const { rows: commissions, loading, error, load } = useAdminQuery(query)

  const totalUnpaid = commissions.filter(c => !c.is_paid).reduce((sum, c) => sum + Number(c.commission_amount), 0)
  const totalPaid = commissions.filter(c => c.is_paid).reduce((sum, c) => sum + Number(c.commission_amount), 0)
  const unpaid = commissions.filter(c => !c.is_paid)
  const unpaidCount = unpaid.length
  const visible = commissions.filter(c => filter === 'all' || (filter === 'paid' ? c.is_paid : !c.is_paid))

  async function recordPaid() {
    if (!selection.length || processing || error || loading) return
    setProcessing(true)
    let confirmed = 0
    try {
      for (let i = 0; i < selection.length; i += 100) {
        const ids = selection.slice(i, i + 100).map(c => c.id)
        const { data, error: mutationError } = await supabase.from('commissions')
          .update({ is_paid: true, paid_at: new Date().toISOString() })
          .in('id', ids).eq('is_paid', false).select('id')
        if (mutationError) throw new Error(mutationError.message)
        confirmed += data?.length ?? 0
        if (data?.length !== ids.length) throw new Error('Baadhi ya rekodi zimebadilishwa tayari.')
      }
      toast.success(`Kamisheni ${confirmed} zimewekwa kama zimelipwa`)
    } catch {
      toast.error(`Rekodi ${confirmed} zimebadilishwa. Hakiki orodha kabla ya kujaribu tena.`)
    } finally {
      setProcessing(false)
      setSelection([])
      void load()
    }
  }

  const bySeller: Record<string, { name: string; total: number; count: number; records: CommissionRecord[] }> = {}
  visible.forEach((c) => {
    const key = c.seller_id
    if (!bySeller[key]) bySeller[key] = { name: c.seller?.store_name ?? 'Unknown', total: 0, count: 0, records: [] }
    bySeller[key].total += Number(c.commission_amount)
    bySeller[key].count += 1
    bySeller[key].records.push(c)
  })


  return (
    <AdminPage title="Usimamizi wa kamisheni" description="Fuatilia kamisheni na uthibitishe malipo yaliyopokelewa.">
      {!loading && !error && <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-4 mb-6">
        <StatCard label="Kamisheni Isiyolipwa" value={formatTZS(totalUnpaid)} icon={<DollarSign className="w-5 h-5" />} accent="spice" />
        <StatCard label="Kamisheni Iliyolipwa" value={formatTZS(totalPaid)} icon={<Percent className="w-5 h-5" />} accent="green" />
      </div>}

      {!loading && !error && totalUnpaid > 0 && (
        <div className="flex justify-end mb-4">
          <button disabled={processing} onClick={() => setSelection(unpaid)} className="px-4 min-h-11 py-2.5 rounded-xl bg-brand-500 text-white font-semibold hover:bg-brand-600 transition-colors flex items-center gap-2">
            <DollarSign className="w-4 h-4" /> Weka zote kama zimelipwa ({unpaidCount})
          </button>
        </div>
      )}

      <AdminFilter value={filter} onChange={setFilter} options={[{value: 'unpaid', label: 'Hazijalipwa'}, {value: 'paid', label: 'Zimelipwa'}, {value: 'all', label: 'Zote'}]} />
      {loading ? <AdminListLoading /> : error ? <AdminLoadError message="Hakuna rekodi zilizothibitishwa. Jaribu tena." retry={load} /> : Object.keys(bySeller).length === 0 ? (
        <EmptyState icon={<Percent className="w-10 h-10" />} title="Hakuna kamisheni" />
      ) : (
        <div className="space-y-4">
          {Object.entries(bySeller).map(([sellerId, group]) => (
            <div key={sellerId} className="card p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="font-bold text-foreground">{group.name}</p>
                  <p className="text-xs text-muted-foreground">{group.count} maagizo</p>
                </div>
                <p className="font-black text-lg text-spice-600">{formatTZS(group.total)}</p>
              </div>
              <div className="divide-y divide-ink-100">
                {group.records.map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                    <div>
                      <p className="text-sm text-ink-700">Agizo #{c.order_id.slice(-8).toUpperCase()}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(c.created_at)} · {c.commission_rate}% ya {formatTZS(c.order_amount)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-sm text-ink-900">{formatTZS(c.commission_amount)}</span>
                      {c.is_paid ? (
                        <span className="badge-green text-xs"><Check className="w-3 h-3" /> Imelipwa</span>
                      ) : (
                        <button onClick={() => setSelection([c])} disabled={processing} className="btn-secondary text-xs py-1.5 px-3">
                          Weka kama imelipwa
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      <AdminConfirm open={selection.length > 0} onClose={() => setSelection([])} onConfirm={recordPaid} title="Thibitisha malipo yaliyopokelewa" description={`Kamisheni ${selection.length} · ${formatTZS(selection.reduce((sum, c) => sum + Number(c.commission_amount), 0))}. Hatua hii inaweka rekodi kama zimelipwa; haitumi pesa.`} confirmLabel="Weka kama zimelipwa" busy={processing} />
    </AdminPage>
  )
}

