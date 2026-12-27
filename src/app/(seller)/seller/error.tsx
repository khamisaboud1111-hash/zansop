'use client'

import { useLangStore } from '@/store'
import { sellerCopy, sellerText } from '@/i18n/seller-copy'

import { useEffect } from 'react'
import { ErrorState } from '@/components/shared/ErrorState'

export default function SellerError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const lang = useLangStore(state => state.lang)
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-white to-ink-50 dark:from-ink-950 dark:to-ink-900">
      <div className="w-full max-w-md">
        <ErrorState
          title={sellerText(lang,"Hitilafu ya dashboard ya muuzaji")}
          description={sellerText(lang,"Samahani, hitilafu imetokea wakati wa kupakia dashboard ya muuzaji.")}
          retryLabel={sellerText(lang,"Jaribu tena")}
          onRetry={reset}
        />
        {error.digest && (
          <p className="text-center text-xs text-ink-400 dark:text-ink-500 mt-4 font-mono">
            {sellerText(lang,"Kosa ID:")} {error.digest}
          </p>
        )}
      </div>
    </div>
  )
}

