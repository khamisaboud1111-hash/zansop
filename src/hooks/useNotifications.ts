'use client'
import { useEffect,useMemo,useState,useCallback,useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import {useUser} from '@/hooks/useUser'
import type { Notification } from '@/types'

export function useNotifications(onlyCount=false){
 const db=useMemo(()=>createClient(),[])
 const {profile,loading:authLoading}=useUser();const userId=profile?.id
 const [notifications,setNotifications]=useState<Notification[]>([])
 const [unreadCount,setUnreadCount]=useState(0)
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState<Error|null>(null)
 const [mutationError,setMutationError]=useState(false)
 const [busy,setBusy]=useState(false)
 const generation=useRef(0);const request=useRef(0);const working=useRef(false)
 const finished=useRef(false)
 const refetch=useCallback(async()=>{
  if(!userId)return
  const g=generation.current;const r=++request.current
  if(!finished.current)setLoading(true)
  try{
    const [rows,count]=await Promise.all([onlyCount?Promise.resolve({data:[],error:null}):db.from('notifications').select('*').eq('user_id',userId).order('created_at',{ascending:false}).limit(50),db.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',userId).eq('is_read',false)])
    if(rows.error||count.error)throw rows.error||count.error
    if(generation.current!==g||request.current!==r)return
    setNotifications(rows.data??[]);setUnreadCount(count.count??0);setError(null);finished.current=true
  }catch(err){if(generation.current===g&&request.current===r)setError(err instanceof Error?err:new Error('Unable to load notifications'))}
  finally{if(generation.current===g&&request.current===r)setLoading(false)}
 },[db,userId,onlyCount])
 useEffect(()=>{
  generation.current++;finished.current=false;working.current=false
  setNotifications([]);setUnreadCount(0);setError(null);setMutationError(false);setBusy(false);setLoading(!!userId)
  if(!userId)return
  void refetch()
  let timer:ReturnType<typeof setTimeout>|undefined
  function refresh(){if(timer)clearTimeout(timer);timer=setTimeout(()=>void refetch(),120)}
  const channel=db.channel('notifications-'+userId+'-'+Math.random().toString(36).slice(2))
    .on('postgres_changes',{event:'*',schema:'public',table:'notifications',filter:'user_id=eq.'+userId},refresh).subscribe()
  const interval=setInterval(()=>{if(document.visibilityState==='visible')void refetch()},onlyCount?45000:20000)
  window.addEventListener('zanshop:notifications-change',refresh)
  return()=>{generation.current++;if(timer)clearTimeout(timer);clearInterval(interval);window.removeEventListener('zanshop:notifications-change',refresh);void db.removeChannel(channel)}
 },[db,userId,refetch])
 async function mutate(action:'read'|'all'|'delete',id?:string){
  if(!userId||working.current)return false
  const g=generation.current;working.current=true;setBusy(true);setMutationError(false)
  try{
   if(action==='all'){
    const {error}=await db.from('notifications').update({is_read:true}).eq('user_id',userId).eq('is_read',false)
    if(error)throw error
   }else{
    const base=db.from('notifications')
    const {data,error}=await (action==='delete'?base.delete():base.update({is_read:true})).eq('id',id!).eq('user_id',userId).select('id').maybeSingle()
    if(error||!data)throw error||new Error('Notification unchanged')
   }
   if(generation.current!==g)return false
   await refetch()
   window.dispatchEvent(new Event('zanshop:notifications-change'))
   return true
  }catch{if(generation.current===g)setMutationError(true);return false}
  finally{if(generation.current===g){working.current=false;setBusy(false)}}
 }
 return {notifications,unreadCount,loading:authLoading||loading,error,mutationError,busy,markRead:(id:string)=>mutate('read',id),markAllRead:()=>mutate('all'),deleteNotification:(id:string)=>mutate('delete',id),refetch}
}
