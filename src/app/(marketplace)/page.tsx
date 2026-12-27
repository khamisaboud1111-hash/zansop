import { createServerClient } from '@/lib/supabase/server'
import type { Product } from '@/types'
import { HomePageClient } from './HomePageClient'

export const dynamic = 'force-dynamic'

export default async function MarketplaceHomePage({
  searchParams,
}: {
  searchParams: { area?: string; category?: string; page?: string }
}) {
  const db = createServerClient()
  const area = typeof searchParams.area === 'string' ? searchParams.area.slice(0, 120) : ''
  const category = typeof searchParams.category === 'string' ? searchParams.category.slice(0, 100) : ''
  const page = Math.min(10000, Math.max(1, Math.floor(Number(searchParams.page) || 1)))
  const size = 12
  let feed = db
    .from('products')
    .select(
      'id,name,slug,description,price,compare_at_price,stock_quantity,status,seller_id,location_area,delivery_available,review_count,average_rating,seller:sellers!inner(id,store_name,store_slug,location_area,status,logo_url,national_id_verified),category:categories!inner(slug),images:product_images(*)',
      { count: 'exact' },
    )
    .eq('status', 'active')
    .eq('seller.status', 'approved')
    .not('seller.latitude', 'is', null)
    .not('seller.longitude', 'is', null)
    .gt('stock_quantity', 0)
    .eq('delivery_available', true)
  if (area) feed = feed.eq('seller.location_area', area)
  if (category) feed = feed.eq('category.slug', category)
  const [result, categories, stores] = await Promise.all([
    feed
      .order('created_at', { ascending: false })
      .order('id')
      .range((page - 1) * size, page * size - 1),
    db.from('categories').select('slug,name_sw,name_en').order('sort_order'),
    db.from('sellers').select('location_area').eq('status', 'approved').not('location_area', 'is', null),
  ])
  const areas = Array.from(
    new Set<string>((stores.data ?? []).map((s) => s.location_area).filter(Boolean)),
  ).sort()
  return (
    <HomePageClient
      products={(result.data ?? []) as unknown as Product[]}
      failed={Boolean(result.error)}
      categories={categories.data ?? []}
      areas={areas}
      area={area}
      category={category}
      page={page}
      hasNext={page * size < (result.count ?? 0)}
    />
  )
}
