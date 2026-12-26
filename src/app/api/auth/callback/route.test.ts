// @vitest-environment node
import {describe,it,expect,vi,beforeEach} from 'vitest'
import {NextRequest} from 'next/server'
import {GET} from './route'
const mocks=vi.hoisted(()=>({exchange:vi.fn(),profile:vi.fn(),signOut:vi.fn()}))
vi.mock('@/lib/supabase/server',()=>({createServerClient:()=>({
  auth:{exchangeCodeForSession:mocks.exchange,signOut:mocks.signOut},from:()=>({select:()=>({eq:()=>({single:mocks.profile})})})
})}))
const request=(query:string)=>new NextRequest('https://shop.example/api/auth/callback?'+query)
describe('email auth callback',()=>{
  beforeEach(()=>{
    vi.resetAllMocks()
    mocks.exchange.mockResolvedValue({data:{user:{id:'u1'}},error:null})
    mocks.profile.mockResolvedValue({data:{role:'buyer'},error:null})
  })
  it('returns confirmed buyer to the exact original checkout query',async()=>{
    const response=await GET(request('code=ok&signup=1&next=%2Fcheckout%3F%73eller%3Du1'))
    expect(response.headers.get('location')).toBe('https://shop.example/checkout?seller=u1')
  })
  it('returns confirmed sellers and riders to setup rather than the registration form',async()=>{
    mocks.profile.mockResolvedValueOnce({data:{role:'seller'},error:null}).mockResolvedValueOnce({data:{role:'rider'},error:null})
    expect((await GET(request('code=ok&signup=1'))).headers.get('location')).toBe('https://shop.example/seller/settings?onboarding=true')
    expect((await GET(request('code=ok&signup=1'))).headers.get('location')).toBe('https://shop.example/rider/apply')
  })
  it('keeps reset session and nested checkout redirect',async()=>{
    const next='/update-password?redirect=%2Fcheckout%3Fseller%3Du1'
    expect((await GET(request('code=ok&next='+encodeURIComponent(next)))).headers.get('location')).toBe('https://shop.example'+next)
    expect(mocks.profile).not.toHaveBeenCalled()
  })
  it('rejects external redirect and surfaces callback error on onboarding',async()=>{
    expect((await GET(request('next=%2F%2Fbad.example'))).headers.get('location')).toBe('https://shop.example/onboarding?mode=signin&error=missing_code')
    expect(mocks.exchange).not.toHaveBeenCalled()
  })
})
