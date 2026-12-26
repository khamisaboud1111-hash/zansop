'use client'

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
  const sw = useLangStore(s=>s.lang)==='sw'
  const redirect=safeReturnPath(useSearchParams().get('redirect'))
  const signin=onboardingHref('signin',{redirect})
  const [email,setEmail]=useState('')
  const [loading,setLoading]=useState(false)
  const [sent,setSent]=useState(false)
  const [problem,setProblem]=useState('')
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
      setProblem(sw?'Kiungo hakikutumwa. Subiri kidogo kisha ujaribu tena.':'Could not send the link. Wait a moment and try again.')
    }finally{busy.current=false;setLoading(false)}
  }
  return <div className="space-y-5">
    <Link href={signin} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" aria-hidden/>{sw?'Rudi kuingia':'Back to sign in'}</Link>
    {sent ? <>
      <div className="grid size-14 place-items-center rounded-2xl bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300"><MailCheck className="size-7" aria-hidden/></div>
      <div role="status">
        <h1 className="text-3xl font-semibold">{sw?'Angalia barua pepe yako.':'Check your email.'}</h1>
        <p className="mt-3 text-sm text-muted-foreground">{sw?'Ikiwa akaunti hiyo ipo, kiungo cha kuweka upya nywila kimetumwa kwa':'If an account exists, a password reset link has been sent to'} <strong className="break-all text-foreground">{email.trim().toLowerCase()}</strong>.</p>
      </div>
      <p className="text-sm text-muted-foreground">{sw?'Angalia folda ya spam au jaribu anwani nyingine.':'Check your spam folder or try a different email address.'}</p>
      <button type="button" onClick={()=>setSent(false)} className={secondaryClass+' w-full'}>{sw?'Tumia barua pepe nyingine':'Use another email address'}</button>
    </> : <>
      <div><h1 className="text-3xl font-semibold">{sw?'Umesahau nywila?':'Forgot your password?'}</h1><p className="mt-2 text-sm text-muted-foreground">{sw?'Tutakutumia kiungo cha kuweka nywila mpya.':'We’ll send you a secure link to create a new password.'}</p></div>
      <form onSubmit={handleSubmit} className="space-y-4">
        {problem&&<InlineAuthError>{problem}</InlineAuthError>}
        <AuthField id="recovery-email" type="email" label={sw?'Barua pepe':'Email'} value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" inputMode="email" required disabled={loading} placeholder="you@example.com"/>
        <AuthAction type="submit" loading={loading}>{loading?(sw?'Inatuma…':'Sending…'):(sw?'Tuma kiungo':'Send reset link')}</AuthAction>
      </form>
    </>}
  </div>
}
export default function ForgotPasswordPage(){return <Suspense fallback={<PageLoader/>}><ForgotPasswordForm/></Suspense>}
