import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { sessionCookiePrefix, isSessionCookie } from '@/lib/auth/session-cookies'

export const dynamic='force-dynamic'
export async function POST(req:NextRequest) {
  const origin=req.headers.get('origin'),site=req.headers.get('sec-fetch-site')
  if ((origin&&origin!==req.nextUrl.origin)||(site&&site!=='same-origin'&&site!=='none'))
    return NextResponse.json({error:'Invalid origin'},{status:403,headers:{'Cache-Control':'no-store'}})
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if(!url||!key)return NextResponse.json({error:'Service unavailable'},{status:503,headers:{'Cache-Control':'no-store'}})
  const prefix=sessionCookiePrefix(url)
  const values=new Map(req.cookies.getAll().map(c=>[c.name,c.value]))
  const changes=new Map<string,{name:string;value:string;options:CookieOptions}>()
  const old=Array.from(values.keys()).filter(name=>isSessionCookie(name,prefix))
  const response=NextResponse.json({signedOut:true},{headers:{'Cache-Control':'private, no-store'}})
  if(old.length){
    try{
      const db=createServerClient(url,key,{cookies:{
        getAll:()=>Array.from(values,([name,value])=>({name,value})),
        setAll:(cookies)=>cookies.forEach(c=>{
          changes.set(c.name,c)
          if(c.options.maxAge===0)values.delete(c.name)
          else values.set(c.name,c.value)
        })
      }})
      // Revoke the current session where possible; an already-expired
      // refresh token must not prevent local logout/account switching.
      await db.auth.signOut({scope:'local'})
    }catch{ /* Local cookie removal still required. */ }
  }
  const names=new Set([...old,...changes.keys()].filter(name=>isSessionCookie(name,prefix)))
  for(const name of names)response.cookies.set(name,'',{path:'/',maxAge:0,sameSite:'lax',secure:req.nextUrl.protocol==='https:'})
  return response
}
