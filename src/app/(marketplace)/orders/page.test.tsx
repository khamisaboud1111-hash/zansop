import { render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import OrdersPage from './page'

const mocks=vi.hoisted(()=>({orders:vi.fn(),profile:vi.fn(),replace:vi.fn(),refetch:vi.fn()}))
vi.mock('@/hooks/useOrders',()=>({useBuyerOrders:mocks.orders}))
vi.mock('@/hooks/useUser',()=>({useUser:mocks.profile}))
vi.mock('next/navigation',()=>({useRouter:()=>({replace:mocks.replace})}))
vi.mock('@/store',()=>({useLangStore:(selector:Function)=>selector({lang:'en'})}))

const fixtures=[
 {id:'order-current-one',status:'out_for_delivery',total_amount:50000,payment_method:'cod',payment_confirmed:true,created_at:'2026-12-27',items:[{product:{name:'Real product'}}]},
 {id:'order-history-two',status:'delivered',total_amount:20000,payment_method:'cod',payment_confirmed:true,created_at:'2026-12-26',items:[{product:{name:'Previous product'}}]},
]
describe('buyer order overview',()=>{
 beforeEach(()=>{vi.clearAllMocks();mocks.orders.mockReturnValue({orders:fixtures,loading:false,error:null,refetch:mocks.refetch});mocks.profile.mockReturnValue({profile:{id:'buyer'},loading:false})})
 it('highlights a real active delivery with truthful status, without any estimated arrival',()=>{
  render(<OrdersPage/>)
  expect(screen.getByText('Your order is on the way')).toBeInTheDocument()
  expect(screen.getByRole('link',{name:'Track order'})).toHaveAttribute('href','/orders/order-current-one')
  expect(screen.queryByText(/estimated arrival/i)).not.toBeInTheDocument()
  expect(screen.getByText('Previous product')).toBeInTheDocument()
 })
 it('filters completed purchases and searches by product name',async()=>{
  const user=userEvent.setup();render(<OrdersPage/>)
  const filters=screen.getByRole('group',{name:'Filter orders'})
  await user.click(within(filters).getByRole('button',{name:'History'}))
  expect(screen.queryByText('Real product')).not.toBeInTheDocument()
  expect(screen.getByText('Previous product')).toBeInTheDocument()
  await user.type(screen.getByRole('searchbox'),'missing')
  expect(screen.getByText('No matching orders')).toBeInTheDocument()
 })
 it('does not fabricate a current delivery when all orders are completed',()=>{
  mocks.orders.mockReturnValue({orders:[fixtures[1]],loading:false,error:null,refetch:mocks.refetch})
  render(<OrdersPage/>)
  expect(screen.queryByText('Current delivery')).not.toBeInTheDocument()
  expect(screen.getByText('Previous product')).toBeInTheDocument()
 })
 it('a failed request has retry rather than a false empty list',async()=>{
  mocks.orders.mockReturnValue({orders:[],loading:false,error:'offline',refetch:mocks.refetch})
  const user=userEvent.setup(); render(<OrdersPage/>)
  await user.click(screen.getByRole('button',{name:'Retry'}))
  expect(mocks.refetch).toHaveBeenCalled()
 })
})
