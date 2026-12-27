'use client'

import { useAdminCopy } from '@/i18n/admin-copy'

import { useCallback, useMemo, useState } from 'react'
import { Check, X, FileText, ExternalLink } from 'lucide-react'
import { AdminPage, AdminFilter, AdminLoadError, AdminConfirm, AdminListLoading } from '@/components/admin/AdminUI'
import { useAdminQuery, readAdminPages } from '@/components/admin/useAdminQuery'
import { createClient } from '@/lib/supabase/client'
import { EmptyState } from '@/components/ui'
import { formatDate } from '@/utils'
import type { SellerVerificationDocument, VerificationStatus } from '@/types'
import toast from 'react-hot-toast'

interface DocRow extends SellerVerificationDocument {
  seller?: { store_name: string; id: string }
}

export default function AdminVerificationQueuePage() {
  const { lang, c: copy } = useAdminCopy()
  const supabase = useMemo(() => createClient(), [])
  const [filter, setFilter] = useState<'all' | VerificationStatus>('pending')
  const [selection, setSelection] = useState<{doc: DocRow; decision: 'approved' | 'rejected'} | null>(null)
  const [rejectNote, setRejectNote] = useState('')
  const [processing, setProcessing] = useState(false)

  const [openingId, setOpeningId] = useState<string | null>(null)

  const query = useCallback(() => readAdminPages<DocRow>((from,to) => {
    let q = supabase
      .from('seller_verification_documents')
      .select('*, seller:sellers(id, store_name)')
      .order('created_at', { ascending: false }).order('id', { ascending: false })
    if (filter !== 'all') q = q.eq('status', filter)
    return q.range(from,to)
  }), [supabase, filter])
  const { rows: docs, loading, error, load } = useAdminQuery(query)

  async function openDoc(doc: DocRow) {
    if (openingId) return
    setOpeningId(doc.id)
    // Open synchronously from a click (otherwise browsers may block the tab).
    const preview = window.open('about:blank', '_blank')
    if (!preview) { setOpeningId(null); toast.error(copy("Ruhusu kufunguliwa kwa tabo mpya, kisha ujaribu tena.")); return }
    preview.opener = null
    try {
      const { data, error } = await supabase.storage.from('seller-verification').createSignedUrl(doc.file_url, 300)
      if (error || !data) throw new Error('Document unavailable')
      preview.location.replace(data.signedUrl)
    } catch {
      preview.close()
      toast.error(copy("Imeshindikana kufungua hati"))
    } finally { setOpeningId(null) }
  }

  async function review() {
    if (!selection || processing || (selection.decision === 'rejected' && !rejectNote.trim())) return
    setProcessing(true)
    try {
      const { data, error: mutationError } = await supabase.rpc('review_seller_document', {
        p_document_id: selection.doc.id,
        p_decision: selection.decision,
        p_reason: selection.decision === 'rejected' ? rejectNote.trim() : null,
      })
      if (mutationError || data !== selection.doc.id) throw new Error('Review not saved')
      toast.success(selection.decision === 'approved' ? copy("Hati imekubaliwa") : copy("Hati imekataliwa"))
    } catch {
      toast.error(copy("Ukaguzi haukuhifadhiwa. Hakiki hali ya hati na ujaribu tena."))
    } finally {
      setProcessing(false)
      setSelection(null)
      setRejectNote('')
      void load()
    }
  }

  return (
    <AdminPage title={copy("Ukaguzi wa uthibitisho")} description={copy("Pitia hati za utambulisho na leseni kabla ya kuidhinisha.")}>
      <AdminFilter value={filter} onChange={setFilter} options={[{value: 'pending', label: copy("Inasubiri")}, {value: 'approved', label: copy("Imekubaliwa")}, {value: 'rejected', label: copy("Imekataliwa")}, {value: 'all', label: copy("Zote")}]} />
      {loading ? <AdminListLoading /> : error ? <AdminLoadError message={copy("Hakuna rekodi zilizothibitishwa. Jaribu tena.")} retry={load} /> : docs.length === 0 ? (
        <EmptyState icon={<FileText className="w-10 h-10" />} title={copy("Hakuna hati")} description={copy("Hakuna hati za uthibitisho katika kundi hili")} />
      ) : (
        <div className="space-y-3">
          {docs.map((doc) => (
            <div key={doc.id} className="card p-4 flex flex-wrap items-center gap-3">
              <div className="flex-1">
                <p className="font-semibold text-sm text-ink-900">{doc.seller?.store_name ?? copy("Muuzaji")}</p>
                <p className="text-xs text-muted-foreground">{({national_id:copy("Kitambulisho"),business_license:copy("Leseni ya biashara"),tax_id:'TIN',other:copy("Hati nyingine")})[doc.doc_type]} · {formatDate(doc.created_at, lang)}</p>
              </div>
              <button
                onClick={() => openDoc(doc)}
                disabled={!!openingId}
                className="btn-secondary min-h-11 gap-2 text-xs"
              >
                {openingId === doc.id ? copy("Inafungua...") : copy("Ona hati")} <ExternalLink className="w-3 h-3" />
              </button>
              <span className={`rounded-full bg-muted px-2.5 py-1 text-xs font-medium ${doc.status === 'approved' ? 'text-emerald-700 dark:text-emerald-300' : doc.status === 'rejected' ? 'text-red-700 dark:text-red-300' : 'text-muted-foreground'}`}>{doc.status === 'approved' ? copy("Imekubaliwa") : doc.status === 'rejected' ? copy("Imekataliwa") : copy("Inasubiri")}</span>
              {doc.status === 'pending' && (
                <div className="flex gap-2">
                  <button disabled={processing} onClick={() => setSelection({doc, decision: 'approved'})}
                    className="btn-primary min-h-11 gap-1 px-3 text-xs">
                    <Check className="w-4 h-4" aria-hidden />{copy("Kubali")}</button>
                  <button disabled={processing} onClick={() => {setRejectNote('');setSelection({doc, decision: 'rejected'})}}
                    className="btn-danger min-h-11 gap-1 px-3 text-xs">
                    <X className="w-4 h-4" aria-hidden />{copy("Kataa")}</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <AdminConfirm open={!!selection} onClose={() => {setSelection(null);setRejectNote('')}} onConfirm={review}
        title={selection?.decision === 'rejected' ? copy("Kataa hati") : copy("Idhinisha hati")}
        description={copy("documentConfirm", { name: selection?.doc.seller?.store_name ?? copy("Muuzaji") })}
        confirmLabel={selection?.decision === 'rejected' ? copy("Kataa") : copy("Idhinisha")} danger={selection?.decision === 'rejected'} busy={processing}
        disabled={selection?.decision === 'rejected' && !rejectNote.trim()}>
        {selection?.decision === 'rejected' && <label className="block text-sm font-medium">{copy("Sababu ya kukataa")}<textarea className="input mt-2 resize-none" value={rejectNote} onChange={event => setRejectNote(event.target.value)} rows={3} maxLength={500} required placeholder={copy("Mfano: Picha haijaonekana wazi")} />
        </label>}
      </AdminConfirm>
    </AdminPage>
  )
}

