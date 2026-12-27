import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { middleware } from './middleware'

const { getUser, create } = vi.hoisted(() => ({ getUser: vi.fn(), create: vi.fn() }))
vi.mock('@supabase/ssr', () => ({ createServerClient: create }))


const request = (path: string, cookie?: string) => new NextRequest('https://zanshop.test' + path,
  cookie ? { headers: { cookie } } : undefined)

describe('startup and guest browsing', () => {
  beforeEach(() => {getUser.mockReset();getUser.mockResolvedValue({ data: { user: null } });create.mockReset();create.mockReturnValue({auth:{getUser}})})

  it('opens welcome for a fresh visitor, without caching the redirect', async () => {
    const response = await middleware(request('/'))
    expect(response.headers.get('location')).toBe('https://zanshop.test/welcome')
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(getUser).not.toHaveBeenCalled()
  })

  it('preserves an authenticated visitor’s marketplace home', async () => {
    getUser.mockResolvedValue({ data: { user: { id: 'signed-in' } } })
    expect((await middleware(request('/', 'sb-test-auth-token.0=session'))).headers.get('location')).toBeNull()
    expect(getUser).toHaveBeenCalledTimes(1)
  })

  it('allows explicit guest browsing and sets a session-only cookie', async () => {
    const response = await middleware(request('/?browse=1'))
    expect(response.headers.get('location')).toBeNull()
    expect(getUser).not.toHaveBeenCalled()
    const cookie = response.cookies.get('zanshop_guest')
    expect(cookie).toMatchObject({ value: '1', httpOnly: true, secure: true, sameSite: 'lax' })
    expect(cookie?.maxAge).toBeUndefined()
    expect((await middleware(request('/', 'zanshop_guest=1'))).headers.get('location')).toBeNull()
  })

  it.each(['/welcome', '/products/example', '/?category=fashion', '/?page=2', '/search?q=viatu', '/onboarding?mode=signin'])('preserves direct link %s', async path => {
    expect((await middleware(request(path))).headers.get('location')).toBeNull()
  })

  it('forwards the rotated session to the same server request and response',async()=>{
    create.mockImplementation((_url,_key,config)=>({auth:{getUser:async()=>{
      config.cookies.setAll([{name:'sb-test-auth-token.0',value:'fresh-token',options:{path:'/'}}],{})
      return {data:{user:{id:'user1'}}}
    }}}))
    const response=await middleware(request('/checkout','sb-test-auth-token.0=stale-token'))
    expect(response.headers.get('x-middleware-request-cookie')).toContain('fresh-token')
    expect(response.cookies.get('sb-test-auth-token.0')?.value).toBe('fresh-token')
  })
  it('preserves cookie cleanup on redirect for an expired session', async()=>{
    create.mockImplementation((_url,_key,config)=>({auth:{getUser:async()=>{
      config.cookies.setAll([{name:'sb-test-auth-token.0',value:'',options:{path:'/',maxAge:0}}],{})
      return {data:{user:null}}
    }}}))
    const response=await middleware(request('/checkout','sb-test-auth-token.0=expired'))
    expect(response.cookies.get('sb-test-auth-token.0')?.maxAge).toBe(0)
    expect(new URL(response.headers.get('location')!).pathname).toBe('/onboarding')
  })

  it('does not let a guest cookie bypass checkout protection', async () => {
    const result = await middleware(request('/checkout?seller=123', 'zanshop_guest=1'))
    const location = new URL(result.headers.get('location')!)
    expect(location.pathname).toBe('/onboarding')
    expect(location.searchParams.get('mode')).toBe('signin')
    expect(location.searchParams.get('redirect')).toBe('/checkout?seller=123')
    expect(getUser).toHaveBeenCalledTimes(1)
  })
})
