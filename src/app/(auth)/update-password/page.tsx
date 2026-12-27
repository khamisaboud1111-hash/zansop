'use client'

import { authT, type AuthCopyKey } from '@/i18n/auth-copy'

import { Suspense, useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useLangStore } from '@/store'
import { createClient } from '@/lib/supabase/client'
import { accountDestination, isAccountRole, onboardingHref, safeReturnPath } from '@/lib/auth/navigation'
import { AuthAction, InlineAuthError, PasswordField, secondaryClass } from '@/components/onboarding/AuthControls'
import { PageLoader } from '@/components/ui'

function UpdatePasswordForm(){
  const lang = useLangStore(s=>s.lang)
  const redirect=safeReturnPath(useSearchParams().get('redirect'))
  const router=useRouter()
  const [password,setPassword]=useState('')
  const [confirm,setConfirm]=useState('')
  const [loading,setLoading]=useState(false)
  const [problem,setProblem]=useState<AuthCopyKey | ''>('')
  const [ready,setReady]=useState<'checking'|'valid'|'invalid'>('checking')
  const [confirmError,setConfirmError]=useState<AuthCopyKey | ''>('')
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
    if(password!==confirm){setConfirmError('mismatch');return}
    busy.current=true;setLoading(true)
    try{
      const supabase=createClient()
      const {data,error}=await supabase.auth.updateUser({password})
      if(error||!data.user){setProblem('changePasswordFailed');return}
      const {data:profile}=await supabase.from('profiles').select('role').eq('id',data.user.id).maybeSingle()
      setPassword('');setConfirm('')
      router.replace(profile&&isAccountRole(profile.role)?accountDestination(profile.role,redirect):'/')
      router.refresh()
    }catch{setProblem('resetNetworkError')}
    finally{busy.current=false;setLoading(false)}
  }
  if(ready==='checking')return <p role="status" className="text-sm text-muted-foreground">{authT(lang,'checkingLink')}</p>
  if(ready==='invalid')return <div className="space-y-4">
    <h1 className="text-3xl font-semibold">{authT(lang,'expiredLink')}</h1>
    <p className="text-sm text-muted-foreground">{authT(lang,'requestResetLink')}</p>
    <Link className={secondaryClass+' w-full'} href={'/forgot-password'+(redirect?'?redirect='+encodeURIComponent(redirect):'')}>{authT(lang,'requestNewLink')}</Link>
    <Link className="block text-center text-sm font-semibold text-teal-700 dark:text-teal-300 hover:underline" href={onboardingHref('signin',{redirect})}>{authT(lang,'signIn')}</Link>
  </div>
  return <div className="space-y-5"><div><h1 className="text-3xl font-semibold">{authT(lang,'newPasswordTitle')}</h1><p className="mt-2 text-sm text-muted-foreground">{authT(lang,'minimumPassword')}</p></div>
    <form onSubmit={handleSubmit} className="space-y-4">
      {problem&&<InlineAuthError>{problem && authT(lang,problem)}</InlineAuthError>}
      <PasswordField id="new-password" label={authT(lang,'newPassword')} lang={lang} autoComplete="new-password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} disabled={loading} required/>
      <PasswordField id="confirm-password" label={authT(lang,'confirmPassword')} lang={lang} autoComplete="new-password" minLength={8} value={confirm} onChange={e=>setConfirm(e.target.value)} error={confirmError && authT(lang,confirmError)} disabled={loading} required/>
      <AuthAction type="submit" loading={loading}>{loading?(authT(lang,'updating')):(authT(lang,'updatePassword'))}</AuthAction>
    </form>
  </div>
}
export default function UpdatePasswordPage(){return <Suspense fallback={<PageLoader/>}><UpdatePasswordForm/></Suspense>}
