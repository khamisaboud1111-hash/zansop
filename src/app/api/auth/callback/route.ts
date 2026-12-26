export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { accountDestination, isAccountRole, onboardingHref, safeReturnPath } from '@/lib/auth/navigation'

export async function GET(req: NextRequest) {
  const { searchParams, origin } = new URL(req.url)
  const code = searchParams.get('code')
  const next = safeReturnPath(searchParams.get('next'))
  const signup = searchParams.get('signup') === '1'
  const fail = (error: string) => NextResponse.redirect(new URL(onboardingHref('signin',{redirect:next,error}), origin))
  if (!code) return fail('missing_code')
  const supabase = createServerClient()
  const {data,error} = await supabase.auth.exchangeCodeForSession(code)
  if (error || !data.user) return fail('auth_exchange_failed')
  if (next && new URL(next,origin).pathname === '/update-password') return NextResponse.redirect(new URL(next,origin))
  const {data:profile,error:profileError} = await supabase.from('profiles').select('role').eq('id',data.user.id).single()
  if (profileError || !profile || !isAccountRole(profile.role)) {
    await supabase.auth.signOut()
    return fail('auth_exchange_failed')
  }
  return NextResponse.redirect(new URL(accountDestination(profile.role,next,signup),origin))
}
