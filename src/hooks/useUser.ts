'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/types'

export function useUser() {
  const supabase = useMemo(() => createClient(), [])
  const [profile,setProfile] = useState<Profile|null>(null)
  const [loading,setLoading] = useState(true)
  const [error,setError] = useState<Error|null>(null)

  useEffect(() => {
    let cancelled = false
    let generation = 0
    let deferred: ReturnType<typeof setTimeout>|undefined
    const active = (request: number) => !cancelled && request === generation
    async function load() {
      const request = ++generation
      try {
        const {data:{user},error:authError} = await supabase.auth.getUser()
        if(!active(request))return
        if(!user) {
          setProfile(null)
          setError(authError?.name === 'AuthSessionMissingError' ? null : authError ?? null)
          return
        }
        if(authError)throw authError
        const {data,error:profileError} = await supabase.from('profiles').select('*').eq('id',user.id).single()
        if(!active(request))return
        if(profileError)throw profileError
        setProfile(data)
        setError(null)
      }catch(err){
        if(active(request)){
          // Don't retain another user's privileges after a failed session refresh.
          setProfile(null)
          setError(err instanceof Error ? err : new Error('Failed to load user'))
        }
      }finally{if(active(request))setLoading(false)}
    }
    void load()
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event: string)=>{
      if(cancelled)return
      if(deferred)clearTimeout(deferred)
      if(event==='SIGNED_OUT'){
        generation++
        setProfile(null)
        setError(null)
        setLoading(false)
      }else{
        // Supabase invokes the callback under its auth lock. Defer API calls so
        // the callback returns before getUser() acquires that lock again.
        deferred = setTimeout(()=>void load(),0)
      }
    })
    return ()=>{
      cancelled=true
      if(deferred)clearTimeout(deferred)
      subscription.unsubscribe()
    }
  },[supabase])
  return {profile,loading,error,isAdmin:profile?.role==='admin',isSeller:profile?.role==='seller'||profile?.role==='admin'}
}
