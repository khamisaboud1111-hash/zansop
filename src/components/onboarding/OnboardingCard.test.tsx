import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import OnboardingCard from './OnboardingCard'

const mocks=vi.hoisted(()=>({
  signUp:vi.fn(),signIn:vi.fn(),resend:vi.fn(),signOut:vi.fn(),single:vi.fn(),replace:vi.fn(),refresh:vi.fn()
}))
vi.mock('next/navigation',()=>({useRouter:()=>({replace:mocks.replace,refresh:mocks.refresh})}))
vi.mock('@/store',()=>({useLangStore:(selector:Function)=>selector({lang:'en'})}))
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
  beforeEach(()=>vi.clearAllMocks())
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
    mocks.signIn.mockResolvedValue({data:{user:{id:'u1'}},error:null})
    mocks.single.mockResolvedValue({data:{role:'buyer'},error:null})
    render(<OnboardingCard initialMode="signin" redirect="/checkout?seller=cc0"/>)
    fireEvent.change(screen.getByLabelText('Email'),{target:{value:'BUYER@EXAMPLE.COM'}})
    fireEvent.change(screen.getByLabelText('Password',{exact:true}),{target:{value:'testpass123'}})
    fireEvent.click(screen.getByRole('button',{name:'Show password'}))
    expect(screen.getByLabelText('Password',{exact:true})).toHaveAttribute('type','text')
    fireEvent.click(screen.getByRole('button',{name:'Sign in'}))
    await waitFor(()=>expect(mocks.replace).toHaveBeenCalledWith('/checkout?seller=cc0'))
    expect(mocks.signIn).toHaveBeenCalledWith({email:'buyer@example.com',password:'testpass123'})
  })
  it('shows explicit unconfirmed-email error rather than invalid credentials',async()=>{
    mocks.signIn.mockResolvedValue({data:{user:null},error:{code:'email_not_confirmed',status:400,message:'Email not confirmed'}})
    render(<OnboardingCard initialMode="signin"/>)
    fireEvent.change(screen.getByLabelText('Email'),{target:{value:'buyer@example.com'}})
    fireEvent.change(screen.getByLabelText('Password',{exact:true}),{target:{value:'testpass123'}})
    fireEvent.click(screen.getByRole('button',{name:'Sign in'}))
    expect(await screen.findByRole('alert')).toHaveTextContent(/verify|confirm/i)
    expect(mocks.replace).not.toHaveBeenCalled()
  })
})
