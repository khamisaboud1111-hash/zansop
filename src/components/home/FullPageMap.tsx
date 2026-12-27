'use client'

import { useLangStore } from '@/store'
import { t } from '@/i18n/translations'
import { marketplaceCopy } from '@/i18n/marketplace-copy'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { Home, MapPin, Store } from 'lucide-react'
import type { SellerPin } from './LeafletMarketplaceMap'

const LeafletMarketplaceMap = dynamic(() => import('./LeafletMarketplaceMap'), {
  ssr: false,
  loading: () => <div className="w-full h-full bg-gradient-to-b from-sky-200 to-sky-100 animate-pulse" />,
})

export default function FullPageMap({ pins }: { pins: SellerPin[] }) {
  const lang=useLangStore(s=>s.lang)
  return (
    <div className="h-[100dvh] flex flex-col bg-white dark:bg-ink-950">
      <header className="flex items-center gap-2 px-3 py-2 sm:gap-3 sm:px-4 sm:py-3 border-b border-ink-100 dark:border-ink-800 flex-shrink-0">
        <Link
          href="/"
          aria-label={t("home",lang)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-ink-50 dark:bg-ink-800 text-ink-700 dark:text-ink-200 text-xs font-semibold hover:bg-ink-100 dark:hover:bg-ink-700 transition-colors whitespace-nowrap"
        >
          <Home className="w-4 h-4" /> <span className="hidden sm:inline">{t("home",lang)}</span>
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="font-display font-bold text-base sm:text-lg text-ink-900 dark:text-white flex items-center gap-2">
            <MapPin className="w-5 h-5 text-brand-500" /> {marketplaceCopy(lang,"Marketplace map","Ramani ya soko")}
          </h1>
          <p className="text-xs text-ink-500 dark:text-ink-300">{marketplaceCopy(lang,"Find approved stores across Zanzibar","Tafuta maduka yaliyoidhinishwa kote Zanzibar")}</p>
        </div>
        {pins.length > 0 && (
          <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-600 dark:text-ink-300 bg-ink-50 dark:bg-ink-800 rounded-full px-3 py-1.5 whitespace-nowrap">
            <Store className="w-3.5 h-3.5 text-brand-500" /> {pins.length === 1 ? marketplaceCopy(lang,'1 store','Duka 1') : marketplaceCopy(lang,'{n} stores','Maduka {n}',{n:pins.length})}
          </span>
        )}
        <LanguageSwitcher variant="icon" />
      </header>
      <div className="flex-1 min-h-0">
        <LeafletMarketplaceMap pins={pins} fill />
      </div>
    </div>
  )
}

