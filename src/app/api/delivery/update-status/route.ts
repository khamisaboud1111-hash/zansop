export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { withValidation } from '@/lib/validation/withValidation'
import { updateDeliveryStatusSchema } from '@/lib/validation/rider'

export const POST = withValidation(updateDeliveryStatusSchema, async (data) => {
  const supabase = createServerClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth?.user) return NextResponse.json({ error: 'Hujaingia (not authenticated)' }, { status: 401 })
  // Status, related order and wallet credit commit (or roll back) together.
  const { data: result, error } = await supabase.rpc('complete_rider_step', {
    p_delivery_id: data.delivery_id, p_status: data.status,
  })
  if (error) {
    const status = error.code === '42501' ? 403 : error.code === 'P0001' ? 409 : 500
    return NextResponse.json({ error: status === 500 ? 'Could not update delivery' : error.message }, { status })
  }
  return NextResponse.json(result)
})
