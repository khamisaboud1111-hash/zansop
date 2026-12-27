import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { isSignupRole, safeReturnPath } from '@/lib/auth/navigation'

const ADMIN_ROUTES = ['/admin']
const SELLER_ROUTES = ['/seller']
const RIDER_ROUTES = ['/rider']
const PROTECTED_ROUTES = ['/orders', '/wishlist', '/notifications', '/checkout', '/messages', '/settings']
const AUTH_ROUTES = ['/login', '/register', '/forgot-password']
const PUBLIC_PREFIXES = ['/map', '/cart', '/category', '/about', '/contact', '/help', '/privacy', '/terms', '/products', '/sellers', '/search', '/categories', '/policies', '/onboarding', '/welcome', '/_next', '/api', '/favicon.ico', '/login', '/register', '/forgot-password', '/update-password']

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

  // Public startup and guest browsing don't need a network auth check when
  // no Supabase session cookie exists. A cookie is a hint, never authorization.
  // Protected routes still verify with getUser() and the database.
  const hasSessionCookie = req.cookies.getAll().some(({ name, value }) =>
    /^sb-.+-auth-token(?:\.\d+)?$/.test(name) && Boolean(value),
  )
  if (pathname === '/') {
    const url = req.nextUrl.clone()
    const explicitBrowse = url.searchParams.get('browse') === '1'
    const hasFeedFilter = ['area', 'category', 'page'].some(key => url.searchParams.has(key))
    const guest = req.cookies.get('zanshop_guest')?.value === '1'
    if (explicitBrowse) {
      // Render the catalogue in this request instead of redirecting through an
      // extra document navigation. This sets only the non-auth guest preference.
      res.cookies.set('zanshop_guest', '1', { path:'/', httpOnly:true, sameSite:'lax', secure:req.nextUrl.protocol==='https:' })
      res.headers.set('Cache-Control','private, no-store')
      return res
    }
    if (!hasSessionCookie) {
      if (guest || hasFeedFilter) return res
      url.pathname = '/welcome'
      url.search = ''
      const next = NextResponse.redirect(url)
      next.headers.set('Cache-Control', 'private, no-store')
      return next
    }
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          // Keep the request forwarded to Server Components and the browser
          // response synchronized. Otherwise a rotated refresh token can be
          // consumed twice, producing refresh_token_not_found.
          const previous = res.cookies.getAll()
          cookiesToSet.forEach(({name,value,options}) => {
            if (options.maxAge===0) req.cookies.delete(name)
            else req.cookies.set(name,value)
          })
          res = NextResponse.next({request:req})
          previous.forEach(cookie=>res.cookies.set(cookie))
          cookiesToSet.forEach(({name,value,options})=>res.cookies.set(name,value,options))
          Object.entries(headers??{}).forEach(([key,value])=>res.headers.set(key,value))
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  function redirectWithSession(url: URL) {
    const next=NextResponse.redirect(url)
    res.cookies.getAll().forEach(cookie=>next.cookies.set(cookie))
    next.headers.set('Cache-Control','private, no-store')
    return next
  }

  // First launch opens the branded welcome, while signed-in users and
  // explicit guest shoppers keep the marketplace and its filters accessible.
  if (pathname === '/') {
    const url = req.nextUrl.clone()
    const hasFeedFilter = ['area', 'category', 'page'].some(key => url.searchParams.has(key))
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
    const redirectUrl = new URL('/onboarding', req.url)
    redirectUrl.searchParams.set('mode','signin')
    redirectUrl.searchParams.set('redirect', pathname + req.nextUrl.search)
    return redirectWithSession(redirectUrl)
  }

  // Admin check - use role from database
  if (pathname.startsWith('/admin') && user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'admin') {
      return redirectWithSession(new URL('/', req.url))
    }
  }

  return res
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)'],
}

