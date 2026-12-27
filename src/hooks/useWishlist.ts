
import { marketplaceCopy } from '@/i18n/marketplace-copy'
import { useEffect, useMemo, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Product } from '@/types'
import toast from 'react-hot-toast'
import { t } from '@/i18n/translations'
import { useLangStore } from '@/store'

export function useWishlist(productId: string) {
  const supabase = useMemo(() => createClient(), [])
  const { lang } = useLangStore()
  const [isWishlisted, setIsWishlisted] = useState(false)
  const [loading, setLoading] = useState(false)

  const checkWishlistStatus = useCallback(async () => {
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setIsWishlisted(false)
        setLoading(false)
        return
      }

      const { data, error } = await supabase
        .from('wishlists')
        .select('id')
        .eq('user_id', user.id)
        .eq('product_id', productId)
        .maybeSingle()

      if(error && error.code!=='PGRST116')throw error
      setIsWishlisted(!!data)
    } catch (error: any) {
      // Ignore errors when no wishlist item is found (PGRST116)
      if (error.code !== 'PGRST116') {
        console.error('Error checking wishlist status:', error)
      }
      setIsWishlisted(false)
    } finally {
      setLoading(false)
    }
  }, [productId, supabase])

  const toggleWishlist = useCallback(async () => {
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        toast.error(t('loginFirst', lang))
        setLoading(false)
        return
      }

      if (isWishlisted) {
        const {error}=await supabase
          .from('wishlists')
          .delete()
          .eq('user_id', user.id)
          .eq('product_id', productId)
        if(error)throw error
        setIsWishlisted(false)
        window.dispatchEvent(new CustomEvent('zanshop:wishlist-change',{detail:{productId,saved:false}}))
      } else {
        const {error}=await supabase
          .from('wishlists')
          .insert({ user_id: user.id, product_id: productId })
        if(error)throw error
        setIsWishlisted(true)
        window.dispatchEvent(new CustomEvent('zanshop:wishlist-change',{detail:{productId,saved:true}}))
      }
    } catch (error) {
      console.error('Error toggling wishlist:', error)
      toast.error(marketplaceCopy(lang,"Failed to update wishlist. Try again.","Imeshindwa kusasisha orodha. Jaribu tena."))
    } finally {
      setLoading(false)
    }
  }, [isWishlisted, productId, supabase, lang])

  // Check initial wishlist status on mount
  useEffect(() => {
    checkWishlistStatus()
  }, [checkWishlistStatus])

  return {
    isWishlisted,
    toggleWishlist,
    loading,
    refetch: checkWishlistStatus
  }
}

