import {renderHook,waitFor,act} from '@testing-library/react'
import {beforeEach,describe,it,expect,vi} from 'vitest'
import {useUser} from './useUser'
const mock=vi.hoisted(()=>({getUser:vi.fn(),single:vi.fn(),subscribe:vi.fn(),unsubscribe:vi.fn()}))
vi.mock('@/lib/supabase/client',()=>{
  const client={auth:{getUser:mock.getUser,onAuthStateChange:mock.subscribe},from:()=>({select:()=>({eq:()=>({single:mock.single})})})}
  return {createClient:()=>client}
})
describe('user session refresh',()=>{
  let event:(name:string)=>void
  beforeEach(()=>{
    vi.resetAllMocks()
    mock.subscribe.mockImplementation((callback:typeof event)=>{
      event=callback;return {data:{subscription:{unsubscribe:mock.unsubscribe}}}
    })
  })
  it('shares one auth/profile request and subscription across simultaneous consumers',async()=>{
    mock.getUser.mockResolvedValue({data:{user:{id:'u1'}},error:null})
    mock.single.mockResolvedValue({data:{id:'u1',role:'buyer'},error:null})
    const first=renderHook(useUser)
    const second=renderHook(useUser)
    const third=renderHook(useUser)
    act(()=>event('INITIAL_SESSION'))
    await waitFor(()=>expect(third.result.current.profile?.id).toBe('u1'))
    expect(first.result.current.profile?.id).toBe('u1')
    expect(second.result.current.profile?.id).toBe('u1')
    expect(mock.getUser).toHaveBeenCalledTimes(1)
    expect(mock.single).toHaveBeenCalledTimes(1)
    expect(mock.subscribe).toHaveBeenCalledTimes(1)
    act(()=>event('SIGNED_OUT'))
    expect(first.result.current.profile).toBeNull()
    expect(second.result.current.profile).toBeNull()
    expect(third.result.current.profile).toBeNull()
  })
  it('clears role immediately when signed out and ignores stale pending profile response',async()=>{
    let resolveProfile!:(result:unknown)=>void
    mock.getUser.mockResolvedValue({data:{user:{id:'u1'}},error:null})
    mock.single.mockImplementation(()=>new Promise(r=>{resolveProfile=r}))
    const {result}=renderHook(useUser)
    await waitFor(()=>expect(mock.single).toHaveBeenCalled())
    act(()=>event('SIGNED_OUT'))
    expect(result.current.profile).toBeNull()
    expect(result.current.loading).toBe(false)
    await act(async()=>resolveProfile({data:{id:'u1',role:'admin'},error:null}))
    expect(result.current.isAdmin).toBe(false)
  })
  it('releases auth callback before refreshing user',async()=>{
    mock.getUser.mockResolvedValue({data:{user:{id:'u1'}},error:null})
    mock.single.mockResolvedValue({data:{id:'u1',role:'buyer'},error:null})
    const {result}=renderHook(useUser)
    await waitFor(()=>expect(result.current.profile?.role).toBe('buyer'))
    const calls=mock.getUser.mock.calls.length
    act(()=>event('TOKEN_REFRESHED'))
    expect(mock.getUser).toHaveBeenCalledTimes(calls)
    await waitFor(()=>expect(mock.getUser).toHaveBeenCalledTimes(calls+1))
  })
})
