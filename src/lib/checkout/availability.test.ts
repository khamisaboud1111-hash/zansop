import { describe, expect, it } from 'vitest'
import { supportsDelivery } from './availability'

const seller = { latitude: -6.16, longitude: 39.2, status: 'approved', delivery_zones: [] as string[] }
const item = { seller, delivery_available: true }
describe('delivery availability', () => {
  it('allows all configured platform zones when a shop has no narrower selection', () => {
    expect(supportsDelivery(item, 'stone_town')).toBe(true)
  })
  it('respects the store service area', () => {
    const limited = { ...item, seller: { ...seller, delivery_zones: ['stone_town'] } }
    expect(supportsDelivery(limited, 'stone_town')).toBe(true)
    expect(supportsDelivery(limited, 'pemba_island')).toBe(false)
  })
  it('blocks missing pickup coordinates, suspended stores and pickup-only listings', () => {
    expect(supportsDelivery({ ...item, seller: { ...seller, latitude: null } }, 'stone_town')).toBe(false)
    expect(supportsDelivery({ ...item, seller: { ...seller, status: 'suspended' } }, 'stone_town')).toBe(
      false,
    )
    expect(supportsDelivery({ ...item, delivery_available: false }, 'stone_town')).toBe(false)
  })
})
