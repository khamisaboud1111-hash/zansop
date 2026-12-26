import { redirect } from 'next/navigation'
import { onboardingHref } from '@/lib/auth/navigation'
export default function LoginRedirect({ searchParams }: { searchParams: Record<string,string|string[]|undefined> }) {
  const target = typeof searchParams.redirect === 'string' ? searchParams.redirect : undefined
  const error = typeof searchParams.error === 'string' ? searchParams.error : undefined
  redirect(onboardingHref('signin',{redirect:target,error}))
}
