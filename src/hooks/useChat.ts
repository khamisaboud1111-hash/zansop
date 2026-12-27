'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export interface ChatMessage {
  id: string
  room_id: string
  sender_id: string
  sender_name?: string
  sender_avatar?: string
  body: string
  message_type: 'text' | 'image' | 'product_card' | 'system'
  attachment_url: string | null
  read_at: string | null
  created_at: string
  is_own?: boolean
}
export type ParticipantType = 'buyer_seller' | 'buyer_rider' | 'seller_rider'
export interface ChatRoom {
  id: string
  participant_type: ParticipantType
  buyer_id: string | null
  seller_id: string | null
  rider_id: string | null
  product_id: string | null
  product_name?: string
  product_image?: string
  seller_name?: string
  seller_slug?: string
  seller_logo?: string
  rider_name?: string
  rider_avatar?: string
  buyer_name?: string
  buyer_avatar?: string
  last_message_at: string
  last_message?: string | null
  last_message_type?: ChatMessage['message_type'] | null
  unread_count: number
}

export type ChatSendProblem = 'not_allowed' | 'invalid_message' | 'unavailable'
function classifySendProblem(error: { code?: string } | null): ChatSendProblem {
  if (error?.code === '42501') return 'not_allowed'
  if (error?.code === '22023') return 'invalid_message'
  return 'unavailable'
}
type Client = ReturnType<typeof createClient>
type Options = {
  currentUserId?: string
  /** Seller chooses the exact existing room, not just a customer id. */
  roomId?: string
  /** Buyer may open a new conversation with this store. */
  buyerId?: string
  sellerId?: string
}

const PAGE_SIZE = 50
export function mergeChatMessages(previous: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const rows = new Map(previous.map(m => [m.id,m]))
  for (const m of incoming) {
    const earlier=rows.get(m.id)
    const defined=Object.fromEntries(Object.entries(m).filter(([,value])=>value!==undefined))
    rows.set(m.id,{...earlier,...defined,read_at:m.read_at||earlier?.read_at||null} as ChatMessage)
  }
  return [...rows.values()].sort((a,b)=>a.created_at.localeCompare(b.created_at)||a.id.localeCompare(b.id))
}
async function fetchInbox(db:Client,userId:string):Promise<ChatRoom[]>{
  const {data,error}=await db.rpc('get_chat_rooms',{p_user_id:userId})
  if(error)throw error
  return (Array.isArray(data)?data:[]).map((room:ChatRoom)=>({...room,unread_count:Number(room.unread_count)||0}))
    .sort((a:ChatRoom,b:ChatRoom)=>(b.last_message_at||'').localeCompare(a.last_message_at||''))
}
async function fetchMessages(db:Client,id:string,before?:string):Promise<ChatMessage[]> {
  const {data,error}=await db.rpc('get_messages',{p_room_id:id,p_limit:PAGE_SIZE,...(before?{p_before:before}:{})})
  if(error)throw error
  if(!Array.isArray(data))return []
  return data as ChatMessage[]
}

/** Inbox RPC uses authenticated account identity and only returns safe participant metadata. */
export function useChatInbox(currentUserId?: string) {
  const db=useMemo(()=>createClient(),[])
  const [rooms,setRooms]=useState<ChatRoom[]>([])
  const [loading,setLoading]=useState(!!currentUserId)
  const [error,setError]=useState(false)
  const [stale,setStale]=useState(false)
  const live=useRef(0)
  const request=useRef(0)
  const hasLoaded=useRef(false)
  const refresh=useCallback(async()=>{
    if(!currentUserId)return false
    const generation=live.current
    const token=++request.current
    try{
      const rows=await fetchInbox(db,currentUserId)
      if(generation!==live.current||token!==request.current)return false
      setRooms(rows);setError(false);setStale(false);hasLoaded.current=true
      return true
    }catch{
      if(generation===live.current&&token===request.current){
        if(hasLoaded.current)setStale(true)
        else setError(true)
      }
      return false
    }finally{if(generation===live.current&&token===request.current)setLoading(false)}
  },[db,currentUserId])
  useEffect(()=>{
    live.current++
    hasLoaded.current=false
    setRooms([]);setLoading(!!currentUserId);setError(false);setStale(false)
    if(!currentUserId)return
    void refresh()
    let timer:ReturnType<typeof setTimeout>|undefined
    const trigger=()=>{if(timer)clearTimeout(timer);timer=setTimeout(()=>{void refresh()},180)}
    const channel=db.channel('inbox:'+currentUserId+':'+Math.random().toString(36).slice(2))
      .on('postgres_changes',{event:'*',schema:'public',table:'chat_rooms'},trigger)
      .on('postgres_changes',{event:'UPDATE',schema:'public',table:'messages'},trigger)
      .subscribe()
    const tick=()=>{if(typeof document==='undefined'||document.visibilityState==='visible')void refresh()}
    const interval=setInterval(tick,12000)
    document.addEventListener('visibilitychange',tick)
    return()=>{
      live.current++
      if(timer)clearTimeout(timer)
      clearInterval(interval)
      document.removeEventListener('visibilitychange',tick)
      void db.removeChannel(channel)
    }
  },[db,currentUserId,refresh])
  return {rooms,loading,error,stale,refresh}
}

