export type Coordinate = { lat: number; lng: number }
export type GpsState =
  | { status: 'locating' | 'denied' | 'unavailable'; point: null; accuracy: null }
  | { status: 'ready'; point: Coordinate; accuracy: number }
export type RouteStatus = 'waiting' | 'routing' | 'ready' | 'error' | 'offline' | 'missing_destination' | 'not_configured'
export type RouteState = { status: RouteStatus; distanceMeters?: number; durationSeconds?: number }
export type DeliveryLeg = 'to_pickup' | 'to_delivery'

export function coordinate(lat: unknown, lng: unknown): Coordinate | null {
  return typeof lat === 'number' && typeof lng === 'number' &&
    Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
    ? { lat, lng } : null
}

export function getDestination(leg: DeliveryLeg, pickup: Coordinate | null, delivery: Coordinate | null) {
  return leg === 'to_pickup' ? pickup : delivery
}

export function mapsLink(destination: Coordinate | null, address: string): string | null {
  if (destination) {
    const params = new URLSearchParams({ api: '1', destination: `${destination.lat},${destination.lng}`, travelmode: 'driving' })
    return `https://www.google.com/maps/dir/?${params}`
  }
  if (!address.trim()) return null
  return `https://www.google.com/maps/search/?${new URLSearchParams({api:'1',query:address.trim()})}`
}

// Production coordinates must not be sent to an unconfigured public demo.
export function routeRequestUrl(start: Coordinate, destination: Coordinate, origin=process.env.NEXT_PUBLIC_ROUTING_ORIGIN):string|null {
  if(!origin)return null
  try {
    const base=new URL(origin)
    if(base.protocol!=='https:'||base.username||base.password||base.pathname!=='/'||base.search||base.hash||['router.project-osrm.org','routing.openstreetmap.de'].includes(base.hostname))return null
    return `${base.origin}/route/v1/driving/${start.lng},${start.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson`
  } catch {return null}
}

// PostgREST may serialize PostGIS geography as a GeoJSON point or hex EWKB.
// Read only the actual pickup point; never infer a coordinate from an address.
export function pointFromPostgis(value: unknown): Coordinate | null {
  if (value && typeof value === 'object' && 'type' in value && value.type === 'Point' && 'coordinates' in value && Array.isArray(value.coordinates)) {
    return coordinate(value.coordinates[1],value.coordinates[0])
  }
  if (typeof value !== 'string') return null
  const ewkb = value.replace(/^\\x/i,'')
  if (!/^[a-f0-9]+$/i.test(ewkb) || ewkb.length%2!==0 || ewkb.length<42) return null
  try {
    const bytes=Uint8Array.from(ewkb.match(/../g)!,b=>parseInt(b,16))
    const view=new DataView(bytes.buffer)
    if (bytes[0]!==0 && bytes[0]!==1) return null
    const little=bytes[0]===1
    const type=view.getUint32(1,little)
    // Standard Point or EWKB Point with SRID (WGS84).
    if ((type&0x1fffffff)!==1 || (type&0xc0000000)!==0) return null
    const hasSrid=(type&0x20000000)!==0
    if (hasSrid && view.getUint32(5,little)!==4326) return null
    const offset=hasSrid?9:5
    return coordinate(view.getFloat64(offset+8,little),view.getFloat64(offset,little))
  } catch {return null}
}
