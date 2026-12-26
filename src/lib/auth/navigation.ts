export type SignupRole = 'buyer' | 'seller' | 'rider'
export type AccountRole = SignupRole | 'admin'

const destinations: Record<AccountRole, string> = {
  buyer: '/',
  seller: '/seller/dashboard',
  rider: '/rider/dashboard',
  admin: '/admin/dashboard',
}

export function isSignupRole(value: unknown): value is SignupRole {
  return value === 'buyer' || value === 'seller' || value === 'rider'
}

export function isAccountRole(value: unknown): value is AccountRole {
  return value === 'admin' || isSignupRole(value)
}

/** Only local application destinations; no origin escapes or auth redirect loops. */
export function safeReturnPath(value: string | null | undefined): string | undefined {
  if (!value || !value.startsWith('/') || value.startsWith('//') || /[\\\x00-\x20\x7f]/.test(value)) return
  try {
    const base = 'https://zanshop.invalid'
    const url = new URL(value, base)
    const decodedPath = decodeURIComponent(url.pathname)
    if (url.origin !== base || decodedPath.startsWith('//') || /[\\\x00-\x20\x7f]/.test(decodedPath)) return
    const firstSegment = decodedPath.split('/')[1]
    if (['api', '_next', 'login', 'register', 'onboarding', 'forgot-password'].includes(firstSegment)) return
    return url.pathname + url.search + url.hash
  } catch {
    return
  }
}
export function accountDestination(role: AccountRole, redirect?: string, firstVisit = false) {
  // Never send a user into another role's workspace; checkout remains accessible.
  const target = safeReturnPath(redirect)
  if (target && new URL(target,'https://zanshop.invalid').pathname !== '/update-password') {
    const segment = decodeURIComponent(new URL(target, 'https://zanshop.invalid').pathname).split('/')[1]
    if (!['admin', 'seller', 'rider'].includes(segment) || segment === role || role === 'admin') return target
  }
  if (firstVisit && role === 'seller') return '/seller/settings?onboarding=true'
  if (firstVisit && role === 'rider') return '/rider/apply'
  return destinations[role]
}

export function onboardingHref(mode: 'signup' | 'signin', options: { redirect?: string; role?: SignupRole; error?: string } = {}) {
  const params = new URLSearchParams({ mode })
  const target = safeReturnPath(options.redirect)
  if (target) params.set('redirect', target)
  if (options.role) params.set('type', options.role)
  if (options.error) params.set('error', options.error)
  return '/onboarding?' + params.toString()
}

export function signupCallbackUrl(origin: string, redirect?: string) {
  const callback = new URL('/api/auth/callback', origin)
  callback.searchParams.set('signup', '1')
  const target = safeReturnPath(redirect)
  if (target) callback.searchParams.set('next', target)
  return callback.toString()
}

export function normalizePhone(value: string) {
  const clean = value.trim().replace(/[\s()-]/g, '')
  if (!/^\+?\d{9,15}$/.test(clean)) return null
  if (/^0\d{9}$/.test(clean)) return '+255' + clean.slice(1)
  if (/^255\d{9}$/.test(clean)) return '+' + clean
  if (/^\d{9}$/.test(clean)) return '+255' + clean
  return clean.startsWith('+') ? clean : '+' + clean
}
