import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest'
import {render,screen} from '@testing-library/react'
import OrderPage from './page'
const mocks=vi.hoisted(()=>({single:vi.fn(),eq:vi.fn(),select:vi.fn(),notFound:vi.fn(),redirect:vi.fn()}))
vi.mock('next/headers',()=>({cookies:()=>({get:()=>({value:'en'})})}))
vi.mock('next/navigation',()=>({notFound:mocks.notFound,redirect:mocks.redirect}))
vi.mock('@/lib/supabase/server',()=>({createServerClient:()=>({
 auth:{getUser:async()=>({data:{user:{id:'buyer'}}})},from:()=>({select:mocks.select})
})}))
vi.mock('@/store',()=>({useLangStore:(selector:Function)=>selector({lang:'en'})}))
vi.mock('@/components/delivery/OrderLiveMapSection',()=>({default:()=> <div>Active tracking map</div>}))
vi.mock('@/components/reviews/OrderReviewSection',()=>({default:()=> <div>Existing review workflow</div>}))
vi.mock('@/components/order/PayNowButton',()=>({default:()=> <div>Existing payment action</div>}))
const order={id:'order-12345678',buyer_id:'buyer',status:'delivered',created_at:'2026-12-27',subtotal:900,delivery_fee:100,total_amount:1000,payment_method:'cod',payment_confirmed:true,delivery_name:'Buyer',delivery_phone:'12345',delivery_address:'Test destination',items:[],tracking:[]}
describe('buyer order detail',()=>{
 beforeEach(()=>{vi.clearAllMocks();mocks.select.mockReturnValue({eq:mocks.eq});mocks.eq.mockReturnValue({eq:mocks.eq,maybeSingle:mocks.single});mocks.single.mockResolvedValue({data:order,error:null})})
 it('shows delivered state and anchors review to actual existing workflow; no active rider location',async()=>{
  render(await OrderPage({params:{id:'order-12345678'}}))
  expect(screen.getByText('Your order has arrived')).toBeInTheDocument()
  expect(screen.getByRole('link',{name:'Rate your order'})).toHaveAttribute('href','#order-review')
  expect(screen.getByText('Existing review workflow')).toBeInTheDocument()
  expect(screen.queryByText('Active tracking map')).toBeNull()
  expect(mocks.eq).toHaveBeenCalledWith('buyer_id','buyer')
 })
 it('keeps active order tracking and existing pay flow',async()=>{
  mocks.single.mockResolvedValue({data:{...order,status:'pending',payment_method:'mpesa',payment_confirmed:false},error:null})
  render(await OrderPage({params:{id:'order-12345678'}}))
  expect(screen.getByText('Active tracking map')).toBeInTheDocument()
  expect(screen.getByText('Existing payment action')).toBeInTheDocument()
  expect(screen.queryByText('Existing review workflow')).toBeNull()
 })
})
