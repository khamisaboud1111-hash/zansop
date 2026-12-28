'use client'

import Link from 'next/link'
import { MessageCircle } from 'lucide-react'
import { useLangStore } from '@/store'
import { t } from '@/i18n/translations'

interface ContactSellerButtonsProps {
  seller: {
    id: string
    store_slug?: string
    whatsapp_number?: string | null
  }
  productName: string
  priceLabel: string
}

export default function ContactSellerButtons({ seller, productName, priceLabel }: ContactSellerButtonsProps) {
  const lang = useLangStore((s) => s.lang)

  return (
    <div className="grid grid-cols-1 gap-2">
      {seller.id && (
        <Link href={`/messages/${seller.id}`}
          className="native-press flex min-h-12 items-center justify-center gap-2 rounded-full border border-slate-300 text-[#0758A7] dark:text-sky-300 dark:border-slate-600 font-semibold hover:bg-sky-50 dark:hover:bg-sky-900/30 transition-colors text-sm">
          <MessageCircle className="w-4 h-4" />
          {t('chatHere', lang)}
        </Link>
      )}
    </div>
  )
}