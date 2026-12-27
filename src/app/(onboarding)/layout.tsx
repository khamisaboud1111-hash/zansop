import { cookies } from 'next/headers'
import type { Metadata } from 'next'
import OnboardingShell from '@/components/onboarding/OnboardingShell'

export function generateMetadata(): Metadata {
  const preferred=cookies().get('lang')?.value
  const lang=preferred==='en'||preferred==='fr'||preferred==='ar'?preferred:'sw'
  return {
    sw:{title:'Karibu Zanshop',description:'Fungua akaunti au ingia ili kununua, kuuza na kusafirisha bidhaa Zanzibar.'},
    en:{title:'Welcome to Zanshop',description:'Create an account or sign in to shop, sell and deliver in Zanzibar.'},
    fr:{title:'Bienvenue sur Zanshop',description:'Créez un compte ou connectez-vous pour acheter, vendre et livrer à Zanzibar.'},
    ar:{title:'مرحباً بك في زانشوب',description:'أنشئ حساباً أو سجّل الدخول للتسوق والبيع والتوصيل في زنجبار.'},
  }[lang]
}
export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return <OnboardingShell>{children}</OnboardingShell>
}
