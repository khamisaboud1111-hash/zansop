'use client'

import { useLangStore } from '@/store'
import { t } from '@/i18n/translations'
import { marketplaceCopy } from '@/i18n/marketplace-copy'
import { useState } from 'react'
import { Loader2, CreditCard } from 'lucide-react'
import toast from 'react-hot-toast'

export default function PayNowButton({ orderId }: { orderId: string }) {
  const lang=useLangStore(s=>s.lang)
  const [loading, setLoading] = useState(false)

  async function handleClick() {
    setLoading(true)
    try {
      const res = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: orderId }),
      })
      const json = await res.json()
      if (res.ok && json.payment_link) {
        window.location.href = json.payment_link
        return
      }
      toast.error(marketplaceCopy(lang,'Unable to start payment','Imeshindikana kuanzisha malipo'))
    } catch {
      toast.error(t('networkError',lang))
    }
    setLoading(false)
  }

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 bg-brand-50 px-3 py-1.5 rounded-full hover:bg-brand-100 transition-colors disabled:opacity-60"
    >
      {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CreditCard className="w-3.5 h-3.5" />}
      {marketplaceCopy(lang,"Pay now","Lipa sasa")}
    </button>
  )
}

