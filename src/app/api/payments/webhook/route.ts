import {NextRequest,NextResponse} from 'next/server'
import {verifyTransaction,isValidWebhookSignature} from '@/lib/payments/aggregator'
import {createAdminClient} from '@/lib/supabase/admin'
export async function POST(req:NextRequest){
 if(!isValidWebhookSignature(req.headers.get('verif-hash')))return NextResponse.json({error:'Invalid signature'},{status:401})
 const payload=await req.json().catch(()=>null);const rawId=payload?.data?.id
 if((typeof rawId!=='number'&&typeof rawId!=='string')||!/^\d{1,20}$/.test(String(rawId)))return NextResponse.json({error:'Invalid transaction'},{status:400})
 const verified=await verifyTransaction(rawId)
 if(!verified.verified)return NextResponse.json({error:'Payment verification failed'},{status:502})
 if(verified.status!=='successful'&&verified.status!=='completed')return NextResponse.json({success:true,confirmed:false})
 if(!verified.txRef||verified.currency!=='TZS'||!Number.isSafeInteger(verified.amount)||Number(verified.amount)<=0)return NextResponse.json({error:'Invalid verified transaction'},{status:422})
 const admin=createAdminClient();const {data,error}=await admin.rpc('confirm_hosted_payment',{p_tx_ref:verified.txRef,p_transaction_id:String(rawId),p_amount:verified.amount,p_currency:verified.currency})
 if(error)return NextResponse.json({error:'Unable to record payment'},{status:500})
 if(!data?.success)return NextResponse.json({error:'Payment did not match an expected order'},{status:422})
 return NextResponse.json(data)
}
