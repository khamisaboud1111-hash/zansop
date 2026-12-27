'use client'


import { sellerCopy } from '@/i18n/seller-copy'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Bell, CheckCheck, Trash2, Star, ShoppingCart, ShieldCheck, Package, Truck, XCircle, ArrowRight } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useUser } from '@/hooks/useUser'
import { useLangStore } from '@/store'
import { formatDate } from '@/utils'

interface Notice { id:string; user_id:string; title_en:string; title_sw:string; body_en:string; body_sw:string; type:string; is_read:boolean; created_at:string; link:string|null }
const ICONS:Record<string,typeof Bell>={order_placed:ShoppingCart,order_confirmed:CheckCheck,order_packed:Package,order_out_for_delivery:Truck,order_delivered:CheckCheck,order_cancelled:XCircle,new_review:Star,seller_approved:ShieldCheck,seller_suspended:ShieldCheck}
export default function SellerNotificationsPage(){
  const supabase=useMemo(()=>createClient(),[])
  const profile=useUser().profile
  const userId=profile?.id
  const lang = useLangStore(s=>s.lang)
  const sw = lang === 'sw'
  const copy=(en:string,swahili:string)=>sellerCopy(lang,en,swahili)
  const [items,setItems]=useState<Notice[]>([])
  const [loading,setLoading]=useState(true)
  const [failure,setFailure]=useState(false)
  const [actionError,setActionError]=useState(false)
  const [busy,setBusy]=useState(false)
  const token=useMemo(()=>Math.random().toString(36).slice(2),[])
  const load=useCallback(async()=>{
    if(!userId)return
    setLoading(true);setFailure(false)
    try{
      const {data,error}=await supabase.from('notifications').select('id,user_id,title_en,title_sw,body_en,body_sw,type,is_read,created_at,link').eq('user_id',userId).order('created_at',{ascending:false}).limit(100)
      if(error)throw error
      setItems(data??[])
    }catch{setFailure(true)}finally{setLoading(false)}
  },[supabase,userId])
  useEffect(()=>{
    if(!userId)return
    void load()
    const channel=supabase.channel('seller-notices-'+token+'-'+userId)
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'notifications',filter:'user_id=eq.'+userId},(payload:{new:Notice})=>setItems(old=>[payload.new,...old.filter(item=>item.id!==payload.new.id)].slice(0,100)))
      .on('postgres_changes',{event:'UPDATE',schema:'public',table:'notifications',filter:'user_id=eq.'+userId},(payload:{new:Notice})=>setItems(old=>old.map(item=>item.id===payload.new.id?payload.new:item)))
      .subscribe()
    return()=>{supabase.removeChannel(channel)}
  },[load,supabase,token,userId])

  async function act(kind:'read'|'all'|'delete',id?:string){
    if(!userId||busy)return
    setBusy(true);setActionError(false)
    try{
      if(kind==='all'){
        const {error}=await supabase.from('notifications').update({is_read:true}).eq('user_id',userId).eq('is_read',false).select('id')
        if(error)throw error
        await load()
      }else{
        const base=supabase.from('notifications')
        const request=kind==='delete'?base.delete():base.update({is_read:true})
        const {data,error}=await request.eq('id',id!).eq('user_id',userId).select('id').maybeSingle()
        if(error||!data)throw error||new Error('Notification unchanged')
        setItems(previous=>kind==='delete'?previous.filter(item=>item.id!==id):previous.map(item=>item.id===id?{...item,is_read:true}:item))
      }
    }catch{setActionError(true)}finally{setBusy(false)}
  }
  const unread=items.filter(item=>!item.is_read).length
  return <section className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-4">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="font-semibold tracking-tight text-2xl sm:text-3xl">{copy('Notifications','Arifa')}</h1><p className="text-sm text-muted-foreground mt-1">{unread>0?sellerCopy(lang,"{0} unread","Arifa {0} hazijasomwa",[unread]):copy('All caught up','Umesoma zote')}</p></div>{unread>0&&<button disabled={busy} className="btn-secondary gap-2" onClick={()=>void act('all')}><CheckCheck className="h-4 w-4"/>{copy('Mark all as read','Weka zote zimesomwa')}</button>}</header>
    {failure?<div className="card p-5" role="alert"><p>{copy('Notifications could not load.','Arifa hazijapakiwa.')}</p><button onClick={load} className="btn-secondary mt-3">{copy('Retry','Jaribu tena')}</button></div>:loading?<div className="space-y-2" aria-label={copy('Loading notifications','Inapakia arifa')}>{[1,2,3].map(i=><div key={i} className="h-20 card bg-muted motion-safe:animate-pulse"/>)}</div>:!items.length?<div className="card p-8 text-center"><Bell className="w-8 h-8 mx-auto text-muted-foreground mb-3"/><p className="font-medium">{copy('No notifications yet','Hakuna arifa bado')}</p><p className="text-sm text-muted-foreground mt-1">{copy('Store updates and new orders will appear here.','Habari za duka na maagizo mapya yataonekana hapa.')}</p></div>:<ul className="card divide-y divide-border overflow-hidden">{items.map(item=>{
      const Icon=ICONS[item.type]??Bell
      const safeLink=typeof item.link==='string'&&item.link.startsWith('/seller/')&&!item.link.startsWith('//')&&!item.link.includes('\\')?item.link:null
      return <li key={item.id} className={`flex gap-3 p-4 ${item.is_read?'':'bg-brand-50/60 dark:bg-brand-950/20'}`}>
        <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center shrink-0"><Icon aria-hidden="true" className="w-5 h-5 text-muted-foreground"/></div><div className="flex-1 min-w-0"><p className={`text-sm break-words ${item.is_read?'font-medium':'font-semibold'}`}>{(sw?item.title_sw:item.title_en)||item.title_en||item.title_sw}</p><p className="text-sm mt-1 text-muted-foreground break-words">{(sw?item.body_sw:item.body_en)||item.body_en||item.body_sw}</p><p className="text-xs mt-1.5 text-muted-foreground">{formatDate(item.created_at,lang)}</p><div className="flex gap-3 flex-wrap items-center mt-1">{!item.is_read&&<button disabled={busy} onClick={()=>void act('read',item.id)} className="text-xs font-medium min-h-10 text-brand-600 dark:text-brand-300">{copy('Mark as read','Weka imesomwa')}</button>}{safeLink&&<Link href={safeLink} className="text-xs font-medium min-h-10 inline-flex items-center gap-1 text-brand-600 dark:text-brand-300">{copy('View','Tazama')} <ArrowRight className="w-3.5 h-3.5"/></Link>}</div></div>
        <button disabled={busy} onClick={()=>void act('delete',item.id)} aria-label={copy('Delete notification','Futa arifa')} className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0 text-muted-foreground hover:bg-muted hover:text-destructive"><Trash2 className="w-4 h-4"/></button>
      </li>
    })}</ul>}
    {actionError&&<p role="alert" className="text-sm text-destructive">{copy('The notification could not be updated. Please retry.','Arifa haijasasishwa. Jaribu tena.')}</p>}
  </section>
}
