'use client'

import { marketplaceCopy } from '@/i18n/marketplace-copy'
import { useEffect,useMemo,useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft,MessageCircle,Loader2,AlertCircle } from 'lucide-react'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { useUser } from '@/hooks/useUser'
import { useChat,useChatInbox,type ChatRoom } from '@/hooks/useChat'
import { createClient } from '@/lib/supabase/client'
import { useLangStore } from '@/store'
import { onboardingHref } from '@/lib/auth/navigation'
import ChatInbox,{conversationName,conversationAvatar} from './ChatInbox'
import BuyerSellerChat from './BuyerSellerChat'
import { useChatViewport } from './useChatViewport'

type Store={store_name:string;logo_url?:string|null;store_slug?:string}
function BuyerConversation({buyerId,sellerId,selectedRoom,selectedRoomId,onRefresh,onBack}:{buyerId:string;sellerId:string;selectedRoom?:ChatRoom;selectedRoomId?:string;onRefresh:()=>void;onBack:()=>void}){
  const lang = useLangStore(s=>s.lang); const sw = lang === "sw"
  const db=useMemo(()=>createClient(),[])
  const [store,setStore]=useState<Store|null>(null)
  const [loadingStore,setLoadingStore]=useState(!selectedRoom)
  const [storeError,setStoreError]=useState(false)
  const [attempt,setAttempt]=useState(0)
  const chat=useChat({currentUserId:buyerId,buyerId,sellerId,roomId:selectedRoomId})
  useEffect(()=>{
    let live=true
    if(selectedRoom){
      setLoadingStore(false);setStoreError(false)
      return
    }
    setLoadingStore(true);setStoreError(false)
    async function load(){
      try{
        const {data,error}=await db.from('sellers').select('store_name,logo_url,store_slug').eq('id',sellerId).eq('status','approved').maybeSingle()
        if(!live)return
        if(error||!data){setStoreError(true);setStore(null)}
        else setStore(data)
      }catch{if(live)setStoreError(true)}
      finally{if(live)setLoadingStore(false)}
    }
    void load()
    return()=>{live=false}
  },[db,sellerId,selectedRoom?.id,attempt])
  const title=selectedRoom?conversationName(selectedRoom,'buyer',lang):store?.store_name||(marketplaceCopy(lang,"Store","Duka"))
  return <BuyerSellerChat messages={chat.messages} currentUserId={buyerId} otherPartyName={title} otherPartyAvatar={selectedRoom?conversationAvatar(selectedRoom,'buyer'):store?.logo_url} context={selectedRoom?.product_name||(marketplaceCopy(lang,"Store conversation","Ujumbe kwa duka"))} loading={chat.loading||loadingStore} sending={chat.sending} sendProblem={chat.sendProblem} error={chat.error||storeError} stale={chat.stale} hasOlder={chat.hasOlder} olderLoading={chat.olderLoading} onLoadOlder={chat.loadOlder} onRetry={()=>{setAttempt(v=>v+1);chat.retry()}} onBack={onBack} onSend={async body=>{const ok=await chat.sendMessage(body);if(ok)onRefresh();return ok}} onMarkRead={async()=>{const ok=await chat.markRead();if(ok)onRefresh();return ok}}/>
}

export default function BuyerMessagesWorkspace({sellerId,selectedRoomId}:{sellerId?:string;selectedRoomId?:string}){
  const router=useRouter()
  const viewportStyle=useChatViewport()
  const lang = useLangStore(s=>s.lang); const sw = lang === "sw"
  const {profile,loading,error}=useUser()
  const inbox=useChatInbox(profile?.id)
  const rooms=inbox.rooms.filter(r=>r.participant_type==='buyer_seller'&&r.buyer_id===profile?.id&&!!r.seller_id)
  const selected=rooms.find(r=>r.seller_id===sellerId&&(selectedRoomId?r.id===selectedRoomId:!r.product_id))
  function choose(room:ChatRoom){router.push('/messages/'+room.seller_id+'?room='+encodeURIComponent(room.id))}
  const target=sellerId?'/messages/'+sellerId+(selectedRoomId?'?room='+encodeURIComponent(selectedRoomId):''):'/messages'
  const header=<header className="flex min-h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 sm:px-6"><BrandLogo href="/" size="md"/><Link href="/search" className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" aria-hidden/>{marketplaceCopy(lang,"Back to shop","Rudi dukani")}</Link></header>
  if(loading)return <main className="flex min-h-[100dvh] flex-col bg-background">{header}<div role="status" className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-5 motion-safe:animate-spin" aria-hidden/>{marketplaceCopy(lang,"Loading messages…","Inapakia…")}</div></main>
  if(!profile)return <main className="flex min-h-[100dvh] flex-col bg-background">{header}<div className="flex flex-1 flex-col items-center justify-center p-6 text-center">{error?<AlertCircle className="mb-4 size-9 text-muted-foreground" aria-hidden/>:<MessageCircle className="mb-4 size-9 text-muted-foreground" aria-hidden/>}<h1 className="text-2xl font-semibold">{error?(marketplaceCopy(lang,"Unable to load account","Akaunti haikupatikana")):(marketplaceCopy(lang,"Sign in to message stores","Ingia ili kutuma ujumbe"))}</h1><p className="mt-2 text-sm text-muted-foreground">{marketplaceCopy(lang,"Sign in to access your conversations and send messages.","Ingia ili kuona na kujibu mazungumzo yako.")}</p><Link href={onboardingHref('signin',{redirect:target})} className="mt-5 flex min-h-12 items-center rounded-xl bg-teal-700 px-6 font-semibold text-white">{marketplaceCopy(lang,"Sign in","Ingia")}</Link></div></main>
  return <main style={viewportStyle} className="mx-auto flex h-[100dvh] w-full max-w-7xl flex-col overflow-hidden bg-background">
    <div className={sellerId?'hidden lg:block':''}>{header}</div>
    <div className="min-h-0 flex-1 lg:p-5">
      <div className="grid h-full min-h-0 overflow-hidden bg-card lg:grid-cols-[330px_minmax(0,1fr)] lg:rounded-2xl lg:border lg:border-border">
        <aside className={sellerId?'hidden min-h-0 border-e border-border lg:block':'min-h-0 lg:border-e lg:border-border'}><ChatInbox audience="buyer" rooms={rooms} loading={inbox.loading} error={inbox.error} stale={inbox.stale} activeRoomId={selected?.id} onSelect={choose} onRetry={()=>void inbox.refresh()}/></aside>
        <div className={sellerId?'min-h-0':'hidden min-h-0 lg:block'}>
          {sellerId?<BuyerConversation key={profile.id+'-'+sellerId+'-'+(selectedRoomId??'general')} buyerId={profile.id} sellerId={sellerId} selectedRoom={selected} selectedRoomId={selectedRoomId} onBack={()=>router.push('/messages')} onRefresh={()=>void inbox.refresh()}/>:<div className="flex h-full flex-col items-center justify-center bg-[#f7f8f5] p-6 text-center dark:bg-background"><MessageCircle className="mb-3 size-10 text-muted-foreground" aria-hidden/><h2 className="text-base font-semibold">{marketplaceCopy(lang,"Choose a conversation","Chagua mazungumzo")}</h2><p className="mt-1 text-sm text-muted-foreground">{marketplaceCopy(lang,"Select a store to view your messages.","Chagua duka ili kuona ujumbe wako.")}</p></div>}
        </div>
      </div>
    </div>
  </main>
}