/** One selected transcript at a time, no leaking responses across room switches. */
export function useChat({currentUserId,roomId:requestedRoomId,buyerId,sellerId}:Options) {
  const db=useMemo(()=>createClient(),[])
  const [roomId,setRoomId]=useState<string|null>(null)
  const [messages,setMessages]=useState<ChatMessage[]>([])
  const [loading,setLoading]=useState(!!currentUserId)
  const [sending,setSending]=useState(false)
  const [sendProblem,setSendProblem]=useState<ChatSendProblem|null>(null)
  const [error,setError]=useState(false)
  const [stale,setStale]=useState(false)
  const [olderLoading,setOlderLoading]=useState(false)
  const [hasOlder,setHasOlder]=useState(false)
  const stateKey=useRef(0)
  const sendingRef=useRef(false)
  const retryMessage=useRef<{roomId:string;body:string;clientId:string}|null>(null)
  const activeRoom=useRef<string|null>(null)
  const [restart,setRestart]=useState(0)
  const configured=!!currentUserId&&(!!requestedRoomId||!!(buyerId&&sellerId))

  useEffect(()=>{
    const key=++stateKey.current
    activeRoom.current=null;sendingRef.current=false;retryMessage.current=null
    setMessages([]);setRoomId(null);setLoading(configured);setSending(false);setSendProblem(null);setError(false);setStale(false);setHasOlder(false);setOlderLoading(false)
    if(!configured||!currentUserId)return
    async function init(){
      try{
        let id=requestedRoomId
        if(buyerId && sellerId){
          // Validate the URL's explicit room against the actual authenticated
          // user's inbox. Otherwise choose their existing general conversation.
          const rows=await fetchInbox(db,currentUserId!)
          const matching=rows.filter(r=>r.participant_type==='buyer_seller'&&r.buyer_id===buyerId&&r.seller_id===sellerId)
          if(id){
            if(!matching.some(r=>r.id===id))throw new Error('Chat unavailable')
          }else id=matching.find(r=>!r.product_id)?.id
        }
        if(stateKey.current!==key)return
        if(id){
          const initial=await fetchMessages(db,id)
          if(stateKey.current!==key)return
          activeRoom.current=id;setRoomId(id);setMessages(initial);setHasOlder(initial.length>=PAGE_SIZE)
        }
      }catch{if(stateKey.current===key)setError(true)}
      finally{if(stateKey.current===key)setLoading(false)}
    }
    void init()
    return()=>{stateKey.current++}
  },[db,configured,currentUserId,requestedRoomId,buyerId,sellerId,restart])

  const refresh=useCallback(async()=>{
    const id=activeRoom.current
    const key=stateKey.current
    if(!id)return
    try{
      const incoming=await fetchMessages(db,id)
      if(activeRoom.current===id&&stateKey.current===key){
        setMessages(prev=>mergeChatMessages(prev,incoming));setStale(false)
      }
    }catch{if(activeRoom.current===id&&stateKey.current===key)setStale(true)}
  },[db])

  useEffect(()=>{
    if(!roomId)return
    const key=stateKey.current
    function accept(payload:{new:ChatMessage}){
      const row=payload.new
      if(stateKey.current!==key||activeRoom.current!==roomId||row.room_id!==roomId)return
      setMessages(prev=>mergeChatMessages(prev,[row]))
    }
    const channel=db.channel('chat:'+roomId+':'+Math.random().toString(36).slice(2))
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'room_id=eq.'+roomId},accept)
      .on('postgres_changes',{event:'UPDATE',schema:'public',table:'messages',filter:'room_id=eq.'+roomId},accept)
      .subscribe((status:string)=>{if(status==='SUBSCRIBED')void refresh()})
    // Realtime is an accelerator, not the only source of truth: the publication
    // can be disabled or the socket can disconnect on mobile connections.
    const tick=()=>{if(document.visibilityState==='visible')void refresh()}
    const interval=setInterval(tick,10000)
    document.addEventListener('visibilitychange',tick)
    return()=>{
      clearInterval(interval)
      document.removeEventListener('visibilitychange',tick)
      void db.removeChannel(channel)
    }
  },[db,roomId,refresh])

  const sendMessage=useCallback(async(body:string)=>{
    const clean=body.trim()
    if(!configured||!clean||clean.length>2000||sendingRef.current||!currentUserId||error)return false
    sendingRef.current=true;setSending(true);setSendProblem(null)
    const key=stateKey.current
    try{
      let id=activeRoom.current
      if(!id){
        if(!buyerId||!sellerId||requestedRoomId||buyerId!==currentUserId)return false
        // Don't create empty chat rooms merely because someone browsed a store.
        const {data,error}=await db.rpc('create_buyer_seller_room',{p_buyer_id:buyerId,p_seller_id:sellerId,p_product_id:null})
        if(stateKey.current!==key)return false
        if(error||typeof data!=='string'){setSendProblem(classifySendProblem(error));return false}
        id=data;activeRoom.current=id;setRoomId(id)
      }
      const previous=retryMessage.current
      const clientId=previous?.roomId===id&&previous.body===clean?previous.clientId:crypto.randomUUID()
      retryMessage.current={roomId:id,body:clean,clientId}
      const {data,error}=await db.rpc('send_chat_message',{p_room_id:id,p_body:clean,p_client_id:clientId})
      if(stateKey.current!==key)return false
      if(error){setSendProblem(classifySendProblem(error));return false}
      const sent=(Array.isArray(data)?data[0]:data) as ChatMessage|undefined
      if(!sent?.id){
        setSendProblem('unavailable')
        await refresh()
        return false
      }
      setMessages(prev=>mergeChatMessages(prev,[{...sent,room_id:sent.room_id??id!,sender_id:sent.sender_id??currentUserId,read_at:sent.read_at??null}]))
      retryMessage.current=null
      return true
    }catch{if(stateKey.current===key)setSendProblem('unavailable');return false}
    finally{
      if(stateKey.current===key){sendingRef.current=false;setSending(false)}
    }
  },[db,buyerId,sellerId,currentUserId,requestedRoomId,configured,error,refresh])

  const markRead=useCallback(async()=>{
    const id=activeRoom.current
    const key=stateKey.current
    if(!id||!currentUserId)return false
    const unreadIds=new Set(messages.filter(m=>m.sender_id!==currentUserId&&!m.read_at).map(m=>m.id))
    if(!unreadIds.size)return true
    try{
      const {error}=await db.rpc('mark_messages_read',{p_room_id:id})
      if(error||stateKey.current!==key)return false
      // Reply from server confirms receipt. Mark only rows already visible;
      // new ones will prompt another mark after they arrive.
      setMessages(prev=>prev.map(m=>unreadIds.has(m.id)&&!m.read_at?{...m,read_at:new Date().toISOString()}:m))
      return true
    }catch{return false}
  },[db,currentUserId,messages])

  const loadOlder=useCallback(async()=>{
    const id=activeRoom.current
    const before=messages[0]?.created_at
    const key=stateKey.current
    if(!id||!before||olderLoading)return false
    setOlderLoading(true)
    try{
      const old=await fetchMessages(db,id,before)
      if(stateKey.current!==key)return false
      setMessages(prev=>mergeChatMessages(prev,old));setHasOlder(old.length>=PAGE_SIZE)
      return true
    }catch{return false}
    finally{if(stateKey.current===key)setOlderLoading(false)}
  },[db,messages,olderLoading])

  return {roomId,messages,loading,sending,sendProblem,error,stale,hasOlder,olderLoading,sendMessage,markRead,loadOlder,retry:()=>setRestart(v=>v+1)}
}
