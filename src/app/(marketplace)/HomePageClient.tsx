'use client'

import { categoryLabel } from '@/i18n/category-label'
import { marketplaceCopy } from '@/i18n/marketplace-copy'
import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  LayoutGrid,
  MapPin,
  Package,
  ShoppingBag,
  Store,
  Rows2,
  Check,
} from 'lucide-react'
import { useCartStore, useLangStore } from '@/store'
import { useWishlist } from '@/hooks/useWishlist'
import { t } from '@/i18n/translations'
import type { Product } from '@/types'
import { formatTZS, cn } from '@/utils'
import ShareButton from '@/components/shared/ShareButton'
import {
  Sheet,
  SheetTrigger,
  SheetTitle,
  SheetDescription,
  SheetContent,
  SheetClose,
} from '@/components/ui/sheet'
import ProductCard from '@/components/product/ProductCard'
import Footer from '@/components/layout/Footer'

interface Props {
  products: Product[]
  categories: { slug: string; name_sw: string; name_en: string }[]
  areas: string[]
  area: string
  category: string
  page: number
  hasNext: boolean
  failed: boolean
}

export function HomePageClient({
  products,
  categories,
  areas,
  area,
  category,
  page,
  hasNext,
  failed,
}: Props) {
  const lang = useLangStore((s) => s.lang); const sw = lang === "sw"
  const [grid, setGrid] = useState(false)
  const router = useRouter()
  function href(a = area, c = category, n = 1) {
    const q = new URLSearchParams()
    if (a) q.set('area', a)
    if (c) q.set('category', c)
    if (n > 1) q.set('page', String(n))
    return q.size ? '/?' + q : '/'
  }
  const all = [{ slug: '', name_sw: 'Zote', name_en: 'All' }, ...categories]
  return (
    <>
      <main className="page-container pb-10">
        <div className="flex items-center justify-between gap-3 pt-3 sm:pt-6">
          <h1 className="font-display text-[26px] font-extrabold tracking-[-.025em] sm:text-4xl">
            {marketplaceCopy(lang,"Discover","Sokoni")}
          </h1>
          <Sheet>
            <SheetTrigger className="flex min-h-11 min-w-0 items-center gap-1.5 text-sm font-bold text-[#0b6253] dark:text-brand-300">
              <MapPin className="size-4 shrink-0" />
              <span className="truncate">{area || 'Zanzibar'}</span>
              <ChevronDown className="size-4 shrink-0" />
            </SheetTrigger>
            <SheetContent
              side="bottom"
              className="mx-auto max-h-[80dvh] max-w-lg overflow-auto rounded-t-3xl p-6 pb-10"
            >
              <SheetTitle>{marketplaceCopy(lang,"Shop by area","Chagua eneo la maduka")}</SheetTitle>
              <SheetDescription className="mb-4 mt-1">
                {marketplaceCopy(lang,"Filter by store location. Choose your delivery address at checkout.","Chagua eneo la duka. Utaweka anwani ya kupokea wakati wa kuagiza.")}
              </SheetDescription>
              <SheetClose asChild>
                <Link
                  href="/map"
                  className="flex min-h-14 items-center gap-2 border-b border-border font-semibold"
                >
                  <MapPin className="size-5" />
                  {marketplaceCopy(lang,"Explore stores on the map","Tazama maduka kwenye ramani")}
                </Link>
              </SheetClose>
              {['', ...areas].map((a) => (
                <SheetClose asChild key={a}>
                  <Link
                    prefetch={false} href={href(a)}
                    className="flex min-h-14 items-center justify-between border-b border-border font-semibold"
                  >
                    {a || (marketplaceCopy(lang,"All Zanzibar","Zanzibar yote"))}
                    {a === area && <Check className="size-5" />}
                  </Link>
                </SheetClose>
              ))}
            </SheetContent>
          </Sheet>
        </div>
        <div className="mb-2 mt-1 flex items-center gap-2 sm:mb-5 sm:mt-4">
          <nav
            aria-label={marketplaceCopy(lang,"Categories","Aina za bidhaa")}
            className="scrollbar-hide flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-1"
          >
            {all.map((c) => (
              <Link
                key={c.slug}
                prefetch={false} href={href(area, c.slug)}
                aria-current={category === c.slug ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold transition-colors',
                  category === c.slug
                    ? 'bg-[#09493f] text-white dark:bg-brand-300 dark:text-ink-900'
                    : 'border border-border bg-card hover:border-primary',
                )}
              >
                {categoryLabel(c,lang)}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            aria-label={grid ? (marketplaceCopy(lang,"Show feed","Onyesha machapisho")) : marketplaceCopy(lang,"Show grid","Onyesha gridi")}
            onClick={() => setGrid(!grid)}
            className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-muted"
          >
            {grid ? <Rows2 className="size-5" /> : <LayoutGrid className="size-5" />}
          </button>
        </div>
        {failed ? (
          <section role="alert" className="py-16 text-center">
            <p>{marketplaceCopy(lang,"Could not load products.","Imeshindikana kupakia bidhaa.")}</p>
            <button className="btn-primary mt-3" onClick={() => router.refresh()}>
              {marketplaceCopy(lang,"Retry","Jaribu tena")}
            </button>
          </section>
        ) : !products.length ? (
          <section className="py-16 text-center">
            <Package className="mx-auto mb-4 size-9 text-muted-foreground" />
            <h2 className="text-xl">
              {marketplaceCopy(lang,"No items available here right now.","Hakuna bidhaa zinazopatikana hapa kwa sasa.")}
            </h2>
            <Link className="btn-primary mt-5" href={area || category || page > 1 ? '/' : '/sellers'}>
              {area || category || page > 1
                ? marketplaceCopy(lang,"Clear filters","Futa vichujio")
                : marketplaceCopy(lang,"Stores","Maduka")}
            </Link>
          </section>
        ) : (
          <div
            className={
              grid
                ? 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4'
                : 'grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6'
            }
          >
            {products.map((p, i) =>
              grid ? <ProductCard key={p.id} product={p} /> : <Post key={p.id} product={p} first={i === 0} />,
            )}
          </div>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-sm font-semibold">
          {page > 1 && (
            <Link className="btn-secondary" href={href(area, category, page - 1)}>
              <ChevronLeft className="size-4" />
              {marketplaceCopy(lang,"Previous","Nyuma")}
            </Link>
          )}
          {hasNext && (
            <Link className="btn-primary" href={href(area, category, page + 1)}>
              {marketplaceCopy(lang,"More products","Bidhaa zaidi")}
              <ArrowRight className="size-4" />
            </Link>
          )}
          <Link href="/sellers" className="flex min-h-11 items-center gap-2 px-3">
            <Store className="size-4" />
            {marketplaceCopy(lang,"Stores","Maduka")}
          </Link>
          <Link href="/register?type=seller" className="flex min-h-11 items-center gap-2">
            {marketplaceCopy(lang,"Start selling","Uza hapa")}
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </main>
      <Footer />
    </>
  )
}

function Post({ product: p, first }: { product: Product; first: boolean }) {
  const lang = useLangStore((s) => s.lang),
    sw = lang === 'sw'
  const router = useRouter()
  const seller = p.seller!
  const path = '/products/' + p.slug
  const { isWishlisted, toggleWishlist, loading } = useWishlist(p.id)
  const add = useCartStore((s) => s.addItem)
  const ready = useCartStore((s) => s.hasHydrated)
  const quantity = useCartStore((s) => s.items.find((i) => i.product.id === p.id)?.quantity ?? 0)
  const [index, setIndex] = useState(0)
  const [broken, setBroken] = useState(false)
  const photos = [...(p.images ?? [])].sort(
    (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order,
  )
  const area = seller.location_area || p.location_area
  function change(i: number) {
    setBroken(false)
    setIndex((i + photos.length) % photos.length)
  }
  return (
    <article className="min-w-0 overflow-hidden rounded-[22px] border border-black/[.065] bg-card shadow-[0_4px_16px_-12px_rgba(10,59,43,.22)] dark:border-border">
      <header className="flex items-center gap-1 py-2 pl-3 pr-1.5">
        <Link
          prefetch={false} href={'/sellers/' + seller.store_slug}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5"
        >
          <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-[#d9f3e8] font-display text-lg font-extrabold text-[#09493f]">
            {seller.logo_url ? (
              <Image src={seller.logo_url} fill sizes="40px" alt="" className="object-cover" />
            ) : (
              seller.store_name[0]
            )}
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-1 text-[15px] font-bold leading-5">
              <span className="truncate">{seller.store_name}</span>
              {seller.national_id_verified && <BadgeCheck className="size-4 shrink-0 text-teal-600" />}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {area || '@' + seller.store_slug}
            </span>
          </span>
        </Link>
        <ShareButton path={path} title={p.name} />
      </header>
      <div className="relative aspect-[6/5] overflow-hidden bg-muted sm:aspect-square">
        <Link prefetch={first ? null : false} href={path} aria-label={p.name} className="absolute inset-0 grid place-items-center">
          {photos[index]?.url && !broken ? (
            <Image
              src={photos[index].url}
              alt={p.name}
              fill
              priority={first}
              sizes="(max-width:639px) 94vw,(max-width:1023px) 48vw,400px"
              className="object-cover"
              onError={() => setBroken(true)}
            />
          ) : (
            <Package className="size-12 text-muted-foreground" />
          )}
        </Link>
        {photos.length > 1 && (
          <>
            <span
              className="absolute right-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-xs font-semibold tabular-nums text-white"
              aria-live="polite"
            >
              {index + 1} / {photos.length}
            </span>
            {[-1, 1].map((d) => (
              <button
                key={d}
                aria-label={
                  d === 1
                    ? marketplaceCopy(lang,"Next photo","Picha inayofuata")
                    : marketplaceCopy(lang,"Previous photo","Picha iliyopita")
                }
                onClick={() => change(index + d)}
                className={cn(
                  'absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white',
                  d === 1 ? 'right-2' : 'left-2',
                )}
              >
                {d === 1 ? <ChevronRight /> : <ChevronLeft />}
              </button>
            ))}
          </>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <Link prefetch={first ? null : false} href={path} className="min-w-0">
            <h2 className="line-clamp-2 break-words text-lg font-bold leading-tight tracking-tight">
              {p.name}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-2">
              <span className="text-[19px] font-bold tabular-nums tracking-tight text-[#09493f] dark:text-brand-300">
                {formatTZS(p.price, lang)}
              </span>
              {Number(p.compare_at_price) > p.price && (
                <del className="text-sm text-muted-foreground">{formatTZS(p.compare_at_price!, lang)}</del>
              )}
            </div>
          </Link>
          <button
            aria-label={t('wishlist', lang) + ' · ' + p.name}
            aria-pressed={isWishlisted}
            disabled={loading}
            onClick={() => toggleWishlist()}
            className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-muted"
          >
            <Heart className={cn('size-6', isWishlisted && 'fill-rose-600 text-rose-600')} />
          </button>
        </div>
        {p.description && (
          <p className="mt-1.5 line-clamp-1 sm:line-clamp-2 break-words text-sm leading-5 text-muted-foreground">
            {p.description}
          </p>
        )}
        <div className="mt-3 flex gap-2">
          <button
            disabled={!ready || quantity >= p.stock_quantity}
            aria-label={t('addToCart', lang) + ' · ' + p.name}
            onClick={() => add(p)}
            className="flex min-h-12 min-w-14 items-center justify-center gap-2 rounded-full border border-border bg-muted px-4 font-bold motion-safe:active:scale-95"
          >
            <ShoppingBag className="size-5" />
            {quantity || '+'}
          </button>
          <button
            disabled={!ready}
            onClick={() => {
              if (!quantity) add(p)
              router.push('/checkout?seller=' + encodeURIComponent(p.seller_id))
            }}
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#09493f] px-2 text-[15px] font-bold text-white hover:bg-[#07362e] motion-safe:active:scale-[.98]"
          >
            {quantity ? (marketplaceCopy(lang,"Review order","Kagua agizo")) : marketplaceCopy(lang,"Buy now","Nunua sasa")}
            <ArrowRight className="size-4" />
          </button>
        </div>
      </div>
    </article>
  )
}
