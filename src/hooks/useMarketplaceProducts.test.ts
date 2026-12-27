import {describe,it,expect} from 'vitest'
import { marketplaceSearchParams } from './useMarketplaceProducts'

describe('marketplace search cache keys',()=>{
  it('separates filters and pages so cached results never cross over',()=>{
    const first=marketplaceSearchParams({search:'viatu',category:'fashion',page:1,minPrice:0,inStock:true})
    const second=marketplaceSearchParams({search:'viatu',category:'fashion',page:2,minPrice:0,inStock:true})
    expect(first).not.toBe(second)
    expect(new URLSearchParams(first).get('min_price')).toBe('0')
    expect(new URLSearchParams(first).get('in_stock')).toBe('true')
    expect(marketplaceSearchParams({search:'shoe'})).not.toBe(marketplaceSearchParams({search:'viatu'}))
  })
})
