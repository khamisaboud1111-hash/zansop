'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import OnboardingCard from '@/components/onboarding/OnboardingCard'
import { isSignupRole, safeReturnPath } from '@/lib/auth/navigation'
import { PageLoader } from '@/components/ui'

function OnboardingInner() {
  const params = useSearchParams()
  const mode = params.get('mode') === 'signin' ? 'signin' : 'signup'
  const type = params.get('type')
  const role = isSignupRole(type) ? type : undefined
  const redirect = safeReturnPath(params.get('redirect'))
  const errorCode = params.get('error') ?? undefined
  return <OnboardingCard key={mode+'-'+(role ?? '')} initialMode={mode} initialType={role} redirect={redirect} errorCode={errorCode}/>
}

export default function OnboardingPage() {
  return <Suspense fallback={<PageLoader/>}><OnboardingInner/></Suspense>
}
