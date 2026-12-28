'use client'

import { marketplaceCopy } from '@/i18n/marketplace-copy'
import { Share2 } from 'lucide-react'
import { useLangStore } from '@/store'
import { getSiteUrl } from '@/lib/site'
import toast from 'react-hot-toast'

export default function ShareButton({
  path,
  title,
  label = false,
  className,
}: {
  path: string
  title: string
  label?: boolean
  className?: string
}) {
  const lang = useLangStore((s) => s.lang); const sw = lang === "sw"
  const text = marketplaceCopy(lang,"Share","Shiriki")
  async function share() {
    const url = getSiteUrl(path)
    try {
      if (navigator.share) {
        await navigator.share({ title, url })
        return
      }
      await navigator.clipboard.writeText(url)
      toast.success(marketplaceCopy(lang,"Link copied","Kiungo kimenakiliwa"))
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      window.prompt(marketplaceCopy(lang,"Copy link","Nakili kiungo"), url)
    }
  }
  return (
    <button
      type="button"
      className={className ?? "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full text-sm font-semibold hover:bg-muted"}
      aria-label={text + ' · ' + title}
      onClick={share}
    >
      <Share2 className="size-5" />
      {label && text}
    </button>
  )
}
