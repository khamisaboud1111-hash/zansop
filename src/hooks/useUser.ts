'use client'

import { useMemo, useSyncExternalStore } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/types'

type Client = ReturnType<typeof createClient>
type AuthSnapshot = { profile: Profile | null; userId: string | null; loading: boolean; error: Error | null }
const INITIAL: AuthSnapshot = { profile: null, userId: null, loading: true, error: null }

/** One verified auth/profile lookup and one auth subscription per browser client,
 * regardless of how many layouts, cards or hooks need the current session.
 * The server snapshot is always anonymous; never share a user's data across clients. */
function createSessionStore(supabase: Client) {
  let value = INITIAL
  let generation = 0
  let subscription: { unsubscribe(): void } | undefined
  let deferred: ReturnType<typeof setTimeout> | undefined
  const listeners = new Set<() => void>()
  const publish = (next: AuthSnapshot) => {
    value = next
    listeners.forEach(listener => listener())
  }

  async function load() {
    const current = ++generation
    const active = () => listeners.size > 0 && current === generation
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      if (!active()) return
      if (!user) {
        publish({ profile: null, userId: null, loading: false, error: authError?.name === 'AuthSessionMissingError' ? null : authError ?? null })
        return
      }
      if (authError) throw authError
      if (value.userId !== user.id) publish({ profile: null, userId: user.id, loading: true, error: null })
      const { data, error: profileError } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      if (!active()) return
      if (profileError) throw profileError
      publish({ profile: data as Profile, userId: user.id, loading: false, error: null })
    } catch (err) {
      if (active()) publish({ profile: null, userId: null, loading: false, error: err instanceof Error ? err : new Error('Failed to load user') })
    }
  }

  function subscribe(listener: () => void) {
    listeners.add(listener)
    if (listeners.size === 1) {
      const { data } = supabase.auth.onAuthStateChange((event: string, session?: { user?: { id?: string } } | null) => {
        // getUser() below is authoritative. The initial session callback would
        // otherwise duplicate the request and delay all consumers.
        if (event === 'INITIAL_SESSION' || !listeners.size) return
        if (deferred) clearTimeout(deferred)
        if (event === 'SIGNED_OUT') {
          generation++
          publish({ profile: null, userId: null, loading: false, error: null })
          return
        }
        const incoming = session?.user?.id
        if (incoming && incoming !== value.userId) {
          generation++
          publish(INITIAL)
        }
        // Supabase calls this while holding its auth lock; never await auth here.
        deferred = setTimeout(() => void load(), 0)
      })
      subscription = data.subscription
      void load()
    }
    return () => {
      listeners.delete(listener)
      if (!listeners.size) {
        generation++
        if (deferred) clearTimeout(deferred)
        subscription?.unsubscribe()
        subscription = undefined
        value = INITIAL
      }
    }
  }

  return { subscribe, getSnapshot: () => value }
}
const stores = new WeakMap<Client, ReturnType<typeof createSessionStore>>()
const getServerSnapshot = () => INITIAL

export function useUser() {
  const store = useMemo(() => {
    const client = createClient()
    let shared = stores.get(client)
    if (!shared) { shared = createSessionStore(client); stores.set(client, shared) }
    return shared
  }, [])
  const { profile, userId, loading, error } = useSyncExternalStore(store.subscribe, store.getSnapshot, getServerSnapshot)
  return { profile, userId, loading, error, isAdmin: profile?.role === 'admin', isSeller: profile?.role === 'seller' || profile?.role === 'admin' }
}
