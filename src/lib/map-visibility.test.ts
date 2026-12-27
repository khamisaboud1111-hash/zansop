import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('map visibility CSS contract', () => {
  it('scopes the pre-hydration fallback to reveal elements, not Leaflet tiles', () => {
    const css = readFileSync('src/app/globals.css', 'utf8')
    expect(css).not.toMatch(/\[style\s*\*=\s*['"]opacity/)
    expect(css).toContain('html:not([data-hydrated]) [data-reveal]')
    const tile = document.createElement('img')
    tile.className = 'leaflet-tile'
    tile.setAttribute('style','opacity: 1; transform: translate3d(407px, 322px, 0px)')
    document.body.append(tile)
    expect(tile.matches('html:not([data-hydrated]) [data-reveal]')).toBe(false)
    tile.remove()
  })
  it('allows the official OSM tile origin and site fullscreen', () => {
    const config = readFileSync('next.config.js','utf8')
    expect(config).toContain('https://tile.openstreetmap.org')
    expect(config).toContain('fullscreen=(self)')
    for (const file of ['src/components/home/LeafletMarketplaceMap.tsx','src/components/rider/RiderNavigationMap.tsx','src/components/delivery/LiveDeliveryMap.tsx']) {
      const code = readFileSync(file,'utf8')
      expect(code).toContain('https://tile.openstreetmap.org/{z}/{x}/{y}.png')
      expect(code).toContain('OpenStreetMap contributors')
    }
  })
})
