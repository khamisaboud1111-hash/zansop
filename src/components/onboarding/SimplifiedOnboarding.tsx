'use client'

import { authT, type AuthCopyKey } from '@/i18n/auth-copy'

import { useRef, useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ShoppingBag, Store, Bike, Check, ArrowRight, ArrowLeft, MailCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useLangStore } from '@/store'
import { cn } from '@/utils'
import { accountDestination, isAccountRole, normalizePhone, onboardingHref, signupCallbackUrl, type SignupRole } from '@/lib/auth/navigation'
import { AuthAction, AuthField, InlineAuthError, PasswordField, secondaryClass } from './AuthControls'

type Step = 1 | 2 | 3
const ROLES = [
  { id: 'buyer' as const, icon: ShoppingBag },
  { id: 'seller' as const, icon: Store },
  { id: 'rider' as const, icon: Bike },
]

export function SimplifiedOnboarding({ initialRole = 'buyer', redirect }: {initialRole?: SignupRole; redirect?: string}) {
  const router = useRouter()
  const lang = useLangStore(s=>s.lang)
  const [step,setStep] = useState<Step>(1)
  const [role,setRole] = useState<SignupRole>(initialRole)
  const [name,setName] = useState('')
  const [phone,setPhone] = useState('')
  const [email,setEmail] = useState('')
  const [password,setPassword] = useState('')
  const [loading,setLoading] = useState(false)
  const [problem,setProblem] = useState<AuthCopyKey | ''>('')
  const [fieldError,setFieldError] = useState<Record<string,AuthCopyKey>>({})
  const [verifiedEmailPending,setVerifiedEmailPending] = useState(false)
  const [resendMessage,setResendMessage] = useState<AuthCopyKey | ''>('')
  const busy=useRef(false)
  const stepHeading=useRef<HTMLHeadingElement>(null)
  const hasChanged=useRef(false)
  const titles = [authT(lang,'accountType'),authT(lang,'yourDetails'),authT(lang,'setPassword')]

  useEffect(()=>{
    if (hasChanged.current) stepHeading.current?.focus()
    hasChanged.current=true
  },[step,verifiedEmailPending])

  function advance(e:React.FormEvent) {
    e.preventDefault()
    if (step===1) { setStep(2); return }
    const errors:Record<string,AuthCopyKey> = {}
    if (name.trim().length<2) errors.name='enterName'
    if (!normalizePhone(phone)) errors.phone='invalidPhone'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email='invalidEmail'
    setFieldError(errors)
    if (!Object.keys(errors).length) setStep(3)
  }

  async function submit(e:React.FormEvent) {
    e.preventDefault()
    if (busy.current) return
    if (password.length<8) {setFieldError({password: 'minimumPassword'});return}
    busy.current=true;setLoading(true);setProblem('')
    let navigating=false
    try {
      const supabase=createClient()
      const {data,error}=await supabase.auth.signUp({
        email:email.trim().toLowerCase(),password,
        options:{data:{full_name:name.trim(),phone:normalizePhone(phone),role},
          emailRedirectTo:signupCallbackUrl(window.location.origin,redirect)}
      })
      if (error) {
        setProblem(error.status===429 ? 'pleaseWait' : error.code==='user_already_exists' ? 'alreadyRegistered' : 'signupFailed')
        return
      }
      if (!data.user) throw new Error('Missing user')
      if (!data.session) {
        setVerifiedEmailPending(true)
        setPassword('')
        return
      }
      // The database creates the role and profile in its signup trigger. Read the
      // trusted profile instead of asking a client to update its own permissions.
      const {data:profile,error:profileError}=await supabase.from('profiles').select('role').eq('id',data.user.id).single()
      if (profileError || !profile || !isAccountRole(profile.role)) {
        await supabase.auth.signOut()
        setProblem('profileUnavailable')
        return
      }
      navigating=true;router.replace(accountDestination(profile.role,redirect,true));router.refresh()
    } catch {
      setProblem('signupNetworkError')
    } finally {
      if(!navigating){busy.current=false;setLoading(false)}
    }
  }

  async function resend() {
    if (busy.current) return
    busy.current=true;setLoading(true);setProblem('');setResendMessage('')
    try {
      const {error}=await createClient().auth.resend({type:'signup',email:email.trim().toLowerCase(),options:{emailRedirectTo:signupCallbackUrl(window.location.origin,redirect)}})
      if(error) throw error
      setResendMessage('confirmationSent')
    } catch {
      setProblem('sendAnotherFailed')
    } finally {
      busy.current=false;setLoading(false)
    }
  }

  const signIn=onboardingHref('signin',{redirect,role})
  if(verifiedEmailPending) return <div className="space-y-5">
    <div className="grid size-14 place-items-center rounded-2xl bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200"><MailCheck aria-hidden className="size-7"/></div>
    <h1 ref={stepHeading} tabIndex={-1} className="text-3xl font-semibold focus:outline-none">{authT(lang,'checkEmail')}</h1>
    <p className="text-sm text-muted-foreground">{authT(lang,'verifyPrefix')} <strong className="break-all text-foreground">{email.trim().toLowerCase()}</strong> {authT(lang,'verifySuffix')}</p>
    <Link href={signIn} className={secondaryClass+' w-full'}>{authT(lang,'alreadyVerified')} <ArrowRight className="size-4 rtl:rotate-180" aria-hidden/></Link>
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-sm text-muted-foreground">{authT(lang,'spamFolder')}</p>
      <button type="button" disabled={loading} onClick={resend} className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-[#0758A7] dark:text-[#9AD9FF] hover:underline disabled:opacity-50">{loading?(authT(lang,'sending')):(authT(lang,'resendConfirmation'))}</button>
      {resendMessage&&<p role="status" className="text-sm text-[#0758A7] dark:text-[#9AD9FF]">{resendMessage && authT(lang,resendMessage)}</p>}
      {problem&&<InlineAuthError>{problem && authT(lang,problem)}</InlineAuthError>}
    </div>
  </div>

  return <div>
    <div className="mb-6">
      <div role="progressbar" aria-label={authT(lang,'registrationProgress')} aria-valuemin={1} aria-valuemax={3} aria-valuenow={step} className="mb-3 flex gap-1.5">
        {[1,2,3].map(n=><span key={n} className={cn('h-1.5 flex-1 rounded-full motion-safe:transition-colors',n<=step?'bg-[#0758A7] dark:bg-sky-400':'bg-muted')}/>)}
      </div>
      <p className="mb-2 text-xs font-medium text-muted-foreground">{authT(lang,'step')} {step}/3 · {titles[step-1]}</p>
      <h1 ref={stepHeading} tabIndex={-1} className="font-sans text-[clamp(2rem,5vw,2.55rem)] font-[680] leading-[1.12] tracking-[-.045em] focus:outline-none">
        {step===1?(authT(lang,'getStarted')):step===2?(authT(lang,'tellUs')):(authT(lang,'secureAccount'))}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">{step===1?(authT(lang,'chooseHow')):step===2?(authT(lang,'useRealDetails')):(authT(lang,'chooseUniquePassword'))}</p>
    </div>
    {step===1 && <form onSubmit={advance} className="space-y-5">
      <fieldset className="space-y-2.5" aria-label={titles[0]}>
        {ROLES.map(r=>{
          const Icon=r.icon;const selected=role===r.id
          return <label key={r.id} className={cn('flex min-h-[76px] cursor-pointer items-center gap-3 rounded-2xl border bg-card p-3.5 transition-colors focus-within:ring-2 focus-within:ring-sky-600', selected?'border-sky-500 bg-sky-50 dark:bg-sky-950/40':'border-border hover:border-sky-600/50')}>
            <input type="radio" name="accountRole" value={r.id} checked={selected} onChange={()=>setRole(r.id)} className="sr-only"/>
            <span className={cn('grid size-11 shrink-0 place-items-center rounded-xl',selected?'bg-[#0758A7] text-white':'bg-muted text-muted-foreground')}><Icon className="size-5" aria-hidden/></span>
            <span className="flex-1"><span className="block font-semibold text-foreground">{authT(lang,r.id)}</span><span className="block text-xs leading-relaxed text-muted-foreground">{authT(lang,`${r.id}Desc`)}</span></span>
            <span className={cn('grid size-5 shrink-0 place-items-center rounded-full border',selected?'border-[#0758A7] bg-[#0758A7] text-white':'border-muted-foreground/50')}>{selected&&<Check className="size-3.5" aria-hidden/>}</span>
          </label>
        })}
      </fieldset>
      <AuthAction type="submit">{authT(lang,'continue')} <ArrowRight aria-hidden className="size-4 rtl:rotate-180"/></AuthAction>
    </form>}
    {step===2 && <form onSubmit={advance} noValidate className="space-y-4">
      <AuthField id="signup-name" label={authT(lang,'fullName')} autoComplete="name" value={name} onChange={e=>setName(e.target.value)} error={fieldError.name ? authT(lang,fieldError.name) : undefined} required placeholder="Juma Hassan"/>
      <AuthField id="signup-phone" label={authT(lang,'phone')} type="tel" autoComplete="tel" inputMode="tel" value={phone} onChange={e=>setPhone(e.target.value)} error={fieldError.phone ? authT(lang,fieldError.phone) : undefined} hint={authT(lang,'phoneExample')} required placeholder="+255"/>
      <AuthField id="signup-email" label={authT(lang,'email')} type="email" autoComplete="email" inputMode="email" value={email} onChange={e=>setEmail(e.target.value)} error={fieldError.email ? authT(lang,fieldError.email) : undefined} placeholder="you@example.com" required/>
      <div className="flex gap-3 pt-1"><button type="button" onClick={()=>setStep(1)} className={secondaryClass}><ArrowLeft className="size-4 rtl:rotate-180" aria-hidden/>{authT(lang,'back')}</button><AuthAction type="submit">{authT(lang,'continue')}<ArrowRight className="size-4 rtl:rotate-180" aria-hidden/></AuthAction></div>
    </form>}
    {step===3 && <form onSubmit={submit} className="space-y-4">
      {problem&&<InlineAuthError>{problem && authT(lang,problem)}</InlineAuthError>}
      <PasswordField id="signup-password" label={authT(lang,'password')} lang={lang} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} hint={authT(lang,'minimumPasswordHint')} error={fieldError.password ? authT(lang,fieldError.password) : undefined} required minLength={8} disabled={loading}/>
      <p className="text-xs leading-relaxed text-muted-foreground">{authT(lang,'termsPrefix')} <Link href="/terms" target="_blank" className="font-medium underline">{authT(lang,'terms')}</Link> {authT(lang,'and')} <Link href="/privacy" target="_blank" className="font-medium underline">{authT(lang,'privacy')}</Link></p>
      <div className="flex gap-3 pt-1"><button type="button" onClick={()=>setStep(2)} disabled={loading} className={secondaryClass}><ArrowLeft className="size-4 rtl:rotate-180" aria-hidden/>{authT(lang,'back')}</button><AuthAction type="submit" loading={loading}>{loading?(authT(lang,'creating')):(authT(lang,'createAccount'))}</AuthAction></div>
    </form>}
    <p className="mt-6 text-center text-sm text-muted-foreground">{authT(lang,'alreadyHaveAccount')} <Link href={signIn} className="font-semibold text-[#0758A7] dark:text-[#9AD9FF] hover:underline">{authT(lang,'signIn')}</Link></p>
  </div>
}
