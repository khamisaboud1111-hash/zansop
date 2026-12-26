export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { withValidation } from '@/lib/validation/withValidation'
import { readyForPickupSchema } from '@/lib/validation/rider'

export const POST = withValidation(readyForPickupSchema, async (data) => {
  const supabase = createServerClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth?.user) return NextResponse.json({ error: 'Hujaingia (not authenticated)' }, { status: 401 })

  // The DB validates ownership, status, checkout fee and seller location,
  // locks the order, and reuses an existing offer atomically.
  const { data: delivery, error } = await supabase.rpc('dispatch_seller_delivery', {
    p_order_id: data.order_id,
    p_seller_id: data.seller_id,
  })
  if (error) {
    const status = error.code === '42501' ? 403 : error.code === 'P0001' ? 409 : 500
    return NextResponse.json({ error: status === 500 ? 'Could not dispatch delivery' : error.message }, { status })
  }
  return NextResponse.json(delivery)
})
