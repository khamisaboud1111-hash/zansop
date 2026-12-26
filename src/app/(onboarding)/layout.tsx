import type { Metadata } from 'next'
import OnboardingShell from '@/components/onboarding/OnboardingShell'

export const metadata: Metadata = {
  title: 'Welcome to Zanshop',
  description: 'Create an account or sign in to shop, sell and deliver in Zanzibar.',
}
export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return <OnboardingShell>{children}</OnboardingShell>
}
