import { describe, test, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import SellerOrdersPage from './page'

const sellerId='seller-1'
const order={id:'00000000-0000-4000-8000-000000000123',status:'pending',payment_method:'cod',payment_confirmed:false,total_amount:8500,delivery_fee:500,delivery_name:'Recipient',delivery_address:'Stone Town',delivery_phone:'0701234567',created_at:'2026-12-25T13:00:00Z',buyer_id:'buyer',delivery_zone:'stone_town',items:[{id:'a',seller_id:sellerId,total_price:4000,quantity:2,product:{name:'Tea'}}]}
const {query,mutate}=vi.hoisted(()=>({query:vi.fn(),mutate:vi.fn().mockResolvedValue({success:true})}))
vi.mock('next/navigation',()=>({useSearchParams:()=>new URLSearchParams()}))
vi.mock('@/hooks/useSeller',()=>({useSeller:()=>({seller:{id:'seller-1',store_name:'Shop'},loading:false})}))
vi.mock('@/store',()=>({useLangStore:(fn:any)=>fn({lang:'en'})}))
vi.mock('@/lib/query/hooks',()=>({useOrders:(params:any)=>query(params),useUpdateOrderStatus:()=>({mutateAsync:mutate,isPending:false})}))
vi.mock('@/components/seller/ReadyForPickupButton',()=>({default:()=> <p>Find rider</p>}))
vi.mock('react-hot-toast',()=>({default:{success:vi.fn(),error:vi.fn()}}))

describe('seller orders workflow',()=>{
  beforeEach(()=>{query.mockReset();mutate.mockClear();query.mockImplementation(()=>({data:{orders:[order],pagination:{page:1,total:45,totalPages:3}},isLoading:false,isFetching:false,isPlaceholderData:false,refetch:vi.fn()}))})
  test('renders seller subtotal and opens a focused detail surface, advancing only the next permitted step',async()=>{
    render(<SellerOrdersPage/>)
    expect(screen.getByText(/Recipient/)).toBeInTheDocument()
    expect(screen.getByText(/4,000/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button',{name:/Recipient/}))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('button',{name:'Confirm order'})).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button',{name:'Confirm order'}))
    await waitFor(()=>expect(mutate).toHaveBeenCalledWith({orderId:order.id,status:'confirmed',note:''}))
  })
  test('blocks preparation of an unpaid online order',async()=>{
    query.mockReturnValue({data:{orders:[{...order,payment_method:'mpesa'}],pagination:{page:1,total:1,totalPages:1}},isLoading:false,isFetching:false,refetch:vi.fn()})
    render(<SellerOrdersPage/>)
    fireEvent.click(screen.getByRole('button',{name:/Recipient/}))
    expect(await screen.findByText('Waiting for online payment')).toBeVisible()
    expect(screen.queryByRole('button',{name:'Confirm order'})).not.toBeInTheDocument()
  })
  test('uses server pagination and status filters',()=>{
    render(<SellerOrdersPage/>)
    fireEvent.click(screen.getByRole('button',{name:'New'}))
    expect(query).toHaveBeenLastCalledWith(expect.objectContaining({status:'pending',page:1}))
    fireEvent.click(screen.getByRole('button',{name:'Next'}))
    expect(query).toHaveBeenLastCalledWith(expect.objectContaining({status:'pending',page:2}))
  })
  test('paid order does not offer direct cancellation',async()=>{
    query.mockImplementation(()=>({data:{orders:[{...order,payment_confirmed:true}],pagination:{page:1,total:1,totalPages:1}},isLoading:false,isFetching:false,refetch:vi.fn()}))
    render(<SellerOrdersPage/>)
    fireEvent.click(screen.getByRole('button',{name:/Recipient/}))
    expect(await screen.findByText(/Contact support to arrange cancellation or refund/)).toBeInTheDocument()
    expect(screen.queryByRole('button',{name:'Cancel order'})).not.toBeInTheDocument()
  })
})
