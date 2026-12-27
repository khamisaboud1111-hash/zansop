import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import RiderApply from './apply/page'
import RiderDeliveries from './deliveries/page'
import RiderProfile from './profile/page'
import RiderWallet from './wallet/page'
import RiderDashboard from './dashboard/page'

const mocks=vi.hoisted(()=>({
  from:vi.fn(),statusIn:vi.fn(),rpc:vi.fn(),push:vi.fn(),replace:vi.fn(),profile:{id:'fixture_rider',role:'rider',full_name:'Fixture rider',email:'rider@example.test'},
  success:vi.fn(),error:vi.fn(),update:vi.fn(),setIsOnline:vi.fn(),toggleOnline:vi.fn(),signOut:vi.fn(),
  lang:'en' as 'en'|'sw'|'fr'|'ar',
  tracking:{activeDeliveryId:null as string|null,activeDeliveryStatus:null as string|null},
}))
vi.mock('next/navigation',()=>({useRouter:()=>({push:mocks.push,replace:mocks.replace})}))
vi.mock('@/hooks/useUser',()=>({useUser:()=>({profile:mocks.profile,loading:false})}))
vi.mock('@/store',()=>({useLangStore:(selector:(s:{lang:string})=>unknown)=>selector({lang:mocks.lang})}))
vi.mock('react-hot-toast',()=>({default:{success:mocks.success,error:mocks.error}}))
vi.mock('@/hooks/useRiderTracking',()=>({useRiderTracking:()=>({...mocks.tracking,isOnline:true,setIsOnline:mocks.setIsOnline,toggleOnline:mocks.toggleOnline,offer:null})}))
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({
  from:mocks.from,rpc:mocks.rpc,auth:{signOut:mocks.signOut},
  channel:()=>({on:()=>({subscribe:()=>({})})}),removeChannel:vi.fn(),
})}))
vi.mock('@/components/rider/RiderDocumentUploader',()=>({default:({label,onChange}:{label:string;onChange:(path:string)=>void})=><button onClick={()=>onChange('fixture_rider/test-'+label)}>{label}</button>}))
vi.mock('@/components/rider/ActiveDeliveryNavigation',()=>({default:({delivery,onPrimaryAction,confirmDelivery}:{delivery:{status:string};onPrimaryAction:()=>void;confirmDelivery:boolean})=><section><h1>Full trip navigation</h1><button onClick={onPrimaryAction}>{delivery.status==='accepted'?'Fixture pickup':confirmDelivery?'Fixture handover':'Fixture delivered'}</button></section>}))
const rider={id:'fixture_rider',is_verified:true,is_online:true,account_status:'active',wallet_balance:4000,payout_method:'mpesa',payout_account_number:'0712345678',rating_average:4.5,total_ratings:4,total_deliveries:6}
const api=vi.fn()
function query(result:unknown,updateResult:unknown=result) {
  let p=Promise.resolve(result)
  const builder:Record<string,unknown>={then:(a:(v:unknown)=>unknown,b:(v:unknown)=>unknown)=>p.then(a,b)}
  for(const name of ['select','eq','is','in','order','limit','single','maybeSingle']) builder[name]=()=>builder
  builder.in=(column:string,values:unknown)=>{mocks.statusIn(column,values);return builder}
  builder.update=(values:unknown)=>{mocks.update(values); p=Promise.resolve(updateResult);return builder}
  return builder
}
beforeEach(()=>{
  vi.clearAllMocks()
  sessionStorage.clear()
  mocks.lang='en'
  mocks.tracking.activeDeliveryId=null
  mocks.tracking.activeDeliveryStatus=null
  mocks.from.mockImplementation((table:string)=>query({data:table==='rider_profiles'?rider:[],error:null},{data:{id:'fixture_rider'},error:null}))
  mocks.rpc.mockResolvedValue({data:{},error:null})
  mocks.signOut.mockResolvedValue({error:null})
  vi.stubGlobal('fetch',api)
})
afterEach(()=>vi.unstubAllGlobals())
const change=(label:string,value:string)=>fireEvent.change(screen.getByLabelText(label),{target:{value}})
const click=(name:string|RegExp)=>fireEvent.click(screen.getByRole('button',{name}))

