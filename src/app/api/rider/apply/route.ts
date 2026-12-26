export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createServerClient } from '@/lib/supabase/server'
import { withValidation } from '@/lib/validation/withValidation'
import { riderApplicationSchema } from '@/lib/validation/rider'

export const POST = withValidation(riderApplicationSchema, async (data) => {
  const supabase = createServerClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth?.user) return NextResponse.json({ error: 'Hujaingia (not authenticated)' }, { status: 401 })

  const userId = auth.user.id
  // The document bucket is private; ownership and actual upload existence are
  // also checked inside the role/application transaction.
  if (!data.selfie_url?.startsWith(userId + '/') || !data.license_scan_url?.startsWith(userId + '/')) {
    return NextResponse.json({ error: 'Upload your own selfie and license before submitting.' }, { status: 400 })
  }
  const admin = createAdminClient()
  const { error } = await admin.rpc('submit_rider_application', { p_user_id: userId, p_application: data })
  if (error) {
    const status = error.code === '42501' ? 403 : error.code === 'P0001' ? 409 : 500
    return NextResponse.json({ error: status === 500 ? 'Imeshindikana kutuma maombi.' : error.message }, { status })
  }
  return NextResponse.json({ success: true, message: 'Maombi yamepokelewa. Yanasubiri uthibitisho wa msimamizi.' })
})
