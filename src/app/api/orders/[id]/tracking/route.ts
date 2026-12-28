import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { checkedPoint, readMapPoint } from '@/components/admin/mapPoint'

export const dynamic = 'force-dynamic'
const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const db = createServerClient()
  const {
    data: { user },
  } = await db.auth.getUser()
  if (!user) return reply({}, 401)
  const { data: order, error } = await db
    .from('orders')
    .select('status,payment_confirmed')
    .eq('id', params.id)
    .eq('buyer_id', user.id)
    .maybeSingle()
  if (error) return reply({}, 503)
  if (!order) return reply({}, 404)
  if (!['packed', 'out_for_delivery'].includes(order.status)) return reply({ order })
  const { data, error: tripError } = await db.rpc('get_active_delivery_for_order', { p_order_id: params.id })
  if (tripError) return reply({}, 503)
  const trip = data?.[0]
  if (!trip) return reply({ order })
  const delivery = {
    id: trip.delivery_id,
    status: trip.status,
    pickup: checkedPoint(trip.pickup_lat, trip.pickup_lng),
    dropoff: checkedPoint(trip.delivery_lat, trip.delivery_lng),
  }
  // Limit the server-only read to the current assignment for the authenticated buyer.
  // Never expose the rider's online location before acceptance or after handover.
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !trip.rider_id || !['accepted','picked_up'].includes(trip.status)) return reply({ order, delivery })
  const admin = createAdminClient()
  const { data: active } = await admin
    .from('deliveries')
    .select('accepted_at,rider:rider_profiles!inner(current_location,location_updated_at,is_online,is_verified,account_status,motorcycle_registration,rating_average,total_ratings,total_deliveries)')
    .eq('id', trip.delivery_id)
    .eq('order_id', params.id)
    .eq('rider_id', trip.rider_id)
    .in('status', ['accepted', 'picked_up'])
    .maybeSingle()
  const gps = Array.isArray(active?.rider) ? active.rider[0] : active?.rider
  if (!gps?.is_verified || gps.account_status !== 'active') return reply({ order, delivery, rider: null })
  const point = readMapPoint(gps.current_location)
  const ts = Date.parse(gps?.location_updated_at)
  const now = Date.now()
  const rider =
    point && gps?.is_online && ts >= Date.parse(active?.accepted_at) && ts <= now && now - ts < 120000
      ? { ...point, ts }
      : null
  // Read only the current assignment's already verified courier's display name.
  // No phone number, identity documents, balances, or payout data are returned.
  const {data: profile} = await admin.from('profiles').select('full_name').eq('id', trip.rider_id).maybeSingle()
  const score = Number(gps.rating_average)
  const ratings = Number(gps.total_ratings)
  const trips = Number(gps.total_deliveries)
  const courier = typeof profile?.full_name === 'string' && profile.full_name.trim() ? {
    name: profile.full_name,
    plate: typeof gps.motorcycle_registration === 'string' ? gps.motorcycle_registration : null,
    rating: Number.isFinite(score) && score >= 0 && score <= 5 && ratings > 0 ? score : null,
    completed: Number.isInteger(trips) && trips >= 0 ? trips : null,
  } : null
  return reply({ order, delivery, rider, courier })
}
