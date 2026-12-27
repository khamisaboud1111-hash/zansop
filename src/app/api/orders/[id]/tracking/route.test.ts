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
      is_online: online,
      location_updated_at: new Date(now - age).toISOString(),
      current_location: { coordinates: [39.2, lat] },
    },
  })
  vi.mocked(createServerClient).mockReturnValue({
    auth: { getUser: async () => ({ data: { user: { id: 'buyer' } } }) },
    from: () => orders,
    rpc: async () => ({ data: [{ delivery_id: 'trip', rider_id: 'courier', status: 'accepted' }] }),
  } as unknown as ReturnType<typeof createServerClient>)
  vi.mocked(createAdminClient).mockReturnValue({
    from: () => assignment,
  } as unknown as ReturnType<typeof createAdminClient>)
  return { orders, assignment }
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
    const { assignment } = setup('packed')
    const response = await read()
    expect(response.headers.get('cache-control')).toContain('no-store')
    expect(assignment.eq.mock.calls).toEqual([
      ['id', 'trip'],
      ['order_id', 'order'],
      ['rider_id', 'courier'],
    ])
    expect(assignment.in).toHaveBeenCalledWith('status', ['accepted', 'picked_up'])
    expect((await response.json()).rider).toEqual({ lat: -6.15, lng: 39.2, ts: now - 1000 })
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
