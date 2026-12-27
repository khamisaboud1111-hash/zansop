'use client'
import { Share2 } from 'lucide-react'
import { useLangStore } from '@/store'
import { getSiteUrl } from '@/lib/site'
import toast from 'react-hot-toast'

export default function ShareButton({
  path,
  title,
  label = false,
}: {
  path: string
  title: string
  label?: boolean
}) {
  const sw = useLangStore((s) => s.lang) === 'sw'
  const text = sw ? 'Shiriki' : 'Share'
  async function share() {
    const url = getSiteUrl(path)
    try {
      if (navigator.share) {
        await navigator.share({ title, url })
        return
      }
      await navigator.clipboard.writeText(url)
      toast.success(sw ? 'Kiungo kimenakiliwa' : 'Link copied')
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      window.prompt(sw ? 'Nakili kiungo' : 'Copy link', url)
    }
  }
  return (
    <button
      type="button"
      className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full text-sm font-semibold hover:bg-muted"
      aria-label={text + ' · ' + title}
      onClick={share}
    >
      <Share2 className="size-5" />
      {label && text}
    </button>
  )
}
