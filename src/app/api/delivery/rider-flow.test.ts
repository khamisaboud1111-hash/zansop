import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
vi.mock('@/lib/supabase/server', () => ({createServerClient: vi.fn()}))
import { createServerClient } from '@/lib/supabase/server'
import { POST as dispatch } from './dispatch/route'
import { POST as step } from './update-status/route'
import { POST as decline } from './decline/route'
import { POST as withdraw } from '../rider/wallet/withdraw/route'
const id='6f096dde-b72f-4661-b517-ea2c430d230a'
const seller='10892dc6-2759-43ba-a4e4-6b775231acb0'
const rpc=vi.fn()
const auth=vi.fn()
const req=(body:unknown)=>new NextRequest('http://localhost/api/delivery',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
beforeEach(()=>{
  vi.clearAllMocks()
  vi.mocked(createServerClient).mockReturnValue({auth:{getUser:auth},rpc} as unknown as ReturnType<typeof createServerClient>)
  auth.mockResolvedValue({data:{user:{id:'caller'}}})
  rpc.mockResolvedValue({data:{success:true},error:null})
})
describe('rider and seller delivery actions',()=>{
  it('accepts only order/seller identifiers for dispatch: client fee and coordinates are not forwarded',async()=>{
    const result=await dispatch(req({order_id:id,seller_id:seller,pickup_lat:1,pickup_lng:1,pickup_address:'Forged',delivery_address:'Forged',delivery_fee:99999}))
    expect(result.status).toBe(200)
    expect(rpc).toHaveBeenCalledWith('dispatch_seller_delivery',{p_order_id:id,p_seller_id:seller})
  })
  it('returns 403 on unauthorized dispatch',async()=>{
    rpc.mockResolvedValue({data:null,error:{code:'42501',message:'Forbidden seller'}})
    expect((await dispatch(req({order_id:id,seller_id:seller,pickup_lat:1,pickup_lng:1,pickup_address:'Shop',delivery_address:'Home',delivery_fee:5000}))).status).toBe(403)
  })
  it('uses the transaction RPC for order state and earnings',async()=>{
    expect((await step(req({delivery_id:id,status:'delivered'}))).status).toBe(200)
    expect(rpc).toHaveBeenCalledWith('complete_rider_step',{p_delivery_id:id,p_status:'delivered'})
  })
  it('rejects invalid state transitions',async()=>{
    rpc.mockResolvedValue({data:null,error:{code:'P0001',message:'Invalid delivery or order transition'}})
    expect((await step(req({delivery_id:id,status:'delivered'}))).status).toBe(409)
  })
  it('does not say decline succeeded when no offer was released',async()=>{
    rpc.mockResolvedValue({data:false,error:null})
    expect((await decline(req({delivery_id:id}))).status).toBe(409)
  })
  it('withdrawal rejects amounts below the minimum and decimal amounts',async()=>{
    expect((await withdraw(req({amount:999}))).status).toBe(400)
    expect((await withdraw(req({amount:1000.5}))).status).toBe(400)
    expect(rpc).not.toHaveBeenCalled()
  })
  it('withdrawal uses saved payout route, not a client-supplied alternate account',async()=>{
    expect((await withdraw(req({amount:1000,account_number:'0712345678',request_id:id}))).status).toBe(200)
    expect(rpc).toHaveBeenCalledWith('request_rider_withdrawal',{p_amount:1000,p_request_id:id})
  })
})
