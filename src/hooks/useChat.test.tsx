import { act,renderHook,waitFor } from '@testing-library/react'
import {beforeEach,describe,expect,it,vi} from 'vitest'
import { mergeChatMessages,useChat,useChatInbox,type ChatMessage,type ChatRoom } from './useChat'
const mock=vi.hoisted(()=>({rpc:vi.fn(),removeChannel:vi.fn(),channel:vi.fn()}))
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({rpc:mock.rpc,channel:mock.channel,removeChannel:mock.removeChannel})}))
const row=(id:string,room_id='room1',body='Hi'):ChatMessage=>({id,room_id,sender_id:'buyer',body,message_type:'text',attachment_url:null,created_at:'2026-12-05T08:00:00Z',read_at:null})
const inboxRoom:ChatRoom={id:'room1',participant_type:'buyer_seller',buyer_id:'buyer',seller_id:'store',rider_id:null,product_id:null,last_message_at:'2026-12-05T08:00:00Z',unread_count:0}
describe('chat hook',()=>{
  beforeEach(()=>{
    vi.resetAllMocks()
    mock.channel.mockImplementation(()=>{
      const channel={on:vi.fn(),subscribe:vi.fn()}
      channel.on.mockReturnValue(channel);channel.subscribe.mockReturnValue(channel)
      return channel
    })
  })
  it('deduplicates realtime echoes and preserves monotonic receipts',()=>{
    const original=row('a')
    const read={...original,read_at:'2026-12-05T08:01:00Z'}
    expect(mergeChatMessages([read],[original])).toEqual([read])
  })
  it('loads authenticated inbox, not customer UUID',async()=>{
    mock.rpc.mockResolvedValue({data:[inboxRoom],error:null})
    const {result}=renderHook(()=>useChatInbox('seller-account-user'))
    await waitFor(()=>expect(result.current.rooms).toHaveLength(1))
    expect(mock.rpc).toHaveBeenCalledWith('get_chat_rooms',{p_user_id:'seller-account-user'})
  })
  it('opens exact room, not general-room creation for seller product chats',async()=>{
    mock.rpc.mockResolvedValue({data:[row('a','product-room')],error:null})
    const {result}=renderHook(()=>useChat({currentUserId:'seller-account',roomId:'product-room'}))
    await waitFor(()=>expect(result.current.roomId).toBe('product-room'))
    expect(mock.rpc).toHaveBeenCalledWith('get_messages',{p_room_id:'product-room',p_limit:50})
    expect(mock.rpc.mock.calls.some(([name])=>name==='create_buyer_seller_room')).toBe(false)
  })
  it('rejects a mismatched buyer room without loading its messages',async()=>{
    mock.rpc.mockResolvedValue({data:[inboxRoom],error:null})
    const {result}=renderHook(()=>useChat({currentUserId:'buyer',buyerId:'buyer',sellerId:'store',roomId:'forged'}))
    await waitFor(()=>expect(result.current.error).toBe(true))
    expect(mock.rpc.mock.calls.some(([name])=>name==='get_messages')).toBe(false)
  })
  it('does not create empty chat rooms and reuses idempotency key after failure',async()=>{
    let sends=0
    mock.rpc.mockImplementation(async(name:string)=>{
      if(name==='get_chat_rooms')return {data:[],error:null}
      if(name==='create_buyer_seller_room')return {data:'room1',error:null}
      if(name==='send_chat_message'){
        sends++
        return sends===1?{data:null,error:{message:'timeout'}}:{data:row('m'+sends),error:null}
      }
      return {data:[],error:null}
    })
    const {result}=renderHook(()=>useChat({currentUserId:'buyer',buyerId:'buyer',sellerId:'store'}))
    await waitFor(()=>expect(result.current.loading).toBe(false))
    expect(mock.rpc.mock.calls.some(([name])=>name==='create_buyer_seller_room')).toBe(false)
    await act(async()=>{expect(await result.current.sendMessage('Hi')).toBe(false)})
    await act(async()=>{expect(await result.current.sendMessage('Hi')).toBe(true)})
    await act(async()=>{expect(await result.current.sendMessage('Hi')).toBe(true)})
    const calls=mock.rpc.mock.calls.filter(([name])=>name==='send_chat_message').map(([,data])=>data)
    expect(calls[0].p_client_id).toBe(calls[1].p_client_id)
    expect(calls[2].p_client_id).not.toBe(calls[1].p_client_id)
    expect(mock.rpc.mock.calls.filter(([name])=>name==='create_buyer_seller_room')).toHaveLength(1)
    expect(result.current.messages).toHaveLength(2)
  })
  it('distinguishes a denied first conversation from a network failure without sending', async()=>{
    mock.rpc.mockImplementation(async(name:string)=>name==='get_chat_rooms'
      ? {data:[],error:null}
      : {data:null,error:{code:'42501',message:'Access denied'}})
    const {result}=renderHook(()=>useChat({currentUserId:'buyer',buyerId:'buyer',sellerId:'store'}))
    await waitFor(()=>expect(result.current.loading).toBe(false))
    await act(async()=>{expect(await result.current.sendMessage('Hello')).toBe(false)})
    expect(result.current.sendProblem).toBe('not_allowed')
    expect(mock.rpc.mock.calls.some(([name])=>name==='send_chat_message')).toBe(false)
  })
  it('ignores late response from conversation A after switching to B',async()=>{
    let finishA!:(x:unknown)=>void
    mock.rpc.mockImplementation((name:string,params:{p_room_id:string})=>{
      if(params.p_room_id==='A')return new Promise(r=>{finishA=r})
      return Promise.resolve({data:[row('b','B')],error:null})
    })
    const {result,rerender}=renderHook(({roomId})=>useChat({currentUserId:'seller',roomId}),{initialProps:{roomId:'A'}})
    await waitFor(()=>expect(mock.rpc).toHaveBeenCalledWith('get_messages',{p_room_id:'A',p_limit:50}))
    rerender({roomId:'B'})
    await waitFor(()=>expect(result.current.roomId).toBe('B'))
    await act(async()=>finishA({data:[row('a','A')],error:null}))
    expect(result.current.messages.map(m=>m.room_id)).toEqual(['B'])
  })
})
