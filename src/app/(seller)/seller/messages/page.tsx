'use client'


import { sellerCopy } from '@/i18n/seller-copy'
import { useState } from 'react'
import { MessageCircle,AlertCircle } from 'lucide-react'
import Link from 'next/link'
import { useSeller } from '@/hooks/useSeller'
import { useUser } from '@/hooks/useUser'
import { useChat,useChatInbox,type ChatRoom } from '@/hooks/useChat'
import { useLangStore } from '@/store'
import { PageLoader } from '@/components/ui'
import ChatInbox,{conversationAvatar,conversationName} from '@/components/chat/ChatInbox'
import BuyerSellerChat from '@/components/chat/BuyerSellerChat'
import {useChatViewport} from '@/components/chat/useChatViewport'

function SellerConversation({room,userId,onRefresh,onBack}:{room:ChatRoom;userId:string;onRefresh:()=>void;onBack:()=>void}){
  const lang = useLangStore(s=>s.lang)
  const sw = lang === 'sw'
  const chat=useChat({currentUserId:userId,roomId:room.id})
  return <BuyerSellerChat messages={chat.messages} currentUserId={userId} otherPartyName={conversationName(room,'seller',sw)} otherPartyAvatar={conversationAvatar(room,'seller')} context={room.product_name||(sellerCopy(lang,"Customer conversation","Ujumbe wa mteja"))} loading={chat.loading} sending={chat.sending} sendProblem={chat.sendProblem} error={chat.error} stale={chat.stale} hasOlder={chat.hasOlder} olderLoading={chat.olderLoading} onLoadOlder={chat.loadOlder} onRetry={chat.retry} onBack={onBack} onSend={async body=>{const ok=await chat.sendMessage(body);if(ok)onRefresh();return ok}} onMarkRead={async()=>{const ok=await chat.markRead();if(ok)onRefresh();return ok}}/>
}

export default function SellerMessagesPage(){
  const viewportStyle=useChatViewport(156)
  const {seller,loading:sellerLoading}=useSeller()
  const {profile,loading:userLoading}=useUser()
  const lang = useLangStore(s=>s.lang)
  const sw = lang === 'sw'
  const inbox=useChatInbox(profile?.id)
  const rooms=inbox.rooms.filter(r=>r.participant_type==='buyer_seller'&&r.seller_id===seller?.id)
  const [activeId,setActiveId]=useState<string|null>(null)
  const active=rooms.find(r=>r.id===activeId)
  if(sellerLoading||userLoading)return <PageLoader/>
  if(!seller||!profile)return <div className="p-6 text-center"><AlertCircle className="mx-auto mb-3 size-9 text-muted-foreground" aria-hidden/><p className="font-semibold">{sellerCopy(lang,"Store not available","Duka halipatikani")}</p><Link href="/seller/dashboard" className="mt-3 inline-flex min-h-11 items-center text-sm font-medium underline">{sellerCopy(lang,"Back to dashboard","Rudi dashibodi")}</Link></div>
  return <div style={viewportStyle} className="h-[calc(100dvh-9.75rem)] min-h-0 bg-background px-2.5 py-2.5 sm:h-dvh sm:p-5">
    <div className="grid h-full min-h-0 overflow-hidden rounded-2xl border border-border bg-card lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)]">
      <aside className={active?'hidden min-h-0 border-e border-border lg:block':'min-h-0 lg:border-e lg:border-border'}>
        <ChatInbox audience="seller" rooms={rooms} loading={inbox.loading} error={inbox.error} stale={inbox.stale} activeRoomId={activeId} onSelect={room=>setActiveId(room.id)} onRetry={()=>void inbox.refresh()}/>
      </aside>
      <div className={active?'min-h-0':'hidden min-h-0 lg:block'}>
        {active?<SellerConversation key={active.id} room={active} userId={profile.id} onRefresh={()=>void inbox.refresh()} onBack={()=>setActiveId(null)}/>:<div className="flex h-full flex-col items-center justify-center bg-[#f7f8f5] p-6 text-center dark:bg-background"><MessageCircle className="mb-3 size-10 text-muted-foreground" aria-hidden/><p className="font-semibold">{sellerCopy(lang,"Choose a conversation","Chagua mazungumzo")}</p><p className="mt-1 text-sm text-muted-foreground">{sellerCopy(lang,"Select a customer to view their messages.","Chagua mteja ili kuona ujumbe.")}</p></div>}
      </div>
    </div>
  </div>
}
