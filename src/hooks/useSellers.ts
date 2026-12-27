'use client'
import { useEffect, useMemo, useState, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Seller } from '@/types'

export interface SellerFilters {
  category?: string
  search?: string
  sort?: 'rating' | 'sales' | 'newest'
  page?: number
  pageSize?: number
}
const PUBLIC_FIELDS =
  'id,store_name,store_slug,description,logo_url,banner_url,whatsapp_number,status,average_rating,review_count,total_sales,is_featured,national_id_verified,business_license_verified,location_area,created_at'
export function useSellers(filters: SellerFilters = {}) {
  const db = useMemo(() => createClient(), [])
  const [sellers, setSellers] = useState<Seller[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState<string | null>(null),
    [count, setCount] = useState(0)
  const latest = useRef(0)
  const { category, search, sort = 'rating', page = 1, pageSize = 12 } = filters
  const load = useCallback(async () => {
    const id = ++latest.current
    setLoading(true)
    setError(null)
    try {
      let categoryId: string | null = null
      if (category) {
        const result = await db.from('categories').select('id').eq('slug', category).maybeSingle()
        if (result.error) throw result.error
        categoryId = result.data?.id ?? null
        if (!categoryId) {
          if (id === latest.current) {
            setSellers([])
            setCount(0)
          }
          return
        }
      }
      const fields = categoryId ? PUBLIC_FIELDS + ',products!inner(id)' : PUBLIC_FIELDS
      let q = db.from('sellers').select(fields, { count: 'exact' }).eq('status', 'approved')
      if (categoryId) q = q.eq('products.category_id', categoryId).eq('products.status', 'active')
      if (search?.trim())
        q = search.trim().startsWith('@')
          ? q.eq('store_slug', search.trim().slice(1).toLowerCase())
          : q.ilike('store_name', `%${search.trim()}%`)
      const column = sort === 'sales' ? 'total_sales' : sort === 'newest' ? 'created_at' : 'average_rating'
      const result = await q
        .order(column, { ascending: false })
        .order('id')
        .range((page - 1) * pageSize, page * pageSize - 1)
      if (result.error) throw result.error
      if (id === latest.current) {
        setSellers((result.data ?? []) as unknown as Seller[])
        setCount(result.count ?? 0)
      }
    } catch {
      if (id === latest.current) {
        setError('Unable to load stores')
        setSellers([])
        setCount(0)
      }
    } finally {
      if (id === latest.current) setLoading(false)
    }
  }, [db, category, search, sort, page, pageSize])
  useEffect(() => {
    load()
    return () => {
      latest.current++
    }
  }, [load])
  return { sellers, count, loading, error, refetch: load, totalPages: Math.ceil(count / pageSize) }
}
