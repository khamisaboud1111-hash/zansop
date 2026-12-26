import {fireEvent,render,screen,waitFor} from '@testing-library/react'
import {describe,it,expect,vi,beforeEach} from 'vitest'
import ForgotPasswordPage from './page'
const mocks=vi.hoisted(()=>({reset:vi.fn()}))
vi.mock('next/navigation',()=>({useSearchParams:()=>new URLSearchParams({redirect:'/checkout?seller=s1'})}))
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({auth:{resetPasswordForEmail:mocks.reset}})}))
vi.mock('@/store',()=>({useLangStore:(selector:Function)=>selector({lang:'en'})}))
describe('recovery request',()=>{
  beforeEach(()=>vi.resetAllMocks())
  it('preserves checkout and does not assert an account exists',async()=>{
    mocks.reset.mockResolvedValue({error:null})
    render(<ForgotPasswordPage/>)
    fireEvent.change(screen.getByLabelText('Email'),{target:{value:'USER@example.com'}})
    fireEvent.click(screen.getByRole('button',{name:'Send reset link'}))
    await waitFor(()=>expect(screen.getByRole('status')).toHaveTextContent(/if an account exists/i))
    expect(mocks.reset).toHaveBeenCalledWith('user@example.com',expect.objectContaining({
      redirectTo:expect.stringContaining('next=%2Fupdate-password%3Fredirect%3D%252Fcheckout%253Fseller%253Ds1')
    }))
  })
  it('allows retry after network rejection instead of remaining disabled',async()=>{
    mocks.reset.mockRejectedValue(new Error('network'))
    render(<ForgotPasswordPage/>)
    fireEvent.change(screen.getByLabelText('Email'),{target:{value:'user@example.com'}})
    fireEvent.click(screen.getByRole('button',{name:'Send reset link'}))
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not send/i)
    expect(screen.getByRole('button',{name:'Send reset link'})).toBeEnabled()
  })
})
