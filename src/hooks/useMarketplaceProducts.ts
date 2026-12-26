'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import type { Product } from '@/types'

export interface MarketplaceProductFilters {
  category?: string
  search?: string
  madeInZanzibar?: boolean
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'popular'
  page?: number
  pageSize?: number
  minPrice?: number
  maxPrice?: number
  inStock?: boolean
}

interface MarketplaceProductsResponse {
  data: (Product & { seller: any; category: any; images: any[] })[]
  count: number
  page: number
  pageSize: number
  totalPages: number
}

export function useMarketplaceProducts(filters: MarketplaceProductFilters = {}) {
  const [products, setProducts] = useState<Product[]>([])
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const activeRequest = useRef<AbortController | null>(null)

  const { category, search, madeInZanzibar, sort = 'newest', page = 1, pageSize = 20, minPrice, maxPrice, inStock } = filters

  // NOTE: must not be named `fetch` - that shadows the global fetch() and makes
  // the request below recurse into itself (stack overflow -> undefined response).
  const fetchProducts = useCallback(async () => {
    activeRequest.current?.abort()
    const controller = new AbortController()
    activeRequest.current = controller
    setLoading(true)
    setError(null)

    const params = new URLSearchParams()
    if (category) params.set('category', category)
    if (search) params.set('search', search)
    if (madeInZanzibar) params.set('made_in_zanzibar', 'true')
    if (sort !== 'newest') params.set('sort', sort)
    if (typeof minPrice === 'number' && Number.isFinite(minPrice)) params.set('min_price', String(minPrice))
    if (typeof maxPrice === 'number' && Number.isFinite(maxPrice)) params.set('max_price', String(maxPrice))
    if (inStock) params.set('in_stock','true')
    params.set('page', page.toString())
    params.set('pageSize', pageSize.toString())

    const timeoutId = setTimeout(() => controller.abort(), 15000)
    try {

      const response = await fetch(`/api/products?${params.toString()}`, {
        signal: controller.signal,
        credentials: 'include',
        cache: 'no-store',
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error('Products API error:', response.status, errorText)
        throw new Error(`Failed to fetch products: ${response.status}`)
      }

      const result: MarketplaceProductsResponse = await response.json()
      if (activeRequest.current !== controller) return
      setProducts(result.data ?? [])
      setCount(result.count ?? 0)
    } catch (err) {
      if (activeRequest.current !== controller) return
      if (err instanceof Error && err.name === 'AbortError') {
        setError('Request timeout - please check your connection')
      } else {
        const errorMessage = err instanceof Error ? err.message : 'Failed to fetch products'
        console.error('Products fetch error:', errorMessage)
        setError(errorMessage)
      }
      setProducts([])
      setCount(0)
    } finally {
      clearTimeout(timeoutId)
      if (activeRequest.current === controller) setLoading(false)
    }
  }, [category, search, madeInZanzibar, sort, page, pageSize, minPrice, maxPrice, inStock])

  useEffect(() => { fetchProducts(); return () => { const current = activeRequest.current; activeRequest.current = null; current?.abort() } }, [fetchProducts])

  return { products, count, loading, error, refetch: fetchProducts, totalPages: Math.ceil(count / pageSize) }
}

