import { act, renderHook, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { createClient } from '@/lib/supabase/client'
import { useRiderTracking } from './useRiderTracking'

vi.mock('@/lib/supabase/client', () => ({ createClient: vi.fn() }))

it('requests limited offer fields and avoids full delivery row subscriptions', async () => {
  const offer = { id: 'job', status: 'pending_dispatch', pickup_address: 'Market', delivery_fee: 3000 }
  const query = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue({ data: [offer] }),
  }
  const channel = vi.fn()
  vi.mocked(createClient).mockReturnValue({
    from: () => query, channel,
  } as unknown as ReturnType<typeof createClient>)
  const { result, unmount } = renderHook(() => useRiderTracking('rider'))
  act(() => result.current.setIsOnline(true))
  await waitFor(() => expect(result.current.offer?.id).toBe('job'))
  expect(query.select.mock.calls.length).toBeGreaterThanOrEqual(2)
  for (const [columns] of query.select.mock.calls) {
    expect(columns).toBe('id,status,pickup_address,delivery_fee,distance_meters,timeout_expires_at')
  }
  expect(channel).not.toHaveBeenCalled()
  unmount()
})
