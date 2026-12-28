'use client'
import { Heart } from 'lucide-react'
import { useWishlist } from '@/hooks/useWishlist'
import { useLangStore } from '@/store'
import type { Language } from '@/i18n/translations'

const labels = {
  en:['Favourite','Saved to favourites'],
  sw:['Weka kwenye vipendwa','Imehifadhiwa kwenye vipendwa'],
  fr:['Favori','Ajouté aux favoris'],
  ar:['المفضلة','تمت الإضافة إلى المفضلة'],
} satisfies Record<Language,string[]>

export default function FavouriteButton({ productId }:{productId:string}) {
  const lang=useLangStore(s=>s.lang)
  const {isWishlisted,toggleWishlist,loading}=useWishlist(productId)
  return <button type="button" aria-pressed={isWishlisted} onClick={toggleWishlist} disabled={loading}
    className="native-press flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-slate-300 bg-white font-semibold text-foreground transition-colors hover:border-slate-600 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-900">
      <Heart className={`size-5 ${isWishlisted?'fill-rose-500 text-rose-500':'text-foreground'}`}/>{(labels[lang]??labels.en)[isWishlisted?1:0]}
  </button>
}
