'use client'

import { authT, type AuthCopyKey } from '@/i18n/auth-copy'

import { Suspense, useRef, useState } from 'react'
import { MailCheck, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useLangStore } from '@/store'
import { createClient } from '@/lib/supabase/client'
import { onboardingHref, safeReturnPath } from '@/lib/auth/navigation'
import { AuthAction, AuthField, InlineAuthError, secondaryClass } from '@/components/onboarding/AuthControls'
import { PageLoader } from '@/components/ui'

function ForgotPasswordForm() {
  const lang = useLangStore(s=>s.lang)
  const redirect=safeReturnPath(useSearchParams().get('redirect'))
  const signin=onboardingHref('signin',{redirect})
  const [email,setEmail]=useState('')
  const [loading,setLoading]=useState(false)
  const [sent,setSent]=useState(false)
  const [problem,setProblem]=useState<AuthCopyKey | ''>('')
  const busy=useRef(false)
  async function handleSubmit(e:React.FormEvent) {
    e.preventDefault()
    if(busy.current)return
    busy.current=true;setLoading(true);setProblem('')
    try{
      const next='/update-password'+(redirect?'?redirect='+encodeURIComponent(redirect):'')
      const url=new URL('/api/auth/callback',window.location.origin)
      url.searchParams.set('next',next)
      const { error }=await createClient().auth.resetPasswordForEmail(email.trim().toLowerCase(),{redirectTo:url.toString()})
      if(error)throw error
      setSent(true)
    } catch{
      setProblem('resetLinkFailed')
    }finally{busy.current=false;setLoading(false)}
  }
  return <div className="space-y-5">
    <Link href={signin} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4 rtl:rotate-180" aria-hidden/>{authT(lang,'backSignIn')}</Link>
    {sent ? <>
      <div className="grid size-14 place-items-center rounded-2xl bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300"><MailCheck className="size-7" aria-hidden/></div>
      <div role="status">
        <h1 className="text-3xl font-semibold">{authT(lang,'checkEmail')}</h1>
        <p className="mt-3 text-sm text-muted-foreground">{authT(lang,'resetSentPrefix')} <strong className="break-all text-foreground">{email.trim().toLowerCase()}</strong>.</p>
      </div>
      <p className="text-sm text-muted-foreground">{authT(lang,'resetSpamFolder')}</p>
      <button type="button" onClick={()=>setSent(false)} className={secondaryClass+' w-full'}>{authT(lang,'anotherEmail')}</button>
    </> : <>
      <div><h1 className="text-3xl font-semibold">{authT(lang,'forgotPasswordTitle')}</h1><p className="mt-2 text-sm text-muted-foreground">{authT(lang,'secureResetLink')}</p></div>
      <form onSubmit={handleSubmit} className="space-y-4">
        {problem&&<InlineAuthError>{problem && authT(lang,problem)}</InlineAuthError>}
        <AuthField id="recovery-email" type="email" label={authT(lang,'email')} value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" inputMode="email" required disabled={loading} placeholder="you@example.com"/>
        <AuthAction type="submit" loading={loading}>{loading?(authT(lang,'sending')):(authT(lang,'sendResetLink'))}</AuthAction>
      </form>
    </>}
  </div>
}
export default function ForgotPasswordPage(){return <Suspense fallback={<PageLoader/>}><ForgotPasswordForm/></Suspense>}
