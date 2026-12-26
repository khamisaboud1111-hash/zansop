import OnboardingShell from '@/components/onboarding/OnboardingShell'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <OnboardingShell>{children}</OnboardingShell>
}
