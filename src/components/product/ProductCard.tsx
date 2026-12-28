'use client'

import { marketplaceCopy } from '@/i18n/marketplace-copy'
import Link from 'next/link'
import Image from 'next/image'
import { BadgeCheck, Heart, Package, ShoppingCart, Star, Check } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useCartStore, useLangStore } from '@/store'
import { formatTZS, cn } from '@/utils'
import { t } from '@/i18n/translations'
import type { Product } from '@/types'
import toast from 'react-hot-toast'
import { useWishlist } from '@/hooks/useWishlist'
export default function ProductCard({
  product,
  imageless = false,
}: {
  product: Product
  imageless?: boolean
}) {
  const lang = useLangStore((s) => s.lang)
  const addItem = useCartStore((s) => s.addItem)
  const cartReady = useCartStore((s) => s.hasHydrated)
  const { isWishlisted, toggleWishlist, loading } = useWishlist(product.id)
  const [added, setAdded] = useState(false)
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timeout.current) clearTimeout(timeout.current)
    },
    [],
  )
  const quantity = useCartStore((s) => s.items.find((i) => i.product.id === product.id)?.quantity ?? 0)
  const [imageError, setImageError] = useState(false)
  const image = product.images?.find((i) => i.is_primary) ?? product.images?.[0]
  const compare = product.compare_at_price
  const discount =
    compare != null && compare > product.price ? Math.round((1 - product.price / compare) * 100) : 0
  const inStock = product.stock_quantity > 0
  return (
    <article className="market-surface group relative flex h-full min-w-0 flex-col overflow-hidden rounded-[20px] transition-shadow hover:border-sky-300 focus-within:ring-2 focus-within:ring-sky-500/30">
      <Link
        prefetch={false} href={`/products/${product.slug}`}
        className="relative m-1.5 block aspect-square overflow-hidden rounded-[15px] bg-slate-50 dark:bg-ink-900"
        aria-label={product.name}
      >
        {image && !imageless && !imageError ? (
          <Image
            src={image.url}
            alt={product.name}
            fill
            onError={() => setImageError(true)}
            sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw"
            className="object-cover mix-blend-normal transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="grid h-full place-items-center">
            <Package className="size-10 text-muted-foreground/50" />
          </div>
        )}
        {discount > 0 && (
          <span className="absolute left-2 top-2 rounded-lg bg-[#0758A7] px-2 py-1 text-xs font-bold text-white">
            −{discount}%
          </span>
        )}
        {product.delivery_available === false && inStock && (
          <span className="absolute bottom-2 left-2 rounded-lg bg-card px-2 py-1 text-xs font-semibold">
            {marketplaceCopy(lang,"Delivery unavailable","Hakuna usafirishaji")}
          </span>
        )}
        {!inStock && (
          <span className="absolute bottom-2 left-2 rounded-lg bg-card px-2 py-1 text-xs font-semibold text-foreground">
            {t('outOfStock', lang)}
          </span>
        )}
      </Link>
      <button
        type="button"
        aria-label={`${t('wishlist', lang)}: ${product.name}`}
        aria-pressed={isWishlisted}
        disabled={loading}
        onClick={() => toggleWishlist()}
        className={cn(
          'absolute right-3 top-3 grid size-10 place-items-center rounded-full border border-white/70 bg-white/90 text-slate-800 shadow-sm dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100',
          isWishlisted && 'text-red-600',
        )}
      >
        <Heart className={cn('size-5', isWishlisted && 'fill-current')} />
      </button>
      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          {product.seller?.store_slug ? (
            <Link className="truncate hover:underline" prefetch={false} href={'/sellers/' + product.seller.store_slug}>
              {product.seller.store_name}
            </Link>
          ) : (
            <span className="truncate">{product.seller?.store_name}</span>
          )}
          {product.seller?.national_id_verified && <BadgeCheck className="size-4 shrink-0 text-sky-600" />}
        </div>
        <Link
          prefetch={false} href={`/products/${product.slug}`}
          className="min-h-[2.5rem] font-sans font-semibold leading-snug text-foreground hover:text-primary line-clamp-2"
        >
          {product.name}
        </Link>
        <div className="empty:hidden text-xs text-muted-foreground">
          {product.review_count > 0 && (
            <span className="flex items-center gap-1">
              <Star className="size-3.5 fill-amber-400 text-amber-500" />
              {Number(product.average_rating).toFixed(1)} ({product.review_count})
            </span>
          )}
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[15px] font-bold text-[#0758A7] dark:text-sky-300 sm:text-lg">
              {formatTZS(product.price, lang)}
            </div>
            {discount > 0 && (
              <div className="text-xs text-muted-foreground line-through">{formatTZS(compare!, lang)}</div>
            )}
          </div>
          <button
            type="button"
            aria-label={`${t('addToCart', lang)}: ${product.name}`}
            disabled={
              product.delivery_available === false ||
              !inStock ||
              !cartReady ||
              quantity >= product.stock_quantity
            }
            onClick={() => {
              addItem(product)
              setAdded(true)
              toast.success(`${product.name} ${t('addedToCart', lang)}`)
              if (timeout.current) clearTimeout(timeout.current)
              timeout.current = setTimeout(() => setAdded(false), 1100)
            }}
            className="market-primary grid size-11 shrink-0 place-items-center rounded-[13px] transition-transform motion-safe:active:scale-95 disabled:opacity-50"
          >
            {added ? (
              <Check className="size-5 motion-safe:animate-in motion-safe:zoom-in-75" />
            ) : (
              <ShoppingCart className="size-5" />
            )}
          </button>
        </div>
      </div>
    </article>
  )
}
