export const dynamic='force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

const PUBLIC_FIELDS='id,store_name,store_slug,description,logo_url,banner_url,whatsapp_number,status,average_rating,review_count,total_sales,is_featured,national_id_verified,business_license_verified,location_area,location_label,created_at'
const OWNER_FIELDS=['store_name','description','logo_url','banner_url','whatsapp_number','location_area','latitude','longitude','location_label','operating_hours','delivery_zones']
const ADMIN_FIELDS=['status','commission_rate','is_featured']
export async function GET(_req: NextRequest,{params}:{params:{id:string}}) {
  const supabase=createServerClient()
  const {data,error}=await supabase.from('sellers').select(PUBLIC_FIELDS).eq('store_slug',params.id).eq('status','approved').single()
  if(error||!data)return NextResponse.json({error:'Store not found'},{status:404})
  return NextResponse.json({data,error:null})
}
export async function PATCH(req:NextRequest,{params}:{params:{id:string}}) {
  const supabase=createServerClient()
  const {data:{user}}=await supabase.auth.getUser()
  if(!user)return NextResponse.json({error:'Unauthorized'},{status:401})
  const {data:profile}=await supabase.from('profiles').select('role').eq('id',user.id).single()
  const {data:seller}=await supabase.from('sellers').select('user_id,status').eq('id',params.id).single()
  const admin=profile?.role==='admin'
  if(!seller||(!admin&&seller.user_id!==user.id))return NextResponse.json({error:'Forbidden'},{status:403})
  let body:Record<string,unknown>
  try {body=await req.json()}catch{return NextResponse.json({error:'Invalid request'},{status:400})}
  if(!body||typeof body!=='object')return NextResponse.json({error:'Invalid request'},{status:400})
  const allowed=admin?[...OWNER_FIELDS,...ADMIN_FIELDS]:OWNER_FIELDS
  if(Object.keys(body).some(key=>!allowed.includes(key)))return NextResponse.json({error:'Contains protected or unknown fields'},{status:403})
  if(!Object.keys(body).length)return NextResponse.json({error:'No changes supplied'},{status:400})
  if(body.store_name!==undefined&&(typeof body.store_name!=='string'||body.store_name.trim().length<2||body.store_name.trim().length>120))return NextResponse.json({error:'Invalid store name'},{status:400})
  if(body.status!==undefined&&!['pending','approved','suspended'].includes(String(body.status)))return NextResponse.json({error:'Invalid status'},{status:400})
  if(body.commission_rate!==undefined&&(typeof body.commission_rate!=='number'||!Number.isFinite(body.commission_rate)||body.commission_rate<0||body.commission_rate>=100))return NextResponse.json({error:'Invalid commission rate'},{status:400})
  if(typeof body.store_name==='string')body.store_name=body.store_name.trim()
  const {data,error}=await supabase.from('sellers').update({...body,updated_at:new Date().toISOString()}).eq('id',params.id).select(PUBLIC_FIELDS).single()
  if(error)return NextResponse.json({error:'Could not update store'},{status:400})
  // Queue a message only on actual moderation changes; the state itself is
  // already persisted and visible in the seller portal.
  if(admin&&body.status!==seller.status&&(body.status==='approved'||body.status==='suspended')){
    const approved=body.status==='approved'
    await supabase.from('notifications').insert({user_id:seller.user_id,type:approved?'seller_approved':'seller_suspended',title_en:approved?'Store approved':'Store suspended',title_sw:approved?'Duka limeidhinishwa':'Duka limesimamishwa',body_en:approved?'Your store can now sell.':'Check your seller dashboard.',body_sw:approved?'Duka lako linaweza kuuza.':'Angalia dashibodi ya duka lako.',link:'/seller/dashboard'})
  }
  return NextResponse.json({data,error:null})
}
