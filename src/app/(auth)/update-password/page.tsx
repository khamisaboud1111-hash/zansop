'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useLangStore } from '@/store'
import { createClient } from '@/lib/supabase/client'
import { accountDestination, isAccountRole, onboardingHref, safeReturnPath } from '@/lib/auth/navigation'
import { AuthAction, InlineAuthError, PasswordField, secondaryClass } from '@/components/onboarding/AuthControls'
import { PageLoader } from '@/components/ui'

function UpdatePasswordForm(){
  const sw=useLangStore(s=>s.lang)==='sw'
  const redirect=safeReturnPath(useSearchParams().get('redirect'))
  const router=useRouter()
  const [password,setPassword]=useState('')
  const [confirm,setConfirm]=useState('')
  const [loading,setLoading]=useState(false)
  const [problem,setProblem]=useState('')
  const [ready,setReady]=useState<'checking'|'valid'|'invalid'>('checking')
  const [confirmError,setConfirmError]=useState('')
  const busy=useRef(false)
  useEffect(()=>{
    let live=true
    async function checkSession() {
      try {
        const {data,error}=await createClient().auth.getUser()
        if(live)setReady(!error&&data.user?'valid':'invalid')
      }catch{if(live)setReady('invalid')}
    }
    void checkSession()
    return ()=>{live=false}
  },[])
  async function handleSubmit(e:React.FormEvent){
    e.preventDefault()
    if(busy.current || password.length<8)return
    setConfirmError('');setProblem('')
    if(password!==confirm){setConfirmError(sw?'Nywila hazifanani.':'Passwords do not match.');return}
    busy.current=true;setLoading(true)
    try{
      const supabase=createClient()
      const {data,error}=await supabase.auth.updateUser({password})
      if(error||!data.user){setProblem(sw?'Nywila haikubadilishwa. Omba kiungo kipya ikiwa kimeisha.':'Password could not be changed. Request another link if it has expired.');return}
      const {data:profile}=await supabase.from('profiles').select('role').eq('id',data.user.id).maybeSingle()
      setPassword('');setConfirm('')
      router.replace(profile&&isAccountRole(profile.role)?accountDestination(profile.role,redirect):'/')
      router.refresh()
    }catch{setProblem(sw?'Hitilafu ya mtandao. Jaribu tena.':'A network error occurred. Please try again.')}
    finally{busy.current=false;setLoading(false)}
  }
  if(ready==='checking')return <p role="status" className="text-sm text-muted-foreground">{sw?'Inakagua kiungo…':'Checking your link…'}</p>
  if(ready==='invalid')return <div className="space-y-4">
    <h1 className="text-3xl font-semibold">{sw?'Kiungo hakifanyi kazi.':'This link is no longer valid.'}</h1>
    <p className="text-sm text-muted-foreground">{sw?'Omba kiungo kipya cha nywila au ingia tena.':'Request a new reset link or sign in again.'}</p>
    <Link className={secondaryClass+' w-full'} href={'/forgot-password'+(redirect?'?redirect='+encodeURIComponent(redirect):'')}>{sw?'Omba kiungo kipya':'Request a new link'}</Link>
    <Link className="block text-center text-sm font-semibold text-teal-700 dark:text-teal-300 hover:underline" href={onboardingHref('signin',{redirect})}>{sw?'Ingia':'Sign in'}</Link>
  </div>
  return <div className="space-y-5"><div><h1 className="text-3xl font-semibold">{sw?'Weka nywila mpya.':'Set a new password.'}</h1><p className="mt-2 text-sm text-muted-foreground">{sw?'Tumia herufi 8 au zaidi.':'Use at least 8 characters.'}</p></div>
    <form onSubmit={handleSubmit} className="space-y-4">
      {problem&&<InlineAuthError>{problem}</InlineAuthError>}
      <PasswordField id="new-password" label={sw?'Nywila mpya':'New password'} sw={sw} autoComplete="new-password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} disabled={loading} required/>
      <PasswordField id="confirm-password" label={sw?'Thibitisha nywila':'Confirm password'} sw={sw} autoComplete="new-password" minLength={8} value={confirm} onChange={e=>setConfirm(e.target.value)} error={confirmError} disabled={loading} required/>
      <AuthAction type="submit" loading={loading}>{loading?(sw?'Inasasisha…':'Updating…'):(sw?'Sasisha nywila':'Update password')}</AuthAction>
    </form>
  </div>
}
export default function UpdatePasswordPage(){return <Suspense fallback={<PageLoader/>}><UpdatePasswordForm/></Suspense>}
