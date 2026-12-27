'use client'


import { sellerCopy } from '@/i18n/seller-copy'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useSeller } from '@/hooks/useSeller'
import ProductForm from '@/components/seller/ProductForm'
import { PageLoader } from '@/components/ui'
import { useLangStore } from '@/store'
import type { Product } from '@/types'

export default function EditProductPage({params}:{params:{id:string}}){
  const supabase=useMemo(()=>createClient(),[])
  const {seller,loading:sellerLoading}=useSeller()
  const sellerId=seller?.id
  const lang = useLangStore(s=>s.lang)

  const [product,setProduct]=useState<Product|null>(null)
  const [loading,setLoading]=useState(true)
  const [failed,setFailed]=useState(false)
  const [retry,setRetry]=useState(0)
  useEffect(()=>{
    if(!sellerId){if(!sellerLoading)setLoading(false);return}
    let mounted=true
    setLoading(true);setFailed(false)
    supabase.from('products').select('*, images:product_images(*), videos:product_videos(*)').eq('id',params.id).eq('seller_id',sellerId).single().then(({data,error}:any)=>{
      if(!mounted)return
      setProduct(data??null);setFailed(!!error);setLoading(false)
    },()=>{if(mounted){setFailed(true);setLoading(false)}})
    return()=>{mounted=false}
  },[sellerId,sellerLoading,params.id,retry,supabase])
  if(sellerLoading||loading)return <PageLoader/>
  if(!seller||!product)return <section className="p-5 sm:p-6 max-w-lg mx-auto"><div className="card p-5 space-y-3"><h1 className="font-semibold" role="alert">{sellerCopy(lang,"Product could not be loaded.","Bidhaa haipatikani.")}</h1><div className="flex gap-2 flex-wrap">{failed&&<button className="btn-secondary" onClick={()=>setRetry(i=>i+1)}>{sellerCopy(lang,"Retry","Jaribu tena")}</button>}<Link href="/seller/products" className="btn-secondary">{sellerCopy(lang,"All products","Bidhaa zote")}</Link></div></div></section>
  return <div className="p-4 sm:p-6 lg:p-8"><ProductForm key={product.id} seller={seller} product={product}/></div>
}
