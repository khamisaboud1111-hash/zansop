import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { isSignupRole, safeReturnPath } from '@/lib/auth/navigation'

const ADMIN_ROUTES = ['/admin']
const SELLER_ROUTES = ['/seller']
const RIDER_ROUTES = ['/rider']
const PROTECTED_ROUTES = ['/orders', '/wishlist', '/notifications', '/checkout', '/messages', '/settings']
const AUTH_ROUTES = ['/login', '/register', '/forgot-password']
const PUBLIC_PREFIXES = ['/cart', '/category', '/about', '/contact', '/help', '/privacy', '/terms', '/products', '/sellers', '/search', '/categories', '/policies', '/onboarding', '/welcome', '/_next', '/api', '/favicon.ico', '/login', '/register', '/forgot-password', '/update-password']

// Rate limiting is intentionally NOT enforced here on the Edge Runtime.
// An in-memory Map would be per-instance and ineffective across serverless
// invocations. Edge rate limiting should be handled by Vercel Firewall or an
// Upstash Redis-backed solution instead.

export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req })

  const pathname = req.nextUrl.pathname

  // /login and /register only exist to forward to the onboarding screen.
  //
  // Doing that with a server-side redirect() inside the page marks the
  // Suspense boundary as errored - the HTML comes back with a <!--$!-->
  // marker and a NEXT_REDIRECT template - and React cannot hydrate an
  // errored boundary. Every visit to /login or /register threw a hydration
  // error and React threw the server HTML away, so the whole page was
  // re-rendered on the client. Redirecting here, before anything is
  // rendered, keeps it a plain HTTP redirect with no hydration involved.
  const AUTH_REDIRECTS: Record<string, string> = {
    '/login': 'signin',
    '/register': 'signup',
  }

  const authTarget = AUTH_REDIRECTS[pathname]
  if (authTarget) {
    const url = req.nextUrl.clone()
    url.pathname = '/onboarding'
    url.search = ''
    url.searchParams.set('mode', authTarget)
    const redirect = safeReturnPath(req.nextUrl.searchParams.get('redirect'))
    if (redirect) {
      url.searchParams.set('redirect', redirect)
    }
    const type = req.nextUrl.searchParams.get('type')
    if (isSignupRole(type)) url.searchParams.set('type', type)
    const error = req.nextUrl.searchParams.get('error')
    if (error === 'missing_code' || error === 'auth_exchange_failed') url.searchParams.set('error',error)
    return NextResponse.redirect(url)
  }

  // Allow all public routes
  if (PUBLIC_PREFIXES.some(p => pathname === p || pathname.startsWith(`${p}/`))) {
    return res
  }

  // Allow auth routes
  if (AUTH_ROUTES.some(p => pathname === p || pathname.startsWith(`${p}/`))) {
    return res
  }

  // Skip static assets
  if (pathname.startsWith('/_next') || pathname.startsWith('/favicon') || pathname.includes('.')) {
    return res
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return req.cookies.get(name)?.value
        },
        set(name: string, value: string, options: Record<string, unknown>) {
          res.cookies.set(name, value, options)
        },
        remove(name: string, options: Record<string, unknown>) {
          res.cookies.set(name, '', { ...options, maxAge: 0 })
        },
      },
    }
  )

const { data: { user } } = await supabase.auth.getUser()

  // First launch opens the branded welcome, while signed-in users and
  // explicit guest shoppers keep the marketplace and its filters accessible.
  if (pathname === '/') {
    const url = req.nextUrl.clone()
    const explicitBrowse = url.searchParams.get('browse') === '1'
    const hasFeedFilter = ['area', 'category', 'page'].some(key => url.searchParams.has(key))
    if (explicitBrowse) {
      url.searchParams.delete('browse')
      const next = NextResponse.redirect(url)
      res.cookies.getAll().forEach(cookie => next.cookies.set(cookie))
      next.cookies.set('zanshop_guest', '1', {
        path: '/', httpOnly: true, sameSite: 'lax', secure: req.nextUrl.protocol === 'https:',
      })
      next.headers.set('Cache-Control', 'private, no-store')
      return next
    }
    if (!user && req.cookies.get('zanshop_guest')?.value !== '1' && !hasFeedFilter) {
      url.pathname = '/welcome'
      url.search = ''
      const next = NextResponse.redirect(url)
      res.cookies.getAll().forEach(cookie => next.cookies.set(cookie))
      next.headers.set('Cache-Control', 'private, no-store')
      return next
    }
  }

  // Protect routes that require authentication
  const needsAuth = 
    PROTECTED_ROUTES.some(r => pathname === r || pathname.startsWith(`${r}/`)) ||
    SELLER_ROUTES.some(r => pathname === r || pathname.startsWith(`${r}/`)) ||
    RIDER_ROUTES.some(r => pathname === r || pathname.startsWith(`${r}/`)) ||
    ADMIN_ROUTES.some(r => pathname === r || pathname.startsWith(`${r}/`))

  if (!user && needsAuth) {
    const redirectUrl = new URL('/login', req.url)
    redirectUrl.searchParams.set('redirect', pathname + req.nextUrl.search)
    return NextResponse.redirect(redirectUrl)
  }

  // Admin check - use role from database
  if (pathname.startsWith('/admin') && user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'admin') {
      return NextResponse.redirect(new URL('/', req.url))
    }
  }

  return res
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)'],
}

