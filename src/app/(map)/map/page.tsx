import { cookies } from 'next/headers'
import { marketplaceCopy } from '@/i18n/marketplace-copy'
import type { Metadata } from 'next'
import FullPageMap from '@/components/home/FullPageMap'
import { createServerClient } from '@/lib/supabase/server'
import type { SellerPin } from '@/components/home/LeafletMarketplaceMap'

export const dynamic = 'force-dynamic'

export function generateMetadata(): Metadata {
  const preferred=cookies().get('lang')?.value
  const lang=preferred==='en'||preferred==='fr'||preferred==='ar'?preferred:'sw'
  return {
    title:marketplaceCopy(lang,'Marketplace map','Ramani ya soko'),
    description:marketplaceCopy(lang,'Find approved stores across Zanzibar','Tafuta maduka yaliyoidhinishwa kote Zanzibar'),
  }
}

async function getSellerPins(): Promise<SellerPin[]> {
  try {
    const supabase = createServerClient()
    const { data } = await supabase
      .from('sellers')
      .select('id, store_name, store_slug, logo_url, average_rating, location_label, latitude, longitude')
      .eq('status', 'approved')
      .not('latitude', 'is', null)
      .not('longitude', 'is', null)
    return ((data ?? []) as any[]).map((s) => ({
      id: s.id,
      store_name: s.store_name,
      store_slug: s.store_slug,
      logo_url: s.logo_url,
      average_rating: s.average_rating,
      location_label: s.location_label,
      latitude: s.latitude,
      longitude: s.longitude,
    }))
  } catch {
    return []
  }
}

export default async function MarketplaceMapPage() {
  const pins = await getSellerPins()
  return <FullPageMap pins={pins} />
}

