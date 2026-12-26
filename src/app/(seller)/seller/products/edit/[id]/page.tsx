'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useSeller } from '@/hooks/useSeller'
import ProductForm from '@/components/seller/ProductForm'
import { PageLoader } from '@/components/ui'
import type { Product } from '@/types'

export default function EditProductPage({ params }: { params: { id: string } }) {
  const supabase = useMemo(() => createClient(), [])
  const { seller, loading: sellerLoading } = useSeller()
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed,setFailed]=useState(false)
  const [retry,setRetry]=useState(0)

  useEffect(() => {
    if (!seller) {if(!sellerLoading)setLoading(false);return}
    setLoading(true);setFailed(false)
    supabase
      .from('products')
      .select(`*, images:product_images(*), videos:product_videos(*)`)
      .eq('id', params.id)
      .eq('seller_id', seller.id)
      .single()
      .then(({ data,error }: any) => { setProduct(data); setFailed(!!error);setLoading(false) })
  }, [seller, sellerLoading, params.id, retry, supabase])

  if (sellerLoading || loading) return <PageLoader />
  if (!seller || !product) return (
    <div className="p-6">
      <p role="alert">Bidhaa haipatikani.</p>
      {failed&&<button className="btn-secondary mt-3" onClick={()=>setRetry(i=>i+1)}>Jaribu tena</button>}
      <Link href="/seller/products" className="btn-secondary mt-3 ml-2">Bidhaa zangu</Link>
    </div>
  )

  return (
    <div className="p-4 sm:p-6">
      <Link href="/seller/products" className="flex items-center gap-2 text-sm text-ink-500 hover:text-brand-600 mb-5 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Bidhaa zangu
      </Link>
      <ProductForm seller={seller} product={product} />
    </div>
  )
}
