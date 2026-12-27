export const dynamic='force-dynamic'
import {NextRequest,NextResponse} from 'next/server'
import {createServerClient} from '@/lib/supabase/server'
import {supportsDelivery,type DeliveryListing} from '@/lib/checkout/availability'
import {quoteRequestSchema} from '@/lib/checkout/schema'
export async function POST(req:NextRequest){
 const db=createServerClient();const{data:{user}}=await db.auth.getUser();if(!user)return NextResponse.json({error:'Please sign in'},{status:401})
 const parsed=quoteRequestSchema.safeParse(await req.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:'Invalid cart or delivery zone'},{status:400});const {items,delivery_zone}=parsed.data
 const [products,zone]=await Promise.all([db.from('products').select('id,name,price,stock_quantity,status,seller_id,delivery_available,seller:sellers(status,latitude,longitude,delivery_zones)').in('id',items.map(i=>i.product_id)),db.from('delivery_zones').select('fee,estimated_days').eq('zone',delivery_zone).maybeSingle()])
 if(products.error||zone.error)return NextResponse.json({error:'Unable to calculate your order. Please retry.'},{status:503})
 if(!zone.data)return NextResponse.json({error:'Delivery is not available in that zone.'},{status:422})
 const lines=[];let subtotal=0
 for(const item of items){const p=products.data?.find(p=>p.id===item.product_id);if(!p||p.status!=='active'||(p.seller as unknown as {status:string}|null)?.status!=='approved'||p.stock_quantity<item.quantity||!Number.isSafeInteger(p.price)||p.price<=0)return NextResponse.json({error:`${p?.name??'A product'} is unavailable in the selected quantity. Please update your cart.`},{status:409});if(!supportsDelivery(p as unknown as DeliveryListing,delivery_zone))return NextResponse.json({error:'This item cannot be delivered to this area. Change your address or update your bag.',code:'NO_DELIVERY'},{status:409});subtotal+=p.price*item.quantity;lines.push({product_id:p.id,name:p.name,price:p.price,quantity:item.quantity,stock_quantity:p.stock_quantity})}
 if(new Set(products.data?.map(p=>p.seller_id)).size>1)return NextResponse.json({error:"Checkout one store at a time."},{status:422})
 const total=subtotal+zone.data.fee;if(!Number.isSafeInteger(total)||total<=0||total>2147483647)return NextResponse.json({error:'Order total is invalid'},{status:422})
 return NextResponse.json({subtotal,delivery_fee:zone.data.fee,total,estimated_days:zone.data.estimated_days,items:lines},{headers:{'Cache-Control':'private, no-store'}})
}
