export type Coordinate = { lat: number; lng: number }
export type GpsState =
  | { status: 'locating' | 'denied' | 'unavailable'; point: null; accuracy: null }
  | { status: 'ready'; point: Coordinate; accuracy: number }
export type RouteStatus = 'waiting' | 'routing' | 'ready' | 'error' | 'offline' | 'missing_destination'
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

export function routeRequestUrl(start: Coordinate, destination: Coordinate) {
  return `https://router.project-osrm.org/route/v1/driving/${start.lng},${start.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson`
}
