import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import RiderAvailablePage from './page'
const push=vi.hoisted(()=>vi.fn())
const rpc=vi.hoisted(()=>vi.fn())
const from=vi.hoisted(()=>vi.fn())
const mockProfile=vi.hoisted(()=>({id:'rider',role:'rider'}))
vi.mock('next/navigation',()=>({useRouter:()=>({push})}))
vi.mock('@/hooks/useUser',()=>({useUser:()=>({profile:mockProfile,loading:false})}))
vi.mock('@/store',()=>({useLangStore:(fn:(state:{lang:string})=>unknown)=>fn({lang:'en'})}))
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({from,rpc})}))
vi.mock('react-hot-toast',()=>({default:{success:vi.fn(),error:vi.fn()}}))
const job={id:'job-1',pickup_address:'Market entrance',delivery_address:'Customer house near mosque',delivery_fee:5000,delivery_type:'standard'}
function query(result:unknown) {
 const p=Promise.resolve(result)
 const builder:Record<string,unknown>={then:p.then.bind(p)}
 for(const name of ['select','eq','is','in','order','limit','single']) builder[name]=()=>builder
 return builder
}
beforeEach(()=>{
 vi.clearAllMocks()
 rpc.mockResolvedValue({error:null,data:null})
 from.mockImplementation((table:string)=>table==='rider_profiles'
   ? query({error:null,data:{is_online:true,is_verified:true,account_status:'active'}})
   : query({error:null,data:[job]}))
})
describe('driver board',()=>{
 it('reports a load failure instead of pretending no jobs exist',async()=>{
   from.mockImplementation(()=>query({data:null,error:{message:'Network'}}))
   render(<RiderAvailablePage/>)
   await waitFor(()=>expect(screen.getByRole('alert')).toHaveTextContent(/unable to load deliveries/i))
 })
 it('shows the delivery route and disables claim while the rider has an active job',async()=>{
   render(<RiderAvailablePage/>)
   await screen.findByText('Market entrance')
   expect(screen.queryByText('Customer house near mosque')).not.toBeInTheDocument()
   expect(screen.getByRole('button',{name:'Accept'})).toBeDisabled()
 })
 it('claims available delivery and returns to active trip dashboard',async()=>{
   let reads=0
   from.mockImplementation((table:string)=>table==='rider_profiles'
      ? query({error:null,data:{is_online:true,is_verified:true,account_status:'active'}})
      : query({error:null,data: reads++===0 ? [job] : []}))
   render(<RiderAvailablePage/>)
   await screen.findByText('Market entrance')
   fireEvent.click(screen.getByRole('button',{name:'Accept'}))
   await waitFor(()=>expect(push).toHaveBeenCalledWith('/rider/dashboard'))
   expect(rpc).toHaveBeenCalledWith('claim_delivery',{p_delivery_id:'job-1'})
 })
})
