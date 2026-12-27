'use client'

import { useLangStore } from '@/store'
import { t } from '@/i18n/translations'
import { marketplaceCopy } from '@/i18n/marketplace-copy'
import { useEffect } from 'react'
import { ErrorState } from '@/components/shared/ErrorState'

export default function MarketplaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const lang=useLangStore(s=>s.lang)
  useEffect(() => {
    console.error('Marketplace error:', error)
  }, [error])

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-white to-ink-50 dark:from-ink-950 dark:to-ink-900">
      <div className="w-full max-w-md">
        <ErrorState
          title={t("somethingWentWrong",lang)}
          description={marketplaceCopy(lang,"Unable to load the shop. Please try again.","Imeshindikana kupakia duka. Jaribu tena.")}
          retryLabel={t("retry",lang)}
          onRetry={reset}
        />
        {error.digest && (
          <p className="text-center text-xs text-ink-400 dark:text-ink-500 mt-4 font-mono">
            {marketplaceCopy(lang,"Error ID:","Namba ya hitilafu:")} {error.digest}
          </p>
        )}
      </div>
    </div>
  )
}