describe('driver role regression',()=>{
  it('application stops incomplete stages, keeps entered details and submits only reviewed form',async()=>{
    api.mockResolvedValue({ok:true,json:async()=>({success:true})})
    render(<RiderApply/>)
    click('Continue')
    expect(screen.getByRole('alert')).toHaveTextContent('Full name is required')
    change('Full name','Fixture Driver')
    change('Phone number','0712345678')
    change('Emergency contact','0713456789')
    click('Continue')
    change('ID number','12345678')
    change('License number','ABC123')
    change('Motorcycle registration number','T123 ABC')
    click('Continue')
    expect(screen.getByRole('alert')).toHaveTextContent('Selfie is required')
    click('Selfie');click('License');click('Continue')
    change('Account number','0712345678')
    click('Continue')
    expect(screen.getByText('Fixture Driver')).toBeVisible()
    click('Submit application')
    await screen.findByText('Application received!')
    expect(api).toHaveBeenCalledOnce()
    expect(api.mock.calls[0][0]).toBe('/api/rider/apply')
  })

  it('history queries only real delivery enum values and filters completed/non-completed results',async()=>{
    mocks.from.mockImplementation(()=>query({data:[
      {id:'a',status:'delivered',pickup_address:'Shop A',delivery_address:'House A',delivery_fee:5000,distance_meters:null,created_at:'2026-01-01T12:00:00Z'},
      {id:'b',status:'cancelled',pickup_address:'Shop B',delivery_address:'House B',delivery_fee:9000,distance_meters:1000,created_at:'2026-01-01T12:00:00Z'},
      {id:'c',status:'timed_out',pickup_address:'Shop C',delivery_address:'House C',delivery_fee:7000,distance_meters:null,created_at:'2026-01-01T12:00:00Z'},
      {id:'d',status:'declined',pickup_address:'Shop D',delivery_address:'House D',delivery_fee:3000,distance_meters:null,created_at:'2026-01-01T12:00:00Z'},
    ],error:null}))
    render(<RiderDeliveries/>)
    await screen.findByText('Shop A')
    expect(screen.getByText('Shop B')).toBeVisible()
    expect(mocks.statusIn).toHaveBeenCalledWith('status',['delivered','cancelled','declined','timed_out'])
    expect(screen.getAllByText('No earnings')).toHaveLength(3)
    expect(screen.getByText('Timed out')).toBeVisible()
    expect(screen.getByText('Declined')).toBeVisible()
    click('Completed')
    expect(screen.queryByText('Shop B')).not.toBeInTheDocument()
    click('Not completed')
    expect(screen.queryByText('Shop A')).not.toBeInTheDocument()
    expect(screen.getByText('Shop C')).toBeVisible()
    expect(screen.getByText('Shop D')).toBeVisible()
  })

  it('profile writes name to the correct table and only confirms an affected record',async()=>{
    render(<RiderProfile/>)
    await screen.findByRole('heading',{name:'Fixture rider'})
    click(/Name/)
    change('Name','Updated fixture name')
    click('Save')
    await screen.findByRole('heading',{name:'Updated fixture name'})
    expect(mocks.from).toHaveBeenCalledWith('profiles')
    expect(mocks.update).toHaveBeenCalledWith({full_name:'Updated fixture name'})
  })

  it('wallet preserves the same request id across a failed network attempt',async()=>{
    api.mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce({ok:true,json:async()=>({balance:3000})})
    render(<RiderWallet/>)
    await screen.findByRole('button',{name:'Withdraw'})
    click('Withdraw')
    change('Amount (TZS)','1000')
    click('Submit')
    await waitFor(()=>expect(mocks.error).toHaveBeenCalled())
    click('Submit')
    await waitFor(()=>expect(api).toHaveBeenCalledTimes(2))
    expect(JSON.parse(api.mock.calls[0][1].body).request_id).toEqual(JSON.parse(api.mock.calls[1][1].body).request_id)
    await waitFor(()=>expect(mocks.success).toHaveBeenCalled())
  })

  it('dashboard active pickup navigates to delivery and preserves the final handover confirmation',async()=>{
    mocks.tracking.activeDeliveryId='fixture_delivery';mocks.tracking.activeDeliveryStatus='accepted'
    mocks.rpc.mockImplementation((name:string)=>Promise.resolve({error:null,data:name==='get_active_delivery_for_rider'?[{
      delivery_id:'fixture_delivery',status:'accepted',pickup_lat:-6.1,pickup_lng:39.2,pickup_address:'Shop fixture',delivery_address:'House fixture',delivery_fee:5000
    }]:{}}))
    api.mockResolvedValue({ok:true,json:async()=>({success:true})})
    render(<RiderDashboard/>)
    await screen.findByRole('heading',{name:'Full trip navigation'})
    click('Fixture pickup')
    await screen.findByRole('button',{name:'Fixture delivered'})
    expect(JSON.parse(api.mock.calls[0][1].body).status).toBe('picked_up')
    click('Fixture delivered')
    expect(api).toHaveBeenCalledTimes(1)
    click('Fixture handover')
    await waitFor(()=>expect(api).toHaveBeenCalledTimes(2))
    expect(JSON.parse(api.mock.calls[1][1].body).status).toBe('delivered')
    await waitFor(()=>expect(screen.queryByRole('heading',{name:'Full trip navigation'})).not.toBeInTheDocument())
  })
})


describe('rider language selection',()=>{
  it('changes labels and an outstanding validation message without discarding application fields',()=>{
    const {rerender}=render(<RiderApply/>)
    change('Full name','Fixture Driver')
    click('Continue')
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid phone number')
    mocks.lang='sw'
    rerender(<RiderApply/>)
    expect(screen.getByLabelText('Jina kamili')).toHaveValue('Fixture Driver')
    expect(screen.getByRole('alert')).toHaveTextContent('Namba ya simu si sahihi')
    mocks.lang='fr'
    rerender(<RiderApply/>)
    expect(screen.getByRole('button',{name:'Continuer'})).toBeVisible()
    expect(screen.getByRole('alert')).toHaveTextContent('Numéro de téléphone invalide')
    mocks.lang='ar'
    rerender(<RiderApply/>)
    expect(screen.getByRole('button',{name:'متابعة'})).toBeVisible()
    expect(screen.getByRole('alert')).toHaveTextContent('رقم الهاتف غير صالح')
  })
})
