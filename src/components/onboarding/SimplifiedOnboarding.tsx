'use client'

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
  { id: 'buyer' as const, swLabel: 'Mnunuzi', enLabel: 'Buyer', icon: ShoppingBag, swDesc: 'Nunua bidhaa na fuatilia maagizo yako.', enDesc: 'Shop products and track your orders.' },
  { id: 'seller' as const, swLabel: 'Muuzaji', enLabel: 'Seller', icon: Store, swDesc: 'Fungua duka na uza bidhaa zako.', enDesc: 'Create a store and sell your products.' },
  { id: 'rider' as const, swLabel: 'Dereva', enLabel: 'Driver', icon: Bike, swDesc: 'Omba kazi ya usafirishaji wa bidhaa.', enDesc: 'Apply to deliver orders.' },
]

export function SimplifiedOnboarding({ initialRole = 'buyer', redirect }: {initialRole?: SignupRole; redirect?: string}) {
  const router = useRouter()
  const sw = useLangStore(s=>s.lang)==='sw'
  const [step,setStep] = useState<Step>(1)
  const [role,setRole] = useState<SignupRole>(initialRole)
  const [name,setName] = useState('')
  const [phone,setPhone] = useState('')
  const [email,setEmail] = useState('')
  const [password,setPassword] = useState('')
  const [loading,setLoading] = useState(false)
  const [problem,setProblem] = useState('')
  const [fieldError,setFieldError] = useState<Record<string,string>>({})
  const [verifiedEmailPending,setVerifiedEmailPending] = useState(false)
  const [resendMessage,setResendMessage] = useState('')
  const busy=useRef(false)
  const stepHeading=useRef<HTMLHeadingElement>(null)
  const hasChanged=useRef(false)
  const titles = sw ? ['Aina ya akaunti','Taarifa zako','Weka nywila'] : ['Account type','Your details','Set a password']

  useEffect(()=>{
    if (hasChanged.current) stepHeading.current?.focus()
    hasChanged.current=true
  },[step,verifiedEmailPending])

  function advance(e:React.FormEvent) {
    e.preventDefault()
    if (step===1) { setStep(2); return }
    const errors:Record<string,string> = {}
    if (name.trim().length<2) errors.name=sw?'Weka jina lako kamili.':'Enter your full name.'
    if (!normalizePhone(phone)) errors.phone=sw?'Weka namba halali ya simu.':'Enter a valid phone number.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email=sw?'Weka barua pepe halali.':'Enter a valid email address.'
    setFieldError(errors)
    if (!Object.keys(errors).length) setStep(3)
  }

  async function submit(e:React.FormEvent) {
    e.preventDefault()
    if (busy.current) return
    if (password.length<8) {setFieldError({password: sw?'Tumia herufi 8 au zaidi.':'Use at least 8 characters.'});return}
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
        setProblem(error.status===429 ? (sw?'Subiri kidogo kabla ya kujaribu tena.':'Please wait before trying again.') : error.code==='user_already_exists' ? (sw?'Barua pepe hii imekwisha tumika. Ingia badala yake.':'That email is already registered. Sign in instead.') : (sw?'Imeshindikana kufungua akaunti. Jaribu tena.':'Could not create your account. Please try again.'))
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
        setProblem(sw?'Akaunti imefunguliwa lakini wasifu haukupatikana. Jaribu kuingia.':'Account created, but we could not load your profile. Please sign in.')
        return
      }
      navigating=true;router.replace(accountDestination(profile.role,redirect,true));router.refresh()
    } catch {
      setProblem(sw?'Hitilafu ya mtandao. Jaribu tena.':'Network error. Please try again.')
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
      setResendMessage(sw?'Kiungo kipya kimetumwa.':'A new confirmation link has been sent.')
    } catch {
      setProblem(sw?'Kiungo hakikutumwa. Subiri kidogo kisha ujaribu tena.':'Could not send another link. Wait a moment and try again.')
    } finally {
      busy.current=false;setLoading(false)
    }
  }

  const signIn=onboardingHref('signin',{redirect,role})
  if(verifiedEmailPending) return <div className="space-y-5">
    <div className="grid size-14 place-items-center rounded-2xl bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-200"><MailCheck aria-hidden className="size-7"/></div>
    <h1 ref={stepHeading} tabIndex={-1} className="text-3xl font-semibold focus:outline-none">{sw?'Angalia barua pepe yako.':'Check your email.'}</h1>
    <p className="text-sm text-muted-foreground">{sw?'Fungua kiungo cha uthibitisho kilichotumwa kwa':'Open the confirmation link sent to'} <strong className="break-all text-foreground">{email.trim().toLowerCase()}</strong> {sw?'kwenye kifaa hiki, ili kukamilisha akaunti.':'on this device to finish creating your account.'}</p>
    <Link href={signIn} className={secondaryClass+' w-full'}>{sw?'Tayari umethibitisha? Ingia':'Already verified? Sign in'} <ArrowRight className="size-4" aria-hidden/></Link>
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-sm text-muted-foreground">{sw?'Hujaipokea? Angalia folda ya spam.':'Didn’t get it? Check your spam folder.'}</p>
      <button type="button" disabled={loading} onClick={resend} className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-teal-700 dark:text-teal-300 hover:underline disabled:opacity-50">{loading?(sw?'Inatuma…':'Sending…'):(sw?'Tuma kiungo tena':'Resend confirmation link')}</button>
      {resendMessage&&<p role="status" className="text-sm text-teal-700 dark:text-teal-300">{resendMessage}</p>}
      {problem&&<InlineAuthError>{problem}</InlineAuthError>}
    </div>
  </div>

  return <div>
    <div className="mb-6">
      <div role="progressbar" aria-label={sw?'Hatua za usajili':'Registration progress'} aria-valuemin={1} aria-valuemax={3} aria-valuenow={step} className="mb-3 flex gap-1.5">
        {[1,2,3].map(n=><span key={n} className={cn('h-1.5 flex-1 rounded-full motion-safe:transition-colors',n<=step?'bg-teal-700 dark:bg-teal-400':'bg-muted')}/>)}
      </div>
      <p className="mb-2 text-xs font-medium text-muted-foreground">{sw?'Hatua':'Step'} {step}/3 · {titles[step-1]}</p>
      <h1 ref={stepHeading} tabIndex={-1} className="text-[1.9rem] font-semibold tracking-tight focus:outline-none sm:text-[2.25rem]">
        {step===1?(sw?'Tuanze.':'Let’s get started.'):step===2?(sw?'Tueleze kukuhusu.':'Tell us about yourself.'):(sw?'Linda akaunti yako.':'Secure your account.')}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">{step===1?(sw?'Chagua jinsi utakavyotumia Zanshop.':'Choose how you want to use Zanshop.'):step===2?(sw?'Taarifa hizi zitakusaidia kutumia akaunti yako.':'Use your real details so we can help with your account.'):(sw?'Tumia nywila ambayo hujatumia mahali pengine.':'Choose a password you don’t use anywhere else.')}</p>
    </div>
    {step===1 && <form onSubmit={advance} className="space-y-5">
      <fieldset className="space-y-2.5" aria-label={titles[0]}>
        {ROLES.map(r=>{
          const Icon=r.icon;const selected=role===r.id
          return <label key={r.id} className={cn('flex min-h-[76px] cursor-pointer items-center gap-3 rounded-2xl border bg-card p-3.5 transition-colors focus-within:ring-2 focus-within:ring-teal-600', selected?'border-teal-600 bg-teal-50 dark:bg-teal-950/40':'border-border hover:border-teal-600/50')}>
            <input type="radio" name="accountRole" value={r.id} checked={selected} onChange={()=>setRole(r.id)} className="sr-only"/>
            <span className={cn('grid size-11 shrink-0 place-items-center rounded-xl',selected?'bg-teal-700 text-white':'bg-muted text-muted-foreground')}><Icon className="size-5" aria-hidden/></span>
            <span className="flex-1"><span className="block font-semibold text-foreground">{sw?r.swLabel:r.enLabel}</span><span className="block text-xs leading-relaxed text-muted-foreground">{sw?r.swDesc:r.enDesc}</span></span>
            <span className={cn('grid size-5 shrink-0 place-items-center rounded-full border',selected?'border-teal-700 bg-teal-700 text-white':'border-muted-foreground/50')}>{selected&&<Check className="size-3.5" aria-hidden/>}</span>
          </label>
        })}
      </fieldset>
      <AuthAction type="submit">{sw?'Endelea':'Continue'} <ArrowRight aria-hidden className="size-4"/></AuthAction>
    </form>}
    {step===2 && <form onSubmit={advance} noValidate className="space-y-4">
      <AuthField id="signup-name" label={sw?'Jina kamili':'Full name'} autoComplete="name" value={name} onChange={e=>setName(e.target.value)} error={fieldError.name} required placeholder="Juma Hassan"/>
      <AuthField id="signup-phone" label={sw?'Namba ya simu':'Phone number'} type="tel" autoComplete="tel" inputMode="tel" value={phone} onChange={e=>setPhone(e.target.value)} error={fieldError.phone} hint={sw?'Mfano: 0777 000 000':'Example: 0777 000 000'} required placeholder="+255"/>
      <AuthField id="signup-email" label={sw?'Barua pepe':'Email'} type="email" autoComplete="email" inputMode="email" value={email} onChange={e=>setEmail(e.target.value)} error={fieldError.email} placeholder="you@example.com" required/>
      <div className="flex gap-3 pt-1"><button type="button" onClick={()=>setStep(1)} className={secondaryClass}><ArrowLeft className="size-4" aria-hidden/>{sw?'Rudi':'Back'}</button><AuthAction type="submit">{sw?'Endelea':'Continue'}<ArrowRight className="size-4" aria-hidden/></AuthAction></div>
    </form>}
    {step===3 && <form onSubmit={submit} className="space-y-4">
      {problem&&<InlineAuthError>{problem}</InlineAuthError>}
      <PasswordField id="signup-password" label={sw?'Nywila':'Password'} sw={sw} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} hint={sw?'Vibambo 8 au zaidi.':'At least 8 characters.'} error={fieldError.password} required minLength={8} disabled={loading}/>
      <p className="text-xs leading-relaxed text-muted-foreground">{sw?'Kwa kufungua akaunti unakubali':'By creating an account you agree to the'} <Link href="/terms" target="_blank" className="font-medium underline">{sw?'Masharti':'Terms'}</Link> {sw?'na':'and'} <Link href="/privacy" target="_blank" className="font-medium underline">{sw?'Sera ya Faragha.':'Privacy Policy.'}</Link></p>
      <div className="flex gap-3 pt-1"><button type="button" onClick={()=>setStep(2)} disabled={loading} className={secondaryClass}><ArrowLeft className="size-4" aria-hidden/>{sw?'Rudi':'Back'}</button><AuthAction type="submit" loading={loading}>{loading?(sw?'Inafungua…':'Creating…'):(sw?'Fungua akaunti':'Create account')}</AuthAction></div>
    </form>}
    <p className="mt-6 text-center text-sm text-muted-foreground">{sw?'Tayari una akaunti?':'Already have an account?'} <Link href={signIn} className="font-semibold text-teal-700 dark:text-teal-300 hover:underline">{sw?'Ingia':'Sign in'}</Link></p>
  </div>
}
