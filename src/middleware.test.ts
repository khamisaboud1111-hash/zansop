import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { middleware } from './middleware'

const { getUser } = vi.hoisted(() => ({ getUser: vi.fn() }))
vi.mock('@supabase/ssr', () => ({ createServerClient: () => ({ auth: { getUser } }) }))

const request = (path: string, cookie?: string) => new NextRequest('https://zanshop.test' + path,
  cookie ? { headers: { cookie } } : undefined)

describe('startup and guest browsing', () => {
  beforeEach(() => getUser.mockResolvedValue({ data: { user: null } }))

  it('opens welcome for a fresh visitor, without caching the redirect', async () => {
    const response = await middleware(request('/'))
    expect(response.headers.get('location')).toBe('https://zanshop.test/welcome')
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  })

  it('preserves an authenticated visitor’s marketplace home', async () => {
    getUser.mockResolvedValue({ data: { user: { id: 'signed-in' } } })
    expect((await middleware(request('/'))).headers.get('location')).toBeNull()
  })

  it('allows explicit guest browsing and sets a session-only cookie', async () => {
    const response = await middleware(request('/?browse=1'))
    expect(response.headers.get('location')).toBe('https://zanshop.test/')
    const cookie = response.cookies.get('zanshop_guest')
    expect(cookie).toMatchObject({ value: '1', httpOnly: true, secure: true, sameSite: 'lax' })
    expect(cookie?.maxAge).toBeUndefined()
    expect((await middleware(request('/', 'zanshop_guest=1'))).headers.get('location')).toBeNull()
  })

  it.each(['/welcome', '/products/example', '/?category=fashion', '/?page=2', '/search?q=viatu', '/onboarding?mode=signin'])('preserves direct link %s', async path => {
    expect((await middleware(request(path))).headers.get('location')).toBeNull()
  })

  it('does not let a guest cookie bypass checkout protection', async () => {
    const result = await middleware(request('/checkout?seller=123', 'zanshop_guest=1'))
    const location = new URL(result.headers.get('location')!)
    expect(location.pathname).toBe('/login')
    expect(location.searchParams.get('redirect')).toBe('/checkout?seller=123')
  })
})
