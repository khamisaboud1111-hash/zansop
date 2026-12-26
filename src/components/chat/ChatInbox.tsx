'use client'
import { useState } from 'react'
import { AlertCircle, Search, MessageCircle, RefreshCw, ChevronRight, Loader2 } from 'lucide-react'
import { useLangStore } from '@/store'
import { cn } from '@/utils'
import type { ChatRoom } from '@/hooks/useChat'
import { ChatAvatar } from './ChatAvatar'
import { inboxTime } from './chat-format'
import Link from 'next/link'

export function conversationName(room:ChatRoom,audience:'buyer'|'seller',sw:boolean){
  return (audience==='buyer'?room.seller_name:room.buyer_name)?.trim() || (audience==='buyer'?(sw?'Duka':'Store'):(sw?'Mteja':'Customer'))
}
export function conversationAvatar(room:ChatRoom,audience:'buyer'|'seller'){return audience==='buyer'?room.seller_logo:room.buyer_avatar}

export default function ChatInbox({rooms,loading,error,stale,audience,activeRoomId,onSelect,onRetry}:{rooms:ChatRoom[];loading:boolean;error:boolean;stale?:boolean;audience:'buyer'|'seller';activeRoomId?:string|null;onSelect:(room:ChatRoom)=>void;onRetry:()=>void}){
  const lang=useLangStore(s=>s.lang)
  const sw=lang==='sw'
  const [query,setQuery]=useState('')
  const [unreadOnly,setUnreadOnly]=useState(false)
  const q=query.trim().toLowerCase()
  const unread=rooms.reduce((sum,r)=>sum+r.unread_count,0)
  const filtered=rooms.filter(room=>(!unreadOnly||room.unread_count>0)&&(!q||[conversationName(room,audience,sw),room.last_message,room.product_name].some(v=>v?.toLowerCase().includes(q))))
  return <section className="flex h-full min-h-0 flex-col bg-card">
    <header className="shrink-0 border-b border-border px-4 pb-4 pt-5 sm:px-5">
      <div className="flex items-start justify-between gap-2">
        <div><h1 className="text-2xl font-semibold tracking-tight">{sw?'Ujumbe':'Messages'}</h1><p className="mt-1 text-xs text-muted-foreground">{unread>0?(sw?unread+' mpya':unread+' unread'):(sw?rooms.length+' mazungumzo':rooms.length+' conversations')}</p></div>
        <button type="button" onClick={onRetry} className="grid size-11 place-items-center rounded-xl text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600" aria-label={sw?'Sasisha ujumbe':'Refresh conversations'}><RefreshCw className="size-4" aria-hidden/></button>
      </div>
      {rooms.length>0&&<>
        <div className="relative mt-5">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden/>
          <input value={query} onChange={e=>setQuery(e.target.value)} aria-label={sw?'Tafuta mazungumzo':'Search conversations'} placeholder={sw?'Tafuta mazungumzo…':'Search conversations…'} className="min-h-11 w-full rounded-xl border border-border bg-background py-2.5 ps-9 pe-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"/>
        </div>
        <div className="mt-3 flex gap-2" role="group" aria-label={sw?'Chuja ujumbe':'Filter conversations'}>
          <button type="button" aria-pressed={!unreadOnly} onClick={()=>setUnreadOnly(false)} className={cn('min-h-10 rounded-full px-4 text-xs font-semibold',!unreadOnly?'bg-teal-800 text-white':'bg-muted text-muted-foreground hover:text-foreground')}>{sw?'Yote':'All'}</button>
          <button type="button" aria-pressed={unreadOnly} onClick={()=>setUnreadOnly(true)} className={cn('min-h-10 rounded-full px-4 text-xs font-semibold',unreadOnly?'bg-teal-800 text-white':'bg-muted text-muted-foreground hover:text-foreground')}>{sw?'Hazijasomwa':'Unread'}</button>
        </div>
      </>}
    </header>
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" aria-label={sw?'Orodha ya mazungumzo':'Conversation list'}>
      {stale&&<p role="status" className="border-b border-border bg-muted px-4 py-2 text-xs text-muted-foreground">{sw?'Muunganisho umepotea. Tunajaribu tena…':'Connection interrupted. Reconnecting…'}</p>}
      {loading?<div role="status" className="flex justify-center gap-2 p-8 text-sm text-muted-foreground"><Loader2 className="size-4 motion-safe:animate-spin" aria-hidden/>{sw?'Inapakia…':'Loading…'}</div>:
      error?<div className="flex min-h-52 flex-col items-center justify-center px-5 text-center"><AlertCircle className="mb-3 size-9 text-muted-foreground" aria-hidden/><p className="font-semibold">{sw?'Imeshindwa kupakia ujumbe.':'Could not load messages.'}</p><button type="button" onClick={onRetry} className="mt-4 min-h-11 rounded-xl border border-border bg-card px-4 text-sm font-medium hover:bg-muted">{sw?'Jaribu tena':'Try again'}</button></div>:
      !rooms.length?<div className="flex min-h-64 flex-col items-center justify-center px-5 text-center"><div className="mb-3 grid size-14 place-items-center rounded-2xl bg-muted text-muted-foreground"><MessageCircle className="size-7" aria-hidden/></div><p className="font-semibold">{sw?'Bado hakuna ujumbe':'No conversations yet'}</p><p className="mt-1 max-w-xs text-sm text-muted-foreground">{audience==='buyer'?(sw?'Wasiliana na duka kuhusu bidhaa ili kuanza.':'Message a store from its product page to get started.'):(sw?'Ujumbe kutoka kwa wateja utaonekana hapa.':'Messages from your customers will appear here.')}</p>{audience==='buyer'&&<Link href="/search" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800">{sw?'Vinjari bidhaa':'Browse products'}</Link>}</div>:
      !filtered.length?<div className="p-8 text-center text-sm text-muted-foreground">{sw?'Hakuna mazungumzo yanayolingana.':'No matching conversations.'}<button type="button" onClick={()=>{setQuery('');setUnreadOnly(false)}} className="mx-auto mt-3 block min-h-11 rounded-lg px-2 font-semibold text-teal-700 dark:text-teal-300 hover:underline">{sw?'Ondoa vichujio':'Clear filters'}</button></div>:
      filtered.map(room=>{
        const name=conversationName(room,audience,sw)
        const active=activeRoomId===room.id
        const preview=room.last_message || (room.last_message_type==='image'?(sw?'Picha':'Image'):(sw?'Hakuna ujumbe bado':'No messages yet'))
        return <button type="button" key={room.id} onClick={()=>onSelect(room)} aria-current={active?'true':undefined} className={cn('flex min-h-[78px] w-full items-center gap-3 border-b border-border px-4 py-3 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600 hover:bg-muted',active&&'bg-teal-50 dark:bg-teal-950/40')}>
          <ChatAvatar name={name} image={conversationAvatar(room,audience)}/>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2"><span className={cn('truncate text-sm font-semibold',room.unread_count>0?'text-foreground':'text-card-foreground')}>{name}</span>{room.last_message_at&&<time className="shrink-0 text-[11px] text-muted-foreground" dateTime={room.last_message_at}>{inboxTime(room.last_message_at,lang)}</time>}</div>
            {room.product_name&&<p className="mt-0.5 truncate text-[11px] font-medium text-teal-700 dark:text-teal-300">{room.product_name}</p>}
            <div className="flex items-center gap-2"><p className={cn('min-w-0 flex-1 truncate text-xs',room.unread_count>0?'font-medium text-foreground':'text-muted-foreground')}>{preview}</p>{room.unread_count>0&&<span aria-label={(sw?'Hazijasomwa: ':'Unread: ')+room.unread_count} className="grid min-h-5 min-w-5 shrink-0 place-items-center rounded-full bg-teal-700 px-1 text-[11px] font-bold text-white">{room.unread_count}</span>}</div>
          </div>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground lg:hidden" aria-hidden/>
        </button>
      })}
    </div>
  </section>
}
