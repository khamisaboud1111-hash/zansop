'use client'

import { useLangStore } from '@/store'
import { t } from '@/i18n/translations'
import { marketplaceCopy } from '@/i18n/marketplace-copy'
import Link from 'next/link'

export default function NotFound() {
  const lang = useLangStore(s=>s.lang)
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center p-8">
        <h1 className="text-6xl font-black text-foreground mb-4">404</h1>
        <p className="text-muted-foreground mb-6">{marketplaceCopy(lang,"Page not found","Ukurasa haupatikani")}</p>
        <Link href="/" className="px-6 py-3 bg-brand-500 text-white rounded-xl font-semibold hover:bg-brand-600 transition-colors">
          {t("returnHome",lang)}
        </Link>
      </div>
    </div>
  )
}

