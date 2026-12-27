import { cache } from 'react'
import { createPublicCatalogueClient, PUBLIC_PRODUCT_CARD_FIELDS, PUBLIC_PRODUCT_IMAGE_FIELDS } from '@/lib/supabase/public-catalogue'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import { BadgeCheck, Star, Package, MessageCircle, MapPin, TrendingUp } from 'lucide-react'
import ShareButton from '@/components/shared/ShareButton'
import Link from 'next/link'
import ProductCard from '@/components/product/ProductCard'
import LText from '@/components/shared/LText'
import { SellerReviewList } from '@/components/reviews/ReviewLists'
import { whatsappUrl } from '@/utils'
import type { Metadata } from 'next'

interface Props { params: { slug: string } }

const getSeller = cache(async (slug: string) => {
  const supabase = createPublicCatalogueClient()
  const { data } = await supabase
    .from('sellers')
    .select('id,store_name,store_slug,description,logo_url,banner_url,whatsapp_number,status,average_rating,review_count,total_sales,is_featured,national_id_verified,business_license_verified,location_area,created_at')
    .eq('store_slug', slug)
    .eq('status', 'approved')
    .single()
  return data
})

async function getSellerProducts(sellerId: string) {
  const supabase = createPublicCatalogueClient()
  const { data } = await supabase
    .from('products')
    .select(`${PUBLIC_PRODUCT_CARD_FIELDS}, seller:sellers(store_name, store_slug, status, national_id_verified), images:product_images(${PUBLIC_PRODUCT_IMAGE_FIELDS})`)
    .eq('seller_id', sellerId)
    .eq('status', 'active').gt('stock_quantity',0)
    .order('created_at', { ascending: false })
  return data ?? []
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const seller = await getSeller(params.slug)
  if (!seller) return { title: 'Duka halipatikani' }
  const url='/sellers/'+seller.store_slug
  const image=seller.banner_url||seller.logo_url
  return { title:seller.store_name,description:seller.description??'',alternates:{canonical:url},openGraph:{title:seller.store_name,url,description:seller.description??'',images:image?[image]:[]}}
}

export default async function SellerStorePage({ params }: Props) {
  const seller = await getSeller(params.slug)
  if (!seller) notFound()

  const products = await getSellerProducts(seller.id)

  const waMessage = `Habari ${seller.store_name}! Nimeona duka lako kwenye Zanshop. Nina swali...`
  const waUrl = whatsappUrl(seller.whatsapp_number, waMessage)

  return (
    <main className="pb-20 sm:pb-8 dark:bg-ink-950 min-h-screen">
      <div className="page-container pt-4 sm:pt-7">
        <section className="mb-8 overflow-hidden rounded-3xl border border-border bg-card">
          <div className="relative h-24 overflow-hidden bg-[#09493f] sm:h-44">
            {seller.banner_url?<Image src={seller.banner_url} fill className="object-cover" priority sizes="100vw" alt=""/>:
             <svg viewBox="0 0 800 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="h-full w-full"><circle cx="516" cy="87" r="38" fill="#ffaf72"/><path d="M0 92Q150 15 350 97T800 45V160H0" fill="#1b826c"/><path d="M0 117Q249 65 475 120T800 94V160H0" fill="#65cdb0"/></svg>}
          </div>
          <div className="relative px-5 pb-5 sm:px-8 sm:pb-7">
            <div className="flex items-end justify-between gap-3">
              <div className="-mt-9 grid size-20 place-items-center overflow-hidden rounded-full border-4 border-card bg-[#daf5e9] text-3xl font-bold text-[#09493f] sm:size-24">
                {seller.logo_url?<Image src={seller.logo_url} alt="" width={96} height={96} className="size-full object-cover"/>:seller.store_name[0]}
              </div>
              <ShareButton path={'/sellers/'+seller.store_slug} title={seller.store_name} label/>
            </div>
            <h1 className="mt-3 flex items-center gap-2 break-words text-2xl font-extrabold sm:text-3xl">{seller.store_name}{seller.national_id_verified&&<BadgeCheck className="size-5 text-teal-600"/>}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2 break-all text-sm text-muted-foreground">
              <span>@{seller.store_slug}</span>
              {seller.location_area&&<span className="inline-flex items-center gap-1"><MapPin className="size-4"/>{seller.location_area}</span>}
              {seller.review_count>0&&<span className="inline-flex items-center gap-1"><Star className="size-4 fill-amber-400 text-amber-500"/>{Number(seller.average_rating).toFixed(1)} ({seller.review_count})</span>}
            </div>
            {seller.description&&<p className="mt-3 max-w-2xl break-words text-[15px] leading-relaxed">{seller.description}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={'/messages/'+seller.id} className="btn-primary min-h-11 rounded-full px-5"><MessageCircle className="mr-2 size-4"/><LText k="chatHere"/></Link>
              {waUrl&&<a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary min-h-11 rounded-full px-5">WhatsApp</a>}
            </div>
          </div>
        </section>
        {/* Products */}
        <h2 className="font-display font-bold text-lg text-ink-900 dark:text-white mb-4">
          <LText k="productsOf" /> {seller.store_name} ({products.length})
        </h2>

        {products.length === 0 ? (
          <div className="card dark:bg-ink-900 dark:border-ink-800 p-12 text-center">
            <Package className="w-8 h-8 text-ink-300 dark:text-ink-600 mx-auto mb-3" />
            <p className="text-ink-500 dark:text-ink-400 text-sm"><LText k="noProductsInStore" /></p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {products.map((p: any) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}

        {/* Customer reviews of the shop */}
        <h2 className="font-display font-bold text-lg text-ink-900 dark:text-white mt-10 mb-4">
          <LText k="customerReviews" /> ({seller.review_count})
        </h2>
        <SellerReviewList sellerId={seller.id} />
      </div>
    </main>
  )
}
