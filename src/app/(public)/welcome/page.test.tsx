import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import WelcomePage from './page'

const { language } = vi.hoisted(() => ({ language: { value: 'sw' } }))
vi.mock('@/store', () => ({ useLangStore: (select: (s: { lang: string }) => unknown) => select({ lang: language.value }) }))
vi.mock('@/components/layout/LanguageSwitcher', () => ({ default: () => null }))
vi.mock('@/lib/supabase/client', () => ({createClient: () => ({auth:{}})}))

describe('welcome account access', () => {
  it('shows the logo and mounts the real Kiswahili account form', async () => {
    language.value='sw'
    render(<WelcomePage />)
    const logo = screen.getByRole('img', { name: 'Zanshop' })
    expect(logo).toBeVisible()
    expect(screen.queryByText(/Zanzibar · Tanzania/i)).not.toBeInTheDocument()
    expect(logo).toHaveAttribute('viewBox', '0 0 400 272')
    expect(logo.querySelector('.journey-rider .journey-bag image')).toHaveAttribute('href','/zanshop-bag-photo.webp')
    expect(logo.querySelectorAll('.journey-wheel')).toHaveLength(2)
    expect(logo.querySelector('.journey-map')).toBeInTheDocument()
    expect(logo.querySelectorAll('.journey-fold')).toHaveLength(3)
    expect(logo.querySelector('.journey-progress')).toHaveAttribute('d','M75.26 93.54L99.99 111.33L142.4 110.67L147.86 113.89L148.26 125L180.5 119.5L182.8 132.08L196 136.4L248.01 145.69L276.34 171.93L312.2 170.08')
    expect(logo.querySelector('.journey-trail')).toHaveAttribute('stroke-dasharray','5 4')
    expect(logo.querySelector('.journey-destination text')).toHaveTextContent('B')
    expect(logo.querySelector('.journey-rider .journey-cargo-rack')).toBeInTheDocument()
    expect(logo.querySelector('.journey-rider .journey-bag image')).toHaveAttribute('y','66')
    expect(logo.querySelector('.journey-arrival .journey-tick')).toBeInTheDocument()
    expect(logo.querySelector('image[href="/zanshop-wordmark-blue.svg"]')).toBeInTheDocument()
    expect(logo.querySelector('text[x="75.26"]')).toHaveTextContent('A')
    expect(screen.getByRole('link', { name: 'Ingia' })).toHaveAttribute('href', '/onboarding?mode=signin')
    expect(screen.getByRole('link', { name: 'Fungua akaunti' })).toHaveAttribute('href', '/onboarding?mode=signup')
    expect(screen.getByRole('link', { name: 'Endelea bila akaunti' })).toHaveAttribute('href', '/?browse=1')
    await waitFor(()=>expect(screen.getByLabelText('Barua pepe')).toBeEnabled())
    expect(screen.getByLabelText('Nywila',{exact:true})).toBeEnabled()
    expect(screen.getByRole('button',{name:'Ingia'})).toBeEnabled()
    expect(screen.getByRole('link',{name:'Umesahau nywila?'})).toHaveAttribute('href','/forgot-password')
  })
  it.each([
    ['en','Sign in','Create account','Continue as a guest','Welcome back.'],
    ['fr','Se connecter','Créer un compte','Continuer sans compte','Bon retour.'],
    ['ar','تسجيل الدخول','إنشاء حساب','المتابعة دون حساب','مرحبًا بعودتك.'],
  ])('localizes the %s actual login without changing destinations',(lang,signin,signup,guest,heading)=>{
    language.value=lang
    render(<WelcomePage />)
    expect(screen.getByRole('heading',{name:heading})).toBeInTheDocument()
    expect(screen.getByRole('link',{name:signin})).toHaveAttribute('href','/onboarding?mode=signin')
    expect(screen.getByRole('button',{name:signin})).toBeEnabled()
    for(const link of screen.getAllByRole('link',{name:signup})) expect(link).toHaveAttribute('href','/onboarding?mode=signup')
    expect(screen.getByRole('link',{name:guest})).toHaveAttribute('href','/?browse=1')
  })
})
