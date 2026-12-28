import { cache, Suspense } from 'react'
import { createPublicCatalogueClient, PUBLIC_PRODUCT_CARD_FIELDS, PUBLIC_PRODUCT_IMAGE_FIELDS } from '@/lib/supabase/public-catalogue'
import { cookies } from 'next/headers'
import { categoryLabel } from '@/i18n/category-label'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { Star, BadgeCheck } from 'lucide-react'
import ProductCard from '@/components/product/ProductCard'
import { ProductReviewList } from '@/components/reviews/ReviewLists'
import ShareButton from '@/components/shared/ShareButton'
import LText from '@/components/shared/LText'
import TrackView from './TrackView'
import RecentlyViewedRow from './RecentlyViewedRow'
import AddToCartSection from './AddToCartSection'
import ContactSellerButtons from './ContactSellerButtons'
import ProductImageGallery from './ProductImageGallery'
import ProductDetailHeader from './ProductDetailHeader'
import FavouriteButton from './FavouriteButton'
import { formatTZS, formatDate } from '@/utils'
import type { Metadata } from 'next'

import type { Product, ProductImage, ProductVideo, Review, Seller, Category } from '@/types'

export const dynamic = 'force-dynamic'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ProductPageData = any

interface Props {
  params: { slug: string }
}

const getProduct = cache(async (slug: string) => {
  const supabase = createPublicCatalogueClient()
  const { data, error } = await supabase
    .from('products')
    .select(`${PUBLIC_PRODUCT_CARD_FIELDS}, seller:sellers!inner(id, store_name, store_slug, status, logo_url, national_id_verified, average_rating, review_count, total_sales, whatsapp_number), category:categories(slug,name_sw,name_en), images:product_images(${PUBLIC_PRODUCT_IMAGE_FIELDS})`)
    .eq('slug', slug)
    .eq('status', 'active')
    .eq('seller.status','approved')
    .single()
  
  if (error) {
    console.error('Product query error:', error)
  }
  
  return data as unknown as ProductPageData | null
})

async function getRelated(categoryId: string, productId: string) {
  const supabase = createPublicCatalogueClient()
  const { data } = await supabase
    .from('products')
    .select(`${PUBLIC_PRODUCT_CARD_FIELDS}, seller:sellers!inner(store_name, store_slug, status, national_id_verified), images:product_images(${PUBLIC_PRODUCT_IMAGE_FIELDS})`)
    .eq('category_id', categoryId)
    .eq('status', 'active')
    .eq('seller.status','approved')
    .neq('id', productId)
    .limit(4)
  return data ?? []
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct(params.slug)
  if (!product) return { title: 'Product not found' }

  const productData = product as ProductPageData

  return {
    title:productData.name,
    alternates:{canonical:'/products/'+productData.slug},
    openGraph:{title:productData.name,description:productData.description?.slice(0,160),url:'/products/'+productData.slug,images:[(productData.images??[]).find((i:ProductImage)=>i.is_primary)?.url ?? productData.images?.[0]?.url ?? "/zanshop-bag-512.png"]},
    description: productData.description?.slice(0, 160),
  }
}

