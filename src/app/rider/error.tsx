'use client'

import { riderCopy } from '@/i18n/rider-copy'
import { useLangStore } from '@/store'

import { useEffect } from 'react'
import { ErrorState } from '@/components/shared/ErrorState'

export default function RiderError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const lang = useLangStore(s=>s.lang)
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-white to-ink-50 dark:from-ink-950 dark:to-ink-900">
      <div className="w-full max-w-md">
        <ErrorState
          title={riderCopy(lang,'Rider dashboard error')}
          description={riderCopy(lang,'Sorry, the rider dashboard could not be loaded.')}
          retryLabel={riderCopy(lang,'Retry')}
          onRetry={reset}
        />
        {error.digest && (
          <p className="text-center text-xs text-ink-400 dark:text-ink-500 mt-4 font-mono">
            {riderCopy(lang,'Error ID')}: {error.digest}
          </p>
        )}
      </div>
    </div>
  )
}

