import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

vi.mock('@/lib/supabase/server', () => ({
  createServerClient: vi.fn(),
}))

import { POST } from './route'
import { createServerClient } from '@/lib/supabase/server'

const mockedCreateServerClient = createServerClient as ReturnType<typeof vi.fn>

function makeRequest(body: any, headers: Record<string, string> = {}) {
  return new NextRequest('http://localhost/api/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
}

describe('POST /api/products', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('rejects non-numeric price (mass assignment protection)', async () => {
    const mockSupabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'user-1' } } }),
      },
      from: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: { id: 'seller-1', status: 'approved' } }),
    }
    mockedCreateServerClient.mockReturnValue(mockSupabase)

    const req = makeRequest({ name: 'Test', price: 'free', status: 'active' })
    const res = await POST(req)
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.error).toBe('Validation failed')
  })

  it('rejects attempt to set restricted fields like status', async () => {
    const mockSupabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'user-1' } } }),
      },
      from: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: { id: 'seller-1', status: 'approved' } }),
      insert: vi.fn().mockReturnThis(),
    }
    mockedCreateServerClient.mockReturnValue(mockSupabase)

    const req = makeRequest({ name: 'Test Product', price: 5000, status: 'active', total_sold: 999, is_featured: true })
    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  it('accepts valid product data', async () => {
    const mockSupabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'user-1' } } }),
      },
      from: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: { id: 'seller-1', status: 'approved' } }),
      insert: vi.fn().mockReturnThis(),
    }
    mockedCreateServerClient.mockReturnValue(mockSupabase)

    const req = makeRequest({ name: 'Test Product', price: 5000, stock_quantity: 10 })
    const res = await POST(req)
    expect(res.status).toBe(200)
  })
})


import {GET} from './route'
describe('GET /api/products filters',()=>{
  it('rejects an inverted price range',async()=>{mockedCreateServerClient.mockReturnValue({});const r=await GET(new NextRequest('http://localhost/api/products?min_price=3000&max_price=1000'));expect(r.status).toBe(400)})
  it('applies actual price, available stock and Zanzibar filters',async()=>{const q={select:vi.fn().mockReturnThis(),eq:vi.fn().mockReturnThis(),range:vi.fn().mockReturnThis(),gte:vi.fn().mockReturnThis(),lte:vi.fn().mockReturnThis(),gt:vi.fn().mockReturnThis(),order:vi.fn().mockResolvedValue({data:[],error:null,count:0})};mockedCreateServerClient.mockReturnValue({from:vi.fn().mockReturnValue(q)});const r=await GET(new NextRequest('http://localhost/api/products?min_price=1000&max_price=5000&in_stock=true&made_in_zanzibar=true'));expect(r.status).toBe(200);expect(q.gte).toHaveBeenCalledWith('price',1000);expect(q.lte).toHaveBeenCalledWith('price',5000);expect(q.gt).toHaveBeenCalledWith('stock_quantity',0);expect(q.eq).toHaveBeenCalledWith('is_made_in_zanzibar',true)})
})
