import { createClient } from '@supabase/supabase-js'

/** Public catalogue reads only. Never import this for account, checkout,
 * wallet, admin, rider, or any private/authorized operation. This client
 * deliberately has no request cookies or service-role credentials. */
export function createPublicCatalogueClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
  )
}

export const PUBLIC_PRODUCT_CARD_FIELDS =
  'id,name,slug,description,price,compare_at_price,stock_quantity,status,seller_id,category_id,location_area,delivery_available,review_count,average_rating,is_made_in_zanzibar'
export const PUBLIC_PRODUCT_IMAGE_FIELDS = 'id,url,is_primary,sort_order,product_id'
