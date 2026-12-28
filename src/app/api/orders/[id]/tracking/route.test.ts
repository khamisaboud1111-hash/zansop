import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createServerClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { GET } from './route'

vi.mock('@/lib/supabase/server', () => ({ createServerClient: vi.fn() }))
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: vi.fn() }))

const now = Date.parse('2026-12-27T12:00:00Z')
const query = (data: unknown) => ({
  select: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  in: vi.fn().mockReturnThis(),
  maybeSingle: vi.fn().mockResolvedValue({ data }),
})

function setup(status: string | null, age = 1000, online = true, accepted = 300000, lat = -6.15) {
  const orders = query(status && { status })
  const assignment = query({
    accepted_at: new Date(now - accepted).toISOString(),
    rider: {
      is_online: online, is_verified:true, account_status:'active', motorcycle_registration:'Z 123 AB', rating_average:4.3,total_ratings:3,total_deliveries:7,
      location_updated_at: new Date(now - age).toISOString(),
      current_location: { coordinates: [39.2, lat] },
    },
  })
  vi.mocked(createServerClient).mockReturnValue({
    auth: { getUser: async () => ({ data: { user: { id: 'buyer' } } }) },
    from: () => orders,
    rpc: async () => ({ data: [{ delivery_id: 'trip', rider_id: 'courier', status: 'accepted' }] }),
  } as unknown as ReturnType<typeof createServerClient>)
  const profile = query({full_name:'Sample courier',phone:'private'})
  vi.mocked(createAdminClient).mockReturnValue({
    from: (table:string) => table==='profiles'?profile:assignment,
  } as unknown as ReturnType<typeof createAdminClient>)
  return { orders, assignment, profile }
}

const read = () => GET(new Request('http://localhost/api/orders/order/tracking'), { params: { id: 'order' } })
beforeEach(() => {
  vi.clearAllMocks()
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'synthetic')
  vi.spyOn(Date, 'now').mockReturnValue(now)
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('buyer delivery tracking', () => {
  it('requires a buyer-owned order before reading any assignment', async () => {
    const { orders } = setup(null)
    const response = await read()
    expect(response.status).toBe(404)
    expect(orders.eq).toHaveBeenCalledWith('buyer_id', 'buyer')
    expect(createAdminClient).not.toHaveBeenCalled()
  })
  it('stops location reads after handover', async () => {
    setup('delivered')
    expect(await (await read()).json()).toEqual({ order: { status: 'delivered' } })
    expect(createAdminClient).not.toHaveBeenCalled()
  })
  it('only returns a recent point tied to the current active assignment', async () => {
    const { assignment, profile } = setup('packed')
    const response = await read()
    expect(response.headers.get('cache-control')).toContain('no-store')
    expect(assignment.eq.mock.calls).toEqual([
      ['id', 'trip'],
      ['order_id', 'order'],
      ['rider_id', 'courier'],
    ])
    expect(assignment.in).toHaveBeenCalledWith('status', ['accepted', 'picked_up'])
    const data=await response.json()
    expect(data.rider).toEqual({ lat: -6.15, lng: 39.2, ts: now - 1000 })
    expect(data.courier).toEqual({name:'Sample courier',plate:'Z 123 AB',rating:4.3,completed:7})
    expect(profile.select).toHaveBeenCalledWith('full_name')
    expect(profile.eq).toHaveBeenCalledWith('id','courier')
    expect(JSON.stringify(data)).not.toContain('private')
  })
  it('does not read private rider metadata for an unaccepted dispatch',async()=>{
    setup('packed')
    const client=vi.mocked(createServerClient)()
    vi.mocked(createServerClient).mockReturnValue({...client,rpc:async()=>({data:[{delivery_id:'trip',rider_id:'courier',status:'pending_dispatch',pickup_lat:0,pickup_lng:39,delivery_lat:999,delivery_lng:39}]})} as unknown as ReturnType<typeof createServerClient>)
    const data=await(await read()).json()
    expect(data.delivery.pickup).toEqual({lat:0,lng:39})
    expect(data.delivery.dropoff).toBeNull()
    expect(createAdminClient).not.toHaveBeenCalled()
    expect(data.courier).toBeUndefined()
  })
  it('does not disclose courier profile or GPS for an inactive assignment',async()=>{
    const {assignment,profile}=setup('packed')
    assignment.maybeSingle.mockResolvedValue({data:{accepted_at:new Date(now-3000).toISOString(),rider:{is_verified:false,account_status:'suspended',is_online:true,current_location:{coordinates:[39.2,-6.1]},location_updated_at:new Date(now-1000).toISOString()}}})
    const data=await(await read()).json()
    expect(data.rider).toBeNull()
    expect(data.courier).toBeUndefined()
    expect(profile.select).not.toHaveBeenCalled()
  })
  it.each([
    [120000, true, 300000, -6.15],
    [-1000, true, 300000, -6.15],
    [2000, true, 1000, -6.15],
    [1000, false, 300000, -6.15],
    [1000, true, 300000, 99],
  ] as const)(
    'hides stale, future, pre-acceptance, offline or invalid locations (%s, %s, %s, %s)',
    async (age, online, accepted, latitude) => {
      setup('out_for_delivery', age, online, accepted, latitude)
      expect((await (await read()).json()).rider).toBeNull()
    },
  )
})
