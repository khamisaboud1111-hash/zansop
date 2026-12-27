import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { sessionCookiePrefix, isSessionCookie } from '@/lib/auth/session-cookies'
import { accountDestination, isAccountRole, safeReturnPath } from '@/lib/auth/navigation'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

type SignInCode = 'invalid_input' | 'invalid_credentials' | 'email_not_confirmed' | 'rate_limited' | 'account_unavailable' | 'service_unavailable' | 'sign_in_failed'
function failure(code: SignInCode, status: number) {
  return NextResponse.json({ code }, { status, headers: { 'Cache-Control': 'no-store' } })
}

/** Password is accepted only in a same-origin JSON POST; no credentials in URLs. */
export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin')
  const site = request.headers.get('sec-fetch-site')
  if ((origin && origin !== request.nextUrl.origin) || (site && site !== 'same-origin' && site !== 'none')) {
    return failure('invalid_input', 403)
  }
  if (!request.headers.get('content-type')?.includes('application/json')) return failure('invalid_input', 415)

  let body: unknown
  try { body = await request.json() } catch { return failure('invalid_input', 400) }
  if (!body || typeof body !== 'object') return failure('invalid_input', 400)
  const input = body as Record<string, unknown>
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : ''
  const password = typeof input.password === 'string' ? input.password : ''
  if (!email || email.length > 254 || !email.includes('@') || !password || password.length > 4096) return failure('invalid_input', 400)
  const redirect = typeof input.redirect === 'string' ? safeReturnPath(input.redirect) : undefined
  const pendingCookies = new Map<string, {name:string;value:string;options:CookieOptions}>()
  const cookieValues = new Map(request.cookies.getAll().map(({name,value})=>[name,value]))
  const oldSessionCookies: string[] = []
  const responseHeaders = new Headers({ 'Cache-Control':'private, no-store', Expires:'0', Pragma:'no-cache' })
  const attachSession = (response: NextResponse, includeSession = response.ok) => {
    if (includeSession) for(const name of oldSessionCookies) {
      if(!pendingCookies.has(name)) response.cookies.set(name,'',{path:'/',maxAge:0,sameSite:'lax',secure:request.nextUrl.protocol==='https:'})
    }
    for (const {name,value,options} of pendingCookies.values()) if (includeSession || options.maxAge === 0) response.cookies.set(name,value,options)
    responseHeaders.forEach((value,key)=>response.headers.set(key,value))
    return response
  }
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (!url || !key) return failure('service_unavailable', 503)
    const prefix = sessionCookiePrefix(url)
    // Password login is a fresh provider authentication, not a renewal of the
    // prior account. Ignore old chunks to prevent refreshing a revoked token.
    for(const name of cookieValues.keys()) {
      if(isSessionCookie(name,prefix)){oldSessionCookies.push(name);cookieValues.delete(name)}
    }
    const supabase = createServerClient(url,key,{
      cookies:{
        getAll:()=>Array.from(cookieValues,([name,value])=>({name,value})),
        setAll:(cookies,headers)=>{
          cookies.forEach(cookie=>{
            pendingCookies.set(cookie.name,cookie)
            if(cookie.options.maxAge===0)cookieValues.delete(cookie.name)
            else cookieValues.set(cookie.name,cookie.value)
          })
          Object.entries(headers ?? {}).forEach(([name,value])=>responseHeaders.set(name,value))
        }
      }
    })
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      if (error.code === 'email_not_confirmed' || /not confirmed/i.test(error.message)) return attachSession(failure('email_not_confirmed', 403))
      if (error.status === 429 || error.code === 'over_request_rate_limit') return attachSession(failure('rate_limited', 429))
      if (error.code === 'invalid_credentials' || /invalid login credentials/i.test(error.message)) return attachSession(failure('invalid_credentials', 401))
      // Never disclose a provider message, credentials, account IDs, or tokens.
      console.warn('[sign-in] provider failure', error.code || 'unknown', error.status || 0)
      return attachSession(failure(error.status && error.status < 500 ? 'sign_in_failed' : 'service_unavailable', 503))
    }
    if (!data.user || !data.session || !pendingCookies.size) return attachSession(failure('service_unavailable', 503))
    const { data: profile, error: profileError } = await supabase.from('profiles').select('role').eq('id', data.user.id).single()
    if (profileError || !profile || !isAccountRole(profile.role)) {
      console.warn('[sign-in] account lookup failure', profileError?.code || 'account_missing')
      // Revoke only the newly established session, not the user's other devices.
      try { await supabase.auth.signOut({ scope:'local' }) } catch { /* best effort */ }
      return attachSession(failure('account_unavailable', 409))
    }
    return attachSession(NextResponse.json({ destination: accountDestination(profile.role, redirect) }))
  } catch {
    console.warn('[sign-in] service unavailable')
    return failure('service_unavailable', 503)
  }
}
