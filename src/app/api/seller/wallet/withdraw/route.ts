import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error:'Hujaingia (not authenticated)' }, {status:401})

  let body: {amount?:number; account_number?:string; method?:string; request_id?:string}
  try { body=await request.json() } catch { return NextResponse.json({error:'Invalid request'},{status:400}) }
  if (!body || typeof body !== 'object') return NextResponse.json({error:'Invalid request'},{status:400})
  const amount=body.amount
  const account=typeof body.account_number==='string'?body.account_number.trim().replace(/[\s-]/g,''):''
  const requestId=body.request_id
  if (typeof amount!=='number'||!Number.isSafeInteger(amount)||amount<=0||amount>2147483647||!/^\+?[0-9]{6,15}$/.test(account)||body.method!=='mpesa'||typeof requestId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestId)) {
    return NextResponse.json({error:'Weka kiasi, namba ya simu na njia halali'},{status:400})
  }
  // The session-bound RPC validates the seller, locks the balance and
  // inserts both ledger and withdrawal rows in one database transaction.
  const { data, error }=await supabase.rpc('request_seller_withdrawal',{p_amount:amount,p_account_number:account,p_method:'mpesa',p_request_id:requestId})
  if(error){
    if(error.code==='42501')return NextResponse.json({error:'Duka halijaidhinishwa'},{status:403})
    if(error.code==='22023')return NextResponse.json({error:error.message},{status:409})
    console.error('[seller/wallet/withdraw] RPC failed',error.code)
    return NextResponse.json({error:'Imeshindikana kuwasilisha ombi'},{status:500})
  }
  return NextResponse.json({success:true,withdrawalId:data})
}
