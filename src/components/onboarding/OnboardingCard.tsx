'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useLangStore } from '@/store'
import { authT, type AuthCopyKey } from '@/i18n/auth-copy'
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
  const [email,setEmail] = useState('')
  const [password,setPassword] = useState('')
  const [loading,setLoading] = useState(false)
  const [hydrated,setHydrated] = useState(false)
  useEffect(()=>setHydrated(true),[])
  const [problem,setProblem] = useState<AuthCopyKey | ''>(errorCode === 'missing_code' || errorCode === 'auth_exchange_failed' ? 'invalidAuthLink' : '')
  const [unconfirmed,setUnconfirmed] = useState(false)
  const [resendStatus,setResendStatus] = useState<AuthCopyKey | ''>('')
  const busy = useRef(false)
  async function resendConfirmation() {
    if(busy.current)return
    busy.current=true;setLoading(true);setResendStatus('')
    try {
      const {error}=await createClient().auth.resend({type:'signup',email:email.trim().toLowerCase(),options:{emailRedirectTo:signupCallbackUrl(window.location.origin,redirect)}})
      if(error)throw error
      setResendStatus('confirmationSent')
    }catch{setResendStatus('resendFailed')}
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
      setProblem('enterCredentials')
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
        if (result.code === 'email_not_confirmed') {setProblem('verifyEmail');setUnconfirmed(true)}
        else if (response.status === 429 || result.code === 'rate_limited') setProblem('tooManyAttempts')
        else if (result.code === 'invalid_credentials') setProblem('incorrectCredentials')
        else if (result.code === 'account_unavailable') setProblem('accountUnavailable')
        else if (result.code === 'invalid_input') setProblem('invalidInput')
        else setProblem('signInUnavailable')
        return
      }
      if (!result.destination || !safeReturnPath(result.destination)) {
        setProblem('incompleteSignIn')
        return
      }
      finishSignIn(result.destination)
      navigating=true
    } catch {
      setProblem('signInNetworkError')
    } finally {
      if(!navigating){busy.current = false; setLoading(false)}
    }
  }
  const signinHref=onboardingHref('signin',{redirect,role:initialType})
  const signupHref=onboardingHref('signup',{redirect,role:initialType})
  return <div className="w-full py-1 sm:py-5">
    <nav aria-label={authT(lang,'accountAccess')} className="mb-8 grid grid-cols-2 gap-1 rounded-[16px] bg-slate-100 p-1 sm:mb-10 dark:bg-[#142338]">
      <Link aria-current={initialMode === 'signin' ? 'page' : undefined} href={signinHref} className={'grid min-h-[46px] place-items-center rounded-[12px] px-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 '+(initialMode==='signin'?'bg-white text-[#0758A7] shadow-[0_1px_6px_rgba(15,23,42,.09)] dark:bg-[#263D55] dark:text-[#B9E7FF]':'text-muted-foreground hover:text-foreground')}>{authT(lang,'signIn')}</Link>
      <Link aria-current={initialMode === 'signup' ? 'page' : undefined} href={signupHref} className={'grid min-h-[46px] place-items-center rounded-[12px] px-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 '+(initialMode==='signup'?'bg-white text-[#0758A7] shadow-[0_1px_6px_rgba(15,23,42,.09)] dark:bg-[#263D55] dark:text-[#B9E7FF]':'text-muted-foreground hover:text-foreground')}>{authT(lang,'createAccount')}</Link>
    </nav>
    {initialMode === 'signup' ? <SimplifiedOnboarding initialRole={initialType} redirect={redirect}/> : <>
      <div className="mb-7">
        <h1 className="font-sans text-[clamp(2rem,5vw,2.55rem)] font-[680] leading-[1.12] tracking-[-.045em]">{authT(lang,'welcomeBack')}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">{authT(lang,'signInIntro')}</p>
      </div>
      <form method="post" onSubmit={signIn} className="space-y-5">
        {problem && <InlineAuthError>{problem && authT(lang,problem)}</InlineAuthError>}
        {unconfirmed && <div className="rounded-lg border border-border p-3">
          <button type="button" onClick={resendConfirmation} disabled={loading} className="min-h-11 text-sm font-semibold text-[#0758A7] dark:text-[#9AD9FF] hover:underline">{authT(lang,'resendConfirmation')}</button>
          {resendStatus&&<p role="status" className="text-sm text-muted-foreground">{resendStatus && authT(lang,resendStatus)}</p>}
        </div>}
        <AuthField id="signin-email" name="email" label={authT(lang,'email')} type="email" autoComplete="username" inputMode="email" value={email} onChange={e=>setEmail(e.target.value)} required disabled={loading || !hydrated} placeholder="you@example.com"/>
        <PasswordField id="signin-password" name="password" label={authT(lang,'password')} lang={lang} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required disabled={loading || !hydrated}/>
        <div className="flex justify-end">
          <Link href={'/forgot-password'+(redirect ? '?redirect='+encodeURIComponent(redirect) : '')} className="inline-flex min-h-10 items-center text-sm font-semibold text-[#0758A7] dark:text-[#9AD9FF] hover:underline">{authT(lang,'forgotPassword')}</Link>
        </div>
        <AuthAction type="submit" loading={loading} disabled={!hydrated}>{loading ? (authT(lang,'signingIn')) : (authT(lang,'signIn'))} {!loading && <ArrowRight className="size-4 rtl:rotate-180" aria-hidden/>}</AuthAction>
        <p className="text-center text-sm text-muted-foreground">{authT(lang,'newToZanshop')} <Link href={signupHref} className="font-semibold text-[#0758A7] dark:text-[#9AD9FF] hover:underline">{authT(lang,'register')}</Link></p>
      </form>
    </>}
    <a href="/?browse=1" className="mt-6 flex min-h-12 items-center justify-center border-t border-slate-200 pt-4 text-sm font-medium text-slate-600 hover:text-[#0758A7] dark:border-slate-700 dark:text-slate-300">{authT(lang,'continueGuest')}</a>
  </div>
}
