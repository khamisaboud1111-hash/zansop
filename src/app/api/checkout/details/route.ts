import {onlinePaymentReady} from '@/lib/checkout/availability'
export const dynamic='force-dynamic'
import {NextRequest,NextResponse} from 'next/server'
import {createServerClient} from '@/lib/supabase/server'
import {deliveryDetailsSchema} from '@/lib/checkout/schema'
export async function GET(){
 const db=createServerClient();const {data:{user}}=await db.auth.getUser();if(!user)return NextResponse.json({error:'Please sign in'},{status:401})
 const [profile,saved,zones]=await Promise.all([db.from('profiles').select('full_name,phone,delivery_address,delivery_zone').eq('id',user.id).maybeSingle(),db.from('customer_delivery_details').select('delivery_name,delivery_phone,delivery_zone,delivery_address,notes').eq('buyer_id',user.id).maybeSingle(),db.from('delivery_zones').select('zone,name_sw,name_en,fee,estimated_days').order('fee')])
 if(profile.error||saved.error||zones.error)return NextResponse.json({error:'Could not load delivery details. Please try again.'},{status:503})
 const p=profile.data
 return NextResponse.json({online_payment:onlinePaymentReady()&&Boolean(user.email),details:saved.data??{delivery_name:p?.full_name??'',delivery_phone:p?.phone??'',delivery_address:p?.delivery_address??'',delivery_zone:p?.delivery_zone??'',notes:''},is_saved:Boolean(saved.data),zones:zones.data??[]},{headers:{'Cache-Control':'private, no-store'}})
}
export async function PUT(req:NextRequest){
 if(process.env.VERCEL_ENV==='preview')return NextResponse.json({error:'Saving is disabled in this preview.'},{status:503})
 const db=createServerClient();const {data:{user}}=await db.auth.getUser();if(!user)return NextResponse.json({error:'Please sign in'},{status:401})
 const parsed=deliveryDetailsSchema.safeParse(await req.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:'Invalid delivery details'},{status:400})
 const {error}=await db.from('customer_delivery_details').upsert({...parsed.data,buyer_id:user.id,updated_at:new Date().toISOString()},{onConflict:'buyer_id'})
 if(error)return NextResponse.json({error:'Unable to save delivery details'},{status:500})
 return NextResponse.json({success:true})
}
