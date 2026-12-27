export const dynamic = 'force-dynamic'
import {NextRequest,NextResponse} from 'next/server'
import {z} from 'zod'
import {createServerClient} from '@/lib/supabase/server'
import {createAdminClient} from '@/lib/supabase/admin'
import {createCheckoutLink} from '@/lib/payments/aggregator'
import {getSiteUrl} from '@/lib/site'
import {randomUUID} from 'crypto'

export async function POST(req:NextRequest){
 const supabase=createServerClient();const {data:{user}}=await supabase.auth.getUser()
 if(!user)return NextResponse.json({error:'Please sign in'},{status:401})
 if(process.env.VERCEL_ENV==='preview')return NextResponse.json({error:'Payments are disabled in this preview.'},{status:503})
 const result=z.object({order_id:z.string().uuid()}).safeParse(await req.json().catch(()=>null))
 if(!result.success)return NextResponse.json({error:'Invalid order'},{status:400})
 const {data:order}=await supabase.from('orders').select('id,buyer_id,total_amount,payment_confirmed,status,payment_method,delivery_name,delivery_phone').eq('id',result.data.order_id).eq('buyer_id',user.id).maybeSingle()
 if(!order)return NextResponse.json({error:'Order not found'},{status:404})
 if(order.payment_confirmed||['cancelled','refunded','delivered'].includes(order.status)||order.payment_method==='cod')return NextResponse.json({error:'This order cannot be paid online'},{status:409})
 if(!user.email||!process.env.FLUTTERWAVE_SECRET_KEY||!process.env.FLUTTERWAVE_SECRET_HASH)return NextResponse.json({error:'Online payments are not available. Contact support or pay on delivery on your next order.'},{status:503})
 const admin=createAdminClient();const txRef=`zanshop-${order.id}-${randomUUID()}`
 // One active checkout per order: do not create another charge during a timeout or retry.
 const {data:attempt,error:attemptError}=await admin.from('hosted_payment_attempts').insert({order_id:order.id,tx_ref:txRef,amount:order.total_amount,state:'creating'}).select('id,tx_ref').single()
 if(attemptError||!attempt){
  const {data:existing}=await admin.from('hosted_payment_attempts').select('payment_link,state').eq('order_id',order.id).in('state',['creating','ready','paid']).maybeSingle()
  if(existing?.state==='ready'&&existing.payment_link)return NextResponse.json({payment_link:existing.payment_link})
  return NextResponse.json({error:'Payment is already being prepared or is unavailable. Check your order before retrying.'},{status:409})
 }
 const hosted=await createCheckoutLink({orderId:order.id,txRef,amount:order.total_amount,customerEmail:user.email,customerPhone:order.delivery_phone,customerName:order.delivery_name,redirectUrl:getSiteUrl(`/orders/${order.id}`)})
 if(!hosted.success||!hosted.paymentLink){await admin.from('hosted_payment_attempts').update({state:'failed'}).eq('id',attempt.id).eq('state','creating');return NextResponse.json({error:'Could not open payment provider. Your order is saved; try Pay now from the order.'},{status:502})}
 let link:URL;try{link=new URL(hosted.paymentLink);if(link.protocol!=='https:'||link.hostname!=='checkout.flutterwave.com')throw new Error('Invalid link')}catch{return NextResponse.json({error:'Invalid payment gateway response'},{status:502})}
 const {error:saveError}=await admin.from('hosted_payment_attempts').update({payment_link:link.href,state:'ready'}).eq('id',attempt.id).eq('state','creating').select('id').single()
 if(saveError)return NextResponse.json({error:'Unable to record payment. Contact support before retrying.'},{status:500})
 return NextResponse.json({payment_link:link.href})
}
