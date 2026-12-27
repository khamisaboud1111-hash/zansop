import {describe,it,expect,vi,beforeEach} from 'vitest'
import {NextRequest} from 'next/server'
vi.mock('@/lib/supabase/server',()=>({createServerClient:vi.fn()}))
import {createServerClient} from '@/lib/supabase/server'
import {POST} from './route'
const cart={items:[{product_id:'080c7e16-001f-4b66-aca7-269fc90f0410',quantity:1}],delivery_zone:'stone_town',delivery_address:'Stone Town market',delivery_name:'Buyer',delivery_phone:'0712345678',payment_method:'cod',checkout_id:'4d51de21-3de6-4d8d-9e43-710dabfc2827',expected_total:32000,notes:''}
const rpc=vi.fn()
const request=(body:unknown)=>new NextRequest('http://localhost/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
beforeEach(()=>{vi.clearAllMocks();vi.mocked(createServerClient).mockReturnValue({from:()=>({select:()=>({in:async()=>({data:[{delivery_available:true,seller:{status:'approved',latitude:-6.1,longitude:39.2,delivery_zones:[]}}]})})}),auth:{getUser:vi.fn().mockResolvedValue({data:{user:{id:'buyer'}}})},rpc} as unknown as ReturnType<typeof createServerClient>);rpc.mockResolvedValue({data:{id:'order-1',total_amount:32000},error:null})})
describe('checked order creation',()=>{it('requires idempotency key and quoted total',async()=>{expect((await POST(request({...cart,checkout_id:undefined}))).status).toBe(400);expect(rpc).not.toHaveBeenCalled()});it('calls the atomic checked RPC with the confirmed total',async()=>{expect((await POST(request(cart))).status).toBe(200);expect(rpc).toHaveBeenCalledWith('create_order_with_pin',expect.objectContaining({p_checkout_id:cart.checkout_id,p_expected_total:32000,p_items:cart.items}))});it('requires reconfirmation when price changes',async()=>{rpc.mockResolvedValue({data:null,error:{message:'CHECKOUT_TOTAL_CHANGED'}});const result=await POST(request(cart));expect(result.status).toBe(409);expect(await result.json()).toMatchObject({code:'QUOTE_CHANGED'})})})

it('passes a user-selected pin and rejects incomplete coordinates',async()=>{expect((await POST(request({...cart,delivery_latitude:-6.16,delivery_longitude:39.2}))).status).toBe(200);expect(rpc).toHaveBeenCalledWith('create_order_with_pin',expect.objectContaining({p_delivery_latitude:-6.16,p_delivery_longitude:39.2}));expect((await POST(request({...cart,delivery_latitude:-6.16}))).status).toBe(400)})
