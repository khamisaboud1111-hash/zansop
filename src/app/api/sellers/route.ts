export const dynamic='force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { slugify } from '@/utils'

const PUBLIC_SELLER_FIELDS='id,store_name,store_slug,description,logo_url,banner_url,whatsapp_number,status,average_rating,review_count,total_sales,is_featured,national_id_verified,business_license_verified,location_area,location_label,created_at'

export async function GET(req: NextRequest) {
  const supabase=createServerClient()
  const featured=req.nextUrl.searchParams.get('featured')
  let query=supabase.from('sellers').select(PUBLIC_SELLER_FIELDS).eq('status','approved')
  if(featured==='true')query=query.eq('is_featured',true)
  const {data,error}=await query.order('average_rating',{ascending:false})
  if(error)return NextResponse.json({error:'Could not load stores'},{status:500})
  return NextResponse.json({data,error:null})
}

export async function POST(req:NextRequest) {
  const supabase=createServerClient()
  const {data:{user}}=await supabase.auth.getUser()
  if(!user)return NextResponse.json({error:'Unauthorized'},{status:401})
  let body:Record<string,unknown>
  try {body=await req.json()}catch{return NextResponse.json({error:'Invalid request'},{status:400})}
  if(!body||typeof body!=='object')return NextResponse.json({error:'Invalid request'},{status:400})
  const name=typeof body.store_name==='string'?body.store_name.trim():''
  const handle=typeof body.handle==='string'?body.handle.trim().toLowerCase().replace(/^@/,''):''
  if(handle&&!/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(handle))return NextResponse.json({error:'Use 3–30 letters, numbers or hyphens for your username.'},{status:400})
  const phone=typeof body.whatsapp_number==='string'?body.whatsapp_number.trim():''
  if(name.length<2||name.length>120||phone.length>40)return NextResponse.json({error:'Invalid store name or contact'},{status:400})
  const {data:existing,error:existingError}=await supabase.from('sellers').select('id').eq('user_id',user.id).maybeSingle()
  if(existingError)return NextResponse.json({error:'Could not check existing store'},{status:500})
  if(existing)return NextResponse.json({error:'You already have a seller account'},{status:409})
  const {data:profile,error:profileError}=await supabase.from('profiles').select('role').eq('id',user.id).single()
  if(profileError||!profile)return NextResponse.json({error:'Your profile is unavailable'},{status:409})
  if(!['seller','admin'].includes(profile.role)){
    // The explicit store creation action establishes the role without
    // ever accepting a privileged role or silently downgrading an admin.
    const {error}=await supabase.from('profiles').update({role:'seller'}).eq('id',user.id).select('id').single()
    if(error)return NextResponse.json({error:'Could not activate seller account'},{status:409})
  }
  const slug=handle||((slugify(name)||'duka')+'-'+Date.now().toString(36))
  const description=typeof body.description==='string'?body.description.trim().slice(0,1000):null
  const {data,error}=await supabase.from('sellers').insert({user_id:user.id,store_name:name,store_slug:slug,status:'pending',whatsapp_number:phone,description}).select('id,store_name,store_slug,status').single()
  if(error)return NextResponse.json({error:error.code==='23505'?'This store name or username is already taken.':'Could not create store'},{status:error.code==='23505'?409:400})
  return NextResponse.json({data,error:null},{status:201})
}
