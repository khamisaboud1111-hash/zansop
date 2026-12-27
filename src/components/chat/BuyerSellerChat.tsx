'use client'

import { marketplaceCopy } from '@/i18n/marketplace-copy'

import { useEffect,useLayoutEffect,useRef,useState } from 'react'
import { ArrowDown, ArrowLeft, Check, CheckCheck, Image as ImageIcon, Loader2, MessageCircle, Send, AlertCircle } from 'lucide-react'
import { cn } from '@/utils'
import { useLangStore } from '@/store'
import { t } from '@/i18n/translations'
import type { ChatMessage, ChatSendProblem } from '@/hooks/useChat'
import { ChatAvatar } from './ChatAvatar'
import { messageDay,messageTime } from './chat-format'

interface BuyerSellerChatProps {
  messages:ChatMessage[]
  currentUserId:string
  otherPartyName:string
  otherPartyAvatar?:string|null
  context?:string
  loading:boolean
  sending:boolean
  sendProblem?:ChatSendProblem|null
  error?:boolean
  stale?:boolean
  hasOlder?:boolean
  olderLoading?:boolean
  onRetry?:()=>void
  onLoadOlder?:()=>Promise<boolean>
  onBack?:()=>void
  onSend:(body:string)=>Promise<boolean>
  onMarkRead:()=>Promise<boolean>
}

