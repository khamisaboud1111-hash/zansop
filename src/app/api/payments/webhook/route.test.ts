import {describe,it,expect,vi,beforeEach} from 'vitest'
import {NextRequest} from 'next/server'
vi.mock('@/lib/supabase/admin',()=>({createAdminClient:vi.fn()}))
vi.mock('@/lib/payments/aggregator',()=>({isValidWebhookSignature:vi.fn((v)=>v==='valid'),verifyTransaction:vi.fn()}))
import {POST} from './route'
import {verifyTransaction} from '@/lib/payments/aggregator'
import {createAdminClient} from '@/lib/supabase/admin'
const rpc=vi.fn();const request=(body:unknown,signature='valid')=>new NextRequest('http://localhost/api/payments/webhook',{method:'POST',headers:{'verif-hash':signature,'content-type':'application/json'},body:JSON.stringify(body)})
const good={verified:true,status:'successful',currency:'TZS',amount:1000,txRef:'ref'}
beforeEach(()=>{vi.clearAllMocks();vi.mocked(createAdminClient).mockReturnValue({rpc} as unknown as ReturnType<typeof createAdminClient>)})
describe('verified payment webhook',()=>{
 it('rejects unauthenticated callback',async()=>expect((await POST(request({data:{id:1}},'bad'))).status).toBe(401))
 it('rejects missing transaction',async()=>expect((await POST(request({}))).status).toBe(400))
 it('fails closed when provider verification fails',async()=>{vi.mocked(verifyTransaction).mockResolvedValue({verified:false});expect((await POST(request({data:{id:1}}))).status).toBe(502);expect(rpc).not.toHaveBeenCalled()})
 it('does not confirm cancelled or failed payment',async()=>{vi.mocked(verifyTransaction).mockResolvedValue({...good,status:'failed'});expect((await POST(request({data:{id:1}}))).status).toBe(200);expect(rpc).not.toHaveBeenCalled()})
 it('rejects a wrong currency',async()=>{vi.mocked(verifyTransaction).mockResolvedValue({...good,currency:'USD'});expect((await POST(request({data:{id:1}}))).status).toBe(422);expect(rpc).not.toHaveBeenCalled()})
 it('returns non-success for a mismatched payment',async()=>{vi.mocked(verifyTransaction).mockResolvedValue(good);rpc.mockResolvedValue({data:{success:false}});expect((await POST(request({data:{id:1}}))).status).toBe(422)})
 it('records verified details idempotently via the DB',async()=>{vi.mocked(verifyTransaction).mockResolvedValue(good);rpc.mockResolvedValue({data:{success:true,already_processed:true}});const r=await POST(request({data:{id:1}}));expect(await r.json()).toEqual({success:true,already_processed:true});expect(rpc).toHaveBeenCalledWith('confirm_hosted_payment',{p_tx_ref:'ref',p_transaction_id:'1',p_amount:1000,p_currency:'TZS'})})
})
