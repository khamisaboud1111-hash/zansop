import {act,renderHook,waitFor} from '@testing-library/react'
import {beforeEach,describe,expect,it,vi} from 'vitest'
import {useNotifications} from './useNotifications'
const mocks=vi.hoisted(()=>({from:vi.fn(),channel:vi.fn(),removeChannel:vi.fn(),profile:{id:'buyer'}}))
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({from:mocks.from,channel:mocks.channel,removeChannel:mocks.removeChannel})}))
vi.mock('@/hooks/useUser',()=>({useUser:()=>({profile:mocks.profile,loading:false})}))
const note={id:'n1',user_id:'buyer',is_read:false,title_en:'Order confirmed',body_en:'Your order'}
describe('notification status',()=>{
 beforeEach(()=>{
  vi.resetAllMocks()
  mocks.channel.mockImplementation(()=>{const c={on:vi.fn(),subscribe:vi.fn()};c.on.mockReturnValue(c);c.subscribe.mockReturnValue(c);return c})
 })
 it('reports exact unread count and keeps notification unread if DB update fails',async()=>{
  mocks.from.mockImplementation(()=>({
   select:vi.fn((columns:string,options?:unknown)=>{
    const q={eq:vi.fn(),order:vi.fn(),limit:vi.fn(),then:vi.fn()}
    q.eq.mockReturnValue(q);q.order.mockReturnValue(q);q.limit.mockResolvedValue({data:[note],error:null})
    q.then.mockImplementation(resolve=>Promise.resolve(resolve({count:62,error:null})))
    return q
   }),
   update:vi.fn(()=>{const q={eq:vi.fn(),select:vi.fn(),maybeSingle:vi.fn().mockResolvedValue({data:null,error:{code:'42501'}})};q.eq.mockReturnValue(q);q.select.mockReturnValue(q);return q})
  }))
  const {result}=renderHook(useNotifications)
  await waitFor(()=>expect(result.current.unreadCount).toBe(62))
  await act(async()=>{expect(await result.current.markRead('n1')).toBe(false)})
  expect(result.current.notifications[0].is_read).toBe(false)
  expect(result.current.mutationError).toBe(true)
 })
})
