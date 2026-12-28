'use client'

import Image from 'next/image'
import { ChevronLeft, ChevronRight, Package } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import LText from '@/components/shared/LText'
import type { Product, ProductImage } from '@/types'
import { useLangStore } from '@/store'
import type { Language } from '@/i18n/translations'

const perLanguage = {
  en: ['Product photos', 'Previous photo', 'Next photo', 'Photo'],
  sw: ['Picha za bidhaa', 'Picha iliyotangulia', 'Picha inayofuata', 'Picha'],
  fr: ['Photos du produit', 'Photo précédente', 'Photo suivante', 'Photo'],
  ar: ['صور المنتج', 'الصورة السابقة', 'الصورة التالية', 'صورة'],
} satisfies Record<Language, string[]>

interface ProductImageGalleryProps { images: ProductImage[]; product: Product }

export default function ProductImageGallery({ images, product }: ProductImageGalleryProps) {
  const lang = useLangStore(s => s.lang)
  const [galleryLabel, previousLabel, nextLabel, photoLabel] = perLanguage[lang] ?? perLanguage.en
  const ordered = useMemo(() => [...images].sort((a,b) => Number(b.is_primary)-Number(a.is_primary) || a.sort_order-b.sort_order), [images])
  const viewport = useRef<HTMLDivElement>(null)
  const [selectedIdx, setSelectedIdx] = useState(0)
  const index = Math.max(0, Math.min(selectedIdx, ordered.length-1))
  const count = ordered.length

  function goTo(target: number) {
    const next = Math.max(0, Math.min(target, count-1))
    setSelectedIdx(next)
    const element = viewport.current
    if (!element) return
    // Physical order keeps swipe/arrow behavior consistent even in RTL.
    const left = next * element.clientWidth
    if (typeof element.scrollTo === 'function') {
      element.scrollTo({ left, behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? 'auto' : 'smooth' })
    } else element.scrollLeft = left
  }

  return (
    <section aria-label={galleryLabel} className="min-w-0">
      <div className="relative overflow-hidden rounded-[24px] bg-[#f1f0f2] dark:bg-[#192334]">
        {count ? (
          <div ref={viewport} dir="ltr" tabIndex={count>1 ? 0 : undefined}
            className="product-photo-scroll flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain touch-auto"
            onScroll={event => {
              const el = event.currentTarget
              if (el.clientWidth > 0) setSelectedIdx(Math.max(0, Math.min(count-1, Math.round(el.scrollLeft/el.clientWidth))))
            }}
            onKeyDown={event => {
              if (event.key==='ArrowRight' || event.key==='ArrowLeft') {event.preventDefault();goTo(index+(event.key==='ArrowRight'?1:-1))}
            }}>
            {ordered.map((photo, n) => <div key={photo.id} className="relative aspect-[5/4] w-full shrink-0 snap-start sm:aspect-square">
              <Image src={photo.url} alt={`${product.name} · ${photoLabel} ${n+1}`} fill priority={n===0}
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-contain p-5 pb-8 sm:p-8" />
            </div>)}
          </div>
        ) : <div className="aspect-[5/4] grid place-items-center sm:aspect-square"><Package className="size-16 text-muted-foreground"/></div>}
        {product.is_made_in_zanzibar && <span className="absolute start-3 top-3 badge-orange"><LText k="madeInZanzibar" /></span>}
        {count>1 && <>
          <button type="button" aria-label={previousLabel} disabled={index===0} onClick={()=>goTo(index-1)}
            className="product-round-action absolute left-2 top-1/2 -translate-y-1/2 disabled:opacity-30"><ChevronLeft className="size-5"/></button>
          <button type="button" aria-label={nextLabel} disabled={index===count-1} onClick={()=>goTo(index+1)}
            className="product-round-action absolute right-2 top-1/2 -translate-y-1/2 disabled:opacity-30"><ChevronRight className="size-5"/></button>
          <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5" dir="ltr">
            {ordered.map((photo,n)=><button type="button" key={photo.id} aria-label={`${photoLabel} ${n+1} / ${count}`} aria-pressed={index===n} onClick={()=>goTo(n)} className="grid min-h-8 min-w-6 place-items-center">
              <span className={`h-2 rounded-full transition-[width,background-color] ${index===n?'w-5 bg-[#0758A7] dark:bg-sky-300':'w-2 bg-slate-400/65 dark:bg-slate-500'}`}/>
            </button>)}
          </div>
        </>}
      </div>
      {count>1 && <div dir="ltr" className="product-photo-scroll mt-2.5 flex gap-2 overflow-x-auto pb-1">
        {ordered.map((photo,n)=><button type="button" aria-label={`${product.name} · ${photoLabel} ${n+1}`} aria-pressed={index===n} key={photo.id} onClick={()=>goTo(n)}
          className={`relative size-[72px] shrink-0 overflow-hidden rounded-xl border-2 bg-[#f1f0f2] dark:bg-[#192334] transition-[transform,border-color] active:scale-95 sm:size-20 ${index===n?'border-[#0758A7] dark:border-sky-300':'border-transparent hover:border-slate-400'}`}>
          <Image src={photo.url} alt="" fill sizes="80px" className="object-contain p-1.5"/>
        </button>)}
      </div>}
    </section>
  )
}
