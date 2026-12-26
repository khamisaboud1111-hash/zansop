import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const mocks=vi.hoisted(()=>({
  from:vi.fn(), read:vi.fn(), update:vi.fn(), insert:vi.fn(), mutation:vi.fn(), success:vi.fn(), error:vi.fn(),
}))
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({from:mocks.from})}))
vi.mock('react-hot-toast',()=>({default:{success:mocks.success,error:mocks.error}}))
import AdminSellersPage from './page'
import { StoresProvider } from '@/store/StoresProvider'

const seller={id:'s1',user_id:'u1',store_name:'Test store',status:'pending',whatsapp_number:'255123456789',created_at:'2026-01-01',average_rating:0,profile:{full_name:'Test seller',email:'test@example.invalid'}}

beforeEach(()=>{
  vi.clearAllMocks()
  mocks.read.mockResolvedValue({data:[seller],error:null})
  mocks.mutation.mockResolvedValue({data:null,error:null})
  mocks.insert.mockResolvedValue({error:null})
  mocks.from.mockImplementation((table)=>{
    if(table==='notifications')return {insert:mocks.insert}
    const query={
      select:vi.fn(()=>query),order:vi.fn(()=>query),eq:vi.fn(()=>query),range:mocks.read,
      update:mocks.update,maybeSingle:mocks.mutation
    }
    mocks.update.mockImplementation(()=>query)
    return query
  })
})
describe('admin seller queue',()=>{
  it('shows an actual error and never success or seller notification for a zero-row update',async()=>{
    const user=userEvent.setup()
    render(<StoresProvider><AdminSellersPage/></StoresProvider>)
    await screen.findByText('Test store')
    await user.click(screen.getByRole('button',{name:'Idhinisha'}))
    const dialog=screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button',{name:'Idhinisha'}))
    await waitFor(()=>expect(mocks.error).toHaveBeenCalledWith('Hali haikubadilishwa. Hakiki rekodi na ujaribu tena.'))
    expect(mocks.success).not.toHaveBeenCalled()
    expect(mocks.insert).not.toHaveBeenCalled()
  })
  it('confirms before updating and notifies only after the affected row is returned',async()=>{
    mocks.mutation.mockResolvedValue({data:{id:'s1',status:'approved'},error:null})
    const user=userEvent.setup()
    render(<StoresProvider><AdminSellersPage/></StoresProvider>)
    await screen.findByText('Test store')
    await user.click(screen.getByRole('button',{name:'Idhinisha'}))
    expect(mocks.update).not.toHaveBeenCalled()
    await user.click(within(screen.getByRole('dialog')).getByRole('button',{name:'Idhinisha'}))
    await waitFor(()=>expect(mocks.success).toHaveBeenCalled())
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({status:'approved'}))
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({user_id:'u1',type:'seller_approved'}))
  })
  it('shows an error with retry, not an empty queue, when data fetch fails',async()=>{
    mocks.read.mockResolvedValue({data:null,error:{message:'network unavailable'}})
    render(<StoresProvider><AdminSellersPage/></StoresProvider>)
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.queryByText('Hakuna wauuzaji')).not.toBeInTheDocument()
  })
})
