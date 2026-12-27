// @vitest-environment node
import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest'
import {NextRequest} from 'next/server'
import {POST} from './route'
const {signOut,create}=vi.hoisted(()=>({signOut:vi.fn(),create:vi.fn()}))
vi.mock('@supabase/ssr',()=>({createServerClient:create}))
describe('account switching logout',()=>{
  beforeEach(()=>{
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','https://fixture.supabase.co')
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY','fixture-key')
    signOut.mockReset()
    create.mockReturnValue({auth:{signOut}})
  })
  afterEach(()=>vi.unstubAllEnvs())
  it('clears only this project session chunks even when refresh token is revoked',async()=>{
    signOut.mockResolvedValue({error:{code:'refresh_token_not_found'}})
    const request=new NextRequest('https://shop.example/api/auth/signout',{method:'POST',headers:{origin:'https://shop.example',cookie:'sb-fixture-auth-token.0=expired; sb-fixture-auth-token.1=old; sb-other-auth-token=unrelated; lang=sw'}})
    const res=await POST(request)
    expect(res.status).toBe(200)
    expect(signOut).toHaveBeenCalledWith({scope:'local'})
    expect(res.cookies.get('sb-fixture-auth-token.0')?.maxAge).toBe(0)
    expect(res.cookies.get('sb-fixture-auth-token.1')?.maxAge).toBe(0)
    expect(res.cookies.get('sb-other-auth-token')).toBeUndefined()
    expect(res.cookies.get('lang')).toBeUndefined()
  })
  it('rejects a cross-origin logout',async()=>{
    const res=await POST(new NextRequest('https://shop.example/api/auth/signout',{method:'POST',headers:{origin:'https://elsewhere.example'}}))
    expect(res.status).toBe(403)
  })
})
