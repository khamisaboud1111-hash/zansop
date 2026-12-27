'use client'

import { useQuery } from '@tanstack/react-query'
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
  data: Product[]
  count: number
  page: number
  pageSize: number
  totalPages: number
}

export function marketplaceSearchParams(filters: MarketplaceProductFilters = {}) {
  const {category,search,madeInZanzibar,sort='newest',page=1,pageSize=20,minPrice,maxPrice,inStock}=filters
  const params=new URLSearchParams()
  if(category) params.set('category',category)
  if(search) params.set('search',search)
  if(madeInZanzibar) params.set('made_in_zanzibar','true')
  if(sort!=='newest') params.set('sort',sort)
  if(typeof minPrice==='number'&&Number.isFinite(minPrice)) params.set('min_price',String(minPrice))
  if(typeof maxPrice==='number'&&Number.isFinite(maxPrice)) params.set('max_price',String(maxPrice))
  if(inStock) params.set('in_stock','true')
  params.set('page',String(page))
  params.set('pageSize',String(pageSize))
  return params.toString()
}

/** Browsing results are public and keyed by every filter. Short-lived memory
 * cache speeds up back navigation; different filters never show stale data
 * belonging to another query. The checkout always revalidates price/stock. */
export function useMarketplaceProducts(filters: MarketplaceProductFilters = {}) {
  const params=marketplaceSearchParams(filters)
  const query=useQuery({
    queryKey:['marketplace-products',params],
    staleTime:20_000,
    retry:0,
    queryFn:async({signal}):Promise<MarketplaceProductsResponse>=>{
      const controller=new AbortController()
      const abort=()=>controller.abort()
      signal.addEventListener('abort',abort,{once:true})
      if(signal.aborted)controller.abort()
      const timeout=setTimeout(abort,15_000)
      try {
        const response=await fetch('/api/products?'+params,{signal:controller.signal,cache:'no-store',credentials:'same-origin'})
        if(!response.ok)throw new Error('Failed to fetch products: '+response.status)
        return await response.json()
      } finally {
        clearTimeout(timeout)
        signal.removeEventListener('abort',abort)
      }
    },
  })
  return {
    products:query.data?.data??[],
    count:query.data?.count??0,
    loading:query.isPending,
    error:query.error?.message??null,
    refetch:()=>query.refetch(),
    totalPages:query.data?.totalPages??0,
  }
}
