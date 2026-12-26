import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Hujaingia (not authenticated)' }, { status: 401 })
  let amount: unknown, requestId: unknown
  try { const body = await request.json(); amount = body.amount; requestId = body.request_id } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
  if (typeof amount !== 'number' || !Number.isSafeInteger(amount) || amount < 1000 || amount > 2147483647) {
    return NextResponse.json({ error: 'Kiasi kidogo ni TZS 1,000' }, { status: 400 })
  }
  if (typeof requestId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestId)) return NextResponse.json({error:'Invalid withdrawal reference'}, {status:400})
  // The RPC uses the saved payout method, and writes the debit and request atomically.
  const { data, error } = await supabase.rpc('request_rider_withdrawal', { p_amount: amount, p_request_id: requestId })
  if (error) {
    const status = error.code === '42501' ? 403 : error.code === 'P0001' ? 409 : 500
    return NextResponse.json({ error: status === 500 ? 'Imeshindikana kuwasilisha ombi' : error.message }, { status })
  }
  return NextResponse.json(data)
}
