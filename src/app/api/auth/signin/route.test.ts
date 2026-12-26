// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { NextRequest } from 'next/server'
import { POST } from './route'
const mock=vi.hoisted(()=>({signIn:vi.fn(),profile:vi.fn(),signOut:vi.fn(),create:vi.fn()}))
vi.mock('@supabase/ssr',()=>({createServerClient:mock.create}))
const base='https://shop.example'
function request(input: unknown, origin=base, contentType='application/json') {
  return new NextRequest(base+'/api/auth/signin',{method:'POST',headers:{origin,'Content-Type':contentType,'sec-fetch-site':'same-origin'},body:JSON.stringify(input)})
}
const credentials={email:'BUYER@EXAMPLE.INVALID',password:'fixture password'}
describe('server password sign-in',()=>{
  beforeEach(()=>{
    vi.resetAllMocks()
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','https://supabase.example.invalid')
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY','fixture-key')
    mock.signIn.mockResolvedValue({data:{user:{id:'u1'},session:{}},error:null})
    mock.profile.mockResolvedValue({data:{role:'buyer'},error:null})
    mock.signOut.mockResolvedValue({error:null})
    mock.create.mockImplementation((_url,_key,{cookies})=>({
      auth:{
        signInWithPassword:async(value:unknown)=>{
          const response=await mock.signIn(value)
          if(!response.error)cookies.setAll([{name:'sb-fixture-auth-token',value:'synthetic-session',options:{path:'/',sameSite:'lax',secure:true}}],{'Cache-Control':'private, no-store'})
          return response
        },
        signOut:async(value:unknown)=>{
          const reply=await mock.signOut(value)
          if(!reply.error)cookies.setAll([{name:'sb-fixture-auth-token',value:'',options:{path:'/',maxAge:0}}],{})
          return reply
        },
      },
      from:()=>({select:()=>({eq:()=>({single:mock.profile})})}),
    }))
  })
  afterEach(()=>vi.unstubAllEnvs())
  it('returns a safe destination and attaches a noncacheable auth cookie',async()=>{
    const response=await POST(request({...credentials,redirect:'/checkout?seller=s1'}))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({destination:'/checkout?seller=s1'})
    expect(response.headers.get('set-cookie')).toContain('sb-fixture-auth-token=synthetic-session')
    expect(response.headers.get('cache-control')).toContain('no-store')
    expect(mock.signIn).toHaveBeenCalledWith({email:'buyer@example.invalid',password:'fixture password'})
  })
  it('rejects cross-origin submission before calling provider',async()=>{
    expect((await POST(request(credentials,'https://evil.example'))).status).toBe(403)
    expect(mock.create).not.toHaveBeenCalled()
  })
  it('rejects native/unsupported content type and missing fields without auth call',async()=>{
    expect((await POST(request(credentials,base,'application/x-www-form-urlencoded'))).status).toBe(415)
    expect((await POST(request({email:'email@example.invalid'}))).status).toBe(400)
    expect(mock.create).not.toHaveBeenCalled()
  })
  it('does not send a buyer into the admin workspace or outside the app',async()=>{
    for(const redirect of ['/admin/dashboard','//evil.example','https://evil.example']){
      const response=await POST(request({...credentials,redirect}))
      expect((await response.json()).destination).toBe('/')
    }
  })
  it('routes the administrator using the database profile role',async()=>{
    mock.profile.mockResolvedValue({data:{role:'admin'},error:null})
    expect(await (await POST(request(credentials))).json()).toEqual({destination:'/admin/dashboard'})
  })
  it('returns generic invalid credentials without echoing provider message',async()=>{
    mock.signIn.mockResolvedValue({data:{user:null},error:{status:400,code:'invalid_credentials',message:'sensitive provider metadata'}})
    const response=await POST(request(credentials))
    expect(response.status).toBe(401)
    expect(await response.json()).toEqual({code:'invalid_credentials'})
    expect(response.headers.get('set-cookie')).toBeNull()
  })
  it('distinguishes unconfirmed email and rate limiting',async()=>{
    mock.signIn.mockResolvedValueOnce({data:{user:null},error:{code:'email_not_confirmed',status:400,message:'Email not confirmed'}})
      .mockResolvedValueOnce({data:{user:null},error:{code:'over_request_rate_limit',status:429,message:'Too many requests'}})
    expect(await (await POST(request(credentials))).json()).toEqual({code:'email_not_confirmed'})
    expect(await (await POST(request(credentials))).json()).toEqual({code:'rate_limited'})
  })
  it('does not issue new auth cookies when account lookup fails',async()=>{
    mock.profile.mockResolvedValue({data:null,error:{code:'PGRST116'}})
    mock.signOut.mockResolvedValue({error:{message:'failed'}})
    const response=await POST(request(credentials))
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({code:'account_unavailable'})
    expect(mock.signOut).toHaveBeenCalledWith({scope:'local'})
    expect(response.headers.get('set-cookie')).toBeNull()
  })
})
