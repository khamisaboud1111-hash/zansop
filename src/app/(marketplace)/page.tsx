import { unstable_cache } from 'next/cache'
import { createPublicCatalogueClient, PUBLIC_PRODUCT_CARD_FIELDS, PUBLIC_PRODUCT_IMAGE_FIELDS } from '@/lib/supabase/public-catalogue'
import type { Product } from '@/types'
import { HomePageClient } from './HomePageClient'

// The root layout still reads language/session cookies. Cache only anonymous,
// explicitly public data, not the personalized HTML or authentication result.
const PAGE_SIZE = 12
async function loadFeed(area: string, category: string, page: number) {
  const db = createPublicCatalogueClient()
  let feed = db.from('products').select(
    `${PUBLIC_PRODUCT_CARD_FIELDS},seller:sellers!inner(id,store_name,store_slug,location_area,status,logo_url,national_id_verified),category:categories!inner(slug),images:product_images(${PUBLIC_PRODUCT_IMAGE_FIELDS})`,
  ).eq('status','active').eq('seller.status','approved')
    .not('seller.latitude','is',null).not('seller.longitude','is',null)
    .gt('stock_quantity',0).eq('delivery_available',true)
  if (area) feed = feed.eq('seller.location_area',area)
  if (category) feed = feed.eq('category.slug',category)
  // Read one extra row to detect another page instead of counting all rows.
  const { data, error } = await feed.order('created_at',{ascending:false}).order('id').range((page-1)*PAGE_SIZE,page*PAGE_SIZE)
  if (error) throw error
  const rows = data ?? []
  return { products: rows.slice(0,PAGE_SIZE), hasNext: rows.length > PAGE_SIZE }
}
const cachedHomeFeed = unstable_cache(() => loadFeed('','',1), ['zanshop-public-home-feed-v1'], {revalidate:15,tags:['public-catalogue']})
const cachedCategories = unstable_cache(async () => {
  const {data,error}=await createPublicCatalogueClient().from('categories').select('slug,name_sw,name_en').order('sort_order')
  if(error)throw error
  return data??[]
},['zanshop-public-categories-v1'],{revalidate:300,tags:['public-catalogue']})
const cachedAreas = unstable_cache(async () => {
  const {data,error}=await createPublicCatalogueClient().from('sellers').select('location_area').eq('status','approved').not('location_area','is',null)
  if(error)throw error
  return Array.from(new Set<string>((data??[]).map(s=>s.location_area).filter(Boolean))).sort()
},['zanshop-public-areas-v1'],{revalidate:30,tags:['public-catalogue']})

export default async function MarketplaceHomePage({searchParams}:{
  searchParams:{area?:string;category?:string;page?:string;browse?:string}
}) {
  const area=typeof searchParams.area==='string'?searchParams.area.slice(0,120):''
  const category=typeof searchParams.category==='string'?searchParams.category.slice(0,100):''
  const page=Math.min(10000,Math.max(1,Math.floor(Number(searchParams.page)||1)))
  const [result,categories,areas]=await Promise.allSettled([
    !area&&!category&&page===1?cachedHomeFeed():loadFeed(area,category,page),
    cachedCategories(),cachedAreas(),
  ])
  return <HomePageClient products={(result.status==='fulfilled'?result.value.products:[]) as unknown as Product[]}
    failed={result.status==='rejected'}
    categories={categories.status==='fulfilled'?categories.value:[]}
    areas={areas.status==='fulfilled'?areas.value:[]}
    area={area} category={category} page={page}
    hasNext={result.status==='fulfilled'&&result.value.hasNext}/>
}
