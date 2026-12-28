'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight,MapPin } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useLangStore } from '@/store'
import { authT, type AuthCopyKey } from '@/i18n/auth-copy'
import { onboardingHref, signupCallbackUrl, safeReturnPath, type SignupRole, type AccountRole } from '@/lib/auth/navigation'
import { finishSignIn } from '@/lib/auth/finishSignIn'
import { AuthField, PasswordField, InlineAuthError, AuthAction } from './AuthControls'
import { SimplifiedOnboarding } from './SimplifiedOnboarding'
import AuthDeliveryIllustration from './AuthDeliveryIllustration'
import SignInTransit from './SignInTransit'
export type { AccountRole }

export type OnboardingMode = 'signup' | 'signin'

export default function OnboardingCard({ initialMode = 'signup', initialType, redirect, errorCode }: {
  initialMode?: OnboardingMode; initialType?: SignupRole; redirect?: string; errorCode?: string
}) {
  const lang = useLangStore(s => s.lang)
  const [email,setEmail] = useState('')
  const [password,setPassword] = useState('')
  const [loading,setLoading] = useState(false)
  const [signingIn,setSigningIn] = useState(false)
  const surface=useRef<HTMLDivElement>(null)
  const wasSigningIn=useRef(false)
  useEffect(()=>{
    const el=surface.current
    if(!el)return
    if(signingIn)el.setAttribute('inert','')
    else {
      el.removeAttribute('inert')
      if(wasSigningIn.current)el.querySelector<HTMLButtonElement>('#signin-submit')?.focus()
    }
    wasSigningIn.current=signingIn
    return()=>el.removeAttribute('inert')
  },[signingIn])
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
    setLoading(true);setSigningIn(true);setProblem('');setUnconfirmed(false);setResendStatus('')
    let navigating=false
    const controller=new AbortController()
    // A stalled request is a genuine recoverable network failure, not an endless overlay.
    const timeout=setTimeout(()=>controller.abort(),25000)
    try {
      const response = await fetch('/api/auth/signin', {
        method:'POST', credentials:'same-origin', headers:{'Content-Type':'application/json'}, signal:controller.signal,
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
      clearTimeout(timeout)
      if(!navigating){busy.current=false;setLoading(false);setSigningIn(false)}
    }
  }
  const signinHref=onboardingHref('signin',{redirect,role:initialType})
  const signupHref=onboardingHref('signup',{redirect,role:initialType})
  return <>
    <div ref={surface} className="w-full py-1 sm:py-5">
    {initialMode==='signin'&&<div className="relative isolate mb-5 h-[116px] overflow-hidden rounded-[27px] bg-[#E7F4FF] text-[#12487A] dark:bg-[#102D49] dark:text-[#D1E9FF] sm:h-[126px] lg:hidden">
      <AuthDeliveryIllustration/>
      <div className="relative z-10 flex h-full w-[54%] flex-col justify-center ps-4 pe-1 sm:ps-5">
        <p className="max-w-[16ch] text-[16px] font-[680] leading-[1.2] tracking-[-.025em] sm:text-lg">{authT(lang,'shopCloser')}</p>
        <p className="mt-2 flex items-center gap-1 text-[11px] font-medium text-[#3A709C] dark:text-[#ABD6F8]"><MapPin className="size-3.5 shrink-0" aria-hidden="true"/>{authT(lang,'location')}</p>
      </div>
    </div>}
    <nav aria-label={authT(lang,'accountAccess')} className="mb-6 grid grid-cols-2 gap-1 rounded-full bg-[#F1F5F9] p-1 sm:mb-8 dark:bg-[#142338]">
      <Link aria-current={initialMode === 'signin' ? 'page' : undefined} href={signinHref} className={'grid min-h-[46px] place-items-center rounded-full px-2 text-sm font-semibold transition-[color,background-color,transform] motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 '+(initialMode==='signin'?'bg-white text-[#0758A7] shadow-[0_1px_6px_rgba(15,23,42,.09)] dark:bg-[#263D55] dark:text-[#B9E7FF]':'text-muted-foreground hover:text-foreground')}>{authT(lang,'signIn')}</Link>
      <Link aria-current={initialMode === 'signup' ? 'page' : undefined} href={signupHref} className={'grid min-h-[46px] place-items-center rounded-full px-2 text-sm font-semibold transition-[color,background-color,transform] motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 '+(initialMode==='signup'?'bg-white text-[#0758A7] shadow-[0_1px_6px_rgba(15,23,42,.09)] dark:bg-[#263D55] dark:text-[#B9E7FF]':'text-muted-foreground hover:text-foreground')}>{authT(lang,'createAccount')}</Link>
    </nav>
    {initialMode === 'signup' ? <SimplifiedOnboarding initialRole={initialType} redirect={redirect}/> : <>
      <div className="mb-5 sm:mb-7">
        <h1 className="font-sans text-[clamp(2rem,5vw,2.55rem)] font-[680] leading-[1.12] tracking-[-.045em]">{authT(lang,'welcomeBack')}</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">{authT(lang,'signInIntro')}</p>
      </div>
      <form method="post" onSubmit={signIn} aria-busy={signingIn||undefined} className="space-y-4">
        {problem && <InlineAuthError>{problem && authT(lang,problem)}</InlineAuthError>}
        {unconfirmed && <div className="rounded-lg border border-border p-3">
          <button type="button" onClick={resendConfirmation} disabled={loading} className="min-h-11 text-sm font-semibold text-[#0758A7] dark:text-[#9AD9FF] hover:underline">{loading&&!signingIn?authT(lang,'sending'):authT(lang,'resendConfirmation')}</button>
          {resendStatus&&<p role="status" className="text-sm text-muted-foreground">{resendStatus && authT(lang,resendStatus)}</p>}
        </div>}
        <AuthField id="signin-email" name="email" label={authT(lang,'email')} type="email" autoComplete="username" inputMode="email" value={email} onChange={e=>setEmail(e.target.value)} required disabled={loading || !hydrated} placeholder="you@example.com"/>
        <PasswordField id="signin-password" name="password" label={authT(lang,'password')} lang={lang} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required disabled={loading || !hydrated} placeholder="••••••••"/>
        <div className="flex justify-end -mt-1">
          <Link href={'/forgot-password'+(redirect ? '?redirect='+encodeURIComponent(redirect) : '')} className="inline-flex min-h-10 items-center text-sm font-semibold text-[#0758A7] dark:text-[#9AD9FF] hover:underline">{authT(lang,'forgotPassword')}</Link>
        </div>
        <AuthAction id="signin-submit" type="submit" loading={signingIn} disabled={!hydrated||loading}>{signingIn ? (authT(lang,'signingIn')) : (authT(lang,'signIn'))} {!signingIn && <ArrowRight className="size-4 rtl:rotate-180" aria-hidden/>}</AuthAction>
        <p className="text-center text-sm text-muted-foreground">{authT(lang,'newToZanshop')} <Link href={signupHref} className="font-semibold text-[#0758A7] dark:text-[#9AD9FF] hover:underline">{authT(lang,'register')}</Link></p>
      </form>
    </>}
    <a href="/?browse=1" className="mt-4 flex min-h-12 items-center justify-center text-sm font-medium text-slate-600 hover:text-[#0758A7] dark:text-slate-300">{authT(lang,'continueGuest')}</a>
    </div>
    {signingIn&&<SignInTransit label={authT(lang,'signingIn')}/>}
  </>
}
