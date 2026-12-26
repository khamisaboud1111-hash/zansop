import { beforeEach,describe,it,expect,vi } from 'vitest'
import { render,screen,fireEvent,waitFor } from '@testing-library/react'
import SellerNotificationsPage from './page'
const {select,mutation,remove}=vi.hoisted(()=>({select:vi.fn(),mutation:vi.fn(),remove:vi.fn()}))
const notice={id:'not-1',user_id:'user1',title_en:'New order',title_sw:'Agizo jipya',body_en:'Pack order',body_sw:'Funga agizo',type:'order_placed',is_read:false,created_at:'2026-12-26T06:00:00Z',link:'/seller/orders'}
function chain(result:any){const c:any={eq:()=>c,order:()=>c,limit:()=>Promise.resolve(result),select:()=>c,maybeSingle:()=>Promise.resolve(result),then:(resolve:any,reject:any)=>Promise.resolve(result).then(resolve,reject)};return c}
vi.mock('@/hooks/useUser',()=>({useUser:()=>({profile:{id:'user1'}})}))
vi.mock('@/store',()=>({useLangStore:(fn:any)=>fn({lang:'en'})}))
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({
 from:()=>({select,delete:mutation,update:mutation}),
 channel:()=>{const c:any={on:()=>c,subscribe:()=>c};return c},
 removeChannel:remove,
})}))
describe('Seller notifications',()=>{
 beforeEach(()=>{vi.clearAllMocks();select.mockImplementation(()=>chain({data:[notice],error:null}));mutation.mockImplementation(()=>chain({data:null,error:null}))})
 it('does not hide a notification when delete returns no row',async()=>{
  const {unmount}=render(<SellerNotificationsPage/>)
  await screen.findByText('New order')
  fireEvent.click(screen.getByRole('button',{name:'Delete notification'}))
  expect(await screen.findByRole('alert')).toHaveTextContent('could not be updated')
  expect(screen.getByText('New order')).toBeInTheDocument()
  unmount();expect(remove).toHaveBeenCalled()
 })
 it('shows a retry on a failed load',async()=>{
  select.mockImplementation(()=>chain({data:null,error:new Error('network')}))
  render(<SellerNotificationsPage/>)
  expect(await screen.findByRole('alert')).toHaveTextContent('could not load')
  select.mockImplementation(()=>chain({data:[notice],error:null}))
  fireEvent.click(screen.getByRole('button',{name:'Retry'}))
  expect(await screen.findByText('New order')).toBeInTheDocument()
 })
 it('removes only confirmed deletes',async()=>{
  mutation.mockImplementation(()=>chain({data:{id:'not-1'},error:null}))
  render(<SellerNotificationsPage/>)
  await screen.findByText('New order')
  fireEvent.click(screen.getByRole('button',{name:'Delete notification'}))
  await waitFor(()=>expect(screen.queryByText('New order')).not.toBeInTheDocument())
 })
})
