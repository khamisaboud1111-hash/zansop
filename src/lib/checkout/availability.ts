export interface DeliveryListing {
  delivery_available: boolean
  seller: {
    status: string
    latitude: number | null
    longitude: number | null
    delivery_zones: string[]
  } | null
}

// An empty zone list means the seller has not narrowed the platform's zones.
export function supportsDelivery(item: DeliveryListing, zone: string) {
  const seller = item.seller
  return (
    item.delivery_available === true &&
    seller?.status === 'approved' &&
    seller.latitude != null &&
    seller.longitude != null &&
    (!seller.delivery_zones?.length || seller.delivery_zones.includes(zone))
  )
}

export function onlinePaymentReady() {
  return (
    process.env.VERCEL_ENV !== 'preview' &&
    Boolean(
      process.env.FLUTTERWAVE_SECRET_KEY &&
      process.env.FLUTTERWAVE_SECRET_HASH &&
      process.env.SUPABASE_SERVICE_ROLE_KEY,
    )
  )
}
