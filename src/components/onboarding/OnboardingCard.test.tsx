import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import OnboardingCard from './OnboardingCard'

const mocks=vi.hoisted(()=>({
  lang:'en',signUp:vi.fn(),signIn:vi.fn(),resend:vi.fn(),signOut:vi.fn(),single:vi.fn(),replace:vi.fn(),refresh:vi.fn(),fetch:vi.fn(),finishSignIn:vi.fn()
}))
vi.mock('@/lib/auth/finishSignIn',()=>({finishSignIn:mocks.finishSignIn}))
vi.mock('next/navigation',()=>({useRouter:()=>({replace:mocks.replace,refresh:mocks.refresh})}))
vi.mock('@/store',()=>({useLangStore:(selector:Function)=>selector({lang:mocks.lang})}))
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({
  auth:{signUp:mocks.signUp,signInWithPassword:mocks.signIn,resend:mocks.resend,signOut:mocks.signOut},
  from:()=>({select:()=>({eq:()=>({single:mocks.single})})})
})}))

function completeDetails(){
  fireEvent.click(screen.getByRole('button',{name:'Continue'}))
  fireEvent.change(screen.getByLabelText('Full name'),{target:{value:'Juma Hassan'}})
  fireEvent.change(screen.getByLabelText('Phone number'),{target:{value:'0777 000 000'}})
  fireEvent.change(screen.getByLabelText('Email'),{target:{value:'buyer@example.com'}})
  fireEvent.click(screen.getByRole('button',{name:'Continue'}))
  fireEvent.change(screen.getByLabelText('Password',{exact:true}),{target:{value:'testpass123'}})
}
describe('onboarding flows',()=>{
  beforeEach(()=>{mocks.lang='en';vi.clearAllMocks();vi.stubGlobal('fetch',mocks.fetch)})
  afterEach(()=>vi.unstubAllGlobals())
  it('respects seller deep link and preserves entered details on back',()=>{
    render(<OnboardingCard initialMode="signup" initialType="seller"/>)
    expect(screen.getByRole('radio',{name:/seller/i})).toBeChecked()
    fireEvent.click(screen.getByRole('button',{name:'Continue'}))
    fireEvent.change(screen.getByLabelText('Full name'),{target:{value:'Juma Hassan'}})
    fireEvent.click(screen.getByRole('button',{name:'Back'}))
    expect(screen.getByRole('radio',{name:/seller/i})).toBeChecked()
    fireEvent.click(screen.getByRole('button',{name:'Continue'}))
    expect(screen.getByLabelText('Full name')).toHaveValue('Juma Hassan')
  })
  it('shows durable email verification state and preserves role and checkout return URL',async()=>{
    mocks.signUp.mockResolvedValue({data:{user:{id:'u1'},session:null},error:null})
    render(<OnboardingCard initialMode="signup" initialType="rider" redirect="/checkout?seller=cc0"/>)
    completeDetails()
    fireEvent.click(screen.getByRole('button',{name:'Create account'}))
    expect(await screen.findByRole('heading',{name:'Check your email.'})).toBeInTheDocument()
    expect(mocks.signUp).toHaveBeenCalledWith(expect.objectContaining({
      email:'buyer@example.com',options:expect.objectContaining({
        data:{role:'rider',full_name:'Juma Hassan',phone:'+255777000000'},
        emailRedirectTo:expect.stringContaining('next=%2Fcheckout%3Fseller%3Dcc0')
      })
    }))
    expect(screen.getByRole('link',{name:'Already verified? Sign in'})).toHaveAttribute('href',expect.stringContaining('redirect=%2Fcheckout%3Fseller%3Dcc0'))
    expect(mocks.replace).not.toHaveBeenCalled()
  })
  it('routes a confirmed sign-in to original checkout and not malicious redirect',async()=>{
    mocks.fetch.mockResolvedValue({ok:true,status:200,json:async()=>({destination:'/checkout?seller=cc0'})})
    render(<OnboardingCard initialMode="signin" redirect="/checkout?seller=cc0"/>)
    fireEvent.change(screen.getByLabelText('Email'),{target:{value:'BUYER@EXAMPLE.COM'}})
    fireEvent.change(screen.getByLabelText('Password',{exact:true}),{target:{value:'testpass123'}})
    fireEvent.click(screen.getByRole('button',{name:'Show password'}))
    expect(screen.getByLabelText('Password',{exact:true})).toHaveAttribute('type','text')
    fireEvent.click(screen.getByRole('button',{name:'Sign in'}))
    await waitFor(()=>expect(mocks.finishSignIn).toHaveBeenCalledWith('/checkout?seller=cc0'))
    expect(mocks.fetch).toHaveBeenCalledWith('/api/auth/signin',expect.objectContaining({method:'POST',body:JSON.stringify({email:'buyer@example.com',password:'testpass123',redirect:'/checkout?seller=cc0'})}))
  })
  it('shows explicit unconfirmed-email error rather than invalid credentials',async()=>{
    mocks.fetch.mockResolvedValue({ok:false,status:403,json:async()=>({code:'email_not_confirmed'})})
    render(<OnboardingCard initialMode="signin"/>)
    fireEvent.change(screen.getByLabelText('Email'),{target:{value:'buyer@example.com'}})
    fireEvent.change(screen.getByLabelText('Password',{exact:true}),{target:{value:'testpass123'}})
    fireEvent.click(screen.getByRole('button',{name:'Sign in'}))
    expect(await screen.findByRole('alert')).toHaveTextContent(/verify|confirm/i)
    expect(mocks.finishSignIn).not.toHaveBeenCalled()
  })
  it('shows an actionable credential error and keeps the user on sign-in',async()=>{
    mocks.fetch.mockResolvedValue({ok:false,status:401,json:async()=>({code:'invalid_credentials'})})
    render(<OnboardingCard initialMode="signin"/>)
    fireEvent.change(screen.getByLabelText('Email'),{target:{value:'buyer@example.com'}})
    fireEvent.change(screen.getByLabelText('Password',{exact:true}),{target:{value:'wrong-password'}})
    fireEvent.click(screen.getByRole('button',{name:'Sign in'}))
    expect(await screen.findByRole('alert')).toHaveTextContent(/email or password is incorrect/i)
    expect(screen.getByRole('link',{name:'Forgot password?'})).toBeInTheDocument()
    expect(mocks.finishSignIn).not.toHaveBeenCalled()
    await waitFor(()=>expect(screen.getByRole('button',{name:'Sign in'})).not.toBeDisabled())
  })
  it('distinguishes profile failure from wrong password',async()=>{
    mocks.fetch.mockResolvedValue({ok:false,status:409,json:async()=>({code:'account_unavailable'})})
    render(<OnboardingCard initialMode="signin"/>)
    fireEvent.change(screen.getByLabelText('Email'),{target:{value:'buyer@example.com'}})
    fireEvent.change(screen.getByLabelText('Password',{exact:true}),{target:{value:'testpass123'}})
    fireEvent.click(screen.getByRole('button',{name:'Sign in'}))
    expect(await screen.findByRole('alert')).toHaveTextContent(/password was accepted/i)
    expect(mocks.finishSignIn).not.toHaveBeenCalled()
  })
  it('retains typed credentials and translates an already visible error on locale changes',async()=>{
    mocks.fetch.mockResolvedValue({ok:false,status:401,json:async()=>({code:'invalid_credentials'})})
    const {rerender}=render(<OnboardingCard initialMode="signin"/>)
    fireEvent.change(screen.getByLabelText('Email'),{target:{value:'buyer@example.com'}})
    fireEvent.change(screen.getByLabelText('Password',{exact:true}),{target:{value:'wrong-password'}})
    fireEvent.click(screen.getByRole('button',{name:'Sign in'}))
    expect(await screen.findByRole('alert')).toHaveTextContent(/incorrect/)
    mocks.lang='sw'
    rerender(<OnboardingCard initialMode="signin"/>)
    expect(screen.getByRole('alert')).toHaveTextContent(/si sahihi/)
    expect(screen.getByLabelText('Barua pepe')).toHaveValue('buyer@example.com')
    mocks.lang='fr'
    rerender(<OnboardingCard initialMode="signin"/>)
    expect(screen.getByRole('alert')).toHaveTextContent(/incorrect/)
    expect(screen.getByLabelText('Adresse e-mail')).toHaveValue('buyer@example.com')
    mocks.lang='ar'
    rerender(<OnboardingCard initialMode="signin"/>)
    expect(screen.getByRole('alert')).toHaveTextContent('غير صحيحة')
    expect(screen.getByRole('button',{name:'إظهار كلمة المرور'})).toBeInTheDocument()
  })
  it('translates registration roles and field errors without losing the selected step',()=>{
    mocks.lang='fr'
    const {rerender}=render(<OnboardingCard initialMode="signup" initialType="seller"/>)
    expect(screen.getByRole('radio',{name:/vendeur/i})).toBeChecked()
    fireEvent.click(screen.getByRole('button',{name:'Continuer'}))
    fireEvent.click(screen.getByRole('button',{name:'Continuer'}))
    expect(screen.getByText('Saisissez votre nom complet.')).toBeInTheDocument()
    mocks.lang='ar'
    rerender(<OnboardingCard initialMode="signup" initialType="seller"/>)
    expect(screen.getByLabelText('الاسم الكامل')).toBeInTheDocument()
    expect(screen.getByText('أدخل اسمك الكامل.')).toBeInTheDocument()
  })
})