export default async function ProductPage({ params }: Props) {
  const product = (await getProduct(params.slug)) as ProductPageData | null
  if (!product) notFound()

  const preferred = cookies().get('lang')?.value
  const lang = preferred === 'en' || preferred === 'fr' || preferred === 'ar' ? preferred : 'sw'
  const images = product.images ?? []
  const primaryImage = images.find((i: ProductImage) => i.is_primary) ?? images[0]
  const seller = product.seller
  const isVerifiedSeller = seller?.national_id_verified ?? false

  return (
    <section className="product-detail-page pb-32 lg:pb-8 min-h-screen bg-white dark:bg-slate-950 lg:bg-transparent lg:dark:bg-transparent">
      <ProductDetailHeader name={product.name} slug={product.slug}/>
      <TrackView productId={product.id} />
      <div className="page-container !px-3 py-3 sm:!px-6 sm:py-6">
        {/* Breadcrumb */}
        <nav className="hidden items-center gap-2 text-xs text-muted-foreground mb-4 lg:flex">
          <Link href="/" className="hover:text-brand-600 dark:hover:text-brand-300"><LText k="home" /></Link>
          <span>/</span>
          <Link href={`/search?category=${product.category?.slug}`} className="hover:text-brand-600 dark:hover:text-brand-300">{categoryLabel(product.category,lang)}</Link>
          <span>/</span>
          <span className="text-foreground line-clamp-1">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-10">
          <ProductImageGallery key={product.id} images={images} product={product} />

          {/* Product info */}
          <div className="min-w-0 space-y-5 px-1 lg:px-7 lg:py-5 lg:rounded-[24px] lg:border lg:border-border lg:bg-white/80 lg:dark:bg-slate-900/80">
            <div>
              <div className="flex items-center justify-between"><Link href={`/sellers/${seller?.store_slug}`} className="text-sm text-[#0758A7] dark:text-sky-300 font-medium hover:underline flex items-center gap-1">
                {seller?.store_name}
                {isVerifiedSeller && <BadgeCheck className="w-3.5 h-3.5" />}
              </Link><span className="hidden lg:inline-flex"><ShareButton path={'/products/'+product.slug} title={product.name}/></span></div>
              <h1 className="font-display font-extrabold tracking-tight text-[27px] sm:text-[38px] text-foreground mt-1 leading-tight">
                {product.name}
              </h1>
            </div>

            {/* Rating */}
            {product.review_count > 0 && (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className={`w-4 h-4 ${n <= Math.round(product.average_rating ?? 0) ? 'fill-amber-400 text-amber-400' : 'text-muted'}`} />
                  ))}
                </div>
                <span className="text-sm font-semibold text-foreground">{Number(product.average_rating ?? 0).toFixed(1)}</span>
                <span className="text-sm text-muted-foreground">({product.review_count} <LText k="reviews" />)</span>
              </div>
            )}

            {/* Price */}
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-display font-extrabold text-[29px] tracking-tight text-slate-950 dark:text-white">{formatTZS(product.price,lang)}</span>
              {product.compare_at_price != null && product.compare_at_price > product.price && (
                <>
                  <span className="text-muted-foreground line-through text-lg">{formatTZS(product.compare_at_price,lang)}</span>
                  <span className="badge-orange">
                    -{Math.round((1 - product.price / product.compare_at_price) * 100)}%
                  </span>
                </>
              )}
            </div>

            {/* Stock */}
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${product.stock_quantity > 0 ? 'bg-emerald-500' : 'bg-red-500'}`} />
              <span className="text-sm text-foreground">
                {product.stock_quantity > 0 ? (
                  <><LText k="inStock" /> — {product.stock_quantity} <LText k="pieces" /></>
                ) : (
                  <LText k="outOfStock" />
                )}
              </span>
            </div>

            {/* Add to cart */}
            <AddToCartSection product={product} />
            <FavouriteButton productId={product.id}/>

            {/* WhatsApp + In-app chat */}
            {seller && (
              <ContactSellerButtons
                seller={seller}
                productName={product.name}
                priceLabel={formatTZS(product.price,lang)}
              />
            )}

            {/* Description */}
            <div>
              <h3 className="font-display font-bold text-base text-foreground mb-2"><LText k="description" /></h3>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {product.description || <LText k="noDescription" />}
              </p>
            </div>

            {/* Seller card */}
            {seller && (
              <div className="rounded-[20px] border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-900">
                <p className="text-xs text-muted-foreground font-semibold mb-3 uppercase tracking-wide"><LText k="aboutStore" /></p>
                <Link href={`/sellers/${seller.store_slug}`} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
                  {seller.logo_url ? (
                    <Image src={seller.logo_url} alt={seller.store_name} width={48} height={48} unoptimized className="w-12 h-12 rounded-xl object-cover" />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-sky-100 dark:bg-sky-900/50 flex items-center justify-center flex-shrink-0">
                      <span className="text-[#0758A7] dark:text-sky-300 font-bold text-xl">{seller.store_name.charAt(0)}</span>
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="font-bold text-foreground">{seller.store_name}</p>
                      {isVerifiedSeller && <BadgeCheck className="w-4 h-4 text-brand-500" />}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      ⭐ {(seller.average_rating ?? 0).toFixed(1)} · {seller.review_count} <LText k="reviews" /> · <LText k="sales" /> {seller.total_sales ?? 0}
                    </p>
                  </div>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Reviews */}
        <section className="mt-10">
          <h2 className="font-display font-bold text-xl text-foreground mb-4">
            <LText k="customerReviews" /> ({product.review_count})
          </h2>
          <ProductReviewList productId={product.id} />
        </section>

        {/* Recommendations are not required to display the product or buy action. */}
        {product.category_id&&<Suspense fallback={null}><RelatedProducts categoryId={product.category_id} productId={product.id}/></Suspense>}

        <RecentlyViewedRow excludeProductId={product.id} />
      </div>
    </section>
  )
}


async function RelatedProducts({ categoryId, productId }: { categoryId: string; productId: string }) {
  const related=await getRelated(categoryId,productId)
  if(!related.length)return null
  return <section className="mt-10"><h2 className="font-display font-bold text-xl text-foreground mb-4"><LText k="relatedProducts" /></h2>
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
      {related.map(p => <ProductCard key={p.id} product={p as unknown as Product}/>)}
    </div></section>
}
