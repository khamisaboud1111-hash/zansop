import {fireEvent,render,screen,waitFor} from '@testing-library/react'
import {describe,it,expect,vi,beforeEach} from 'vitest'
import UpdatePasswordPage from './page'
const mocks=vi.hoisted(()=>({getUser:vi.fn(),update:vi.fn(),profile:vi.fn(),replace:vi.fn(),refresh:vi.fn()}))
vi.mock('next/navigation',()=>({useSearchParams:()=>new URLSearchParams({redirect:'/checkout?seller=s1'}),useRouter:()=>({replace:mocks.replace,refresh:mocks.refresh})}))
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({auth:{getUser:mocks.getUser,updateUser:mocks.update},from:()=>({select:()=>({eq:()=>({maybeSingle:mocks.profile})})})})}))
vi.mock('@/store',()=>({useLangStore:(selector:Function)=>selector({lang:'en'})}))
describe('password reset',()=>{
  beforeEach(()=>vi.resetAllMocks())
  it('blocks expired sessions and offers another reset',async()=>{
    mocks.getUser.mockResolvedValue({data:{user:null},error:null})
    render(<UpdatePasswordPage/>)
    expect(await screen.findByText('This link is no longer valid.')).toBeInTheDocument()
    expect(screen.getByRole('link',{name:'Request a new link'})).toHaveAttribute('href','/forgot-password?redirect=%2Fcheckout%3Fseller%3Ds1')
    expect(mocks.update).not.toHaveBeenCalled()
  })
  it('validates matching passwords before applying update and continues checkout',async()=>{
    mocks.getUser.mockResolvedValue({data:{user:{id:'u1'}},error:null})
    mocks.update.mockResolvedValue({data:{user:{id:'u1'}},error:null})
    mocks.profile.mockResolvedValue({data:{role:'buyer'},error:null})
    render(<UpdatePasswordPage/>)
    fireEvent.change(await screen.findByLabelText('New password',{exact:true}),{target:{value:'newpass123'}})
    fireEvent.change(screen.getByLabelText('Confirm password'),{target:{value:'otherpass123'}})
    fireEvent.click(screen.getByRole('button',{name:'Update password'}))
    expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match.')
    expect(mocks.update).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Confirm password'),{target:{value:'newpass123'}})
    fireEvent.click(screen.getByRole('button',{name:'Update password'}))
    await waitFor(()=>expect(mocks.replace).toHaveBeenCalledWith('/checkout?seller=s1'))
    expect(mocks.update).toHaveBeenCalledWith({password:'newpass123'})
  })
})
