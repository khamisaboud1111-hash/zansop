export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import {supportsDelivery,onlinePaymentReady,type DeliveryListing} from '@/lib/checkout/availability'
import { checkoutOrderSchema } from '@/lib/checkout/schema'

export async function GET(req: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('orders')
    .select(`*, items:order_items(*, product:products(name, images:product_images(*)))`)
    .eq('buyer_id', user.id)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ data: null, error: error.message }, { status: 400 })
  return NextResponse.json({ data, error: null })
}

export async function POST(req: NextRequest) {
  if (process.env.VERCEL_ENV === 'preview') return NextResponse.json({ error: 'Orders are disabled in this preview to protect live data.' }, { status: 503 })
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const parsed = checkoutOrderSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid order details' }, { status: 400 })
  const body = parsed.data

  if(body.payment_method!=='cod'&&(!onlinePaymentReady()||!user.email)){
    return NextResponse.json({error:'Online payments are unavailable. Choose cash on delivery.'},{status:503})
  }
  // Check fulfilment again at submission. The RPC remains authoritative for
  // stock, totals and idempotency, including retries after selling the last unit.
  const listings=await supabase.from('products')
    .select('id,delivery_available,seller:sellers(status,latitude,longitude,delivery_zones)')
    .in('id',body.items.map(i=>i.product_id))
  if(listings.error)return NextResponse.json({error:'Could not verify delivery availability.'},{status:503})
  if(listings.data?.some(p=>!supportsDelivery(p as unknown as DeliveryListing,body.delivery_zone))){
    return NextResponse.json({error:'Delivery unavailable. Please refresh your bag.',code:'NO_DELIVERY'},{status:409})
  }

  // The entire order (price/seller re-read, stock locking, inserts, stock
  // decrements, tracking, commissions, notifications) runs atomically inside
  // the create_order database function ΓÇö never trust the client's unit_price
  // or seller_id.
  const { data, error } = await supabase.rpc('create_order_with_pin', {
    p_checkout_id: body.checkout_id,
    p_expected_total: body.expected_total,
    // Must be the array itself, not JSON.stringify(...): p_items is jsonb, and
    // a stringified array arrives as a jsonb *string*, so the function's
    // jsonb_typeof(p_items) = 'array' check fails with "Cart is empty".
    p_items: body.items.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
    p_delivery_zone: body.delivery_zone,
    p_delivery_address: body.delivery_address,
    p_delivery_name: body.delivery_name,
    p_delivery_phone: body.delivery_phone,
    p_payment_method: body.payment_method,
    p_notes: body.notes ?? null,
    p_delivery_latitude:body.delivery_latitude,
    p_delivery_longitude:body.delivery_longitude,
  })

  if (error) {
    const changed = error.message.includes('CHECKOUT_TOTAL_CHANGED')
    if(error.message.includes('INVALID_DELIVERY_PIN')||error.message.includes('CHECKOUT_PIN_MISMATCH'))return NextResponse.json({error:'Delivery pin changed or is invalid. Please review your order.',code:'INVALID_DELIVERY_PIN'},{status:409})
    if(error.message.includes('MIXED_SELLERS')) return NextResponse.json({error:'Checkout one store at a time.',code:'MIXED_SELLERS'},{status:422})
    return NextResponse.json({ error: changed ? 'Order total changed. Review the updated quote before confirming.' : 'Unable to place order. Please review your cart and retry.', code: changed ? 'QUOTE_CHANGED' : 'ORDER_FAILED' }, { status: changed ? 409 : 400 })
  }
  return NextResponse.json({ data, error: null })
}

