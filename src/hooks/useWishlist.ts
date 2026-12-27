'use client'

import { marketplaceCopy } from '@/i18n/marketplace-copy'
import { useCallback, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'
import { t } from '@/i18n/translations'
import { useLangStore } from '@/store'
import { useUser } from '@/hooks/useUser'

export function useWishlist(productId: string) {
  const db = useMemo(() => createClient(), [])
  const { userId, loading: authLoading } = useUser()
  const lang = useLangStore(s => s.lang)
  const queryClient = useQueryClient()
  const key = useMemo(() => ['wishlist-ids', userId] as const, [userId])
  const [busy, setBusy] = useState(false)
  const working = useRef(false)

  // Load only IDs, shared among every card for the authenticated user instead
  // of one auth request and one database query per product.
  const query = useQuery({
    queryKey: key,
    enabled: Boolean(userId),
    staleTime: 30_000,
    retry: 0,
    queryFn: async () => {
      const ids: string[] = []
      const size = 500
      for (let from = 0; ; from += size) {
        const { data, error } = await db.from('wishlists').select('product_id')
          .eq('user_id', userId!).order('product_id').range(from, from + size - 1)
        if (error) throw error
        const rows = data ?? []
        ids.push(...rows.map((row: { product_id: string }) => row.product_id))
        if (rows.length < size) return ids
      }
    },
    select: useCallback((ids: string[]) => ids.includes(productId), [productId]),
  })

  const toggleWishlist = useCallback(async () => {
    if (working.current || authLoading) return
    if (!userId) { toast.error(t('loginFirst', lang)); return }
    working.current = true
    setBusy(true)
    try {
      // A failed initial read must not be mistaken for an unsaved product.
      let ids = queryClient.getQueryData<string[]>(key)
      if (!ids) {
        const refreshed = await query.refetch()
        if (refreshed.isError) throw refreshed.error
        ids = queryClient.getQueryData<string[]>(key) ?? []
      }
      const saved = ids.includes(productId)
      if (saved) {
        const { error } = await db.from('wishlists').delete().eq('user_id', userId).eq('product_id', productId)
        if (error) throw error
      } else {
        const { error } = await db.from('wishlists').insert({ user_id: userId, product_id: productId })
        if (error) throw error
      }
      // Cancel a refresh before applying the confirmed server mutation so an
      // older result cannot overwrite the new value.
      await queryClient.cancelQueries({ queryKey: key, exact: true })
      queryClient.setQueryData<string[]>(key, previous => [
        ...(previous ?? ids!).filter(id => id !== productId),
        ...(!saved ? [productId] : []),
      ])
      window.dispatchEvent(new CustomEvent('zanshop:wishlist-change', { detail: { productId, saved: !saved } }))
    } catch (error) {
      toast.error(marketplaceCopy(lang, 'Failed to update wishlist. Try again.', 'Imeshindikana kusasisha orodha. Jaribu tena.'))
    } finally {
      working.current = false
      setBusy(false)
    }
  }, [authLoading, userId, lang, queryClient, key, productId, db, query.refetch])

  return {
    isWishlisted: Boolean(userId && query.data),
    toggleWishlist,
    loading: authLoading || busy || Boolean(userId && query.isFetching && query.isPending),
    refetch: query.refetch,
  }
}
