'use client'


import { sellerCopy } from '@/i18n/seller-copy'
import Link from 'next/link'
import { useSeller } from '@/hooks/useSeller'
import ProductForm from '@/components/seller/ProductForm'
import { PageLoader } from '@/components/ui'
import { useLangStore } from '@/store'

export default function NewProductPage() {
  const { seller, loading }=useSeller()
  const lang = useLangStore(s=>s.lang)

  if(loading)return <PageLoader/>
  if(!seller)return <section className="p-5 mx-auto max-w-lg"><p role="alert">{sellerCopy(lang,"Your store is unavailable.","Duka lako halipatikani.")}</p><Link href="/seller/settings" className="btn-secondary mt-4">{sellerCopy(lang,"Store settings","Mipangilio ya duka")}</Link></section>
  return <div className="p-4 sm:p-6 lg:p-8"><ProductForm seller={seller}/></div>
}
