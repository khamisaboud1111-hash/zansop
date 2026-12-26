export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { withValidation } from '@/lib/validation/withValidation'
import { declineDeliverySchema } from '@/lib/validation/rider'

export const POST = withValidation(declineDeliverySchema, async (data) => {
  const supabase = createServerClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth?.user) return NextResponse.json({ error: 'Hujaingia (not authenticated)' }, { status: 401 })
  const { data: released, error } = await supabase.rpc('release_rider_offer', {
    p_delivery_id: data.delivery_id, p_expired: false,
  })
  if (error || !released) return NextResponse.json({ error: 'Offer no longer available' }, { status: error ? 500 : 409 })
  return NextResponse.json({ success: true })
})
