import { afterEach,beforeEach,describe,expect,it,vi } from 'vitest'
import { render,screen,waitFor } from '@testing-library/react'
import OrderLiveMapSection from './OrderLiveMapSection'
const mocks=vi.hoisted(()=>({fetch:vi.fn(),refresh:vi.fn()}))
vi.mock('next/navigation',()=>({useRouter:()=>({refresh:mocks.refresh})}))
vi.mock('next/dynamic',()=>({default:()=>({pickupLocation}:{pickupLocation:{lat:number}})=><div>Map {pickupLocation.lat}</div>}))
vi.mock('@/store',()=>({useLangStore:(selector:Function)=>selector({lang:'en'})}))
describe('buyer tracking journey',()=>{
 beforeEach(()=>{vi.clearAllMocks();vi.stubGlobal('fetch',mocks.fetch);vi.spyOn(document,'hidden','get').mockReturnValue(false)})
 afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks()})
 it('shows a pending order, without invented rider, route or map',async()=>{
  mocks.fetch.mockResolvedValue({ok:true,json:async()=>({order:{status:'confirmed',payment_confirmed:true}})})
  render(<OrderLiveMapSection orderId="o1" status="confirmed" paid/>)
  expect(await screen.findByText('Status updated')).toBeInTheDocument()
  expect(screen.getByText('Order confirmed')).toBeInTheDocument()
  expect(screen.queryByText(/^Map -/)).toBeNull()
  expect(screen.queryByText('Your rider')).toBeNull()
 })
 it('shows actual assignment data and map only for returned coordinates',async()=>{
  mocks.fetch.mockResolvedValue({ok:true,json:async()=>({order:{status:'packed',payment_confirmed:true},delivery:{id:'d1',status:'accepted',pickup:{lat:-6.1,lng:39.2},dropoff:{lat:-6.2,lng:39.3}},courier:{name:'Assigned courier',plate:'Z 123 AB',rating:4.2,completed:14}})})
  render(<OrderLiveMapSection orderId="o1" status="packed" paid/>)
  expect(await screen.findByText('Rider heading to the store')).toBeInTheDocument()
  expect(screen.getByText('Assigned courier')).toBeInTheDocument()
  expect(screen.getByText('Z 123 AB')).toBeInTheDocument()
  expect(screen.getByText('Map -6.1')).toBeInTheDocument()
  expect(screen.queryByText('Waiting for a rider')).toBeNull()
 })
 it('displays a real failure state instead of stale assignment',async()=>{
  mocks.fetch.mockResolvedValue({ok:false})
  render(<OrderLiveMapSection orderId="o1" status="packed" paid/>)
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not update tracking')
  expect(screen.queryByText('Your rider')).toBeNull()
 })
})
