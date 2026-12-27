'use client'

import { useAdminCopy } from '@/i18n/admin-copy'
import { categoryLabel } from '@/i18n/category-label'

import { useCallback, useMemo, useState } from 'react'
import Image from 'next/image'
import { Check, X, Package } from 'lucide-react'
import { AdminPage, AdminFilter, AdminLoadError, AdminConfirm, AdminListLoading, requireAdminUpdate } from '@/components/admin/AdminUI'
import { useAdminQuery, readAdminPages } from '@/components/admin/useAdminQuery'
import { createClient } from '@/lib/supabase/client'
import { ProductStatusBadge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui'
import { formatTZS, formatDate } from '@/utils'
import type { Product, ProductStatus } from '@/types'
import toast from 'react-hot-toast'

export default function AdminProductsPage() {
  const { lang, c: copy } = useAdminCopy()
  const supabase = useMemo(() => createClient(), [])
  const [processing, setProcessing] = useState(false)
  const [selection, setSelection] = useState<{ product: Product; status: ProductStatus } | null>(null)
  const [filter, setFilter] = useState<'all' | ProductStatus>('draft')

  const query = useCallback(() => readAdminPages<Product>((from,to) => {
    let q = supabase
      .from('products')
      .select(`*, seller:sellers(store_name, user_id), category:categories(slug,name_sw,name_en), images:product_images(*)`)
      .order('created_at', { ascending: false }).order('id', { ascending: false })
    if (filter !== 'all') q = q.eq('status', filter)
    return q.range(from,to)
  }), [supabase, filter])
  const { rows: products, loading, error, load } = useAdminQuery(query)

  async function setStatus() {
    if (!selection || processing) return
    const { product, status } = selection
    setProcessing(true)
    try {
      requireAdminUpdate(await supabase.from('products').update({ status }).eq('id', product.id).eq('status', product.status).select('id,status').maybeSingle(), {id:product.id,status})

    if ((status === 'active' || status === 'rejected') && product.seller?.user_id) {
      const { error: notifyError } = await supabase.from('notifications').insert({
        user_id: product.seller.user_id,
        type: status === 'active' ? 'product_approved' : 'product_rejected',
        title_en: status === 'active' ? 'Product approved' : 'Product rejected',
        title_sw: status === 'active' ? 'Bidhaa imeidhinishwa' : 'Bidhaa imekataliwa',
        body_en: `Your product "${product.name}" has been ${status === 'active' ? 'approved and is now live' : 'rejected'}.`,
        body_sw: `Bidhaa yako "${product.name}" ${status === 'active' ? 'imeidhinishwa na inaonekana dukani' : 'imekataliwa'}.`,
        link: '/seller/products',
      })
      if (notifyError) toast.error(copy("Hali imebadilishwa lakini taarifa haikutumwa."))
    }

    toast.success(copy("Hali ya bidhaa imebadilishwa"))
    } catch { toast.error(copy("Hali haikubadilishwa. Hakiki rekodi na ujaribu tena.")) }
    finally { setProcessing(false); setSelection(null); void load() }
  }


  return (
    <AdminPage title={copy("Ukaguzi wa bidhaa")} description={copy("Pitia bidhaa kabla hazijaonekana dukani.")}>
      <AdminFilter value={filter} onChange={setFilter} options={[{value: 'draft', label: copy("Rasimu")}, {value: 'active', label: copy("Zinazouzwa")}, {value: 'out_of_stock', label: copy("Zimeisha")}, {value: 'rejected', label: copy("Zilizokataliwa")}, {value: 'all', label: copy("Zote")}]} />
      {loading ? <AdminListLoading /> : error ? <AdminLoadError message={copy("Hakuna rekodi zilizothibitishwa. Jaribu tena.")} retry={load} /> : products.length === 0 ? (
        <EmptyState icon={<Package className="w-10 h-10" />} title={copy("Hakuna bidhaa")} description={copy("noProductsInGroup")} />
      ) : (
        <div className="space-y-3">
          {products.map((p: any) => {
            const img = p.images?.find((i: any) => i.is_primary) ?? p.images?.[0]
            return (
              <div key={p.id} className="card p-4 flex items-center gap-4 flex-wrap">
                <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-ink-100 flex-shrink-0">
                  {img ? <Image src={img.url} alt="" fill sizes="64px" unoptimized className="object-cover" /> : <Package className="absolute inset-0 m-auto w-6 h-6 text-ink-300" />}
                </div>
                <div className="flex-1 min-w-[180px]">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-foreground">{p.name}</p>
                    <ProductStatusBadge status={p.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">{p.seller?.store_name} · {categoryLabel(p.category, lang) || "—"}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{formatTZS(p.price, lang)} {copy("· Hisa:")} {p.stock_quantity} · {formatDate(p.created_at, lang)}</p>
                </div>
                <div className="flex items-center gap-2">
                  {p.status !== 'active' && (
                    <button disabled={processing} onClick={() => setSelection({ product: p, status: 'active' })} className="btn-primary text-xs py-2 px-3 gap-1">
                      <Check className="w-3.5 h-3.5" />{copy("Idhinisha")}</button>
                  )}
                  {p.status !== 'rejected' && (
                    <button disabled={processing} onClick={() => setSelection({ product: p, status: 'rejected' })} className="btn-danger text-xs py-2 px-3 gap-1">
                      <X className="w-3.5 h-3.5" />{copy("Kataa")}</button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
      <AdminConfirm open={!!selection} onClose={() => setSelection(null)} onConfirm={setStatus} title={copy("Thibitisha hali ya bidhaa")} description={selection ? copy(selection.status === "active" ? "productApproveConfirm" : "productRejectConfirm", { name: selection.product.name }) : ""} danger={selection?.status === 'rejected'} busy={processing} confirmLabel={selection?.status === 'active' ? copy("Idhinisha") : copy("Kataa")} />
    </AdminPage>
  )
}