export default function BuyerSellerChat({
  messages,currentUserId,otherPartyName,otherPartyAvatar,context,
  loading,sending,sendProblem,error,stale,hasOlder,olderLoading,onRetry,onLoadOlder,onBack,
  onSend,onMarkRead
}:BuyerSellerChatProps) {
  const lang=useLangStore(s=>s.lang)
  const sw=lang==='sw'
  const [draft,setDraft]=useState('')
  const [sendError,setSendError]=useState(false)
  const [historyError,setHistoryError]=useState(false)
  const [newBelow,setNewBelow]=useState(false)
  const scroller=useRef<HTMLDivElement>(null)
  const input=useRef<HTMLTextAreaElement>(null)
  const bottom=useRef(true)
  const lastId=useRef<string|undefined>()
  const lastLength=useRef(0)
  const sendingGuard=useRef(false)
  const oldScroll=useRef<{height:number;top:number}|null>(null)
  const markGuard=useRef(false)

  function goBottom(){
    const el=scroller.current
    if(el)el.scrollTop=el.scrollHeight
    bottom.current=true;setNewBelow(false)
  }

  useLayoutEffect(()=>{
    const el=scroller.current
    if(!el)return
    const final=messages.at(-1)?.id
    if(oldScroll.current && messages.length>lastLength.current){
      el.scrollTop=oldScroll.current.top+(el.scrollHeight-oldScroll.current.height)
      oldScroll.current=null
    }else if(final!==lastId.current){
      if(bottom.current||messages.at(-1)?.sender_id===currentUserId)goBottom()
      else setNewBelow(true)
    }
    lastId.current=final;lastLength.current=messages.length
  },[messages,currentUserId])

  const unread=messages.filter(m=>m.sender_id!==currentUserId&&!m.read_at).map(m=>m.id).join(',')
  useEffect(()=>{
    if(!unread)return
    const mark=async()=>{
      if(document.visibilityState!=='visible'||markGuard.current||!bottom.current)return
      markGuard.current=true
      try{await onMarkRead()}finally{markGuard.current=false}
    }
    void mark()
    // Retry marking on reconnect, visible-tab focus, or return to latest.
    document.addEventListener('visibilitychange',mark)
    const timer=setInterval(()=>void mark(),15000)
    const el=scroller.current
    el?.addEventListener('scroll',mark,{passive:true})
    return()=>{document.removeEventListener('visibilitychange',mark);el?.removeEventListener('scroll',mark);clearInterval(timer)}
  },[unread,onMarkRead])

  useLayoutEffect(()=>{
    const el=input.current
    if(!el)return
    el.style.height='0px'
    el.style.height=Math.min(Math.max(el.scrollHeight,48),128)+'px'
  },[draft])

  async function submit(){
    if(!draft.trim()||sending||sendingGuard.current||loading||error)return
    const body=draft
    sendingGuard.current=true;setSendError(false)
    try{
      const success=await onSend(body)
      if(success){
        setDraft(current=>current===body?'':current)
        goBottom()
      }else setSendError(true)
    }catch{setSendError(true)}
    finally{sendingGuard.current=false;input.current?.focus()}
  }
  async function fetchOlder(){
    if(!onLoadOlder||olderLoading)return
    const el=scroller.current
    if(el)oldScroll.current={height:el.scrollHeight,top:el.scrollTop}
    setHistoryError(false)
    if(!await onLoadOlder()){oldScroll.current=null;setHistoryError(true)}
  }

  return <section className="flex h-full min-h-0 flex-col bg-card text-card-foreground" aria-label={marketplaceCopy(lang,"Conversation","Mazungumzo")}>
    <header className="flex min-h-[66px] shrink-0 items-center gap-3 border-b border-border px-3 py-3 sm:px-5">
      {onBack&&<button type="button" onClick={onBack} aria-label={marketplaceCopy(lang,"Back to conversations","Rudi kwenye ujumbe")} className="grid size-11 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 lg:hidden"><ArrowLeft aria-hidden className="size-5"/></button>}
      <ChatAvatar name={otherPartyName} image={otherPartyAvatar}/>
      <div className="min-w-0 flex-1"><h2 className="truncate text-base font-semibold leading-tight">{otherPartyName}</h2>{context&&<p className="mt-1 truncate text-xs text-muted-foreground">{context}</p>}</div>
    </header>
    {stale&&!error&&<div role="status" className="shrink-0 border-b border-border bg-muted px-4 py-2 text-xs text-muted-foreground">{marketplaceCopy(lang,"Connection interrupted. Reconnecting…","Muunganisho umepotea. Tunajaribu tena…")}</div>}
    <div className="relative flex min-h-0 flex-1 flex-col bg-[#f7f8f5] dark:bg-background">
      <div role="log" aria-label={marketplaceCopy(lang,"Message history","Historia ya ujumbe")} aria-live="polite" ref={scroller} onScroll={()=>{const el=scroller.current;if(el){bottom.current=el.scrollHeight-el.scrollTop-el.clientHeight<100;if(bottom.current)setNewBelow(false)}}} className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-3 pb-4 pt-4 sm:px-5">
        {loading ? <div className="grid h-full min-h-40 place-items-center"><p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 motion-safe:animate-spin" aria-hidden/>{marketplaceCopy(lang,"Loading messages…","Inafungua ujumbe…")}</p></div>:
        error ? <div className="grid h-full min-h-44 place-items-center px-4"><div className="max-w-xs text-center"><AlertCircle className="mx-auto mb-3 size-9 text-muted-foreground" aria-hidden/><h3 className="text-base font-semibold">{marketplaceCopy(lang,"Unable to open conversation","Imeshindikana kufungua mazungumzo")}</h3><p className="mt-1 text-sm text-muted-foreground">{marketplaceCopy(lang,"Check your connection or try opening this conversation again.","Hakikisha una muunganisho wa intaneti, kisha ujaribu tena.")}</p>{onRetry&&<button type="button" onClick={onRetry} className="mt-4 min-h-11 rounded-xl border border-border bg-card px-5 text-sm font-semibold hover:bg-muted">{marketplaceCopy(lang,"Try again","Jaribu tena")}</button>}</div></div>:
        messages.length===0?<div className="flex h-full min-h-44 flex-col items-center justify-center text-center">
          <div className="mb-3 grid size-16 place-items-center rounded-2xl border border-border bg-card text-teal-700 dark:text-teal-300"><MessageCircle className="size-8" aria-hidden/></div>
          <h3 className="text-base font-semibold">{t('startChatWith',lang)} {otherPartyName}</h3>
          <p className="mt-1 max-w-xs text-sm text-muted-foreground">{marketplaceCopy(lang,"Ask a question about a product or your order.","Uliza kuhusu bidhaa au agizo lako.")}</p>
        </div>:<>
          {hasOlder&&<div className="pb-3 text-center"><button type="button" disabled={olderLoading} onClick={fetchOlder} className="min-h-10 rounded-full border border-border bg-card px-4 text-xs font-medium text-muted-foreground hover:text-foreground disabled:opacity-60">{olderLoading?(marketplaceCopy(lang,"Loading…","Inapakia…")):(marketplaceCopy(lang,"Load older messages","Ujumbe wa zamani"))}</button>{historyError&&<p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-300">{marketplaceCopy(lang,"Could not load older messages. Try again.","Haikupakia. Jaribu tena.")}</p>}</div>}
          {messages.map((m,i)=>{
            const mine=m.sender_id===currentUserId
            const day=messageDay(m.created_at,lang)
            const startsDay=i===0||day!==messageDay(messages[i-1].created_at,lang)
            const grouped=!startsDay&&messages[i-1].sender_id===m.sender_id
            const receipt=m.read_at?(marketplaceCopy(lang,"Read","Imesomwa")):(marketplaceCopy(lang,"Sent","Imetumwa"))
            return <div key={m.id}>
              {startsDay&&<div className="my-4 flex justify-center"><span className="rounded-full border border-border bg-card px-3 py-1 text-[11px] font-medium text-muted-foreground">{day}</span></div>}
              {m.message_type==='system'?<p className="my-2 text-center text-xs text-muted-foreground">{m.body}</p>:
              <div className={cn('flex',mine?'justify-end':'justify-start',grouped?'mt-1':'mt-3')}>
                <div className={cn('max-w-[88%] min-w-0 rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed sm:max-w-[78%]',mine?'rounded-ee-sm bg-teal-800 text-white':'rounded-es-sm border border-border bg-card text-foreground')}>
                  {m.message_type==='image'&&<div className="mb-1 flex items-center gap-1.5 text-xs opacity-80"><ImageIcon className="size-4" aria-hidden/>{marketplaceCopy(lang,"Image","Picha")}</div>}
                  <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.body}</p>
                  <div className={cn('mt-1.5 flex items-center justify-end gap-1.5 text-[11px]',mine?'text-white/80':'text-muted-foreground')}>
                    <time dateTime={m.created_at}>{messageTime(m.created_at,lang)}</time>
                    {mine&&<span title={receipt} aria-label={receipt}>{m.read_at?<CheckCheck className="size-3.5" aria-hidden/>:<Check className="size-3.5" aria-hidden/>}</span>}
                  </div>
                </div>
              </div>}
            </div>
          })}
        </>}
      </div>
      {newBelow&&<button type="button" onClick={goBottom} className="absolute bottom-3 end-4 inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-semibold shadow-sm"><ArrowDown className="size-4" aria-hidden/>{marketplaceCopy(lang,"New messages","Ujumbe mpya")}</button>}
    </div>
    <form onSubmit={e=>{e.preventDefault();void submit()}} className="shrink-0 border-t border-border bg-card px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5">
      {sendError&&<p role="alert" className="mb-2 flex items-center gap-2 text-xs font-medium text-red-700 dark:text-red-300"><AlertCircle className="size-4" aria-hidden/>{sendProblem==='not_allowed'
        ? (marketplaceCopy(lang,"You cannot send a message to this conversation. Your draft is kept here.","Huna ruhusa ya kutuma ujumbe kwenye mazungumzo haya. Ujumbe wako bado upo."))
        : sendProblem==='invalid_message'
          ? (marketplaceCopy(lang,"Check your message (1–2,000 characters) and try again.","Hakiki ujumbe wako (vibambo 1–2,000), kisha ujaribu tena."))
          : (marketplaceCopy(lang,"Not sent. Your message is kept here; try again.","Ujumbe haujatumwa. Ujumbe wako bado upo; jaribu tena."))}</p>}
      <div className="flex items-end gap-2">
        <textarea ref={input} value={draft} onChange={e=>{setDraft(e.target.value);setSendError(false)}} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing&&e.keyCode!==229){e.preventDefault();void submit()}}} aria-label={t('typeMessage',lang)} placeholder={t('typeMessage',lang)} rows={1} maxLength={2000} disabled={loading||error} className="min-h-12 min-w-0 flex-1 resize-none rounded-2xl border border-border bg-background px-3.5 py-3 text-base leading-6 outline-none transition-colors focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"/>
        <button type="submit" aria-label={marketplaceCopy(lang,"Send message","Tuma ujumbe")} title={marketplaceCopy(lang,"Send message","Tuma ujumbe")} disabled={!draft.trim()||sending||loading||error} className="grid size-12 shrink-0 place-items-center rounded-2xl bg-teal-700 text-white transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-safe:active:scale-95">{sending?<Loader2 className="size-5 motion-safe:animate-spin" aria-hidden/>:<Send className="size-5" aria-hidden/>}</button>
      </div>
      {draft.length>1800&&<p className="mt-1 text-end text-xs text-muted-foreground">{draft.length}/2000</p>}
    </form>
  </section>
}
