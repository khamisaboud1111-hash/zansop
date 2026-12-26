'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useLangStore } from '@/store'
import { t } from '@/i18n/translations'
import { onboardingHref, signupCallbackUrl, safeReturnPath, type SignupRole, type AccountRole } from '@/lib/auth/navigation'
import { finishSignIn } from '@/lib/auth/finishSignIn'
import { AuthField, PasswordField, InlineAuthError, AuthAction } from './AuthControls'
import { SimplifiedOnboarding } from './SimplifiedOnboarding'
export type { AccountRole }

export type OnboardingMode = 'signup' | 'signin'

export default function OnboardingCard({ initialMode = 'signup', initialType, redirect, errorCode }: {
  initialMode?: OnboardingMode; initialType?: SignupRole; redirect?: string; errorCode?: string
}) {
  const lang = useLangStore(s => s.lang)
  const sw = lang === 'sw'
  const [email,setEmail] = useState('')
  const [password,setPassword] = useState('')
  const [loading,setLoading] = useState(false)
  const [hydrated,setHydrated] = useState(false)
  useEffect(()=>setHydrated(true),[])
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
  async function signIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!hydrated || busy.current) return
    // Browser/password-manager autofill may update actual input values without
    // firing the change event. Read the form directly at submission.
    const form = new FormData(e.currentTarget)
    const submittedEmail = String(form.get('email') ?? email).trim().toLowerCase()
    const submittedPassword = String(form.get('password') ?? password)
    if (!submittedEmail || !submittedPassword) {
      setProblem(sw ? 'Jaza barua pepe na nywila.' : 'Enter your email and password.')
      return
    }
    setEmail(submittedEmail)
    busy.current = true
    setLoading(true); setProblem(''); setUnconfirmed(false); setResendStatus('')
    let navigating=false
    try {
      const response = await fetch('/api/auth/signin', {
        method:'POST', credentials:'same-origin', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email:submittedEmail,password:submittedPassword,redirect})
      })
      let result: {code?:string;destination?:string}
      try {result=await response.json()}catch{result={code:'service_unavailable'}}
      if (!response.ok) {
        if (result.code === 'email_not_confirmed') {setProblem(t('pleaseVerifyEmail', lang));setUnconfirmed(true)}
        else if (response.status === 429 || result.code === 'rate_limited') setProblem(sw ? 'Majaribio mengi. Subiri kidogo, halafu jaribu tena.' : 'Too many attempts. Wait a moment, then try again.')
        else if (result.code === 'invalid_credentials') setProblem(sw ? 'Barua pepe au nywila si sahihi. Jaribu tena au weka nywila mpya.' : 'Email or password is incorrect. Try again or reset your password.')
        else if (result.code === 'account_unavailable') setProblem(sw ? 'Wasifu wako haukupatikana. Jaribu tena au wasiliana nasi.' : 'Your password was accepted, but we couldn’t load your account. Try again or contact support.')
        else if (result.code === 'invalid_input') setProblem(sw ? 'Hakiki barua pepe na nywila.' : 'Check your email and password.')
        else setProblem(sw ? 'Huduma ya kuingia haipatikani kwa sasa. Jaribu tena baadaye.' : 'Sign-in is temporarily unavailable. Please try again in a moment.')
        return
      }
      if (!result.destination || !safeReturnPath(result.destination)) {
        setProblem(sw ? 'Huduma ya kuingia haikukamilisha maombi. Jaribu tena.' : 'Sign-in did not complete. Please try again.')
        return
      }
      finishSignIn(result.destination)
      navigating=true
    } catch {
      setProblem(sw ? 'Hitilafu ya mtandao. Hakiki muunganisho wako na ujaribu tena.' : 'Could not reach Zanshop. Check your connection and try again.')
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
      <form method="post" onSubmit={signIn} className="space-y-4">
        {problem && <InlineAuthError>{problem}</InlineAuthError>}
        {unconfirmed && <div className="rounded-lg border border-border p-3">
          <button type="button" onClick={resendConfirmation} disabled={loading} className="min-h-11 text-sm font-semibold text-teal-700 dark:text-teal-300 hover:underline">{sw?'Tuma kiungo cha uthibitisho tena':'Resend confirmation link'}</button>
          {resendStatus&&<p role="status" className="text-sm text-muted-foreground">{resendStatus}</p>}
        </div>}
        <AuthField id="signin-email" name="email" label={sw ? 'Barua pepe' : 'Email'} type="email" autoComplete="username" inputMode="email" value={email} onChange={e=>setEmail(e.target.value)} required disabled={loading || !hydrated} placeholder="you@example.com"/>
        <PasswordField id="signin-password" name="password" label={sw ? 'Nywila' : 'Password'} sw={sw} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required disabled={loading || !hydrated}/>
        <div className="flex justify-end">
          <Link href={'/forgot-password'+(redirect ? '?redirect='+encodeURIComponent(redirect) : '')} className="inline-flex min-h-10 items-center text-sm font-semibold text-teal-700 dark:text-teal-300 hover:underline">{sw ? 'Umesahau nywila?' : 'Forgot password?'}</Link>
        </div>
        <AuthAction type="submit" loading={loading} disabled={!hydrated}>{loading ? (sw ? 'Inaingia…' : 'Signing in…') : (sw ? 'Ingia' : 'Sign in')} {!loading && <ArrowRight className="size-4" aria-hidden/>}</AuthAction>
        <p className="text-center text-sm text-muted-foreground">{sw ? 'Huna akaunti?' : 'New to Zanshop?'} <Link href={signupHref} className="font-semibold text-teal-700 dark:text-teal-300 hover:underline">{sw ? 'Jisajili' : 'Create an account'}</Link></p>
      </form>
    </>}
    <Link href="/search" className="mt-6 flex min-h-11 items-center justify-center text-sm font-medium text-muted-foreground hover:text-foreground">{sw ? 'Endelea bila akaunti' : 'Continue as a guest'}</Link>
  </div>
}
