import {describe,it,expect,vi,beforeEach} from 'vitest'
import {NextRequest} from 'next/server'
vi.mock('@/lib/supabase/server',()=>({createServerClient:vi.fn()}))
import {createServerClient} from '@/lib/supabase/server'
import {POST} from './route'
const id='080c7e16-001f-4b66-aca7-269fc90f0410'
const auth={getUser:vi.fn().mockResolvedValue({data:{user:{id:'buyer'}}})}
function request(quantity=1){return new NextRequest('http://localhost/api/checkout/quote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:[{product_id:id,quantity}],delivery_zone:'stone_town'})})}
function mockQuote(stock=5){const product={select:vi.fn().mockReturnThis(),in:vi.fn().mockResolvedValue({data:[{id,name:'Test item',price:30000,stock_quantity:stock,status:'active',seller:{status:'approved'},seller_id:'seller-1'}],error:null})};const zone={select:vi.fn().mockReturnThis(),eq:vi.fn().mockReturnThis(),maybeSingle:vi.fn().mockResolvedValue({data:{fee:2000,estimated_days:1},error:null})};vi.mocked(createServerClient).mockReturnValue({auth,from:vi.fn((name)=>name==='products'?product:zone)} as unknown as ReturnType<typeof createServerClient>)}
beforeEach(()=>vi.clearAllMocks())
describe('checkout quote',()=>{it('uses current server prices and real zone fees',async()=>{mockQuote();const res=await POST(request(2));expect(res.status).toBe(200);expect(await res.json()).toMatchObject({subtotal:60000,delivery_fee:2000,total:62000,estimated_days:1})});it('rejects quantity exceeding stock',async()=>{mockQuote(1);expect((await POST(request(2))).status).toBe(409)})})

it('rejects mixed-store orders before payment',async()=>{const id2='180c7e16-001f-4b66-aca7-269fc90f0410';const product={select:vi.fn().mockReturnThis(),in:vi.fn().mockResolvedValue({data:[{id,name:'One',price:30000,stock_quantity:5,status:'active',seller:{status:'approved'},seller_id:'seller-1'},{id:id2,name:'Two',price:6000,stock_quantity:5,status:'active',seller:{status:'approved'},seller_id:'seller-2'}],error:null})};const zone={select:vi.fn().mockReturnThis(),eq:vi.fn().mockReturnThis(),maybeSingle:vi.fn().mockResolvedValue({data:{fee:2000,estimated_days:1},error:null})};vi.mocked(createServerClient).mockReturnValue({auth,from:vi.fn((name)=>name==='products'?product:zone)} as unknown as ReturnType<typeof createServerClient>);const r=new NextRequest('http://localhost/api/checkout/quote',{method:'POST',body:JSON.stringify({items:[{product_id:id,quantity:1},{product_id:id2,quantity:1}],delivery_zone:'stone_town'})});expect((await POST(r)).status).toBe(422)})
