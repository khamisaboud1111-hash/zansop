'use client'

import Link from 'next/link'
import { useSeller } from '@/hooks/useSeller'
import ProductForm from '@/components/seller/ProductForm'
import { PageLoader } from '@/components/ui'
import { useLangStore } from '@/store'

export default function NewProductPage() {
  const { seller, loading }=useSeller()
  const sw=useLangStore(s=>s.lang)==='sw'
  if(loading)return <PageLoader/>
  if(!seller)return <section className="p-5 mx-auto max-w-lg"><p role="alert">{sw?'Duka lako halipatikani.':'Your store is unavailable.'}</p><Link href="/seller/settings" className="btn-secondary mt-4">{sw?'Mipangilio ya duka':'Store settings'}</Link></section>
  return <div className="p-4 sm:p-6 lg:p-8"><ProductForm seller={seller}/></div>
}
