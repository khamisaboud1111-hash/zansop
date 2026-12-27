// @vitest-environment node
import { describe,it,expect,vi,afterEach } from 'vitest'
import { NextRequest } from 'next/server'
import {POST} from './route'

afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs()})
describe('real Supabase SSR sign-in cookie integration',()=>{
  it('persists the real @supabase/ssr session cookie with a synthetic provider and role API',async()=>{
    const url='https://fixture.supabase.co'
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL',url)
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY','fixture-key')
    const id='00000000-0000-0000-0000-000000000001'
    const now=Math.floor(Date.now()/1000)
    const jwt=[{alg:'HS256',typ:'JWT'},{sub:id,role:'authenticated',exp:now+3600,iat:now},'fixture'].map(value=>Buffer.from(typeof value==='string'?value:JSON.stringify(value)).toString('base64url')).join('.')
    const authUser={id,aud:'authenticated',role:'authenticated',email:'fixture@example.invalid',app_metadata:{provider:'email'},user_metadata:{},created_at:new Date().toISOString()}
    const fetchMock=vi.fn(async(input:string|URL|Request)=>{
      const uri=String(input instanceof Request?input.url:input)
      if(uri.includes('/auth/v1/token'))return Response.json({access_token:jwt,refresh_token:'fixture-refresh-token',token_type:'bearer',expires_in:3600,expires_at:now+3600,user:authUser})
      if(uri.includes('/rest/v1/profiles'))return Response.json({role:'buyer'})
      return Response.json({message:'Unexpected request'},{status:500})
    })
    vi.stubGlobal('fetch',fetchMock)
    const response=await POST(new NextRequest('https://shop.example/api/auth/signin',{
      method:'POST',headers:{origin:'https://shop.example','content-type':'application/json',cookie:'sb-fixture-auth-token.0=revoked-old-chunk; sb-fixture-auth-token.1=old-second-chunk; lang=sw'},body:JSON.stringify({email:'fixture@example.invalid',password:'synthetic-password',redirect:'/checkout'})
    }))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({destination:'/checkout'})
    expect(response.headers.get('set-cookie')).toContain('sb-fixture-auth-token=')
    expect(response.cookies.get('sb-fixture-auth-token.0')?.maxAge).toBe(0)
    expect(response.cookies.get('sb-fixture-auth-token.1')?.maxAge).toBe(0)
    expect(fetchMock.mock.calls.filter(([input])=>String(input).includes('/auth/v1/token'))).toHaveLength(1)
    expect(fetchMock.mock.calls.some(([input])=>String(input).includes('grant_type=refresh_token'))).toBe(false)
    expect(response.headers.get('cache-control')).toContain('no-store')
    const profileRequest=fetchMock.mock.calls.find(([input])=>String(input).includes('/rest/v1/profiles'))
    expect(profileRequest).toBeTruthy()
  })
})
