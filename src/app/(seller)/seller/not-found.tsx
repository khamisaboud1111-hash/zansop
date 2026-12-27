'use client'

import { useLangStore } from '@/store'
import { sellerCopy, sellerText } from '@/i18n/seller-copy'

import Link from 'next/link'

export default function NotFound() {
  const lang = useLangStore(state => state.lang)
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center p-8">
        <h1 className="text-6xl font-black text-foreground mb-4">404</h1>
        <p className="text-muted-foreground mb-6">{sellerCopy(lang,"Page not found","Ukurasa haupatikani")}</p>
        <Link href="/seller/dashboard" className="px-6 py-3 bg-brand-500 text-white rounded-xl font-semibold hover:bg-brand-600 transition-colors">
          {sellerCopy(lang,"Go home","Rudi mwanzo")}
        </Link>
      </div>
    </div>
  )
}

