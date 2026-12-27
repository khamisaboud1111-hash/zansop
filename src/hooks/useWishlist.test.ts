import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { createElement, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useWishlist } from './useWishlist'
import { createClient } from '@/lib/supabase/client'

const auth=vi.hoisted(()=>({userId:'user1' as string|null,loading:false}))
vi.mock('@/hooks/useUser',()=>({useUser:()=>({userId:auth.userId,loading:auth.loading})}))
vi.mock('@/lib/supabase/client',()=>({createClient:vi.fn()}))
vi.mock('@/store',()=>({useLangStore:()=> 'en'}))
const mockedCreateClient=createClient as ReturnType<typeof vi.fn>

function createMockSupabase(){
  return {
    from:vi.fn().mockReturnThis(), select:vi.fn().mockReturnThis(), eq:vi.fn().mockReturnThis(),
    order:vi.fn().mockReturnThis(), range:vi.fn(), delete:vi.fn().mockReturnThis(), insert:vi.fn(),
  }
}
describe('shared wishlist status',()=>{
  let db:ReturnType<typeof createMockSupabase>
  let wrapper:({children}:{children:ReactNode})=>ReturnType<typeof createElement>
  beforeEach(()=>{
    auth.userId='user1';auth.loading=false
    db=createMockSupabase();mockedCreateClient.mockReturnValue(db as any)
    const cache=new QueryClient({defaultOptions:{queries:{retry:false,gcTime:0}}})
    wrapper=({children})=>createElement(QueryClientProvider,{client:cache},children)
  })
  it('makes one batched read for multiple product cards',async()=>{
    db.range.mockResolvedValue({data:[{product_id:'one'},{product_id:'three'}],error:null})
    const {result}=renderHook(()=>[useWishlist('one'),useWishlist('two'),useWishlist('three')],{wrapper})
    await waitFor(()=>expect(result.current[0].loading).toBe(false))
    expect(result.current.map(x=>x.isWishlisted)).toEqual([true,false,true])
    expect(db.range).toHaveBeenCalledTimes(1)
    expect(db.select).toHaveBeenCalledWith('product_id')
  })
  it('does not query the database for guests',async()=>{
    auth.userId=null
    const {result}=renderHook(()=>useWishlist('product1'),{wrapper})
    expect(result.current.loading).toBe(false)
    expect(result.current.isWishlisted).toBe(false)
    expect(db.from).not.toHaveBeenCalled()
  })
  it('updates every consumer after a confirmed save',async()=>{
    db.range.mockResolvedValue({data:[],error:null})
    db.insert.mockResolvedValue({error:null})
    const {result}=renderHook(()=>[useWishlist('product1'),useWishlist('product1')],{wrapper})
    await waitFor(()=>expect(result.current[0].loading).toBe(false))
    await act(async()=>{await result.current[0].toggleWishlist()})
    await waitFor(()=>expect(result.current[1].isWishlisted).toBe(true))
    expect(result.current[0].isWishlisted).toBe(true)
    expect(db.range).toHaveBeenCalledTimes(1)
  })
  it('does not claim saved if the insertion fails',async()=>{
    db.range.mockResolvedValue({data:[],error:null})
    db.insert.mockResolvedValue({data:null,error:{code:'42501'}})
    const {result}=renderHook(()=>useWishlist('product1'),{wrapper})
    await waitFor(()=>expect(result.current.loading).toBe(false))
    await act(async()=>{await result.current.toggleWishlist()})
    expect(result.current.isWishlisted).toBe(false)
  })
  it('keeps failed wishlist reads from triggering a blind insertion',async()=>{
    db.range.mockResolvedValue({data:null,error:{message:'Database failed'}})
    const {result}=renderHook(()=>useWishlist('product1'),{wrapper})
    await waitFor(()=>expect(result.current.loading).toBe(false))
    await act(async()=>{await result.current.toggleWishlist()})
    expect(db.insert).not.toHaveBeenCalled()
  })
})
