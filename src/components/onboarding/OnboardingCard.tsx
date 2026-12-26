'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useLangStore } from '@/store'
import { t } from '@/i18n/translations'
import { accountDestination, isAccountRole, onboardingHref, signupCallbackUrl, type SignupRole, type AccountRole } from '@/lib/auth/navigation'
import { AuthField, PasswordField, InlineAuthError, AuthAction } from './AuthControls'
import { SimplifiedOnboarding } from './SimplifiedOnboarding'
export type { AccountRole }

export type OnboardingMode = 'signup' | 'signin'

export default function OnboardingCard({ initialMode = 'signup', initialType, redirect, errorCode }: {
  initialMode?: OnboardingMode; initialType?: SignupRole; redirect?: string; errorCode?: string
}) {
  const router = useRouter()
  const lang = useLangStore(s => s.lang)
  const sw = lang === 'sw'
  const [email,setEmail] = useState('')
  const [password,setPassword] = useState('')
  const [loading,setLoading] = useState(false)
  const [problem,setProblem] = useState(errorCode === 'missing_code' || errorCode === 'auth_exchange_failed' ? (sw ? 'Kiungo kimeisha au hakifanyi kazi. Ingia au omba kiungo kipya.' : 'That link is invalid or expired. Sign in or request a new link.') : '')
  const [unconfirmed,setUnconfirmed] = useState(false)
  const [resendStatus,setResendStatus] = useState('')
  const busy = useRef(false)
  async function resendConfirmation() {
    if(busy.current)return
    busy.current=true;setLoading(true);setResendStatus('')
    try {
      const {error}=await createClient().auth.resend({type:'signup',email:email.trim().toLowerCase(),options:{emailRedirectTo:signupCallbackUrl(window.location.origin,redirect)}})
      if(error)throw error
      setResendStatus(sw ? 'Kiungo kipya kimetumwa.' : 'A new confirmation link has been sent.')
    }catch{setResendStatus(sw ? 'Subiri kidogo kisha ujaribu tena.' : 'Could not resend the link. Wait a moment and try again.')}
    finally {busy.current=false;setLoading(false)}
  }
  async function signIn(e: React.FormEvent) {
    e.preventDefault()
    if (busy.current) return
    busy.current = true
    setLoading(true); setProblem(''); setUnconfirmed(false); setResendStatus('')
    let navigating=false
    try {
      const supabase = createClient()
      const { data, error } = await supabase.auth.signInWithPassword({email:email.trim().toLowerCase(), password})
      if (error) {
        if (error.code === 'email_not_confirmed' || /not confirmed/i.test(error.message)) {setProblem(t('pleaseVerifyEmail', lang));setUnconfirmed(true)}
        else if (error.status === 429) setProblem(sw ? 'Majaribio mengi. Subiri kidogo, halafu jaribu tena.' : 'Too many attempts. Wait a moment, then try again.')
        else if (error.code === 'invalid_credentials' || /invalid login credentials/i.test(error.message)) setProblem(sw ? 'Barua pepe au nywila si sahihi.' : 'Email or password is incorrect.')
        else setProblem(sw ? 'Imeshindikana kuingia. Jaribu tena.' : 'Sign-in failed. Please try again.')
        return
      }
      if (!data.user) throw new Error('Missing user')
      const { data:profile, error:profileError } = await supabase.from('profiles').select('role').eq('id',data.user.id).single()
      if (profileError || !profile || !isAccountRole(profile.role)) {
        await supabase.auth.signOut()
        setProblem(sw ? 'Wasifu wako haukupatikana. Jaribu tena au wasiliana nasi.' : 'We couldn’t load your account. Try again or contact support.')
        return
      }
      const destination = accountDestination(profile.role,redirect)
      navigating=true; router.replace(destination); router.refresh()
    } catch {
      setProblem(sw ? 'Hitilafu ya mtandao. Jaribu tena.' : 'Network error. Please try again.')
    } finally {
      if(!navigating){busy.current = false; setLoading(false)}
    }
  }
  const signinHref=onboardingHref('signin',{redirect,role:initialType})
  const signupHref=onboardingHref('signup',{redirect,role:initialType})
  return <div className="w-full py-2 sm:py-6">
    <nav aria-label={sw ? 'Akaunti' : 'Account access'} className="mb-7 grid grid-cols-2 gap-1 rounded-2xl border border-border bg-muted p-1 sm:mb-9">
      <Link aria-current={initialMode === 'signin' ? 'page' : undefined} href={signinHref} className={'grid min-h-11 place-items-center rounded-xl px-2 text-sm font-semibold transition-colors '+(initialMode==='signin'?'bg-card text-foreground shadow-sm':'text-muted-foreground hover:text-foreground')}>{sw ? 'Ingia' : 'Sign in'}</Link>
      <Link aria-current={initialMode === 'signup' ? 'page' : undefined} href={signupHref} className={'grid min-h-11 place-items-center rounded-xl px-2 text-sm font-semibold transition-colors '+(initialMode==='signup'?'bg-card text-foreground shadow-sm':'text-muted-foreground hover:text-foreground')}>{sw ? 'Fungua akaunti' : 'Create account'}</Link>
    </nav>
    {initialMode === 'signup' ? <SimplifiedOnboarding initialRole={initialType} redirect={redirect}/> : <>
      <div className="mb-7">
        <h1 className="text-[1.9rem] font-semibold tracking-tight sm:text-[2.25rem]">{sw ? 'Karibu tena.' : 'Welcome back.'}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{sw ? 'Ingia kuendelea na akaunti yako.' : 'Sign in to continue to your account.'}</p>
      </div>
      <form onSubmit={signIn} className="space-y-4">
        {problem && <InlineAuthError>{problem}</InlineAuthError>}
        {unconfirmed && <div className="rounded-lg border border-border p-3">
          <button type="button" onClick={resendConfirmation} disabled={loading} className="min-h-11 text-sm font-semibold text-teal-700 dark:text-teal-300 hover:underline">{sw?'Tuma kiungo cha uthibitisho tena':'Resend confirmation link'}</button>
          {resendStatus&&<p role="status" className="text-sm text-muted-foreground">{resendStatus}</p>}
        </div>}
        <AuthField id="signin-email" label={sw ? 'Barua pepe' : 'Email'} type="email" autoComplete="username" inputMode="email" value={email} onChange={e=>setEmail(e.target.value)} required disabled={loading} placeholder="you@example.com"/>
        <PasswordField id="signin-password" label={sw ? 'Nywila' : 'Password'} sw={sw} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required disabled={loading}/>
        <div className="flex justify-end">
          <Link href={'/forgot-password'+(redirect ? '?redirect='+encodeURIComponent(redirect) : '')} className="inline-flex min-h-10 items-center text-sm font-semibold text-teal-700 dark:text-teal-300 hover:underline">{sw ? 'Umesahau nywila?' : 'Forgot password?'}</Link>
        </div>
        <AuthAction type="submit" loading={loading}>{loading ? (sw ? 'Inaingia…' : 'Signing in…') : (sw ? 'Ingia' : 'Sign in')} {!loading && <ArrowRight className="size-4" aria-hidden/>}</AuthAction>
        <p className="text-center text-sm text-muted-foreground">{sw ? 'Huna akaunti?' : 'New to Zanshop?'} <Link href={signupHref} className="font-semibold text-teal-700 dark:text-teal-300 hover:underline">{sw ? 'Jisajili' : 'Create an account'}</Link></p>
      </form>
    </>}
    <Link href="/search" className="mt-6 flex min-h-11 items-center justify-center text-sm font-medium text-muted-foreground hover:text-foreground">{sw ? 'Endelea bila akaunti' : 'Continue as a guest'}</Link>
  </div>
}
