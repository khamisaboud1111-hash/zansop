import { redirect } from 'next/navigation'
import { onboardingHref, isSignupRole } from '@/lib/auth/navigation'
export default function RegisterRedirect({ searchParams }: { searchParams: Record<string,string|string[]|undefined> }) {
  const target = typeof searchParams.redirect === 'string' ? searchParams.redirect : undefined
  const role = isSignupRole(searchParams.type) ? searchParams.type : undefined
  redirect(onboardingHref('signup',{redirect:target,role}))
}
